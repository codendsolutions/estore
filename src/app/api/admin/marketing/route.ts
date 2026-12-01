import { NextResponse } from "next/server";
import { getActiveAdminContext } from "@/lib/tenant-context";
import { addTenantMarketingExpense, getTenantRoiAnalytics } from "@/lib/data-service";
import { getTenantLockState } from "@/lib/tenant-lock";

export async function GET() {
  const { tenant, session } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await getTenantRoiAnalytics(tenant.id);
  return NextResponse.json(data);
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
    const body = (await request.json()) as {
      spend_date?: string;
      channel?: string;
      campaign_name?: string;
      amount?: number;
      notes?: string;
    };
    if (!body.campaign_name?.trim() || body.amount === undefined) {
      return NextResponse.json(
        { error: "Campaign name and amount are required." },
        { status: 400 }
      );
    }

    const expense = await addTenantMarketingExpense(tenant.id, {
      spend_date: body.spend_date || new Date().toISOString().slice(0, 10),
      channel: body.channel || "Meta Ads",
      campaign_name: body.campaign_name,
      amount: Number(body.amount),
      notes: body.notes,
    });
    return NextResponse.json({ expense }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to log marketing expense." },
      { status: 400 }
    );
  }
}
