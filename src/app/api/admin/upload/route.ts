import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import {
  isAnyStorageConfigured,
  sanitizeStorageFolder,
  uploadTenantAsset,
} from "@/lib/storage";

export async function POST(request: Request) {
  const guard = await requireAdminApiAccess(["products", "pages", "settings"]);
  if (!guard.ok) return guard.response;
  const { tenant } = guard;

  if (!isAnyStorageConfigured()) {
    return NextResponse.json(
      { error: "Storage is not configured in demo mode." },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const folder = sanitizeStorageFolder(String(formData.get("folder") || "general"));
    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const ext = file.name.split(".").pop() || "webp";
    const result = await uploadTenantAsset({
      tenantId: tenant.id,
      folder,
      buffer: Buffer.from(arrayBuffer),
      contentType: file.type || "image/webp",
      ext,
      optimizeImage: true,
    });

    return NextResponse.json({
      url: result.url,
      provider: result.provider,
      bytes: result.bytes,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed." },
      { status: 500 }
    );
  }
}
