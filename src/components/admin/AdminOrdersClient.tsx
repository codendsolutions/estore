"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Check,
  Download,
  Eye,
  Mail,
  MessageCircle,
  Package,
  Phone,
  Printer,
  Search,
  SlidersHorizontal,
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
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "Shipped":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "Packed":
      return "border-violet-200 bg-violet-50 text-violet-700";
    case "Confirmed":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "Cancelled":
      return "border-rose-200 bg-rose-50 text-rose-700";
    default:
      return "border-slate-200 bg-slate-100 text-slate-700";
  }
}

function inferCountryFromOrder(order: Order): string {
  const anyOrder = order as Order & { country?: string };
  if (anyOrder.country) return anyOrder.country;
  const phone = String(order.customer_phone || "").replace(/\s+/g, "");
  if (phone.startsWith("+971") || phone.startsWith("971")) return "UAE";
  if (phone.startsWith("+966") || phone.startsWith("966")) return "Saudi Arabia";
  if (phone.startsWith("+44") || phone.startsWith("44")) return "United Kingdom";
  if (phone.startsWith("+1")) return "United States";
  return "Pakistan";
}

function inferStateFromOrder(order: Order): string {
  const anyOrder = order as Order & { state?: string };
  if (anyOrder.state) return anyOrder.state;
  const c = String(order.city || "").trim().toLowerCase();
  if (["lahore", "multan", "faisalabad", "rawalpindi", "gujranwala", "sialkot", "bahawalpur", "sargodha", "kasur", "sheikhupura"].some((x) => c.includes(x))) return "Punjab";
  if (["karachi", "hyderabad", "sukkur", "larkana"].some((x) => c.includes(x))) return "Sindh";
  if (c.includes("islamabad")) return "Islamabad";
  if (["peshawar", "abbottabad", "mardan", "swat"].some((x) => c.includes(x))) return "KPK";
  if (c.includes("quetta")) return "Balochistan";
  return order.city || "";
}

function escapeCsv(val: unknown): string {
  const s = String(val ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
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
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [stateFilter, setStateFilter] = useState<string>("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const searchTimerRef = useRef<number | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [inspectOrder, setInspectOrder] = useState<Order | null>(null);

  useEffect(() => {
    setOrders(initialData.items);
    setTrackingDrafts(
      Object.fromEntries(initialData.items.map((o) => [o.id, o.tracking_number || ""]))
    );
  }, [initialData.items]);

  useEffect(() => {
    setQ(initialQuery.q);
    setStatus(initialQuery.status);
  }, [initialQuery.q, initialQuery.status]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && !busyId) {
        router.refresh();
      }
    }, 90_000);
    return () => window.clearInterval(timer);
  }, [busyId, router]);

  const pathname = usePathname() || "/admin/orders";
  function navigateFilters(nextStatus: string, nextQ = q) {
    const params = new URLSearchParams();
    params.set("page", "1");
    params.set("limit", String(initialData.limit));
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextStatus !== "all") params.set("status", nextStatus);
    router.push(`${pathname}?${params.toString()}`);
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
    setQ(val);
    if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
    searchTimerRef.current = window.setTimeout(() => {
      navigateFilters(status, val);
    }, 350);
  }

  const availableCountries = useMemo(() => {
    const set = new Set<string>(["Pakistan"]);
    orders.forEach((o) => {
      const c = inferCountryFromOrder(o);
      if (c) set.add(c);
    });
    return Array.from(set);
  }, [orders]);

  const availableStates = useMemo(() => {
    const set = new Set<string>(["Punjab", "Sindh", "Islamabad", "KPK", "Balochistan"]);
    orders.forEach((o) => {
      const s = inferStateFromOrder(o);
      if (s) set.add(s);
    });
    return Array.from(set);
  }, [orders]);

  const visibleOrders = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return orders.filter((o) => {
      if (status !== "all" && o.status !== status) return false;
      if (countryFilter !== "all" && inferCountryFromOrder(o) !== countryFilter) return false;
      if (stateFilter !== "all" && inferStateFromOrder(o) !== stateFilter) return false;
      if (!needle) return true;
      return (
        o.order_number.toLowerCase().includes(needle) ||
        o.customer_name.toLowerCase().includes(needle) ||
        o.customer_email.toLowerCase().includes(needle) ||
        (o.customer_phone || "").toLowerCase().includes(needle) ||
        (o.city || "").toLowerCase().includes(needle) ||
        (o.tracking_number || "").toLowerCase().includes(needle)
      );
    });
  }, [orders, q, status, countryFilter, stateFilter]);

  const activeFilterCount =
    (status !== "all" ? 1 : 0) + (countryFilter !== "all" ? 1 : 0) + (stateFilter !== "all" ? 1 : 0);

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

  function handleExportCsv() {
    const headers = [
      "Order Number",
      "Date",
      "Customer",
      "Email",
      "Phone",
      "City",
      "Address",
      "Courier",
      "Tracking Number",
      "Payment Method",
      "Status",
      "Total",
    ];
    const lines = [
      headers.join(","),
      ...orders.map((o) =>
        [
          o.order_number,
          o.created_at,
          o.customer_name,
          o.customer_email,
          o.customer_phone,
          o.city,
          o.shipping_address,
          o.courier_company || "Standard",
          o.tracking_number || "",
          o.payment_method,
          o.status,
          o.total_amount,
        ]
          .map(escapeCsv)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-${status}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-3.5">
      {/* Page Title Left + Segmented Status Tabs Right */}
      <div className="no-print overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-2.5 border-b border-slate-200 bg-slate-50/70 px-3 py-2.5 sm:px-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="shrink-0">
            <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Orders
            </h1>
          </div>
          <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-100/80 p-1">
            {["all", ...STATUSES].map((st) => {
              const active = status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatus(st);
                    navigateFilters(st, q);
                  }}
                  className={`shrink-0 cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? "bg-blue-600 text-white shadow-2xs"
                      : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                  }`}
                >
                  {st === "all" ? "All Orders" : st}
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
                inputMode="search"
                value={q}
                onChange={(e) => handleInstantSearchChange(e.target.value)}
                placeholder="Search order #, customer, email, phone, city..."
                className="h-9 w-full rounded-md border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="relative" ref={filterRef}>
              <button
                type="button"
                onClick={() => setFilterOpen((prev) => !prev)}
                title="Filter by Status, Country, State"
                aria-label="Filter orders"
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
                    <span className="text-xs font-bold text-slate-900">Filter Orders</span>
                    <button
                      type="button"
                      onClick={() => {
                        setStatus("all");
                        setCountryFilter("all");
                        setStateFilter("all");
                        navigateFilters("all", q);
                      }}
                      className="text-[11px] font-medium text-blue-600 hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">Status</label>
                    <select
                      value={status}
                      onChange={(e) => {
                        setStatus(e.target.value);
                        navigateFilters(e.target.value, q);
                      }}
                      className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800 outline-none focus:border-blue-500"
                    >
                      <option value="all">All Statuses</option>
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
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

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={visibleOrders.length === 0}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-yellow-400 bg-yellow-400 px-3 text-xs font-semibold text-slate-950 shadow-xs transition-colors hover:bg-yellow-500 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>

        {error && (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-2.5">Order</th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Destination</th>
                <th className="px-4 py-2.5">Tracking # &amp; Visibility</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Total</th>
                <th className="px-4 py-2.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No orders match your filters.
                  </td>
                </tr>
              ) : (
                visibleOrders.map((order) => {
                  const isBusy = busyId === order.id;
                  const draft = trackingDrafts[order.id] ?? "";
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <div className="font-mono font-semibold text-slate-900">
                          {order.order_number}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {formatShortDate(order.created_at)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{order.customer_name}</div>
                        <div className="text-[11px] text-slate-500">{order.customer_email}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <div>{order.city || "—"}</div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          {order.customer_phone}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex h-7 items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 font-mono text-[11px] font-semibold text-slate-900">
                              {order.tracking_number || draft || "Auto-assigned"}
                            </span>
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
                            className={`inline-flex w-fit cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                              order.tracking_enabled
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                : "border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"
                            } disabled:cursor-not-allowed disabled:opacity-50`}
                          >
                            <Truck className="h-2.5 w-2.5" />
                            {order.tracking_enabled
                              ? "Visible on Storefront"
                              : "Hidden (Click to Show)"}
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
                          className={`h-7 cursor-pointer rounded-md border px-2 text-xs font-medium outline-none disabled:opacity-60 ${getStatusSelectClass(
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
                      <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(order.total_amount, currency)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setInspectOrder(order)}
                          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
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

      {/* DMS Order Details & Printable Packing Slip / Invoice Modal */}
      {inspectOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-[1px] print:static print:bg-white print:p-0"
          onClick={() => setInspectOrder(null)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl print:max-h-none print:border-none print:shadow-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Invoice / Packing Slip — {inspectOrder.order_number}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Placed {formatShortDate(inspectOrder.created_at)} · Payment:{" "}
                  <span className="font-semibold uppercase">{inspectOrder.payment_method}</span> ·
                  Status: <span className="font-semibold">{inspectOrder.status}</span>
                </p>
              </div>
              <div className="no-print flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-slate-950 bg-slate-950 px-2.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setInspectOrder(null)}
                  className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Customer Details
                  </p>
                  <p className="text-sm font-bold text-slate-900">{inspectOrder.customer_name}</p>
                  <p className="text-slate-600">{inspectOrder.customer_email}</p>
                  <p className="text-slate-600 tabular-nums">{inspectOrder.customer_phone}</p>
                  <div className="no-print flex flex-wrap gap-1.5 pt-2">
                    {buildWhatsAppHref(inspectOrder) && (
                      <a
                        href={buildWhatsAppHref(inspectOrder)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-3 w-3" />
                        WhatsApp
                      </a>
                    )}
                    {inspectOrder.customer_phone && (
                      <a
                        href={`tel:${inspectOrder.customer_phone.replace(/\s+/g, "")}`}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Phone className="h-3 w-3" />
                        Call
                      </a>
                    )}
                    <a
                      href={`mailto:${inspectOrder.customer_email}`}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Mail className="h-3 w-3" />
                      Email
                    </a>
                  </div>
                </div>

                <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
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
                  {inspectOrder.tracking_number && (
                    <p className="font-mono text-[11px] text-slate-700">
                      Tracking: <strong>{inspectOrder.tracking_number}</strong>
                    </p>
                  )}
                  {inspectOrder.notes && (
                    <p className="rounded-md border border-slate-200 bg-white p-2 text-[11px] text-slate-600">
                      Note: {inspectOrder.notes}
                    </p>
                  )}
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-200">
                <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50/90 px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  <Package className="h-3.5 w-3.5 text-slate-500" />
                  Order Line Items ({inspectOrder.items?.length || 0})
                </div>
                <div className="divide-y divide-slate-100">
                  {(inspectOrder.items ?? []).length === 0 ? (
                    <p className="p-4 text-center text-slate-500">No line items recorded.</p>
                  ) : (
                    inspectOrder.items!.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {item.image_url && (
                            <img
                              src={item.image_url}
                              alt={item.product_title}
                              className="h-9 w-9 rounded-md border border-slate-200 object-cover"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">
                              {item.product_title}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {item.variant_name ? `${item.variant_name} · ` : ""}
                              SKU: {item.sku} · Qty {item.quantity} ×{" "}
                              {formatCurrency(item.unit_price, currency)}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(item.line_total, currency)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 tabular-nums">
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
