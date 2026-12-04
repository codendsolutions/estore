import { NextResponse } from "next/server";
import { createCustomerCookie, createTenantAdminCookie } from "@/lib/auth";
import { authenticateUnifiedAccount } from "@/lib/data-service";
import { getFirstAllowedAdminRoute } from "@/lib/rbac";
import { resolveApiStoreTenant } from "@/lib/tenant-context";

export async function POST(
  request: Request,
  context: { params: Promise<{ tenantId: string }> }
) {
  const { tenantId } = await context.params;
  const resolved = await resolveApiStoreTenant(request, tenantId);
  if (!resolved.ok) return resolved.response;
  const { tenant } = resolved;

  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = body.email?.trim().toLowerCase() || "";
    const password = body.password || "";
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const result = await authenticateUnifiedAccount(tenant.id, email, password);

    if (result.kind === "admin") {
      await createTenantAdminCookie({
        userId: result.admin.userId,
        email: result.admin.email,
        fullName: result.admin.fullName,
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
        role: result.admin.role,
        permissions: result.admin.permissions,
      });

      const adminRoute = getFirstAllowedAdminRoute(result.admin);
      return NextResponse.json({
        ok: true,
        kind: "admin",
        role: result.admin.role,
        permissions: result.admin.permissions,
        redirectTo: resolved.isCustomDomain ? adminRoute : `/store/${tenant.slug}${adminRoute}`,
      });
    }

    await createCustomerCookie({
      customerId: result.customer.id,
      email: result.customer.email,
      fullName: result.customer.full_name,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
    });

    return NextResponse.json({
      ok: true,
      kind: "customer",
      customer: result.customer,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid email or password." },
      { status: 401 }
    );
  }
}
