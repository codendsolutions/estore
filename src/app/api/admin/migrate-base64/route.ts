import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApiAccess } from "@/lib/tenant-context";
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

  // 2. Migrate tenant_theme_settings.logo_url
  const { data: themes } = await supabase
    .from("tenant_theme_settings")
    .select("id, logo_url")
    .eq("tenant_id", tenant.id);

  for (const t of themes || []) {
    if (typeof t.logo_url === "string" && t.logo_url.startsWith("data:image/")) {
      const url = await uploadDataUrl(supabase, tenant.id, "branding", t.logo_url);
      await supabase.from("tenant_theme_settings").update({ logo_url: url }).eq("id", t.id);
      migratedCount++;
    }
  }

  revalidatePath("/", "layout");
  return NextResponse.json({
    migratedCount,
    message: `Migrated ${migratedCount} Base64 image(s) to Supabase Storage (store-media).`,
  });
}
