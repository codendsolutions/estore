import { redirect } from "next/navigation";
import { AdminPagesClient } from "@/components/admin/AdminPagesClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getTenantPages } from "@/lib/data-service";
import { getActiveAdminContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function AdminPagesPage() {
  const { tenant, session, isCustomDomain } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    redirect("/admin/login");
  }

  const pages = await getTenantPages(tenant.id);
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
          <h1 className="text-xl font-bold tracking-tight text-slate-900">CMS Page Builder</h1>
          <p className="text-xs text-slate-500">
            Manage tenant_pages blocks strictly isolated to {tenant.name}.
          </p>
        </div>

        <AdminPagesClient initialPages={pages} locked={lock.locked} />
      </div>
    </AdminShell>
  );
}
