"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, RotateCcw, Search, Trash2 } from "lucide-react";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import type { RefundRequest, RefundStatus } from "@/types/store";

const STATUS_BADGE: Record<RefundStatus, string> = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Approved: "bg-blue-50 text-blue-700 border-blue-200",
  Refunded: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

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
  const [q, setQ] = useState("");
  const [notice, setNotice] = useState("");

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

  const filtered = items.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      return (
        r.order_number.toLowerCase().includes(s) ||
        r.customer_name.toLowerCase().includes(s) ||
        r.customer_email.toLowerCase().includes(s) ||
        r.reason.toLowerCase().includes(s)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Refunds & Returns</h1>
          <p className="text-xs text-slate-500">
            Realtime customer refund requests with order-style status workflow.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchRefunds}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Sync Realtime</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      {/* Realtime Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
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

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap gap-1.5">
          {["all", "Pending", "Approved", "Refunded", "Rejected"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                statusFilter === st
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {st === "all" ? "All" : st}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search order #, customer, reason..."
            className="h-8 w-full rounded-md border border-slate-200 pl-8 pr-3 text-xs focus:border-blue-500 focus:outline-none"
          />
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
