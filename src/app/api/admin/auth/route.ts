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
} from "@/lib/data-service";
import { getFirstAllowedAdminRoute } from "@/lib/rbac";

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

    let tenant = headerTenantId ? await resolveTenantByIdentifier(headerTenantId) : null;
    if (!tenant && body.tenantIdentifier?.trim()) {
      tenant = await resolveTenantByIdentifier(body.tenantIdentifier.trim());
    }
    if (!tenant) {
      tenant = await resolveTenantByHost(rawHost);
    }
    if (!tenant) {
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
