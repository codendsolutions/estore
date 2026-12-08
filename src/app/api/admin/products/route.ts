import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import { createTenantProduct, getPaginatedProducts } from "@/lib/data-service";
import { getTenantLockState } from "@/lib/tenant-lock";
import type { Product } from "@/types/store";

export async function GET(request: Request) {
  const guard = await requireAdminApiAccess("products");
  if (!guard.ok) return guard.response;
  const { tenant } = guard;

  try {
    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get("page") || "1");
    const limit = Number(searchParams.get("limit") || "10");
    const q = searchParams.get("q") || "";
    const category = searchParams.get("category") || "";
    const statusFilter = (searchParams.get("status") || "all") as
      | "all"
      | "active"
      | "inactive"
      | "low_stock";

    const result = await getPaginatedProducts({
      tenantId: tenant.id,
      page,
      limit,
      q,
      category,
      statusFilter,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load products." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const guard = await requireAdminApiAccess("products");
  if (!guard.ok) return guard.response;
  const { tenant } = guard;

  const lock = getTenantLockState(tenant);
  if (lock.locked) {
    return NextResponse.json({ error: lock.message }, { status: 403 });
  }

  try {
    const body = (await request.json()) as Partial<Product> & { title?: string; price?: number };
    if (!body.title?.trim() || body.price === undefined) {
      return NextResponse.json({ error: "Title and price are required." }, { status: 400 });
    }
    const created = await createTenantProduct(tenant.id, {
      ...body,
      title: body.title,
      price: Number(body.price),
    });
    revalidatePath("/", "layout");
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create product." },
      { status: 400 }
    );
  }
}
