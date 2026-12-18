import { NextResponse } from "next/server";
import {
  clearCustomerCookie,
  createCustomerCookie,
  getCustomerSession,
} from "@/lib/auth";
import {
  authenticateCustomerAccount,
  getCustomerPortalData,
  markCustomerAlertsRead,
  registerCustomerAccount,
  updateCustomerPortalProfile,
} from "@/lib/data-service";
import type { CustomerSavedAddress } from "@/types/store";
import { resolveApiStoreTenant } from "@/lib/tenant-context";

export async function GET(
  request: Request,
  context: { params: Promise<{ tenantId: string }> }
) {
  const { tenantId } = await context.params;
  const resolved = await resolveApiStoreTenant(request, tenantId);
  if (!resolved.ok) return resolved.response;
  const { tenant } = resolved;

  const quiet = new URL(request.url).searchParams.get("quiet") === "1";
  const session = await getCustomerSession(tenant.id);
  if (!session) {
    return NextResponse.json(
      { authenticated: false },
      { status: quiet ? 200 : 401 }
    );
  }

  const portal = await getCustomerPortalData(tenant.id, session.email, tenant.currency);
  return NextResponse.json({
    authenticated: true,
    session,
    profile: portal.profile,
    orders: portal.orders,
    pointsSummary: portal.pointsSummary,
    refundRequests: portal.refundRequests,
    alerts: portal.alerts,
    rewardsConfig: portal.rewardsConfig,
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ tenantId: string }> }
) {
  const { tenantId } = await context.params;
  const resolved = await resolveApiStoreTenant(request, tenantId);
  if (!resolved.ok) return resolved.response;
  const { tenant } = resolved;

  try {
    const body = (await request.json()) as {
      mode?: "login" | "register";
      full_name?: string;
      email?: string;
      password?: string;
      phone?: string;
      city?: string;
      address?: string;
    };

    const mode = body.mode === "register" ? "register" : "login";
    const account =
      mode === "register"
        ? await registerCustomerAccount(tenant.id, {
            full_name: body.full_name || "",
            email: body.email || "",
            password: body.password || "",
            phone: body.phone,
            city: body.city,
            address: body.address,
          })
        : await authenticateCustomerAccount(
            tenant.id,
            body.email || "",
            body.password || ""
          );

    await createCustomerCookie({
      customerId: account.id,
      email: account.email,
      fullName: account.full_name,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
    });

    return NextResponse.json({
      ok: true,
      customer: account,
      role: "customer",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Customer authentication failed." },
      { status: 401 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ tenantId: string }> }
) {
  const { tenantId } = await context.params;
  const resolved = await resolveApiStoreTenant(request, tenantId);
  if (!resolved.ok) return resolved.response;
  const { tenant } = resolved;

  const session = await getCustomerSession(tenant.id);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      full_name?: string;
      phone?: string;
      city?: string;
      country?: string;
      address?: string;
      avatar_url?: string | null;
      saved_addresses?: CustomerSavedAddress[];
      mark_alerts_read?: string[];
    };
    if (Array.isArray(body.mark_alerts_read) && body.mark_alerts_read.length > 0) {
      const readAlertIds = await markCustomerAlertsRead(
        tenant.id,
        session.email,
        body.mark_alerts_read
      );
      return NextResponse.json({ ok: true, read_alert_ids: readAlertIds });
    }
    const updated = await updateCustomerPortalProfile(tenant.id, session.email, body);
    await createCustomerCookie({
      customerId: updated.id,
      email: updated.email,
      fullName: updated.full_name,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
    });
    return NextResponse.json({ ok: true, profile: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update profile." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  await clearCustomerCookie();
  return NextResponse.json({ ok: true });
}
