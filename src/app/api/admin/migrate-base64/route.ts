import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import { invalidateTenantReadCaches } from "@/lib/data-service";
import { createSupabaseAdminClient, isServiceRoleConfigured } from "@/lib/supabase/server";

const BUCKET = "store-media";

async function uploadDataUrl(
  supabase: ReturnType<typeof createSupabaseAdminClient>,
  tenantId: string,
  folder: string,
  dataUrl: string
): Promise<string> {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) return dataUrl;
  const contentType = match[1];
  const base64 = match[2];
  const ext = contentType.split("/")[1]?.replace("jpeg", "jpg") || "png";
  const path = `${tenantId}/${folder}/migrated-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const buffer = Buffer.from(base64, "base64");

  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, {
    contentType,
    cacheControl: "31536000",
    upsert: true,
  });
  if (error) return dataUrl;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function POST() {
  const guard = await requireAdminApiAccess("settings");
  if (!guard.ok) return guard.response;
  const { tenant } = guard;

  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ migratedCount: 0, message: "Demo mode: no live Supabase Storage." });
  }

  const supabase = createSupabaseAdminClient();
  await supabase.storage.createBucket(BUCKET, { public: true }).catch(() => {});

  let migratedCount = 0;
  let nextLogoUrl: string | undefined;

  // 1. Migrate products.image_url & products.images
  const { data: products } = await supabase
    .from("products")
    .select("id, image_url, images")
    .eq("tenant_id", tenant.id);

  for (const p of products || []) {
    let changed = false;
    let nextImageUrl = p.image_url as string;
    if (typeof nextImageUrl === "string" && nextImageUrl.startsWith("data:image/")) {
      nextImageUrl = await uploadDataUrl(supabase, tenant.id, "products", nextImageUrl);
      changed = true;
      migratedCount++;
    }
    let nextImages = Array.isArray(p.images) ? (p.images as string[]) : undefined;
    if (nextImages) {
      const updatedImgs: string[] = [];
      for (const img of nextImages) {
        if (typeof img === "string" && img.startsWith("data:image/")) {
          updatedImgs.push(await uploadDataUrl(supabase, tenant.id, "products", img));
          changed = true;
          migratedCount++;
        } else {
          updatedImgs.push(img);
        }
      }
      nextImages = updatedImgs;
    }
    if (changed) {
      await supabase
        .from("products")
        .update({
          image_url: nextImageUrl,
          ...(nextImages ? { images: nextImages } : {}),
        })
        .eq("id", p.id);
    }
  }

  // 2. Migrate tenant_theme_settings.logo_url & tenants.logo_url
  const [{ data: themes }, { data: tenantRow }] = await Promise.all([
    supabase.from("tenant_theme_settings").select("id, logo_url").eq("tenant_id", tenant.id),
    supabase.from("tenants").select("id, logo_url").eq("id", tenant.id).maybeSingle(),
  ]);

  for (const t of themes || []) {
    if (typeof t.logo_url === "string" && t.logo_url.startsWith("data:image/")) {
      const url = await uploadDataUrl(supabase, tenant.id, "branding", t.logo_url);
      await supabase.from("tenant_theme_settings").update({ logo_url: url }).eq("id", t.id);
      if (!nextLogoUrl && !url.startsWith("data:image/")) nextLogoUrl = url;
      migratedCount++;
    }
  }
  if (typeof tenantRow?.logo_url === "string" && tenantRow.logo_url.startsWith("data:image/")) {
    const url = await uploadDataUrl(supabase, tenant.id, "branding", tenantRow.logo_url);
    await supabase.from("tenants").update({ logo_url: url }).eq("id", tenant.id);
    if (!nextLogoUrl && !url.startsWith("data:image/")) nextLogoUrl = url;
    migratedCount++;
  }

  // 3. Migrate base64 images stored inside tenant_pages (Before & After metadata & CMS page blocks)
  const { data: pages } = await supabase
    .from("tenant_pages")
    .select("id, slug, blocks")
    .eq("tenant_id", tenant.id);

  async function migrateJsonImages(val: unknown, folder: string): Promise<{ next: unknown; dirty: boolean }> {
    if (typeof val === "string" && val.startsWith("data:image/")) {
      const url = await uploadDataUrl(supabase, tenant.id, folder, val);
      if (url !== val) {
        migratedCount++;
        return { next: url, dirty: true };
      }
      return { next: val, dirty: false };
    }
    if (Array.isArray(val)) {
      let dirty = false;
      const arr: unknown[] = [];
      for (const item of val) {
        const res = await migrateJsonImages(item, folder);
        if (res.dirty) dirty = true;
        arr.push(res.next);
      }
      return { next: arr, dirty };
    }
    if (val && typeof val === "object") {
      let dirty = false;
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        const targetFolder = k === "before_after_image_url" ? "before-after" : folder;
        const res = await migrateJsonImages(v, targetFolder);
        if (res.dirty) dirty = true;
        out[k] = res.next;
      }
      return { next: out, dirty };
    }
    return { next: val, dirty: false };
  }

  for (const page of pages || []) {
    const folder = page.slug === "system-product-meta" ? "products" : "pages";
    const migrated = await migrateJsonImages(page.blocks, folder);
    if (migrated.dirty) {
      await supabase.from("tenant_pages").update({ blocks: migrated.next }).eq("id", page.id);
    }
  }

  invalidateTenantReadCaches(tenant.id);
  revalidatePath("/", "layout");
  return NextResponse.json({
    migratedCount,
    ...(nextLogoUrl ? { logoUrl: nextLogoUrl } : {}),
    message: `Migrated ${migratedCount} Base64 image(s) to Supabase Storage (store-media).`,
  });
}
