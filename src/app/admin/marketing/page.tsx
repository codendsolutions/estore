import { AdminShell } from "@/components/admin/AdminShell";
import { AdminMarketingClient } from "@/components/admin/AdminMarketingClient";
import { requireAdminPageAccess } from "@/lib/tenant-context";

export default async function AdminMarketingPage() {
  const { tenant, session, isCustomDomain } = await requireAdminPageAccess("marketing");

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
      <AdminMarketingClient currency={tenant.currency} />
    </AdminShell>
  );
}
