import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import { getTenantThemeSettings, updateTenantAndTheme } from "@/lib/data-service";
import { getTenantLockState } from "@/lib/tenant-lock";

export async function GET() {
  const guard = await requireAdminApiAccess("settings");
  if (!guard.ok) return guard.response;
  const { tenant } = guard;
  const theme = await getTenantThemeSettings(tenant.id);
  return NextResponse.json({ tenant, theme });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApiAccess("settings");
  if (!guard.ok) return guard.response;
  const { tenant } = guard;
  const lock = getTenantLockState(tenant);
  if (lock.locked) {
    return NextResponse.json({ error: lock.message }, { status: 403 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const updated = await updateTenantAndTheme(tenant.id, body);
    const theme = await getTenantThemeSettings(tenant.id);
    revalidatePath("/", "layout");
    return NextResponse.json({ tenant: updated, theme });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update settings." },
      { status: 400 }
    );
  }
}
