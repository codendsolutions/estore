import Link from "next/link";
import { BarChart3, DollarSign, Package, ShoppingCart, TrendingUp } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  getPaginatedOrders,
  getPaginatedProducts,
  getTenantRoiAnalytics,
} from "@/lib/data-service";
import { hasAdminPermission, ROLE_LABELS } from "@/lib/rbac";
import { requireAdminPageAccess } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";
import { formatCurrency, formatShortDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const { tenant, session, isCustomDomain } = await requireAdminPageAccess("overview");
  const canViewAnalytics = hasAdminPermission(session, "analytics");
  const canViewOrders = hasAdminPermission(session, "orders");
  const canViewProducts = hasAdminPermission(session, "products");

  const lock = getTenantLockState(tenant);
  const [{ summary }, ordersPage, productsPage] = await Promise.all([
    getTenantRoiAnalytics(tenant.id),
    getPaginatedOrders({ tenantId: tenant.id, page: 1, limit: 5 }),
    getPaginatedProducts({ tenantId: tenant.id, page: 1, limit: 5 }),
  ]);

  const cards = [
    ...(canViewAnalytics
      ? [
          {
            label: "Total Revenue",
            value: formatCurrency(summary.totalRevenue, tenant.currency),
            sub: `${summary.orderCount} active orders`,
            icon: DollarSign,
          },
          {
            label: "Net Profit (Rev - COGS)",
            value: formatCurrency(summary.netProfit, tenant.currency),
            sub: `COGS ${formatCurrency(summary.totalCogs, tenant.currency)}`,
            icon: TrendingUp,
          },
          {
            label: "Ad Spend & ROI",
            value: `${summary.roiPercent.toFixed(1)}%`,
            sub: `Spend ${formatCurrency(summary.totalAdSpend, tenant.currency)}`,
            icon: BarChart3,
          },
        ]
      : [
          {
            label: "Active Orders",
            value: String(summary.orderCount),
            sub: "Tenant order queue",
            icon: ShoppingCart,
          },
        ]),
    ...(canViewProducts
      ? [
          {
            label: "Catalog Size",
            value: String(productsPage.total),
            sub: "Tenant-isolated products",
            icon: Package,
          },
        ]
      : []),
  ];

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
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {tenant.name} — {ROLE_LABELS[session.role]} Workspace
            </h1>
            <p className="text-xs text-slate-500">
              Plan: {tenant.subscription_plan} · Custom Domain:{" "}
              <code>{tenant.custom_domain || "Not mapped"}</code>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canViewProducts && (
              <Link
                href="/admin/products"
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Manage Products
              </Link>
            )}
            {canViewOrders && (
              <Link
                href="/admin/orders"
                className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                View Orders
              </Link>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>{c.label}</span>
                  <Icon className="h-4 w-4 text-slate-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-slate-900">{c.value}</div>
                <div className="mt-1 text-[11px] text-slate-500">{c.sub}</div>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900">Recent Orders</h2>
            </div>
            <Link href="/admin/orders" className="text-xs font-medium text-blue-600 hover:underline">
              All Orders ({ordersPage.total}) →
            </Link>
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
                {ordersPage.items.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{o.order_number}</td>
                    <td className="px-4 py-2.5 text-slate-700">{o.customer_name}</td>
                    <td className="px-4 py-2.5">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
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
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
