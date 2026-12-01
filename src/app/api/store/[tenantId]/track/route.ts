import { NextResponse } from "next/server";
import { getPublicOrderByTrackingNumber, resolveTenantByIdentifier } from "@/lib/data-service";

export async function GET(
  request: Request,
  context: { params: Promise<{ tenantId: string }> }
) {
  try {
    const { tenantId } = await context.params;
    const tenant = await resolveTenantByIdentifier(tenantId);
    if (!tenant) {
      return NextResponse.json({ error: "Store not found." }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const trackingNumber =
      searchParams.get("trackingNumber")?.trim() ||
      searchParams.get("code")?.trim() ||
      "";

    if (!trackingNumber) {
      return NextResponse.json(
        { error: "Please enter a tracking number." },
        { status: 400 }
      );
    }

    const tracking = await getPublicOrderByTrackingNumber(tenant.id, trackingNumber);
    if (!tracking) {
      return NextResponse.json(
        {
          error:
            "Tracking details not available. Either the tracking number is invalid or public tracking has not been enabled by the store admin.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ tracking });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to look up tracking." },
      { status: 500 }
    );
  }
}
