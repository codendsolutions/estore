import { NextResponse } from "next/server";
import { resolveTenantByIdentifier } from "@/lib/data-service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tenantParam = searchParams.get("tenant") || "";
  if (!tenantParam) {
    return NextResponse.json({ updated_at: null }, { status: 400 });
  }

  const tenant = await resolveTenantByIdentifier(tenantParam);
  return NextResponse.json(
    { updated_at: tenant?.updated_at ?? null },
    {
      headers: {
        "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}
