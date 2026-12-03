import { headers } from "next/headers";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import { getTenantThemeSettings, resolveTenantByIdentifier } from "@/lib/data-service";
import { getActiveAdminContext } from "@/lib/tenant-context";

export const dynamic = "force-dynamic";

function extractSlugFromReferer(referer: string | null): string {
  if (!referer) return "";
  try {
    const url = new URL(referer);
    const match = url.pathname.match(/^\/store\/([^/]+)/);
    return match ? decodeURIComponent(match[1]) : "";
  } catch {
    return "";
  }
}

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [sp, headerStore, activeCtx] = await Promise.all([
    searchParams,
    headers(),
    getActiveAdminContext(),
  ]);

  const rawStoreParam =
    (typeof sp.store === "string" && sp.store) ||
    (typeof sp.tenant === "string" && sp.tenant) ||
    (typeof sp.slug === "string" && sp.slug) ||
    headerStore.get("x-tenant-slug") ||
    extractSlugFromReferer(headerStore.get("referer")) ||
    "";

  const { tenant: hostTenant, isCustomDomain } = activeCtx;

  const tenant =
    hostTenant ??
    (rawStoreParam.trim() ? await resolveTenantByIdentifier(rawStoreParam.trim()) : null);

  const theme = tenant ? await getTenantThemeSettings(tenant.id) : null;

  return (
    <AdminLoginClient
      initialTenant={tenant}
      theme={theme}
      isCustomDomain={isCustomDomain}
    />
  );
}
