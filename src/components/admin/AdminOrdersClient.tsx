"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Search, Truck } from "lucide-react";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import type { Order, OrderStatus, PaginatedResult } from "@/types/store";

const STATUSES: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export function AdminOrdersClient({
  initialData,
  currency,
  locked,
  initialQuery,
  paginationFooter,
}: {
  initialData: PaginatedResult<Order>;
  currency: string;
  locked: boolean;
  initialQuery: { q: string; status: string };
  paginationFooter: React.ReactNode;
}) {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>(initialData.items);
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialData.items.map((o) => [o.id, o.tracking_number || ""]))
  );
  const [q, setQ] = useState(initialQuery.q);
  const [status, setStatus] = useState(initialQuery.status);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [error, setError] = useState("");

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set("page", "1");
    params.set("limit", String(initialData.limit));
    if (q.trim()) params.set("q", q.trim());
    if (status !== "all") params.set("status", status);
    router.push(`/admin/orders?${params.toString()}`);
  }

  async function patchOrder(
    orderId: string,
    payload: { status?: OrderStatus; tracking_number?: string | null; tracking_enabled?: boolean }
  ) {
    if (locked) return;
    setBusyId(orderId);
    setError("");
    setSavedId(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !json.order) {
        setError(json.error || "Failed to update order.");
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? json.order! : o)));
      setTrackingDrafts((prev) => ({
        ...prev,
        [orderId]: json.order!.tracking_number || "",
      }));
      setSavedId(orderId);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  useEffect(() => {
    if (!savedId) return;
    const timer = setTimeout(() => setSavedId(null), 3000);
    return () => clearTimeout(timer);
  }, [savedId]);

  return (
    <div className="space-y-4">
      <form
        onSubmit={applyFilters}
        className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3.5"
      >
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            inputMode="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search order #, customer, email, city..."
            className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-slate-900"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
        >
          <option value="all">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          Filter
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Destination</th>
                <th className="px-4 py-3">Tracking # &amp; Public Visibility</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No orders match your filters.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const isBusy = busyId === order.id;
                  const draft = trackingDrafts[order.id] ?? "";
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{order.order_number}</div>
                        <div className="text-[11px] text-slate-500">
                          {formatShortDate(order.created_at)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{order.customer_name}</div>
                        <div className="text-[11px] text-slate-500">{order.customer_email}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {order.city}
                        <div className="text-[11px] text-slate-400">{order.customer_phone}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              inputMode="text"
                              value={draft}
                              disabled={locked || isBusy}
                              onChange={(e) =>
                                setTrackingDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: e.target.value,
                                }))
                              }
                              placeholder="e.g. TRK-MZ-1004"
                              className="w-32 rounded border border-slate-200 px-2 py-1 font-mono text-[11px] outline-none focus:border-slate-900 disabled:bg-slate-100"
                            />
                            <button
                              type="button"
                              disabled={locked || isBusy}
                              onClick={() =>
                                patchOrder(order.id, {
                                  tracking_number: draft.trim() || null,
                                })
                              }
                              className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                            >
                              Save
                            </button>
                            {savedId === order.id && (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={locked || isBusy || !order.tracking_number}
                            onClick={() =>
                              patchOrder(order.id, {
                                tracking_enabled: !order.tracking_enabled,
                              })
                            }
                            className={`inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                              order.tracking_enabled
                                ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                            } disabled:cursor-not-allowed disabled:opacity-50`}
                          >
                            <Truck className="h-2.5 w-2.5" />
                            {order.tracking_enabled
                              ? "Allowed on Storefront"
                              : "Hidden (Click to Allow)"}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={order.status}
                          disabled={locked || isBusy}
                          onChange={(e) =>
                            patchOrder(order.id, { status: e.target.value as OrderStatus })
                          }
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatCurrency(order.total_amount, currency)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {paginationFooter}
      </div>
    </div>
  );
}
