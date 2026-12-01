import { NextResponse } from "next/server";
import { getActiveAdminContext } from "@/lib/tenant-context";
import { createTenantProduct, getPaginatedProducts } from "@/lib/data-service";
import { getTenantLockState } from "@/lib/tenant-lock";
import type { Product } from "@/types/store";

export async function GET(request: Request) {
  const { tenant, session } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
  const { tenant, session } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create product." },
      { status: 400 }
    );
  }
}
