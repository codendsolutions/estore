import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import type { RecycleBinItem } from "@/types/store";

const recycleStore = new Map<string, RecycleBinItem[]>();

function getTenantBin(tenantId: string): RecycleBinItem[] {
  if (!recycleStore.has(tenantId)) {
    recycleStore.set(tenantId, []);
  }
  return recycleStore.get(tenantId)!;
}

export async function GET() {
  const guard = await requireAdminApiAccess("recycle_bin");
  if (!guard.ok) return guard.response;
  return NextResponse.json({ items: getTenantBin(guard.tenant.id) });
}

export async function POST(request: Request) {
  const guard = await requireAdminApiAccess("recycle_bin");
  if (!guard.ok) return guard.response;
  const body = (await request.json()) as Partial<RecycleBinItem>;
  if (!body.source || !body.title) {
    return NextResponse.json({ error: "source and title are required." }, { status: 400 });
  }
  const entry: RecycleBinItem = {
    id: `bin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tenant_id: guard.tenant.id,
    source: body.source,
    item_id: body.item_id || "",
    title: body.title,
    payload: body.payload || {},
    deleted_at: new Date().toISOString(),
    deleted_by: guard.session.email,
  };
  const bin = getTenantBin(guard.tenant.id);
  bin.unshift(entry);
  return NextResponse.json({ item: entry }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApiAccess("recycle_bin");
  if (!guard.ok) return guard.response;
  const body = (await request.json()) as { ids?: string[] };
  const ids = Array.isArray(body.ids) ? body.ids : [];
  if (ids.length === 0) {
    return NextResponse.json({ error: "ids array is required." }, { status: 400 });
  }
  const bin = getTenantBin(guard.tenant.id);
  const restored: RecycleBinItem[] = [];
  const remaining: RecycleBinItem[] = [];
  for (const item of bin) {
    if (ids.includes(item.id)) {
      restored.push(item);
    } else {
      remaining.push(item);
    }
  }
  recycleStore.set(guard.tenant.id, remaining);
  return NextResponse.json({ restored, count: restored.length });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApiAccess("recycle_bin");
  if (!guard.ok) return guard.response;
  const body = (await request.json().catch(() => ({}))) as { ids?: string[] };
  const ids = Array.isArray(body.ids) ? body.ids : [];
  if (ids.length === 0) {
    return NextResponse.json({ error: "ids array is required." }, { status: 400 });
  }
  const bin = getTenantBin(guard.tenant.id);
  const remaining = bin.filter((item) => !ids.includes(item.id));
  const deletedCount = bin.length - remaining.length;
  recycleStore.set(guard.tenant.id, remaining);
  return NextResponse.json({ deletedCount });
}
