import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import {
  getCustomerPortalData,
  submitCustomerRefundRequest,
} from "@/lib/data-service";
import { resolveApiStoreTenant } from "@/lib/tenant-context";

export async function GET(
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

  const portal = await getCustomerPortalData(tenant.id, session.email, tenant.currency);
  return NextResponse.json({
    items: portal.refundRequests,
    alerts: portal.alerts,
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

  const session = await getCustomerSession(tenant.id);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      order_number?: string;
      reason?: string;
    };
    if (!body.order_number?.trim() || !body.reason?.trim()) {
      return NextResponse.json(
        { error: "Please select an eligible order and enter a refund reason." },
        { status: 400 }
      );
    }

    const created = await submitCustomerRefundRequest(tenant.id, session.email, {
      order_number: body.order_number.trim(),
      reason: body.reason.trim(),
    });
    const portal = await getCustomerPortalData(tenant.id, session.email, tenant.currency);
    return NextResponse.json(
      {
        ok: true,
        item: created,
        items: portal.refundRequests,
        alerts: portal.alerts,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to submit refund request." },
      { status: 400 }
    );
  }
}
