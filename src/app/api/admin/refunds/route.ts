import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import {
  createOrUpdateTenantRefundRequest,
  deleteTenantRefundRequest,
  listTenantRefundRequests,
} from "@/lib/data-service";
import type { RefundRequest, RefundStatus } from "@/types/store";

export async function GET() {
  const guard = await requireAdminApiAccess("refunds");
  if (!guard.ok) return guard.response;
  const list = await listTenantRefundRequests(guard.tenant.id);
  const stats = {
    total: list.length,
    pending: list.filter((r) => r.status === "Pending").length,
    approved: list.filter((r) => r.status === "Approved").length,
    refunded: list.filter((r) => r.status === "Refunded").length,
    rejected: list.filter((r) => r.status === "Rejected").length,
    totalRefundedAmount: list
      .filter((r) => r.status === "Refunded" || r.status === "Approved")
      .reduce((sum, r) => sum + r.amount, 0),
  };
  return NextResponse.json({ items: list, stats });
}

export async function POST(request: Request) {
  const guard = await requireAdminApiAccess("refunds");
  if (!guard.ok) return guard.response;
  const body = (await request.json()) as Partial<RefundRequest>;
  if (!body.order_number?.trim() || !body.customer_name?.trim()) {
    return NextResponse.json(
      { error: "Order number and customer name are required." },
      { status: 400 }
    );
  }
  const created = await createOrUpdateTenantRefundRequest(guard.tenant.id, {
    action: "create",
    data: {
      order_number: body.order_number.trim(),
      customer_name: body.customer_name.trim(),
      customer_email: body.customer_email?.trim() || "",
      customer_phone: body.customer_phone?.trim() || "",
      reason: body.reason?.trim() || "Customer requested refund",
      amount: Number(body.amount) || 0,
      status: "Pending",
      notes: body.notes || null,
    },
  });
  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApiAccess("refunds");
  if (!guard.ok) return guard.response;
  const body = (await request.json()) as { id?: string; status?: RefundStatus; notes?: string };
  if (!body.id || !body.status) {
    return NextResponse.json({ error: "id and status are required." }, { status: 400 });
  }
  try {
    const updated = await createOrUpdateTenantRefundRequest(guard.tenant.id, {
      action: "update",
      id: body.id,
      status: body.status,
      notes: body.notes,
    });
    return NextResponse.json({ item: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Refund request not found." },
      { status: 404 }
    );
  }
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApiAccess("refunds");
  if (!guard.ok) return guard.response;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required." }, { status: 400 });
  }
  await deleteTenantRefundRequest(guard.tenant.id, id);
  return NextResponse.json({ ok: true });
}
