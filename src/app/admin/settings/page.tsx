import { redirect } from "next/navigation";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getTenantThemeSettings } from "@/lib/data-service";
import { getActiveAdminContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const { tenant, session, isCustomDomain } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    redirect("/admin/login");
  }

  const [theme, lock] = await Promise.all([
    getTenantThemeSettings(tenant.id),
    Promise.resolve(getTenantLockState(tenant)),
  ]);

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
            Store &amp; Theme Settings
          </h1>
          <p className="text-xs text-slate-500">
            Customize tenant_theme_settings and inspect domain SSL routing.
          </p>
        </div>

        <AdminSettingsClient tenant={tenant} theme={theme} locked={lock.locked} />
      </div>
    </AdminShell>
  );
}
