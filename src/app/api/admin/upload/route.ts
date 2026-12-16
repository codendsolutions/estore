import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import { createSupabaseAdminClient, isServiceRoleConfigured } from "@/lib/supabase/server";

const BUCKET = "store-media";

export async function POST(request: Request) {
  const guard = await requireAdminApiAccess(["products", "pages", "settings"]);
  if (!guard.ok) return guard.response;
  const { tenant } = guard;

  if (!isServiceRoleConfigured()) {
    return NextResponse.json(
      { error: "Supabase Storage is not configured in demo mode." },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const folder = String(formData.get("folder") || "general").replace(/[^a-zA-Z0-9_-]/g, "");
    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    // Ensure bucket exists (ignore if already exists)
    await supabase.storage.createBucket(BUCKET, { public: true }).catch(() => {});

    const arrayBuffer = await file.arrayBuffer();
    const ext = file.name.split(".").pop() || "webp";
    const filePath = `${tenant.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(filePath, Buffer.from(arrayBuffer), {
        contentType: file.type || "image/webp",
        cacheControl: "31536000",
        upsert: true,
      });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(filePath);
    return NextResponse.json({ url: data.publicUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed." },
      { status: 500 }
    );
  }
}
