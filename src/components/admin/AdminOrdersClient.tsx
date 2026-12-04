"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Eye,
  Mail,
  MessageCircle,
  Package,
  Phone,
  Search,
  Truck,
  X,
} from "lucide-react";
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

function getStatusSelectClass(status: OrderStatus): string {
  switch (status) {
    case "Delivered":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "Shipped":
      return "border-blue-200 bg-blue-50 text-blue-800";
    case "Packed":
      return "border-indigo-200 bg-indigo-50 text-indigo-800";
    case "Confirmed":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "Cancelled":
      return "border-rose-200 bg-rose-50 text-rose-700";
    default:
      return "border-slate-200 bg-slate-50 text-slate-700";
  }
}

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
  const [inspectOrder, setInspectOrder] = useState<Order | null>(null);

  function navigateFilters(nextStatus: string, nextQ = q) {
    const params = new URLSearchParams();
    params.set("page", "1");
    params.set("limit", String(initialData.limit));
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextStatus !== "all") params.set("status", nextStatus);
    router.push(`/admin/orders?${params.toString()}`);
  }

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    navigateFilters(status, q);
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
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...json.order! } : o)));
      if (inspectOrder?.id === orderId) {
        setInspectOrder((prev) => (prev ? { ...prev, ...json.order! } : null));
      }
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

  function buildWhatsAppHref(order: Order): string | null {
    const digits = (order.customer_phone || "").replace(/[^0-9]/g, "");
    if (digits.length < 7) return null;
    const msg = `Assalam-o-Alaikum ${order.customer_name}, update regarding your order ${order.order_number} (Status: ${order.status}${
      order.tracking_number ? `, Tracking: ${order.tracking_number}` : ""
    }).`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
  }

  return (
    <div className="space-y-4">
      {/* Status Tabs + Search Bar */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {["all", ...STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatus(st);
                navigateFilters(st, q);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                status === st
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {st === "all" ? "All Orders" : st}
            </button>
          ))}
        </div>

        <form onSubmit={applyFilters} className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="search"
              inputMode="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search order #, customer name, email, phone, city..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-8 pr-3 text-xs outline-none focus:border-slate-900"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Search
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Destination</th>
                <th className="px-4 py-3">Tracking # &amp; Visibility</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No orders match your filters.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const isBusy = busyId === order.id;
                  const draft = trackingDrafts[order.id] ?? "";
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/70">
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
                        <div>{order.city || "—"}</div>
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
                              className="w-32 rounded-lg border border-slate-200 px-2 py-1 font-mono text-[11px] outline-none focus:border-slate-900 disabled:bg-slate-100"
                            />
                            <button
                              type="button"
                              disabled={locked || isBusy}
                              onClick={() =>
                                patchOrder(order.id, {
                                  tracking_number: draft.trim() || null,
                                })
                              }
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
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
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold outline-none disabled:opacity-60 ${getStatusSelectClass(
                            order.status
                          )}`}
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
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setInspectOrder(order)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3 w-3" />
                          View
                        </button>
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

      {/* Order Details Modal */}
      {inspectOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
          onClick={() => setInspectOrder(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Order {inspectOrder.order_number}
                </h2>
                <p className="text-xs text-slate-500">
                  Placed {formatShortDate(inspectOrder.created_at)} · Payment:{" "}
                  <span className="font-semibold uppercase">{inspectOrder.payment_method}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectOrder(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
              {/* Customer & Shipping */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Customer
                  </p>
                  <p className="text-sm font-bold text-slate-900">{inspectOrder.customer_name}</p>
                  <p className="text-slate-600">{inspectOrder.customer_email}</p>
                  <p className="text-slate-600">{inspectOrder.customer_phone}</p>
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {buildWhatsAppHref(inspectOrder) && (
                      <a
                        href={buildWhatsAppHref(inspectOrder)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-3 w-3" />
                        WhatsApp
                      </a>
                    )}
                    {inspectOrder.customer_phone && (
                      <a
                        href={`tel:${inspectOrder.customer_phone.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Phone className="h-3 w-3" />
                        Call
                      </a>
                    )}
                    <a
                      href={`mailto:${inspectOrder.customer_email}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Mail className="h-3 w-3" />
                      Email
                    </a>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Shipping &amp; Courier
                  </p>
                  <p className="font-semibold text-slate-900">{inspectOrder.city}</p>
                  <p className="text-slate-600">{inspectOrder.shipping_address}</p>
                  {inspectOrder.postal_code && (
                    <p className="text-slate-500">Postal Code: {inspectOrder.postal_code}</p>
                  )}
                  <p className="text-slate-600">
                    Courier: <strong>{inspectOrder.courier_company || "Standard"}</strong>
                  </p>
                  {inspectOrder.notes && (
                    <p className="rounded-lg bg-white p-2 text-[11px] text-slate-600 border border-slate-200">
                      Note: {inspectOrder.notes}
                    </p>
                  )}
                </div>
              </div>

              {/* Order Items */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2.5 font-semibold text-slate-700">
                  <Package className="h-3.5 w-3.5 text-slate-500" />
                  Items ({inspectOrder.items?.length || 0})
                </div>
                <div className="divide-y divide-slate-100">
                  {(inspectOrder.items ?? []).length === 0 ? (
                    <p className="p-4 text-center text-slate-500">No line items recorded.</p>
                  ) : (
                    inspectOrder.items!.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                        <div className="flex min-w-0 items-center gap-3">
                          {item.image_url && (
                            <img
                              src={item.image_url}
                              alt={item.product_title}
                              className="h-10 w-10 rounded-lg border border-slate-200 object-cover"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">
                              {item.product_title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {item.variant_name ? `${item.variant_name} · ` : ""}
                              SKU: {item.sku} · Qty {item.quantity} ×{" "}
                              {formatCurrency(item.unit_price, currency)}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-semibold text-slate-900">
                          {formatCurrency(item.line_total, currency)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Totals Summary */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatCurrency(inspectOrder.subtotal, currency)}</span>
                </div>
                {Number(inspectOrder.discount_amount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Promo Discount ({inspectOrder.promo_code})</span>
                    <span>-{formatCurrency(Number(inspectOrder.discount_amount), currency)}</span>
                  </div>
                )}
                {Number(inspectOrder.rewards_discount || 0) > 0 && (
                  <div className="flex justify-between text-amber-700">
                    <span>Rewards Discount ({inspectOrder.rewards_points_redeemed} pts)</span>
                    <span>-{formatCurrency(Number(inspectOrder.rewards_discount), currency)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Shipping Fee</span>
                  <span>{formatCurrency(inspectOrder.shipping_fee, currency)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                  <span>Grand Total</span>
                  <span>{formatCurrency(inspectOrder.total_amount, currency)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
