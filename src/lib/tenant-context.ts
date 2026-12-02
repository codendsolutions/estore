import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getTenantAdminSession } from "@/lib/auth";
import { resolveTenantByHost, resolveTenantByIdentifier } from "@/lib/data-service";
import { getFirstAllowedAdminRoute, hasAdminPermission } from "@/lib/rbac";
import type { AdminPermission, Tenant } from "@/types/store";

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

export async function requireAdminPageAccess(permission: AdminPermission) {
  const { tenant, session, isCustomDomain } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    redirect("/admin/login");
  }
  if (!hasAdminPermission(session, permission)) {
    redirect(getFirstAllowedAdminRoute(session));
  }
  return { tenant, session, isCustomDomain };
}

export async function requireAdminApiAccess(permission: AdminPermission): Promise<
  | {
      ok: true;
      tenant: Tenant;
      session: NonNullable<Awaited<ReturnType<typeof getTenantAdminSession>>>;
    }
  | { ok: false; response: NextResponse }
> {
  const { tenant, session } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (!hasAdminPermission(session, permission)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Access denied: missing "${permission}" permission.` },
        { status: 403 }
      ),
    };
  }
  return { ok: true, tenant, session };
}
