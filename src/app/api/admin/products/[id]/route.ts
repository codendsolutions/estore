import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import { deleteTenantProduct, updateTenantProduct } from "@/lib/data-service";
import { getTenantLockState } from "@/lib/tenant-lock";
import type { Product } from "@/types/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApiAccess("products");
  if (!guard.ok) return guard.response;
  const { tenant } = guard;
  const lock = getTenantLockState(tenant);
  if (lock.locked) {
    return NextResponse.json({ error: lock.message }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<Product>;
    const updated = await updateTenantProduct(tenant.id, id, body);
    revalidatePath("/", "layout");
    revalidatePath("/admin/products");
    return NextResponse.json(
      { product: updated },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update product." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApiAccess("products");
  if (!guard.ok) return guard.response;
  const { tenant } = guard;
  const lock = getTenantLockState(tenant);
  if (lock.locked) {
    return NextResponse.json({ error: lock.message }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    await deleteTenantProduct(tenant.id, id);
    revalidatePath("/", "layout");
    revalidatePath("/admin/products");
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete product." },
      { status: 400 }
    );
  }
}
