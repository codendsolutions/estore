import { NextResponse } from "next/server";
import { getActiveAdminContext, requireAdminApiAccess } from "@/lib/tenant-context";
import {
  createSupabaseAdminClient,
  isServiceRoleConfigured,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { RecycleBinItem } from "@/types/store";

const fallbackRecycleStore = new Map<string, RecycleBinItem[]>();

function hasLiveSupabase(): boolean {
  return isSupabaseServerConfigured() && isServiceRoleConfigured();
}

function getFallbackBin(tenantId: string): RecycleBinItem[] {
  if (!fallbackRecycleStore.has(tenantId)) {
    fallbackRecycleStore.set(tenantId, []);
  }
  return fallbackRecycleStore.get(tenantId)!;
}

export async function GET() {
  const guard = await requireAdminApiAccess("recycle_bin");
  if (!guard.ok) return guard.response;

  if (!hasLiveSupabase()) {
    return NextResponse.json({ items: getFallbackBin(guard.tenant.id) });
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("recycle_bin_items")
    .select("*")
    .eq("tenant_id", guard.tenant.id)
    .order("deleted_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ items: (data || []) as RecycleBinItem[] });
}

// Any authenticated tenant admin/staff user who deletes a record can archive it to the tenant Recycle Bin
export async function POST(request: Request) {
  const { tenant, session } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as Partial<RecycleBinItem>;
  if (!body.source || !body.title) {
    return NextResponse.json({ error: "source and title are required." }, { status: 400 });
  }

  const entryBase = {
    tenant_id: tenant.id,
    source: body.source,
    item_id: body.item_id || "",
    title: body.title,
    payload: body.payload || {},
    deleted_by: session.email,
    deleted_at: new Date().toISOString(),
  };

  if (!hasLiveSupabase()) {
    const entry: RecycleBinItem = {
      id: `bin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...entryBase,
    };
    const bin = getFallbackBin(tenant.id);
    bin.unshift(entry);
    return NextResponse.json({ item: entry }, { status: 201 });
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("recycle_bin_items")
    .insert(entryBase)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ item: data as RecycleBinItem }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApiAccess("recycle_bin");
  if (!guard.ok) return guard.response;

  const body = (await request.json()) as { ids?: string[] };
  const ids = Array.isArray(body.ids) ? body.ids : [];
  if (ids.length === 0) {
    return NextResponse.json({ error: "ids array is required." }, { status: 400 });
  }

  if (!hasLiveSupabase()) {
    const bin = getFallbackBin(guard.tenant.id);
    const restored: RecycleBinItem[] = [];
    const remaining: RecycleBinItem[] = [];
    for (const item of bin) {
      if (ids.includes(item.id)) restored.push(item);
      else remaining.push(item);
    }
    fallbackRecycleStore.set(guard.tenant.id, remaining);
    return NextResponse.json({ restored, count: restored.length });
  }

  const supabase = createSupabaseAdminClient();
  const { data: rows, error: fetchErr } = await supabase
    .from("recycle_bin_items")
    .select("*")
    .eq("tenant_id", guard.tenant.id)
    .in("id", ids);

  if (fetchErr) {
    return NextResponse.json({ error: fetchErr.message }, { status: 400 });
  }

  const restored = (rows || []) as RecycleBinItem[];
  if (restored.length > 0) {
    const { error: delErr } = await supabase
      .from("recycle_bin_items")
      .delete()
      .eq("tenant_id", guard.tenant.id)
      .in("id", restored.map((r) => r.id));

    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 400 });
    }
  }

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

  if (!hasLiveSupabase()) {
    const bin = getFallbackBin(guard.tenant.id);
    const remaining = bin.filter((item) => !ids.includes(item.id));
    const deletedCount = bin.length - remaining.length;
    fallbackRecycleStore.set(guard.tenant.id, remaining);
    return NextResponse.json({ deletedCount });
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("recycle_bin_items")
    .delete()
    .eq("tenant_id", guard.tenant.id)
    .in("id", ids)
    .select("id");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ deletedCount: (data || []).length });
}
