import { NextResponse } from "next/server";
import { getActiveAdminContext } from "@/lib/tenant-context";
import { updateTenantOrderStatus } from "@/lib/data-service";
import { getTenantLockState } from "@/lib/tenant-lock";
import type { OrderStatus } from "@/types/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { tenant, session } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const lock = getTenantLockState(tenant);
  if (lock.locked) {
    return NextResponse.json({ error: lock.message }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as { status?: OrderStatus };
    if (!body.status) {
      return NextResponse.json({ error: "Order status is required." }, { status: 400 });
    }
    const order = await updateTenantOrderStatus(tenant.id, id, body.status);
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update order." },
      { status: 400 }
    );
  }
}
