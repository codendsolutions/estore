import { redirect } from "next/navigation";
import { AdminAnalyticsClient } from "@/components/admin/AdminAnalyticsClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getTenantRoiAnalytics } from "@/lib/data-service";
import { getActiveAdminContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const { tenant, session, isCustomDomain } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    redirect("/admin/login");
  }

  const { summary, expenses } = await getTenantRoiAnalytics(tenant.id);
  const lock = getTenantLockState(tenant);

  return (
    <AdminShell
      tenant={tenant}
      email={session.email}
      lockedMessage={lock.locked ? lock.message : null}
      isCustomDomain={isCustomDomain}
    >
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            ROI &amp; Marketing Expenses
          </h1>
          <p className="text-xs text-slate-500">
            Track campaign ad spend against real-time Revenue and COGS profit.
          </p>
        </div>

        <AdminAnalyticsClient
          initialSummary={summary}
          initialExpenses={expenses}
          currency={tenant.currency}
          locked={lock.locked}
        />
      </div>
    </AdminShell>
  );
}
