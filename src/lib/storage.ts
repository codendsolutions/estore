import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { createSupabaseAdminClient, isServiceRoleConfigured } from "@/lib/supabase/server";

export type StorageProvider = "s3" | "supabase";

const DEFAULT_BUCKET = "store-media";
const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";

export interface StorageConfig {
  provider: StorageProvider;
  bucket: string;
  region: string;
  endpoint?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  publicBaseUrl?: string;
}

export function getStorageConfig(): StorageConfig {
  const explicit = (process.env.STORAGE_PROVIDER || "").trim().toLowerCase();
  const bucket = (process.env.STORAGE_BUCKET || DEFAULT_BUCKET).trim();
  const region = (process.env.STORAGE_REGION || "auto").trim();
  const endpoint = (process.env.STORAGE_ENDPOINT || "").trim() || undefined;
  const accessKeyId = (process.env.STORAGE_ACCESS_KEY_ID || "").trim() || undefined;
  const secretAccessKey = (process.env.STORAGE_SECRET_ACCESS_KEY || "").trim() || undefined;
  const publicBaseUrl = (process.env.STORAGE_PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "") || undefined;

  const hasS3Creds = Boolean(accessKeyId && secretAccessKey && publicBaseUrl);

  let provider: StorageProvider = "supabase";
  if (explicit === "supabase") {
    provider = "supabase";
  } else if (explicit === "s3" || explicit === "r2") {
    if (!hasS3Creds) {
      throw new Error(
        "STORAGE_PROVIDER is set to s3/r2, but STORAGE_ACCESS_KEY_ID, STORAGE_SECRET_ACCESS_KEY, or STORAGE_PUBLIC_BASE_URL is missing."
      );
    }
    provider = "s3";
  } else if (hasS3Creds) {
    provider = "s3";
  }

  return {
    provider,
    bucket,
    region,
    endpoint,
    accessKeyId,
    secretAccessKey,
    publicBaseUrl,
  };
}

export function isAnyStorageConfigured(): boolean {
  try {
    const cfg = getStorageConfig();
    if (cfg.provider === "s3") return true;
  } catch {
    return false;
  }
  return isServiceRoleConfigured();
}

let cachedS3Client: S3Client | null = null;
let cachedS3Signature = "";

function getS3Client(cfg: StorageConfig): S3Client {
  const sig = `${cfg.endpoint || "aws"}|${cfg.region}|${cfg.accessKeyId}`;
  if (cachedS3Client && cachedS3Signature === sig) {
    return cachedS3Client;
  }
  cachedS3Client = new S3Client({
    region: cfg.region,
    endpoint: cfg.endpoint,
    credentials: {
      accessKeyId: cfg.accessKeyId!,
      secretAccessKey: cfg.secretAccessKey!,
    },
    forcePathStyle: Boolean(cfg.endpoint),
  });
  cachedS3Signature = sig;
  return cachedS3Client;
}

export function sanitizeStorageFolder(folder: string): string {
  const clean = folder.replace(/[^a-zA-Z0-9_-]/g, "").trim();
  return clean || "general";
}

export function buildTenantStorageKey(
  tenantId: string,
  folder: string,
  ext: string,
  prefix = ""
): string {
  const safeTenant = tenantId.replace(/[^a-zA-Z0-9_-]/g, "");
  const safeFolder = sanitizeStorageFolder(folder);
  const safeExt = ext.replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "webp";
  const stamp = `${prefix}${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${safeTenant}/${safeFolder}/${stamp}.${safeExt}`;
}

export interface UploadTenantAssetInput {
  tenantId: string;
  folder: string;
  buffer: Buffer;
  contentType: string;
  ext: string;
  /** Optional explicit key (e.g. for 1:1 migration from Supabase to R2/S3). */
  explicitKey?: string;
  /** Optional filename prefix like "migrated-". */
  prefix?: string;
  /** Compress large raster images (>150KB PNG/JPEG) to WebP when sharp is available. */
  optimizeImage?: boolean;
  /** Override max width for optimization (defaults to 512 for branding, 1400 otherwise). */
  maxWidth?: number;
}

export interface UploadTenantAssetResult {
  key: string;
  url: string;
  provider: StorageProvider;
  contentType: string;
  bytes: number;
}

async function maybeOptimizeImage(
  buffer: Buffer,
  contentType: string,
  ext: string,
  maxWidth: number
): Promise<{ buffer: Buffer; contentType: string; ext: string }> {
  const normalized = contentType.toLowerCase();
  if (
    buffer.length <= 120 * 1024 ||
    (normalized !== "image/png" && normalized !== "image/jpeg" && normalized !== "image/jpg")
  ) {
    return { buffer, contentType, ext };
  }
  try {
    const sharpMod = await import("sharp");
    const sharp = sharpMod.default;
    const optimized = await sharp(buffer)
      .rotate()
      .resize({ width: maxWidth, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    if (optimized.length < buffer.length) {
      return { buffer: optimized, contentType: "image/webp", ext: "webp" };
    }
  } catch {
    // Fallback cleanly to original buffer if sharp is unavailable
  }
  return { buffer, contentType, ext };
}

export async function uploadTenantAsset(
  input: UploadTenantAssetInput
): Promise<UploadTenantAssetResult> {
  const cfg = getStorageConfig();
  const safeFolder = sanitizeStorageFolder(input.folder);
  let finalBuffer = input.buffer;
  let finalContentType = input.contentType || "application/octet-stream";
  let finalExt = input.ext || "webp";

  if (input.optimizeImage && !input.explicitKey) {
    const maxWidth = input.maxWidth ?? (safeFolder === "branding" ? 512 : 1400);
    const opt = await maybeOptimizeImage(finalBuffer, finalContentType, finalExt, maxWidth);
    finalBuffer = opt.buffer;
    finalContentType = opt.contentType;
    finalExt = opt.ext;
  }

  const key =
    input.explicitKey ||
    buildTenantStorageKey(input.tenantId, safeFolder, finalExt, input.prefix || "");

  if (cfg.provider === "s3") {
    const client = getS3Client(cfg);
    await client.send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        Body: finalBuffer,
        ContentType: finalContentType,
        CacheControl: IMMUTABLE_CACHE_CONTROL,
      })
    );
    return {
      key,
      url: `${cfg.publicBaseUrl}/${key}`,
      provider: "s3",
      contentType: finalContentType,
      bytes: finalBuffer.length,
    };
  }

  if (!isServiceRoleConfigured()) {
    throw new Error("No live storage provider is configured.");
  }

  const supabase = createSupabaseAdminClient();
  await supabase.storage.createBucket(cfg.bucket, { public: true }).catch(() => {});
  const { error } = await supabase.storage.from(cfg.bucket).upload(key, finalBuffer, {
    contentType: finalContentType,
    cacheControl: "31536000",
    upsert: true,
  });
  if (error) {
    throw new Error(error.message);
  }
  const { data } = supabase.storage.from(cfg.bucket).getPublicUrl(key);
  return {
    key,
    url: data.publicUrl,
    provider: "supabase",
    contentType: finalContentType,
    bytes: finalBuffer.length,
  };
}

export async function deleteTenantAsset(key: string): Promise<void> {
  if (!key) return;
  const cfg = getStorageConfig();
  if (cfg.provider === "s3") {
    const client = getS3Client(cfg);
    await client.send(
      new DeleteObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
      })
    );
    return;
  }
  if (!isServiceRoleConfigured()) return;
  const supabase = createSupabaseAdminClient();
  await supabase.storage.from(cfg.bucket).remove([key]);
}
