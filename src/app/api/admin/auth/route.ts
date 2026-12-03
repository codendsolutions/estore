import { NextResponse } from "next/server";
import {
  clearTenantAdminCookie,
  createTenantAdminCookie,
  getTenantAdminSession,
} from "@/lib/auth";
import {
  authenticateTenantOwner,
  resolveTenantByHost,
  resolveTenantByIdentifier,
  resolveTenantForAdminEmail,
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
    }
    if (!tenant && !isCustomHost) {
      tenant = await resolveTenantByHost(rawHost);
    }
    if (!tenant && !isCustomHost && body.email?.trim()) {
      tenant = await resolveTenantForAdminEmail(body.email);
    }
    if (!tenant && !isCustomHost) {
      tenant = await resolveTenantByIdentifier("demo");
    }

    if (!tenant) {
      return NextResponse.json({ error: "Store tenant could not be resolved." }, { status: 404 });
    }

    const email = body.email?.trim().toLowerCase() || "";
    const password = body.password || "";
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const authResult = await authenticateTenantOwner(tenant.id, email, password);

    await createTenantAdminCookie({
      userId: authResult.userId,
      email: authResult.email,
      fullName: authResult.fullName,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      role: authResult.role,
      permissions: authResult.permissions,
    });

    return NextResponse.json({
      ok: true,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      email: authResult.email,
      fullName: authResult.fullName,
      role: authResult.role,
      permissions: authResult.permissions,
      redirectTo: getFirstAllowedAdminRoute(authResult),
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
