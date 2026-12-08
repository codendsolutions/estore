import { AdminShell } from "@/components/admin/AdminShell";
import { AdminContactClient } from "@/components/admin/AdminContactClient";
import { requireAdminPageAccess } from "@/lib/tenant-context";

export default async function AdminContactPage() {
  const { tenant, session, isCustomDomain } = await requireAdminPageAccess("contact");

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
      <AdminContactClient
        supportEmail={tenant.support_email}
        supportPhone={tenant.support_phone}
        address={tenant.address}
      />
    </AdminShell>
  );
}
