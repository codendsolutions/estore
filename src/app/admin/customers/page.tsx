import { AdminCustomersClient } from "@/components/admin/AdminCustomersClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { listTenantCustomers } from "@/lib/data-service";
import { requireAdminPageAccess } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const { tenant, session, isCustomDomain } = await requireAdminPageAccess("customers");
  const [{ stats, ...paginated }, lock] = await Promise.all([
    listTenantCustomers({ tenantId: tenant.id, page: 1, limit: 20, source: "all" }),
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
            Customer Signups &amp; Leads
          </h1>
          <p className="text-xs text-slate-500">
            Every customer who signed up directly or registered during checkout appears here for quick WhatsApp, phone, or email contact.
          </p>
        </div>

        <AdminCustomersClient
          initialData={paginated}
          initialStats={stats}
          currency={tenant.currency}
          storeName={tenant.name}
        />
      </div>
    </AdminShell>
  );
}
