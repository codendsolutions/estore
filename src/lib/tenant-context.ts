import { headers } from "next/headers";
import { getTenantAdminSession } from "@/lib/auth";
import { resolveTenantByHost, resolveTenantByIdentifier } from "@/lib/data-service";
import type { Tenant } from "@/types/store";

export async function getStorefrontRoutingContext(tenantParam: string): Promise<{
  tenant: Tenant | null;
  basePath: string;
  isCustomDomain: boolean;
}> {
  const headerStore = await headers();
  const isCustomDomain = headerStore.get("x-custom-domain") === "1";
  const tenant = await resolveTenantByIdentifier(tenantParam);
  const basePath = isCustomDomain ? "" : `/store/${tenant?.slug || tenantParam}`;
  return { tenant, basePath, isCustomDomain };
}

export async function getActiveAdminContext(): Promise<{
  tenant: Tenant | null;
  session: Awaited<ReturnType<typeof getTenantAdminSession>>;
  isCustomDomain: boolean;
}> {
  const headerStore = await headers();
  const isCustomDomain = headerStore.get("x-custom-domain") === "1";
  const headerTenantId = headerStore.get("x-tenant-id");
  const headerHost = headerStore.get("x-forwarded-host") || headerStore.get("host");

  let tenant: Tenant | null = null;
  if (headerTenantId) {
    tenant = await resolveTenantByIdentifier(headerTenantId);
  }
  if (!tenant && isCustomDomain) {
    tenant = await resolveTenantByHost(headerHost);
  }

  const session = await getTenantAdminSession(tenant?.id);
  if (!tenant && session?.tenantId) {
    tenant = await resolveTenantByIdentifier(session.tenantId);
  }

  return { tenant, session, isCustomDomain };
}
