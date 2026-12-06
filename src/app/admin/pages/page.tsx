import { AdminPagesClient } from "@/components/admin/AdminPagesClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getTenantPages } from "@/lib/data-service";
import { requireAdminPageAccess } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function AdminPagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tenant, session, isCustomDomain } = await requireAdminPageAccess("pages");
  const sp = await searchParams;
  const initialSelectedSlug = typeof sp.page === "string" ? sp.page : undefined;

  const pages = await getTenantPages(tenant.id);
  const lock = getTenantLockState(tenant);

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
          <h1 className="text-xl font-bold tracking-tight text-slate-900">CMS Page Builder</h1>
          <p className="text-xs text-slate-500">
            Manage tenant_pages blocks strictly isolated to {tenant.name}.
          </p>
        </div>

        <AdminPagesClient
          initialPages={pages}
          locked={lock.locked}
          initialSelectedSlug={initialSelectedSlug}
        />
      </div>
    </AdminShell>
  );
}
