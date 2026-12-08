import { AdminShell } from "@/components/admin/AdminShell";
import { AdminRefundsClient } from "@/components/admin/AdminRefundsClient";
import { requireAdminPageAccess } from "@/lib/tenant-context";

export default async function AdminRefundsPage() {
  const { tenant, session, isCustomDomain } = await requireAdminPageAccess("refunds");

  return (
    <AdminShell
      tenant={tenant}
      email={session.email}
      fullName={session.fullName}
      role={session.role}
      permissions={session.permissions}
      lockedMessage={null}
      isCustomDomain={isCustomDomain}
    >
      <AdminRefundsClient currency={tenant.currency} />
    </AdminShell>
  );
}
