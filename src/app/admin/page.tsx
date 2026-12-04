import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  DollarSign,
  ExternalLink,
  Package,
  ShoppingCart,
  TrendingUp,
  UserCheck,
  UserPlus,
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
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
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

  const cards = [
    ...(canViewAnalytics
      ? [
          {
            label: "Total Revenue",
            value: formatCurrency(summary.totalRevenue, tenant.currency),
            sub: `${summary.orderCount} active orders`,
            icon: DollarSign,
            accent: "bg-emerald-50 text-emerald-700",
          },
          {
            label: "Net Profit (Rev - COGS)",
            value: formatCurrency(summary.netProfit, tenant.currency),
            sub: `COGS ${formatCurrency(summary.totalCogs, tenant.currency)}`,
            icon: TrendingUp,
            accent: "bg-blue-50 text-blue-700",
          },
          {
            label: "Ad Spend & ROI",
            value: `${summary.roiPercent.toFixed(1)}%`,
            sub: `Spend ${formatCurrency(summary.totalAdSpend, tenant.currency)}`,
            icon: BarChart3,
            accent: "bg-violet-50 text-violet-700",
          },
        ]
      : [
          {
            label: "Active Orders",
            value: String(summary.orderCount),
            sub: "Tenant order queue",
            icon: ShoppingCart,
            accent: "bg-blue-50 text-blue-700",
          },
        ]),
    ...(canViewCustomers
      ? [
          {
            label: "Signups & Customers",
            value: String(customersRes.stats.totalCustomers),
            sub: `${customersRes.stats.signupOnlyCount} signup leads · ${customersRes.stats.checkoutCount} ordered`,
            icon: UserCheck,
            accent: "bg-amber-50 text-amber-700",
          },
        ]
      : canViewProducts
        ? [
            {
              label: "Catalog Size",
              value: String(productsPage.total),
              sub: "Tenant-isolated products",
              icon: Package,
              accent: "bg-amber-50 text-amber-700",
            },
          ]
        : []),
  ];

  const primaryColor = tenant.theme_color || "#1d4332";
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
      <div className="space-y-6">
        {/* Hero Header Card */}
        <div
          className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                {tenant.name} — {ROLE_LABELS[session.role]} Workspace
              </h1>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                {tenant.subscription_plan}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Domain:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">
                {tenant.custom_domain || `/store/${tenant.slug}`}
              </code>{" "}
              · Catalog: <strong>{productsPage.total}</strong> products · Low stock:{" "}
              <strong className={lowStockPage.total > 0 ? "text-amber-700" : "text-slate-700"}>
                {lowStockPage.total}
              </strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={storeHref}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open Storefront
            </Link>
            {canViewCustomers && (
              <Link
                href="/admin/customers"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Signups ({customersRes.stats.totalCustomers})
              </Link>
            )}
            {canViewProducts && (
              <Link
                href="/admin/products"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Package className="h-3.5 w-3.5" />
                Products
              </Link>
            )}
            {canViewOrders && (
              <Link
                href="/admin/orders"
                style={{ backgroundColor: primaryColor }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-90"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                View Orders
              </Link>
            )}
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">{c.label}</span>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${c.accent}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
                  {c.value}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">{c.sub}</div>
              </div>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Recent Orders */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-900">Recent Orders</h2>
              </div>
              {canViewOrders && (
                <Link
                  href="/admin/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-950"
                >
                  All Orders ({ordersPage.total})
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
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
                        No orders yet. Orders placed from the storefront will appear here.
                      </td>
                    </tr>
                  ) : (
                    ordersPage.items.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-semibold text-slate-900">
                          {o.order_number}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-800">{o.customer_name}</div>
                          <div className="text-[11px] text-slate-400">{o.city}</div>
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${orderStatusBadge(
                              o.status
                            )}`}
                          >
                            {o.status}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-500">
                          {formatShortDate(o.created_at)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                          {formatCurrency(o.total_amount, tenant.currency)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column: Latest Signups + Low Stock */}
          <div className="space-y-5">
            {canViewCustomers && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-slate-500" />
                    <h2 className="text-sm font-semibold text-slate-900">Recent Signups</h2>
                  </div>
                  <Link
                    href="/admin/customers"
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    Manage →
                  </Link>
                </div>
                <div className="mt-3 space-y-2.5">
                  {customersRes.items.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">No signups yet.</p>
                  ) : (
                    customersRes.items.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-800">{c.full_name}</p>
                          <p className="truncate text-[11px] text-slate-500">{c.email}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            c.orders_count > 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {c.orders_count > 0 ? `${c.orders_count} ord` : "Signup"}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {canViewProducts && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    <h2 className="text-sm font-semibold text-slate-900">Low Stock Alerts</h2>
                  </div>
                  <Link
                    href="/admin/products?status=low_stock"
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    View all →
                  </Link>
                </div>
                <div className="mt-3 space-y-2.5">
                  {lowStockPage.items.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">
                      All products are well stocked!
                    </p>
                  ) : (
                    lowStockPage.items.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-amber-100 bg-amber-50/50 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-800">{p.title}</p>
                          <p className="truncate text-[11px] text-slate-500">SKU: {p.sku}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          {p.stock} left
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
