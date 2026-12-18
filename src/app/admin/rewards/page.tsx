import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminRewardsClient } from "@/components/admin/AdminRewardsClient";
import { getRewardsConfig } from "@/lib/data-service";
import { getFirstAllowedAdminRoute, hasAdminPermission } from "@/lib/rbac";
import { getActiveAdminContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function AdminRewardsPage() {
  const { tenant, session, isCustomDomain } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    redirect("/admin/login");
  }

  if (!hasAdminPermission(session, "rewards")) {
    redirect(getFirstAllowedAdminRoute(session));
  }

  const [config, lock] = await Promise.all([
    getRewardsConfig(tenant.id),
    Promise.resolve(getTenantLockState(tenant)),
  ]);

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
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Rewards &amp; Member Streaks
          </h1>
          <p className="text-xs text-slate-500">
            Configure active loyalty policies and Silver, Gold &amp; Platinum order streak tiers shown in the Customer Panel.
          </p>
        </div>

        <AdminRewardsClient
          initialConfig={config}
          currency={tenant.currency || "PKR"}
          locked={lock.locked}
        />
      </div>
    </AdminShell>
  );
}
