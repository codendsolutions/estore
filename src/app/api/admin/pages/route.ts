import { NextResponse } from "next/server";
import { getActiveAdminContext } from "@/lib/tenant-context";
import { getTenantPages, upsertTenantPage } from "@/lib/data-service";
import { getTenantLockState } from "@/lib/tenant-lock";
import type { StorePage } from "@/types/store";

export async function GET() {
  const { tenant, session } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const pages = await getTenantPages(tenant.id);
  return NextResponse.json({ pages });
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
    const body = (await request.json()) as Partial<StorePage> & { slug?: string; title?: string };
    if (!body.slug?.trim() || !body.title?.trim()) {
      return NextResponse.json({ error: "Slug and title are required." }, { status: 400 });
    }
    const page = await upsertTenantPage(tenant.id, {
      ...body,
      slug: body.slug,
      title: body.title,
    });
    return NextResponse.json({ page });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save page." },
      { status: 400 }
    );
  }
}
