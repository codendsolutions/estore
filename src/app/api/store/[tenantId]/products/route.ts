import { NextResponse } from "next/server";
import { getPaginatedProducts } from "@/lib/data-service";
import { resolveApiStoreTenant } from "@/lib/tenant-context";

export async function GET(
  request: Request,
  context: { params: Promise<{ tenantId: string }> }
) {
  try {
    const { tenantId } = await context.params;
    const resolved = await resolveApiStoreTenant(request, tenantId);
    if (!resolved.ok) return resolved.response;
    const { tenant } = resolved;

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const category = searchParams.get("category")?.trim() || "";
    const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
    const limit = Math.min(24, Math.max(1, Number(searchParams.get("limit") || "6") || 6));

    const result = await getPaginatedProducts({
      tenantId: tenant.id,
      page,
      limit,
      q,
      category,
      onlyActive: true,
      includeFullDetails: false,
    });

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=3600",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to search products." },
      { status: 500 }
    );
  }
}
