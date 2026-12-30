"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Mail,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import type { Customer, PaginatedResult } from "@/types/store";

function inferCustomerCountry(c: Customer): string {
  const anyC = c as Customer & { country?: string };
  if (anyC.country) return anyC.country;
  const phone = String(c.phone || "").replace(/\s+/g, "");
  if (phone.startsWith("+971") || phone.startsWith("971")) return "UAE";
  if (phone.startsWith("+966") || phone.startsWith("966")) return "Saudi Arabia";
  if (phone.startsWith("+44") || phone.startsWith("44")) return "United Kingdom";
  if (phone.startsWith("+1")) return "United States";
  return "Pakistan";
}

function inferCustomerState(c: Customer): string {
  const anyC = c as Customer & { state?: string };
  if (anyC.state) return anyC.state;
  const city = String(c.city || "").trim().toLowerCase();
  if (["lahore", "multan", "faisalabad", "rawalpindi", "gujranwala", "sialkot", "bahawalpur", "sargodha"].some((x) => city.includes(x))) return "Punjab";
  if (["karachi", "hyderabad", "sukkur"].some((x) => city.includes(x))) return "Sindh";
  if (city.includes("islamabad")) return "Islamabad";
  if (["peshawar", "abbottabad", "mardan"].some((x) => city.includes(x))) return "KPK";
  if (city.includes("quetta")) return "Balochistan";
  return c.city || "";
}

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
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [stateFilter, setStateFilter] = useState<string>("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const searchTimerRef = useRef<number | null>(null);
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

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function handleInstantSearchChange(val: string) {
    setSearch(val);
    if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
    searchTimerRef.current = window.setTimeout(() => {
      void fetchCustomers({ page: 1, q: val, source });
    }, 350);
  }

  function handleSourceChange(nextSource: "all" | "signup" | "checkout") {
    setSource(nextSource);
    void fetchCustomers({ page: 1, q: search, source: nextSource });
  }

  const availableCountries = useMemo(() => {
    const set = new Set<string>(["Pakistan"]);
    rows.forEach((r) => set.add(inferCustomerCountry(r)));
    return Array.from(set);
  }, [rows]);

  const availableStates = useMemo(() => {
    const set = new Set<string>(["Punjab", "Sindh", "Islamabad", "KPK", "Balochistan"]);
    rows.forEach((r) => {
      const s = inferCustomerState(r);
      if (s) set.add(s);
    });
    return Array.from(set);
  }, [rows]);

  const visibleRows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (countryFilter !== "all" && inferCustomerCountry(r) !== countryFilter) return false;
      if (stateFilter !== "all" && inferCustomerState(r) !== stateFilter) return false;
      if (!needle) return true;
      return (
        r.full_name.toLowerCase().includes(needle) ||
        r.email.toLowerCase().includes(needle) ||
        (r.phone || "").toLowerCase().includes(needle) ||
        (r.city || "").toLowerCase().includes(needle)
      );
    });
  }, [rows, search, countryFilter, stateFilter]);

  const activeFilterCount =
    (source !== "all" ? 1 : 0) + (countryFilter !== "all" ? 1 : 0) + (stateFilter !== "all" ? 1 : 0);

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

      {/* DMS Table Shell: Title Left + Tabs Right */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-2.5 border-b border-slate-200 bg-slate-50/70 px-3 py-2.5 sm:px-4 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="shrink-0 text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            Trafic
          </h1>
          <div className="no-scrollbar inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-100/80 p-1">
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
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all ${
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

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-white px-3 py-3 sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="relative min-w-[180px] flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => handleInstantSearchChange(e.target.value)}
                placeholder="Search name, email, phone, city..."
                className="h-9 w-full rounded-md border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="relative" ref={filterRef}>
              <button
                type="button"
                onClick={() => setFilterOpen((prev) => !prev)}
                title="Filter by Status, Country, State"
                aria-label="Filter trafic"
                className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border transition-colors ${
                  filterOpen || activeFilterCount > 0
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                {activeFilterCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {filterOpen && (
                <div className="absolute left-0 z-40 mt-2 w-64 space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl sm:left-auto sm:right-0">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-900">Filter Trafic</span>
                    <button
                      type="button"
                      onClick={() => {
                        handleSourceChange("all");
                        setCountryFilter("all");
                        setStateFilter("all");
                      }}
                      className="text-[11px] font-medium text-blue-600 hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">Status</label>
                    <select
                      value={source}
                      onChange={(e) => handleSourceChange(e.target.value as "all" | "signup" | "checkout")}
                      className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800 outline-none focus:border-blue-500"
                    >
                      <option value="all">All</option>
                      <option value="signup">Just Signed Up</option>
                      <option value="checkout">Ordered</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">Country</label>
                    <select
                      value={countryFilter}
                      onChange={(e) => setCountryFilter(e.target.value)}
                      className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800 outline-none focus:border-blue-500"
                    >
                      <option value="all">All Countries</option>
                      {availableCountries.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">State</label>
                    <select
                      value={stateFilter}
                      onChange={(e) => setStateFilter(e.target.value)}
                      className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800 outline-none focus:border-blue-500"
                    >
                      <option value="all">All States</option>
                      {availableStates.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={visibleRows.length === 0}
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
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    {loading ? "Loading signups..." : "No customer signups found."}
                  </td>
                </tr>
              ) : (
                visibleRows.map((c) => {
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
