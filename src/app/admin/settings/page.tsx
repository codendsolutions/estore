import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getTenantThemeSettings } from "@/lib/data-service";
import { requireAdminPageAccess } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tenant, session, isCustomDomain } = await requireAdminPageAccess("settings");
  const sp = await searchParams;
  const rawTab = typeof sp.tab === "string" ? sp.tab : "brand";
  const allowedTabs = new Set(["brand", "contact", "shipping", "promos", "domain"]);
  const initialTab = allowedTabs.has(rawTab)
    ? (rawTab as "brand" | "contact" | "shipping" | "promos" | "domain")
    : "brand";

  const [theme, lock] = await Promise.all([
    getTenantThemeSettings(tenant.id),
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
            Store &amp; Theme Settings
          </h1>
          <p className="text-xs text-slate-500">
            Customize tenant_theme_settings and inspect domain SSL routing.
          </p>
        </div>

        <AdminSettingsClient
          tenant={tenant}
          theme={theme}
          locked={lock.locked}
          initialTab={initialTab}
        />
      </div>
    </AdminShell>
  );
}
