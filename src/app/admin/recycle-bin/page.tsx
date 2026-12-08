import { AdminShell } from "@/components/admin/AdminShell";
import { AdminRecycleBinClient } from "@/components/admin/AdminRecycleBinClient";
import { requireAdminPageAccess } from "@/lib/tenant-context";

export default async function AdminRecycleBinPage() {
  const { tenant, session, isCustomDomain } = await requireAdminPageAccess("recycle_bin");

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
      <AdminRecycleBinClient />
    </AdminShell>
  );
}
