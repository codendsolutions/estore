"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Mail,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import type { Customer, PaginatedResult } from "@/types/store";

export function AdminCustomersClient({
  initialData,
  initialStats,
  currency,
  storeName,
}: {
  initialData: PaginatedResult<Customer>;
  initialStats: {
    totalCustomers: number;
    signupOnlyCount: number;
    checkoutCount: number;
  };
  currency: string;
  storeName: string;
}) {
  const [rows, setRows] = useState<Customer[]>(initialData.items);
  const [total, setTotal] = useState(initialData.total);
  const [page, setPage] = useState(initialData.page);
  const [totalPages, setTotalPages] = useState(initialData.totalPages);
  const [stats, setStats] = useState(initialStats);
  const [source, setSource] = useState<"all" | "signup" | "checkout">("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function fetchCustomers(next: {
    page?: number;
    q?: string;
    source?: "all" | "signup" | "checkout";
  }) {
    const targetPage = next.page ?? page;
    const targetQ = next.q ?? search;
    const targetSource = next.source ?? source;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: "20",
        q: targetQ,
        source: targetSource,
      });
      const res = await fetch(`/api/admin/customers?${params.toString()}`);
      if (!res.ok) return;
      const json = (await res.json()) as PaginatedResult<Customer> & {
        stats?: {
          totalCustomers: number;
          signupOnlyCount: number;
          checkoutCount: number;
        };
      };
      setRows(json.items ?? []);
      setTotal(json.total ?? 0);
      setPage(json.page ?? 1);
      setTotalPages(json.totalPages ?? 1);
      if (json.stats) setStats(json.stats);
    } finally {
      setLoading(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    void fetchCustomers({ page: 1, q: search, source });
  }

  function handleSourceChange(nextSource: "all" | "signup" | "checkout") {
    setSource(nextSource);
    void fetchCustomers({ page: 1, q: search, source: nextSource });
  }

  async function copyContact(customer: Customer) {
    const info = [customer.full_name, customer.email, customer.phone].filter(Boolean).join(" | ");
    try {
      await navigator.clipboard.writeText(info);
      setCopiedId(customer.id);
      setTimeout(() => setCopiedId((prev) => (prev === customer.id ? null : prev)), 1500);
    } catch {
      // Ignore clipboard restriction
    }
  }

  function buildWhatsAppHref(customer: Customer): string | null {
    const digits = (customer.phone || "").replace(/[^0-9]/g, "");
    if (digits.length < 7) return null;
    const greeting =
      Number(customer.orders_count || 0) === 0
        ? `Assalam-o-Alaikum ${customer.full_name}, thank you for signing up at ${storeName}! Let us know if you need help choosing products or placing your first order.`
        : `Assalam-o-Alaikum ${customer.full_name}, thank you for shopping with ${storeName}!`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(greeting)}`;
  }

  return (
    <div className="space-y-5">
      {/* KPI Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Registered Signups</span>
            <UserCheck className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{stats.totalCustomers}</div>
          <p className="mt-1 text-[11px] text-slate-500">All signup &amp; checkout customers</p>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-blue-700">
            <span>Just Signed Up (No Order Yet)</span>
            <UserPlus className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-900">{stats.signupOnlyCount}</div>
          <p className="mt-1 text-[11px] text-blue-700/80">Ready to follow up via WhatsApp/Call</p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-700">
            <span>Checkout Customers (Ordered)</span>
            <ShoppingBag className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-900">{stats.checkoutCount}</div>
          <p className="mt-1 text-[11px] text-emerald-700/80">Registered at checkout or ordered</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all" as const, label: `All (${stats.totalCustomers})` },
            { id: "signup" as const, label: `Just Signed Up (${stats.signupOnlyCount})` },
            { id: "checkout" as const, label: `Checkout / Ordered (${stats.checkoutCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSourceChange(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                source === tab.id
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone, city..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-8 pr-3 text-xs outline-none focus:border-slate-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            Search
          </button>
        </form>
      </div>

      {/* Customers / Signups Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Contact Info</th>
                <th className="px-4 py-3">City / Address</th>
                <th className="px-4 py-3">Orders &amp; Spend</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Contact Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    {loading ? "Loading signups..." : "No customer signups found."}
                  </td>
                </tr>
              ) : (
                rows.map((c) => {
                  const isOrdered = Number(c.orders_count || 0) > 0;
                  const waHref = buildWhatsAppHref(c);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900">{c.full_name}</td>
                      <td className="px-4 py-3">
                        {isOrdered ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            <ShoppingBag className="h-2.5 w-2.5" />
                            Ordered ({c.orders_count})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                            <UserPlus className="h-2.5 w-2.5" />
                            Just Signed Up
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">{c.email}</div>
                        <div className="text-[11px] text-slate-500">{c.phone || "—"}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <div>{c.city || "—"}</div>
                        {c.address && (
                          <div className="max-w-[200px] truncate text-[11px] text-slate-400">
                            {c.address}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">
                          {formatCurrency(Number(c.total_spent || 0), currency)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {c.orders_count} {c.orders_count === 1 ? "order" : "orders"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {formatShortDate(c.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {waHref && (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Message on WhatsApp"
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              <MessageCircle className="h-3 w-3" />
                              WhatsApp
                            </a>
                          )}
                          {c.phone && (
                            <a
                              href={`tel:${c.phone.replace(/\s+/g, "")}`}
                              title={`Call ${c.phone}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Phone className="h-3 w-3" />
                              Call
                            </a>
                          )}
                          <a
                            href={`mailto:${c.email}?subject=${encodeURIComponent(`Hello from ${storeName}`)}`}
                            title={`Email ${c.email}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Mail className="h-3 w-3" />
                            Email
                          </a>
                          <button
                            type="button"
                            onClick={() => void copyContact(c)}
                            title="Copy contact info"
                            className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                          >
                            {copiedId === c.id ? (
                              <Check className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <span>
              Showing page {page} of {totalPages} ({total} total)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => void fetchCustomers({ page: page - 1 })}
                className="rounded-lg border border-slate-200 px-3 py-1 font-medium hover:bg-slate-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => void fetchCustomers({ page: page + 1 })}
                className="rounded-lg border border-slate-200 px-3 py-1 font-medium hover:bg-slate-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
