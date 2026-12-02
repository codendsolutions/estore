import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import { addTenantMarketingExpense, getTenantRoiAnalytics } from "@/lib/data-service";
import { getTenantLockState } from "@/lib/tenant-lock";

export async function GET() {
  const guard = await requireAdminApiAccess("analytics");
  if (!guard.ok) return guard.response;
  const data = await getTenantRoiAnalytics(guard.tenant.id);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const guard = await requireAdminApiAccess("analytics");
  if (!guard.ok) return guard.response;
  const { tenant } = guard;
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
