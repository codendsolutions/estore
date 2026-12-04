import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  DollarSign,
  ExternalLink,
  Package,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Truck,
  UserCheck,
  UserPlus,
  Wallet,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  getPaginatedOrders,
  getPaginatedProducts,
  getTenantRoiAnalytics,
  listTenantCustomers,
} from "@/lib/data-service";
import { hasAdminPermission, ROLE_LABELS } from "@/lib/rbac";
import { requireAdminPageAccess } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import type { OrderStatus } from "@/types/store";

export const dynamic = "force-dynamic";

function orderStatusBadge(status: OrderStatus) {
  switch (status) {
    case "Delivered":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Shipped":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "Packed":
      return "bg-violet-50 text-violet-700 border-violet-200";
    case "Confirmed":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "Cancelled":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export default async function AdminOverviewPage() {
  const { tenant, session, isCustomDomain } = await requireAdminPageAccess("overview");
  const canViewAnalytics = hasAdminPermission(session, "analytics");
  const canViewOrders = hasAdminPermission(session, "orders");
  const canViewProducts = hasAdminPermission(session, "products");
  const canViewCustomers = hasAdminPermission(session, "customers");

  const lock = getTenantLockState(tenant);
  const [{ summary }, ordersPage, productsPage, lowStockPage, customersRes] = await Promise.all([
    getTenantRoiAnalytics(tenant.id),
    getPaginatedOrders({ tenantId: tenant.id, page: 1, limit: 8 }),
    getPaginatedProducts({ tenantId: tenant.id, page: 1, limit: 5 }),
    getPaginatedProducts({ tenantId: tenant.id, page: 1, limit: 5, statusFilter: "low_stock" }),
    listTenantCustomers({ tenantId: tenant.id, page: 1, limit: 5, source: "all" }),
  ]);

  const grossMarginPct =
    summary.totalRevenue > 0 ? (summary.netProfit / summary.totalRevenue) * 100 : 0;
  const avgOrderValue =
    summary.orderCount > 0 ? Math.round(summary.totalRevenue / summary.orderCount) : 0;

  const recentVelocity = (summary.dailySeries ?? []).slice(-6);
  const maxVelocityVal = Math.max(1, ...recentVelocity.map((d) => d.revenue));

  const statusBuckets = [
    {
      label: "Pending Review",
      orders: ordersPage.items.filter((o) => o.status === "Pending"),
    },
    {
      label: "Confirmed & Packed",
      orders: ordersPage.items.filter((o) => o.status === "Confirmed" || o.status === "Packed"),
    },
    {
      label: "Shipped & Delivered",
      orders: ordersPage.items.filter((o) => o.status === "Shipped" || o.status === "Delivered"),
    },
  ];

  const cards = [
    ...(canViewAnalytics
      ? [
          {
            label: "Gross Store Sales",
            value: formatCurrency(summary.totalRevenue, tenant.currency),
            sub: `${summary.orderCount} active orders`,
            badge: `AOV ${formatCurrency(avgOrderValue, tenant.currency)}`,
            badgeStyle: "bg-blue-50 text-blue-700 border-blue-200",
            icon: TrendingUp,
            iconBg: "bg-blue-50 text-blue-600",
          },
          {
            label: "Net Profit (Rev - COGS)",
            value: formatCurrency(summary.netProfit, tenant.currency),
            sub: `COGS ${formatCurrency(summary.totalCogs, tenant.currency)}`,
            badge: `GM ${grossMarginPct.toFixed(1)}%`,
            badgeStyle:
              summary.netProfit >= 0
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-rose-50 text-rose-700 border-rose-200",
            icon: Wallet,
            iconBg: "bg-emerald-50 text-emerald-600",
          },
          {
            label: "Ad Spend & Net ROI",
            value: `${summary.roiPercent.toFixed(1)}%`,
            sub: `Spend ${formatCurrency(summary.totalAdSpend, tenant.currency)}`,
            badge: summary.roiPercent >= 0 ? "Positive ROI" : "Negative ROI",
            badgeStyle:
              summary.roiPercent >= 0
                ? "bg-violet-50 text-violet-700 border-violet-200"
                : "bg-rose-50 text-rose-700 border-rose-200",
            icon: BarChart3,
            iconBg: "bg-violet-50 text-violet-600",
          },
        ]
      : [
          {
            label: "Active Orders",
            value: String(summary.orderCount),
            sub: "Storefront order queue",
            badge: "Live Queue",
            badgeStyle: "bg-blue-50 text-blue-700 border-blue-200",
            icon: ShoppingCart,
            iconBg: "bg-blue-50 text-blue-600",
          },
        ]),
    ...(canViewCustomers
      ? [
          {
            label: "Signups & Customers",
            value: String(customersRes.stats.totalCustomers),
            sub: `${customersRes.stats.signupOnlyCount} leads · ${customersRes.stats.checkoutCount} ordered`,
            badge: `${customersRes.stats.signupOnlyCount} Leads`,
            badgeStyle: "bg-amber-50 text-amber-700 border-amber-200",
            icon: UserCheck,
            iconBg: "bg-amber-50 text-amber-600",
          },
        ]
      : canViewProducts
        ? [
            {
              label: "Catalog Inventory",
              value: String(productsPage.total),
              sub: `${lowStockPage.total} low stock SKUs`,
              badge: lowStockPage.total > 0 ? "Action Needed" : "Healthy",
              badgeStyle:
                lowStockPage.total > 0
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200",
              icon: Package,
              iconBg: "bg-amber-50 text-amber-600",
            },
          ]
        : []),
  ];

  const storeHref = isCustomDomain ? "/" : `/store/${tenant.slug}`;

  return (
    <AdminShell
      tenant={tenant}
      email={session.email}
      fullName={session.fullName}
      role={session.role}
      permissions={session.permissions}
      lockedMessage={lock.locked ? lock.message : null}
      isCustomDomain={isCustomDomain}
    >
      <div className="space-y-3.5">
        {/* DMS Compact Welcome & Quick Actions Strip */}
        <div className="flex flex-col gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">
              Welcome back, {session.fullName || session.email}
            </p>
            <p className="truncate text-[11px] text-slate-500">
              {tenant.name} • {ROLE_LABELS[session.role]} workspace • {productsPage.total} products
              {lowStockPage.total > 0 ? ` • ${lowStockPage.total} low stock` : ""}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {canViewOrders && (
              <Link
                href="/admin/orders"
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-blue-600 bg-blue-600 px-2.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Orders ({ordersPage.total})
              </Link>
            )}
            {canViewProducts && (
              <Link
                href="/admin/products"
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
              >
                <Package className="h-3.5 w-3.5" />
                Products
              </Link>
            )}
            {canViewCustomers && (
              <Link
                href="/admin/customers"
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Signups
              </Link>
            )}
            <Link
              href={storeHref}
              target="_blank"
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Storefront
            </Link>
          </div>
        </div>

        {/* 4 DMS KPI Cards */}
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className="rounded-lg border border-slate-200/90 bg-white p-3.5 text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">{c.label}</span>
                  <span className={`rounded-md p-1.5 ${c.iconBg}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {c.value}
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="truncate">{c.sub}</span>
                  <span
                    className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${c.badgeStyle}`}
                  >
                    {c.badge}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* DMS Balanced 12-Col Analytics & Operational Watchlist Grid */}
        <div className="grid items-stretch gap-3.5 lg:grid-cols-12">
          {/* Left 7 Cols: Sales Velocity + Recent Orders Table */}
          <div className="flex flex-col gap-3.5 lg:col-span-7">
            {canViewAnalytics && (
              <div className="rounded-lg border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="flex items-center justify-between border-b border-slate-100 p-4 pb-2.5">
                  <div>
                    <h2 className="text-sm font-semibold tracking-tight text-slate-900">
                      Store Sales vs. Net Profit Velocity
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Recent daily revenue and profit momentum across orders
                    </p>
                  </div>
                  <Link
                    href="/admin/analytics"
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                  >
                    Full ROI
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="space-y-2.5 p-4 pt-3">
                  {recentVelocity.length === 0 ? (
                    <div className="rounded-md border border-dashed border-slate-200 bg-slate-50/70 py-6 text-center text-xs text-slate-500">
                      Daily revenue velocity bars will appear as orders arrive.
                    </div>
                  ) : (
                    recentVelocity.map((b) => {
                      const revWidth = Math.max(4, Math.round((b.revenue / maxVelocityVal) * 100));
                      const profitWidth = Math.max(
                        2,
                        Math.round((Math.max(0, b.netProfit) / maxVelocityVal) * 100)
                      );
                      return (
                        <div key={b.date} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-700">
                              {formatShortDate(b.date)}
                            </span>
                            <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                              Sales {formatCurrency(b.revenue, tenant.currency)} • Profit{" "}
                              {formatCurrency(b.netProfit, tenant.currency)}
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-blue-600 transition-all"
                                style={{ width: `${revWidth}%` }}
                              />
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-emerald-500 transition-all"
                                style={{ width: `${profitWidth}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Recent Storefront Orders Table */}
            <div className="overflow-hidden rounded-lg border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-blue-600" />
                  <h2 className="text-sm font-semibold tracking-tight text-slate-900">
                    Recent Storefront Orders
                  </h2>
                </div>
                {canViewOrders && (
                  <Link
                    href="/admin/orders"
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    View all →
                  </Link>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-2.5">Order #</th>
                      <th className="px-4 py-2.5">Customer</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ordersPage.items.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                          No orders yet. Orders placed from your storefront will appear here.
                        </td>
                      </tr>
                    ) : (
                      ordersPage.items.map((o) => (
                        <tr key={o.id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">
                            {o.order_number}
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="font-medium text-slate-800">{o.customer_name}</div>
                            <div className="text-[11px] text-slate-400">
                              {o.city || "—"} · {o.payment_method.toUpperCase()}
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${orderStatusBadge(
                                o.status
                              )}`}
                            >
                              {o.status}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-slate-500 tabular-nums">
                            {formatShortDate(o.created_at)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                            {formatCurrency(o.total_amount, tenant.currency)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Fulfillment Breakdown + Low Stock + Recent Signups */}
          <div className="flex flex-col gap-3.5 lg:col-span-5">
            {canViewOrders && (
              <div className="rounded-lg border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="p-3.5 pb-2">
                  <h2 className="text-sm font-semibold tracking-tight text-slate-900">
                    Fulfillment Queue Snapshot
                  </h2>
                </div>
                <div className="grid gap-2 p-3.5 pt-0">
                  {statusBuckets.map((bucket) => {
                    const bucketTotal = bucket.orders.reduce((s, o) => s + o.total_amount, 0);
                    return (
                      <div
                        key={bucket.label}
                        className="flex items-center justify-between rounded-md border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <Truck className="h-3.5 w-3.5 text-slate-400" />
                          <span className="font-semibold text-slate-800">{bucket.label}</span>
                          <span className="text-[11px] text-slate-400">
                            ({bucket.orders.length})
                          </span>
                        </div>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(bucketTotal, tenant.currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {canViewProducts && (
              <div className="rounded-lg border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="flex items-center justify-between p-3.5 pb-2">
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <h2 className="text-sm font-semibold tracking-tight text-slate-900">
                      Priority Low Stock Alerts
                    </h2>
                  </div>
                  <Link
                    href="/admin/products"
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    View all →
                  </Link>
                </div>
                <div className="space-y-1.5 p-3.5 pt-0">
                  {lowStockPage.items.length === 0 ? (
                    <p className="rounded-md border border-slate-100 bg-slate-50/60 py-4 text-center text-xs text-slate-500">
                      All products are well stocked!
                    </p>
                  ) : (
                    lowStockPage.items.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-md border border-slate-100 px-2.5 py-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{p.title}</p>
                          <p className="font-mono text-[11px] text-slate-500">SKU: {p.sku}</p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                            p.stock <= 0
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-amber-200 bg-amber-50 text-amber-700"
                          }`}
                        >
                          {p.stock <= 0 ? "Out of stock" : `${p.stock} left`}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {canViewCustomers && (
              <div className="flex-1 rounded-lg border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="flex items-center justify-between p-3.5 pb-2">
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="h-4 w-4 text-blue-600" />
                    <h2 className="text-sm font-semibold tracking-tight text-slate-900">
                      Recent Store Signups
                    </h2>
                  </div>
                  <Link
                    href="/admin/customers"
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    Manage →
                  </Link>
                </div>
                <div className="space-y-1.5 p-3.5 pt-0">
                  {customersRes.items.length === 0 ? (
                    <p className="rounded-md border border-slate-100 bg-slate-50/60 py-4 text-center text-xs text-slate-500">
                      No signups yet.
                    </p>
                  ) : (
                    customersRes.items.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 rounded-md border border-slate-100 px-2.5 py-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{c.full_name}</p>
                          <p className="truncate text-[11px] text-slate-500">{c.email}</p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                            c.orders_count > 0
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-blue-200 bg-blue-50 text-blue-700"
                          }`}
                        >
                          {c.orders_count > 0 ? `${c.orders_count} ord` : "Lead"}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
