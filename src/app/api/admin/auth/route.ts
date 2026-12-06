import { NextResponse } from "next/server";
import {
  clearTenantAdminCookie,
  createTenantAdminCookie,
  getTenantAdminSession,
} from "@/lib/auth";
import {
  authenticateAdminAutoResolve,
  authenticateTenantOwner,
  resolveTenantByHost,
  resolveTenantByIdentifier,
} from "@/lib/data-service";
import { getFirstAllowedAdminRoute } from "@/lib/rbac";
import { extractSubdomainSlug, isPlatformRootHost, normalizeHost } from "@/lib/supabase/edge-tenant";

export async function GET() {
  const session = await getTenantAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, session });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      tenantIdentifier?: string;
      email?: string;
      password?: string;
    };

    const headerTenantId = request.headers.get("x-tenant-id");
    const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const host = normalizeHost(rawHost);
    const subSlug = extractSubdomainSlug(host);
    const isCustomHost =
      request.headers.get("x-custom-domain") === "1" || !isPlatformRootHost(host) || subSlug !== null;

    const email = body.email?.trim().toLowerCase() || "";
    const password = body.password || "";
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    let tenant = headerTenantId ? await resolveTenantByIdentifier(headerTenantId) : null;
    if (!tenant && isCustomHost) {
      tenant = await resolveTenantByHost(rawHost);
      if (!tenant) {
        return NextResponse.json(
          { error: "Store tenant could not be resolved for this domain." },
          { status: 404 }
        );
      }
    }
    if (!tenant && !isCustomHost && body.tenantIdentifier?.trim()) {
      tenant = await resolveTenantByIdentifier(body.tenantIdentifier.trim());
      if (!tenant) {
        return NextResponse.json(
          { error: "Store tenant could not be found for the selected URL." },
          { status: 404 }
        );
      }
    }

    let authResult: Awaited<ReturnType<typeof authenticateTenantOwner>>;
    if (tenant) {
      authResult = await authenticateTenantOwner(tenant.id, email, password);
    } else {
      const resolved = await authenticateAdminAutoResolve(email, password);
      tenant = resolved.tenant;
      authResult = resolved.authResult;
    }

    await createTenantAdminCookie({
      userId: authResult.userId,
      email: authResult.email,
      fullName: authResult.fullName,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      role: authResult.role,
      permissions: authResult.permissions,
    });

    const adminRoute = getFirstAllowedAdminRoute(authResult);
    return NextResponse.json({
      ok: true,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      email: authResult.email,
      fullName: authResult.fullName,
      role: authResult.role,
      permissions: authResult.permissions,
      redirectTo: isCustomHost ? adminRoute : `/store/${tenant.slug}${adminRoute}`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed." },
      { status: 401 }
    );
  }
}

export async function DELETE() {
  await clearTenantAdminCookie();
  return NextResponse.json({ ok: true });
}
