import { NextResponse } from "next/server";
import { getSuperadminSession } from "@/lib/auth";
import { updateTenantSubscriptionOrState } from "@/lib/data-service";
import type { SubscriptionPlan, SubscriptionStatus } from "@/types/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSuperadminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      is_suspended?: boolean;
      subscription_plan?: SubscriptionPlan;
      subscription_status?: SubscriptionStatus;
      subscription_expires_at?: string;
      monthly_fee?: number;
      extendDays?: number;
      subdomain?: string | null;
      custom_domain?: string | null;
    };

    const updated = await updateTenantSubscriptionOrState(id, body);
    return NextResponse.json({ tenant: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update tenant." },
      { status: 400 }
    );
  }
}
