import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getTenantAdminSession } from "@/lib/auth";
import { resolveTenantByHost, resolveTenantByIdentifier } from "@/lib/data-service";
import { getFirstAllowedAdminRoute, hasAdminPermission } from "@/lib/rbac";
import { extractSubdomainSlug, isPlatformRootHost, normalizeHost } from "@/lib/supabase/edge-tenant";
import type { AdminPermission, Tenant } from "@/types/store";

export const getRequestHostOrigin = cache(async (): Promise<{
  host: string;
  proto: string;
  origin: string;
}> => {
  const headerStore = await headers();
  const host =
    headerStore.get("x-forwarded-host") ||
    headerStore.get("host") ||
    process.env.NEXT_PUBLIC_ROOT_DOMAIN ||
    "localhost:3000";
  const proto =
    headerStore.get("x-forwarded-proto") ||
    (host.includes("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return { host, proto, origin: `${proto}://${host}` };
});

export const getStorefrontRoutingContext = cache(async (tenantParam: string): Promise<{
  tenant: Tenant | null;
  basePath: string;
  isCustomDomain: boolean;
}> => {
  const headerStore = await headers();
  const headerTenantId = headerStore.get("x-tenant-id");
  const rawHost = headerStore.get("x-forwarded-host") || headerStore.get("host");
  const host = normalizeHost(rawHost);
  const subSlug = extractSubdomainSlug(host);
  const isCustomHost =
    headerStore.get("x-custom-domain") === "1" || !isPlatformRootHost(host) || subSlug !== null;

  if (isCustomHost) {
    const hostTenant = headerTenantId
      ? await resolveTenantByIdentifier(headerTenantId)
      : await resolveTenantByHost(rawHost);

    if (!hostTenant) {
      return { tenant: null, basePath: "", isCustomDomain: true };
    }

    // Strict isolation: reject accessing another tenant's slug via custom domain
    const paramClean = tenantParam.trim().toLowerCase();
    if (
      paramClean &&
      paramClean !== hostTenant.id.toLowerCase() &&
      paramClean !== hostTenant.slug.toLowerCase()
    ) {
      return { tenant: null, basePath: "", isCustomDomain: true };
    }

    return { tenant: hostTenant, basePath: "", isCustomDomain: true };
  }

  const tenant = await resolveTenantByIdentifier(tenantParam);
  const basePath = `/store/${tenant?.slug || tenantParam}`;
  return { tenant, basePath, isCustomDomain: false };
});

export async function resolveApiStoreTenant(
  request: Request,
  routeTenantParam: string
): Promise<
  | { ok: true; tenant: Tenant; isCustomDomain: boolean }
  | { ok: false; response: NextResponse }
> {
  const headerTenantId = request.headers.get("x-tenant-id");
  const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const host = normalizeHost(rawHost);
  const subSlug = extractSubdomainSlug(host);
  const isCustomHost =
    request.headers.get("x-custom-domain") === "1" || !isPlatformRootHost(host) || subSlug !== null;

  if (isCustomHost) {
    const hostTenant = headerTenantId
      ? await resolveTenantByIdentifier(headerTenantId)
      : await resolveTenantByHost(rawHost);

    if (!hostTenant) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Store could not be resolved for this domain." },
          { status: 404 }
        ),
      };
    }

    const paramClean = routeTenantParam.trim().toLowerCase();
    if (
      paramClean &&
      paramClean !== hostTenant.id.toLowerCase() &&
      paramClean !== hostTenant.slug.toLowerCase()
    ) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Forbidden: Cross-domain tenant request is not allowed." },
          { status: 403 }
        ),
      };
    }

    return { ok: true, tenant: hostTenant, isCustomDomain: true };
  }

  const tenant = await resolveTenantByIdentifier(routeTenantParam);
  if (!tenant) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Store not found." }, { status: 404 }),
    };
  }
  return { ok: true, tenant, isCustomDomain: false };
}

export const getActiveAdminContext = cache(async (): Promise<{
  tenant: Tenant | null;
  session: Awaited<ReturnType<typeof getTenantAdminSession>>;
  isCustomDomain: boolean;
}> => {
  const headerStore = await headers();
  const headerTenantId = headerStore.get("x-tenant-id");
  const headerTenantSlug = headerStore.get("x-tenant-slug");
  const rawHost = headerStore.get("x-forwarded-host") || headerStore.get("host");
  const host = normalizeHost(rawHost);
  const subSlug = extractSubdomainSlug(host);
  const isCustomDomain =
    headerStore.get("x-custom-domain") === "1" || !isPlatformRootHost(host) || subSlug !== null;

  let tenant: Tenant | null = null;
  if (headerTenantId) {
    tenant = await resolveTenantByIdentifier(headerTenantId);
  }
  if (!tenant && isCustomDomain) {
    tenant = await resolveTenantByHost(rawHost);
  }
  if (!tenant && !isCustomDomain && headerTenantSlug) {
    tenant = await resolveTenantByIdentifier(headerTenantSlug);
  }

  const session = await getTenantAdminSession(tenant?.id);
  if (!tenant && !isCustomDomain && session?.tenantId) {
    tenant = await resolveTenantByIdentifier(session.tenantId);
  }

  return { tenant, session, isCustomDomain };
});

export async function requireAdminPageAccess(permission: AdminPermission) {
  const { tenant, session, isCustomDomain } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    const headerStore = await headers();
    const urlSlug = headerStore.get("x-tenant-slug")?.trim();
    redirect(urlSlug ? `/admin/login?store=${encodeURIComponent(urlSlug)}` : "/admin/login");
  }
  if (!hasAdminPermission(session, permission)) {
    redirect(getFirstAllowedAdminRoute(session));
  }
  return { tenant, session, isCustomDomain };
}

export async function requireAdminApiAccess(
  permission: AdminPermission | AdminPermission[]
): Promise<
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
  const required = Array.isArray(permission) ? permission : [permission];
  if (!required.some((perm) => hasAdminPermission(session, perm))) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Access denied: missing "${required.join(" | ")}" permission.` },
        { status: 403 }
      ),
    };
  }
  return { ok: true, tenant, session };
}
