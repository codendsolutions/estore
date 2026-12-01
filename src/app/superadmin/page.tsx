import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, Building2, DollarSign, Globe, ShieldCheck } from "lucide-react";
import { getSuperadminSession } from "@/lib/auth";
import { getPaginatedTenants, getSuperadminMetrics } from "@/lib/data-service";
import { SuperadminShell } from "@/components/superadmin/SuperadminShell";
import { TenantsTableClient } from "@/components/superadmin/TenantsTableClient";

export const dynamic = "force-dynamic";

export default async function SuperadminOverviewPage() {
  const session = await getSuperadminSession();
  if (!session) {
    redirect("/superadmin/login");
  }

  const [metrics, recentTenants] = await Promise.all([
    getSuperadminMetrics(),
    getPaginatedTenants({ page: 1, limit: 10 }),
  ]);

  const statCards = [
    {
      label: "Total SaaS MRR",
      value: `$${metrics.totalMrr.toLocaleString("en-US")}/mo`,
      sub: `${metrics.activeTenants} paying active stores`,
      icon: DollarSign,
      accent: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Active Brand Stores",
      value: String(metrics.activeTenants),
      sub: `of ${metrics.totalTenants} total tenants`,
      icon: Building2,
      accent: "text-blue-600 bg-blue-50",
    },
    {
      label: "Custom Domains",
      value: String(metrics.customDomainsConnected),
      sub: "Mapped via Vercel Domains API",
      icon: Globe,
      accent: "text-indigo-600 bg-indigo-50",
    },
    {
      label: "Expired / Suspended",
      value: String(metrics.expiredTenants + metrics.suspendedTenants),
      sub: `${metrics.expiredTenants} expired · ${metrics.suspendedTenants} suspended`,
      icon: AlertTriangle,
      accent: "text-amber-600 bg-amber-50",
    },
  ];

  return (
    <SuperadminShell email={session.email}>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Platform Control &amp; SaaS MRR
            </h1>
            <p className="text-xs text-slate-500">
              Onboard brand stores, manage subscriptions, and provision automated Vercel custom domains.
            </p>
          </div>
          <Link
            href="/superadmin/tenants"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Full Paginated Directory ({metrics.totalTenants})
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">{card.label}</span>
                  <span className={`rounded-lg p-1.5 ${card.accent}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">{card.sub}</div>
              </div>
            );
          })}
        </div>

        <TenantsTableClient
          initialData={recentTenants}
          basePath="/superadmin/tenants"
          initialQuery={{ q: "", status: "all", plan: "all" }}
        />
      </div>
    </SuperadminShell>
  );
}
