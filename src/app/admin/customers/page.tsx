import { AdminCustomersClient } from "@/components/admin/AdminCustomersClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { listTenantCustomers } from "@/lib/data-service";
import { requireAdminPageAccess } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tenant, session, isCustomDomain } = await requireAdminPageAccess("customers");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || 1) || 1);
  const q = typeof sp.q === "string" ? sp.q : "";
  const rawSource = typeof sp.source === "string" ? sp.source : "all";
  const source: "all" | "signup" | "checkout" =
    rawSource === "signup" || rawSource === "checkout" ? rawSource : "all";

  const [{ stats, ...paginated }, lock] = await Promise.all([
    listTenantCustomers({ tenantId: tenant.id, page, limit: 20, q, source }),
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
        <AdminCustomersClient
          initialData={paginated}
          initialStats={stats}
          currency={tenant.currency}
          storeName={tenant.name}
          initialSource={source}
          initialSearch={q}
        />
      </div>
    </AdminShell>
  );
}
