import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminUsersClient } from "@/components/admin/AdminUsersClient";
import { listStoreUsers } from "@/lib/data-service";
import { getFirstAllowedAdminRoute, hasAdminPermission } from "@/lib/rbac";
import { getActiveAdminContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const { tenant, session, isCustomDomain } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    redirect("/admin/login");
  }

  if (!hasAdminPermission(session, "users")) {
    redirect(getFirstAllowedAdminRoute(session));
  }

  const [users, lock] = await Promise.all([
    listStoreUsers(tenant.id),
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
            Team Users &amp; Role Rights
          </h1>
          <p className="text-xs text-slate-500">
            Control which Admin, Manager, and Staff accounts can access each sidebar workspace.
          </p>
        </div>

        <AdminUsersClient
          initialUsers={users}
          currentUserId={session.userId}
          locked={lock.locked}
        />
      </div>
    </AdminShell>
  );
}
