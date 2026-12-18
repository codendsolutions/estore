import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import { getRewardsConfig, updateRewardsConfig } from "@/lib/data-service";
import type { RewardsConfig } from "@/types/store";

export async function GET() {
  const guard = await requireAdminApiAccess("rewards");
  if (!guard.ok) return guard.response;
  const config = await getRewardsConfig(guard.tenant.id);
  return NextResponse.json({ config });
}

export async function PUT(request: Request) {
  const guard = await requireAdminApiAccess("rewards");
  if (!guard.ok) return guard.response;

  try {
    const body = (await request.json()) as { config?: RewardsConfig };
    if (!body.config) {
      return NextResponse.json({ error: "Rewards config is required." }, { status: 400 });
    }
    const saved = await updateRewardsConfig(guard.tenant.id, body.config);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, config: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save rewards config." },
      { status: 400 }
    );
  }
}
