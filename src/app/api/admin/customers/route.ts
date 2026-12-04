import { NextResponse } from "next/server";
import { listTenantCustomers } from "@/lib/data-service";
import { requireAdminApiAccess } from "@/lib/tenant-context";

export async function GET(request: Request) {
  const auth = await requireAdminApiAccess("customers");
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get("page") || "1");
    const limit = Number(searchParams.get("limit") || "20");
    const q = searchParams.get("q") || "";
    const rawSource = searchParams.get("source") || "all";
    const source =
      rawSource === "signup" || rawSource === "checkout" ? rawSource : "all";

    const result = await listTenantCustomers({
      tenantId: auth.tenant.id,
      page,
      limit,
      q,
      source,
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load customers." },
      { status: 500 }
    );
  }
}
