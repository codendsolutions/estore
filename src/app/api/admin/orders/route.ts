import { NextResponse } from "next/server";
import { getActiveAdminContext } from "@/lib/tenant-context";
import { getPaginatedOrders } from "@/lib/data-service";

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
    const status = searchParams.get("status") || "all";

    const result = await getPaginatedOrders({
      tenantId: tenant.id,
      page,
      limit,
      q,
      status,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load orders." },
      { status: 500 }
    );
  }
}
