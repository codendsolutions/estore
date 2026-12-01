import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import { getTenantThemeSettings, resolveTenantByIdentifier } from "@/lib/data-service";
import { getActiveAdminContext } from "@/lib/tenant-context";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const storeParam = typeof sp.store === "string" ? sp.store : "";
  const { tenant: hostTenant, isCustomDomain } = await getActiveAdminContext();

  const tenant =
    hostTenant ??
    (storeParam ? await resolveTenantByIdentifier(storeParam) : null) ??
    (await resolveTenantByIdentifier("demo"));

  const theme = tenant ? await getTenantThemeSettings(tenant.id) : null;

  return (
    <AdminLoginClient
      initialTenant={tenant}
      theme={theme}
      isCustomDomain={isCustomDomain}
    />
  );
}
