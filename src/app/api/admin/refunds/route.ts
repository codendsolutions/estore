import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import type { RefundRequest, RefundStatus } from "@/types/store";

// In-memory store per tenant for refunds (works in both demo & live without extra DB migration)
const refundStore = new Map<string, RefundRequest[]>();

function getTenantRefunds(tenantId: string): RefundRequest[] {
  if (!refundStore.has(tenantId)) {
    refundStore.set(tenantId, [
      {
        id: "ref-1001",
        tenant_id: tenantId,
        order_number: "ORD-1002",
        customer_name: "Ayesha Khan",
        customer_email: "ayesha@example.com",
        customer_phone: "+92 300 1234567",
        reason: "Damaged packaging on arrival",
        amount: 2500,
        status: "Pending",
        notes: "Customer requested replacement or refund",
        created_at: new Date(Date.now() - 3600_000 * 5).toISOString(),
        updated_at: new Date(Date.now() - 3600_000 * 5).toISOString(),
      },
    ]);
  }
  return refundStore.get(tenantId)!;
}

export async function GET() {
  const guard = await requireAdminApiAccess("refunds");
  if (!guard.ok) return guard.response;
  const list = getTenantRefunds(guard.tenant.id);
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
  const now = new Date().toISOString();
  const created: RefundRequest = {
    id: `ref-${Date.now()}`,
    tenant_id: guard.tenant.id,
    order_number: body.order_number.trim(),
    customer_name: body.customer_name.trim(),
    customer_email: body.customer_email?.trim() || "",
    customer_phone: body.customer_phone?.trim() || "",
    reason: body.reason?.trim() || "Customer requested refund",
    amount: Number(body.amount) || 0,
    status: "Pending",
    notes: body.notes || null,
    created_at: now,
    updated_at: now,
  };
  const list = getTenantRefunds(guard.tenant.id);
  list.unshift(created);
  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApiAccess("refunds");
  if (!guard.ok) return guard.response;
  const body = (await request.json()) as { id?: string; status?: RefundStatus; notes?: string };
  if (!body.id || !body.status) {
    return NextResponse.json({ error: "id and status are required." }, { status: 400 });
  }
  const list = getTenantRefunds(guard.tenant.id);
  const idx = list.findIndex((r) => r.id === body.id);
  if (idx === -1) {
    return NextResponse.json({ error: "Refund request not found." }, { status: 404 });
  }
  list[idx] = {
    ...list[idx],
    status: body.status,
    notes: body.notes !== undefined ? body.notes : list[idx].notes,
    updated_at: new Date().toISOString(),
  };
  return NextResponse.json({ item: list[idx] });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApiAccess("refunds");
  if (!guard.ok) return guard.response;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required." }, { status: 400 });
  }
  const list = getTenantRefunds(guard.tenant.id);
  const idx = list.findIndex((r) => r.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Refund request not found." }, { status: 404 });
  }
  const [removed] = list.splice(idx, 1);
  return NextResponse.json({ deleted: removed });
}
