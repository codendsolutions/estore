import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import { getTenantPages, upsertTenantPage } from "@/lib/data-service";
import { getTenantLockState } from "@/lib/tenant-lock";
import type { StorePage } from "@/types/store";

export async function GET() {
  const guard = await requireAdminApiAccess("pages");
  if (!guard.ok) return guard.response;
  const pages = await getTenantPages(guard.tenant.id);
  return NextResponse.json({ pages });
}

export async function POST(request: Request) {
  const guard = await requireAdminApiAccess("pages");
  if (!guard.ok) return guard.response;
  const { tenant } = guard;
  const lock = getTenantLockState(tenant);
  if (lock.locked) {
    return NextResponse.json({ error: lock.message }, { status: 403 });
  }

  try {
    const body = (await request.json()) as Partial<StorePage> & { slug?: string; title?: string };
    if (!body.slug?.trim() || !body.title?.trim()) {
      return NextResponse.json({ error: "Slug and title are required." }, { status: 400 });
    }
    const page = await upsertTenantPage(tenant.id, {
      ...body,
      slug: body.slug,
      title: body.title,
    });
    revalidatePath("/", "layout");
    return NextResponse.json({ page });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save page." },
      { status: 400 }
    );
  }
}
