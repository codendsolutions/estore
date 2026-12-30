"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw, RotateCcw, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import type { RefundRequest, RefundStatus } from "@/types/store";

const STATUS_BADGE: Record<RefundStatus, string> = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Approved: "bg-blue-50 text-blue-700 border-blue-200",
  Refunded: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

function inferRefundCountry(item: RefundRequest): string {
  const anyItem = item as RefundRequest & { country?: string };
  if (anyItem.country) return anyItem.country;
  const phone = String(item.customer_phone || "").replace(/\s+/g, "");
  if (phone.startsWith("+971") || phone.startsWith("971")) return "UAE";
  if (phone.startsWith("+966") || phone.startsWith("966")) return "Saudi Arabia";
  if (phone.startsWith("+44") || phone.startsWith("44")) return "United Kingdom";
  if (phone.startsWith("+1")) return "United States";
  return "Pakistan";
}

function inferRefundState(item: RefundRequest): string {
  const anyItem = item as RefundRequest & { state?: string; city?: string };
  if (anyItem.state) return anyItem.state;
  const c = String(anyItem.city || item.notes || "").toLowerCase();
  if (["lahore", "multan", "faisalabad", "rawalpindi", "gujranwala", "sialkot"].some((x) => c.includes(x))) return "Punjab";
  if (["karachi", "hyderabad", "sukkur"].some((x) => c.includes(x))) return "Sindh";
  if (c.includes("islamabad")) return "Islamabad";
  if (["peshawar", "abbottabad", "mardan"].some((x) => c.includes(x))) return "KPK";
  if (c.includes("quetta")) return "Balochistan";
  return anyItem.city || "Punjab";
}

export function AdminRefundsClient({ currency }: { currency: string }) {
  const [items, setItems] = useState<RefundRequest[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    refunded: 0,
    rejected: 0,
    totalRefundedAmount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [stateFilter, setStateFilter] = useState<string>("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const fetchRefunds = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/refunds", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.items || []);
      if (data.stats) setStats(data.stats);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRefunds();
    let lastSyncAt = Date.now();
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastSyncAt < 60_000) return;
      lastSyncAt = Date.now();
      void fetchRefunds();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [fetchRefunds]);

  async function updateStatus(id: string, status: RefundStatus) {
    const res = await fetch("/api/admin/refunds", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setNotice(`Refund ${id} marked as ${status}.`);
      fetchRefunds();
    }
  }

  async function deleteRefund(item: RefundRequest) {
    const res = await fetch(`/api/admin/refunds?id=${encodeURIComponent(item.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      // Also log into Recycle Bin
      await fetch("/api/admin/recycle-bin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "Refunds",
          item_id: item.id,
          title: `${item.order_number} - ${item.customer_name}`,
          payload: item,
        }),
      });
      setNotice(`Refund ${item.order_number} moved to Recycle Bin.`);
      fetchRefunds();
    }
  }

  const availableCountries = useMemo(() => {
    const set = new Set<string>(["Pakistan"]);
    items.forEach((r) => set.add(inferRefundCountry(r)));
    return Array.from(set);
  }, [items]);

  const availableStates = useMemo(() => {
    const set = new Set<string>(["Punjab", "Sindh", "Islamabad", "KPK", "Balochistan"]);
    items.forEach((r) => set.add(inferRefundState(r)));
    return Array.from(set);
  }, [items]);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (countryFilter !== "all" ? 1 : 0) +
    (stateFilter !== "all" ? 1 : 0);

  const filtered = items.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (countryFilter !== "all" && inferRefundCountry(r) !== countryFilter) return false;
    if (stateFilter !== "all" && inferRefundState(r) !== stateFilter) return false;
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      return (
        r.order_number.toLowerCase().includes(s) ||
        r.customer_name.toLowerCase().includes(s) ||
        r.customer_email.toLowerCase().includes(s) ||
        (r.customer_phone || "").toLowerCase().includes(s) ||
        r.reason.toLowerCase().includes(s)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Title Left + Status Tabs & Sync Right */}
      <div className="flex flex-col gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:px-4 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="shrink-0 text-base font-bold tracking-tight text-slate-900 sm:text-lg">
          Refunds &amp; Returns
        </h1>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-100/80 p-1">
            {["all", "Pending", "Approved", "Refunded", "Rejected"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`shrink-0 cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                  statusFilter === st
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                }`}
              >
                {st === "all" ? "All" : st}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={fetchRefunds}
            title="Sync Realtime"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      {/* Realtime Stats */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-lg border border-slate-200 bg-white p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Total Requests</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-3.5">
          <p className="text-[11px] font-medium text-amber-700">Pending</p>
          <p className="mt-1 text-xl font-bold text-amber-800">{stats.pending}</p>
        </div>
        <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-3.5">
          <p className="text-[11px] font-medium text-blue-700">Approved</p>
          <p className="mt-1 text-xl font-bold text-blue-800">{stats.approved}</p>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3.5">
          <p className="text-[11px] font-medium text-emerald-700">Refunded</p>
          <p className="mt-1 text-xl font-bold text-emerald-800">{stats.refunded}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Refunded Value</p>
          <p className="mt-1 text-lg font-bold text-slate-900">
            {formatCurrency(stats.totalRefundedAmount, currency)}
          </p>
        </div>
      </div>

      {/* Instant Search + Filter Icon */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-3">
        <div className="relative min-w-[180px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search order #, customer, email, phone, reason..."
            className="h-9 w-full rounded-md border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="relative" ref={filterRef}>
          <button
            type="button"
            onClick={() => setFilterOpen((prev) => !prev)}
            title="Filter by Status, Country, State"
            aria-label="Filter refunds"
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
            <div className="absolute right-0 z-40 mt-2 w-64 space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-900">Filter Refunds</span>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("all");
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
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800 outline-none focus:border-blue-500"
                >
                  <option value="all">All Statuses</option>
                  {["Pending", "Approved", "Refunded", "Rejected"].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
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

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-2.5">Order #</th>
              <th className="px-4 py-2.5">Customer</th>
              <th className="px-4 py-2.5">Reason</th>
              <th className="px-4 py-2.5">Amount</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Date</th>
              <th className="px-4 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  Loading refund requests...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  <RotateCcw className="mx-auto mb-1.5 h-5 w-5 text-slate-300" />
                  No refund requests found.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">{item.order_number}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{item.customer_name}</div>
                    <div className="text-[11px] text-slate-400">{item.customer_email}</div>
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-slate-600">{item.reason}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {formatCurrency(item.amount, currency)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        STATUS_BADGE[item.status]
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{formatShortDate(item.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <select
                        value={item.status}
                        onChange={(e) => updateStatus(item.id, e.target.value as RefundStatus)}
                        className="h-7 rounded border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Refunded">Refunded</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteRefund(item)}
                        title="Delete to Recycle Bin"
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
