"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Download,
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

function escapeCsv(val: unknown): string {
  const s = String(val ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function AdminCustomersClient({
  initialData,
  initialStats,
  currency,
  storeName,
  initialSource = "all",
  initialSearch = "",
}: {
  initialData: PaginatedResult<Customer>;
  initialStats: {
    totalCustomers: number;
    signupOnlyCount: number;
    checkoutCount: number;
  };
  currency: string;
  storeName: string;
  initialSource?: "all" | "signup" | "checkout";
  initialSearch?: string;
}) {
  const [rows, setRows] = useState<Customer[]>(initialData.items);
  const [total, setTotal] = useState(initialData.total);
  const [page, setPage] = useState(initialData.page);
  const [totalPages, setTotalPages] = useState(initialData.totalPages);
  const [stats, setStats] = useState(initialStats);
  const [source, setSource] = useState<"all" | "signup" | "checkout">(initialSource);
  const [search, setSearch] = useState(initialSearch);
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
    if (typeof window !== "undefined") {
      const browserUrl = new URL(window.location.href);
      browserUrl.searchParams.delete("page");
      browserUrl.searchParams.delete("q");
      browserUrl.searchParams.delete("source");
      if (targetPage > 1) browserUrl.searchParams.set("page", String(targetPage));
      if (targetQ.trim()) browserUrl.searchParams.set("q", targetQ.trim());
      if (targetSource !== "all") browserUrl.searchParams.set("source", targetSource);
      window.history.replaceState(
        window.history.state,
        "",
        `${browserUrl.pathname}${browserUrl.search}${browserUrl.hash}`
      );
    }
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

  function handleExportCsv() {
    const headers = [
      "Full Name",
      "Email",
      "Phone",
      "City",
      "Address",
      "Type",
      "Orders Count",
      "Total Spent",
      "Joined Date",
    ];
    const lines = [
      headers.join(","),
      ...rows.map((c) =>
        [
          c.full_name,
          c.email,
          c.phone || "",
          c.city || "",
          c.address || "",
          Number(c.orders_count || 0) > 0 ? "Ordered" : "Signup Lead",
          c.orders_count,
          c.total_spent,
          c.created_at,
        ]
          .map(escapeCsv)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `customers-${source}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-3.5">
      {/* DMS KPI Summary Cards */}
      <div className="grid gap-3.5 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Registered Signups</span>
            <span className="rounded-md bg-slate-100 p-1.5 text-slate-600">
              <UserCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 tabular-nums">
            {stats.totalCustomers}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
            <span>All signup &amp; checkout profiles</span>
            <span className="inline-flex rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
              Directory
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Just Signed Up (No Order)</span>
            <span className="rounded-md bg-blue-50 p-1.5 text-blue-600">
              <UserPlus className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 tabular-nums">
            {stats.signupOnlyCount}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
            <span>Ready to contact via WhatsApp</span>
            <span className="inline-flex rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
              Warm Leads
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Checkout Customers</span>
            <span className="rounded-md bg-emerald-50 p-1.5 text-emerald-600">
              <ShoppingBag className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 tabular-nums">
            {stats.checkoutCount}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
            <span>Completed 1+ store orders</span>
            <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
              Converted
            </span>
          </div>
        </div>
      </div>

      {/* DMS Table Shell */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-1">
            {[
              { id: "all" as const, label: "All", badge: stats.totalCustomers },
              { id: "signup" as const, label: "Just Signed Up", badge: stats.signupOnlyCount },
              { id: "checkout" as const, label: "Ordered", badge: stats.checkoutCount },
            ].map((tab) => {
              const active = source === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSourceChange(tab.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? "bg-blue-600 text-white shadow-2xs"
                      : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold tabular-nums ${
                      active ? "bg-blue-50 text-blue-700" : "bg-slate-200/80 text-slate-600"
                    }`}
                  >
                    {tab.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 border-b border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, phone, city..."
                className="h-9 w-full rounded-md border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-9 cursor-pointer rounded-md border border-blue-600 bg-blue-600 px-3.5 text-xs font-medium text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
            >
              Search
            </button>
          </form>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={rows.length === 0}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-yellow-400 bg-yellow-400 px-3 text-xs font-semibold text-slate-950 shadow-xs transition-colors hover:bg-yellow-500 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export Leads CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Source</th>
                <th className="px-4 py-2.5">Contact Info</th>
                <th className="px-4 py-2.5">City / Address</th>
                <th className="px-4 py-2.5">Orders &amp; Spend</th>
                <th className="px-4 py-2.5">Joined</th>
                <th className="px-4 py-2.5 text-right">Contact Actions</th>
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
                    <tr key={c.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-semibold text-slate-900">{c.full_name}</td>
                      <td className="px-4 py-3">
                        {isOrdered ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                            <ShoppingBag className="h-2.5 w-2.5" />
                            Ordered ({c.orders_count})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                            <UserPlus className="h-2.5 w-2.5" />
                            Just Signed Up
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">{c.email}</div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {c.phone || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <div>{c.city || "—"}</div>
                        {c.address && (
                          <div className="max-w-[200px] truncate text-[11px] text-slate-400">
                            {c.address}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <div className="font-semibold text-slate-900">
                          {formatCurrency(Number(c.total_spent || 0), currency)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {c.orders_count} {c.orders_count === 1 ? "order" : "orders"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500 tabular-nums">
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
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                            >
                              <MessageCircle className="h-3 w-3" />
                              WhatsApp
                            </a>
                          )}
                          {c.phone && (
                            <a
                              href={`tel:${c.phone.replace(/\s+/g, "")}`}
                              title={`Call ${c.phone}`}
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Phone className="h-3 w-3" />
                              Call
                            </a>
                          )}
                          <a
                            href={`mailto:${c.email}?subject=${encodeURIComponent(
                              `Hello from ${storeName}`
                            )}`}
                            title={`Email ${c.email}`}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Mail className="h-3 w-3" />
                            Email
                          </a>
                          <button
                            type="button"
                            onClick={() => void copyContact(c)}
                            title="Copy contact info"
                            className="inline-flex h-7 cursor-pointer items-center rounded-md border border-slate-200 bg-white px-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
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

        {/* DMS-Style Pagination Strip */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-600 tabular-nums">
            <span>
              Page <strong className="text-slate-900">{page}</strong> of{" "}
              <strong className="text-slate-900">{totalPages}</strong> ({total} entries)
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => void fetchCustomers({ page: page - 1 })}
                className="h-7 cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 font-medium hover:bg-slate-50 disabled:opacity-45"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => void fetchCustomers({ page: page + 1 })}
                className="h-7 cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 font-medium hover:bg-slate-50 disabled:opacity-45"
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
