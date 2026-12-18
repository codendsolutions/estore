/**
 * Tenant-safe migration script: copies media from Supabase Storage (`store-media`)
 * to Cloudflare R2 / AWS S3 (preserving exact `${tenantId}/${folder}/${file}` keys),
 * optionally compresses huge branding/logo images, and updates DB URLs.
 *
 * Usage (Option 2 — run AFTER setting STORAGE_* env vars in .env.local):
 *   Dry run (default, no writes):
 *     node scripts/migrate-to-r2.mjs
 *   Single tenant dry run:
 *     node scripts/migrate-to-r2.mjs --tenant=<TENANT_UUID>
 *   Execute for real:
 *     node scripts/migrate-to-r2.mjs --apply
 *   Execute + optimize logos > 120KB to WebP (512px max width):
 *     node scripts/migrate-to-r2.mjs --apply --optimize-logos
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const args = new Set(process.argv.slice(2));
const APPLY = args.has("--apply");
const OPTIMIZE_LOGOS = args.has("--optimize-logos");
const SKIP_DB = args.has("--skip-db");
const tenantArg = [...args].find((a) => a.startsWith("--tenant="))?.split("=")[1]?.trim() || "";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STORAGE_BUCKET = process.env.STORAGE_BUCKET || "store-media";
const STORAGE_ENDPOINT = process.env.STORAGE_ENDPOINT || undefined;
const STORAGE_REGION = process.env.STORAGE_REGION || "auto";
const STORAGE_ACCESS_KEY_ID = process.env.STORAGE_ACCESS_KEY_ID;
const STORAGE_SECRET_ACCESS_KEY = process.env.STORAGE_SECRET_ACCESS_KEY;
const STORAGE_PUBLIC_BASE_URL = (process.env.STORAGE_PUBLIC_BASE_URL || "").replace(/\/+$/, "");

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
if (!STORAGE_ACCESS_KEY_ID || !STORAGE_SECRET_ACCESS_KEY || !STORAGE_PUBLIC_BASE_URL) {
  console.error(
    "Missing STORAGE_ACCESS_KEY_ID, STORAGE_SECRET_ACCESS_KEY, or STORAGE_PUBLIC_BASE_URL in .env.local"
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const s3 = new S3Client({
  region: STORAGE_REGION,
  endpoint: STORAGE_ENDPOINT,
  credentials: {
    accessKeyId: STORAGE_ACCESS_KEY_ID,
    secretAccessKey: STORAGE_SECRET_ACCESS_KEY,
  },
  forcePathStyle: Boolean(STORAGE_ENDPOINT),
});

const SUPABASE_PUBLIC_PREFIX = `${SUPABASE_URL.replace(/\/+$/, "")}/storage/v1/object/public/${STORAGE_BUCKET}/`;

async function listAllObjects(prefix = "") {
  const keys = [];
  let offset = 0;
  const limit = 100;
  while (true) {
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list(prefix, { limit, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw error;
    if (!data || data.length === 0) break;
    for (const item of data) {
      const full = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) {
        keys.push(...(await listAllObjects(full)));
      } else {
        keys.push(full);
      }
    }
    if (data.length < limit) break;
    offset += limit;
  }
  return keys;
}

async function existsInS3(key) {
  try {
    await s3.send(new HeadObjectCommand({ Bucket: STORAGE_BUCKET, Key: key }));
    return true;
  } catch {
    return false;
  }
}

async function main() {
  console.log(
    `Mode: ${APPLY ? "APPLY (writes enabled)" : "DRY RUN (no writes)"} | Bucket: ${STORAGE_BUCKET} | Tenant filter: ${tenantArg || "ALL"}`
  );
  const allKeys = await listAllObjects(tenantArg);
  console.log(`Found ${allKeys.length} object(s) in Supabase Storage.`);

  let sharp = null;
  if (OPTIMIZE_LOGOS) {
    try {
      sharp = (await import("sharp")).default;
    } catch {
      console.warn("sharp not available; skipping logo optimization.");
    }
  }

  let copied = 0;
  let skipped = 0;
  for (const key of allKeys) {
    const already = await existsInS3(key);
    if (already) {
      skipped++;
      continue;
    }
    if (!APPLY) {
      console.log(`[dry-run] copy ${key} -> ${STORAGE_PUBLIC_BASE_URL}/${key}`);
      copied++;
      continue;
    }
    const { data: blob, error } = await supabase.storage.from(STORAGE_BUCKET).download(key);
    if (error || !blob) {
      console.error(`Failed to download ${key}:`, error?.message);
      continue;
    }
    let buf = Buffer.from(await blob.arrayBuffer());
    let contentType = blob.type || "application/octet-stream";

    if (sharp && key.includes("/branding/") && buf.length > 120 * 1024) {
      const isPng = key.toLowerCase().endsWith(".png") || contentType.toLowerCase().includes("png");
      const pipeline = sharp(buf)
        .rotate()
        .resize({ width: 512, withoutEnlargement: true });
      const opt = isPng
        ? await pipeline.png({ compressionLevel: 9, palette: true, quality: 85 }).toBuffer()
        : await pipeline.webp({ quality: 82 }).toBuffer();
      if (opt.length < buf.length) {
        console.log(
          `Optimized logo ${key}: ${Math.round(buf.length / 1024)}KB -> ${Math.round(opt.length / 1024)}KB`
        );
        buf = opt;
        contentType = isPng ? "image/png" : "image/webp";
      }
    }

    await s3.send(
      new PutObjectCommand({
        Bucket: STORAGE_BUCKET,
        Key: key,
        Body: buf,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );
    console.log(`Copied ${key} (${Math.round(buf.length / 1024)}KB)`);
    copied++;
  }

  console.log(`Storage sync done: copied=${copied}, skipped=${skipped}`);

  if (SKIP_DB) {
    console.log("Skipping DB URL rewrite (--skip-db).");
    return;
  }

  // Update DB URLs from SUPABASE_PUBLIC_PREFIX -> STORAGE_PUBLIC_BASE_URL + "/"
  const replacementPrefix = `${STORAGE_PUBLIC_BASE_URL}/`;
  const rewrite = (val) => {
    if (typeof val !== "string") return val;
    return val.includes(SUPABASE_PUBLIC_PREFIX)
      ? val.replaceAll(SUPABASE_PUBLIC_PREFIX, replacementPrefix)
      : val;
  };
  const rewriteJson = (obj) => {
    if (!obj) return { value: obj, changed: false };
    const raw = JSON.stringify(obj);
    if (!raw.includes(SUPABASE_PUBLIC_PREFIX)) return { value: obj, changed: false };
    return {
      value: JSON.parse(raw.replaceAll(SUPABASE_PUBLIC_PREFIX, replacementPrefix)),
      changed: true,
    };
  };

  let dbUpdates = 0;

  // 1. tenants
  const tQuery = supabase.from("tenants").select("id, logo_url");
  if (tenantArg) tQuery.eq("id", tenantArg);
  const { data: tenants } = await tQuery;
  for (const t of tenants || []) {
    const next = rewrite(t.logo_url);
    if (next !== t.logo_url) {
      dbUpdates++;
      if (APPLY) await supabase.from("tenants").update({ logo_url: next }).eq("id", t.id);
      else console.log(`[dry-run] update tenants.logo_url for ${t.id}`);
    }
  }

  // 2. tenant_theme_settings
  const tsQuery = supabase.from("tenant_theme_settings").select("tenant_id, logo_url");
  if (tenantArg) tsQuery.eq("tenant_id", tenantArg);
  const { data: themes } = await tsQuery;
  for (const th of themes || []) {
    const next = rewrite(th.logo_url);
    if (next !== th.logo_url) {
      dbUpdates++;
      if (APPLY)
        await supabase
          .from("tenant_theme_settings")
          .update({ logo_url: next })
          .eq("tenant_id", th.tenant_id);
      else console.log(`[dry-run] update tenant_theme_settings.logo_url for ${th.tenant_id}`);
    }
  }

  // 3. products
  const pQuery = supabase.from("products").select("id, image_url, images");
  if (tenantArg) pQuery.eq("tenant_id", tenantArg);
  const { data: products } = await pQuery;
  for (const p of products || []) {
    const nextImg = rewrite(p.image_url);
    const nextImgs = Array.isArray(p.images) ? p.images.map(rewrite) : p.images;
    if (nextImg !== p.image_url || JSON.stringify(nextImgs) !== JSON.stringify(p.images)) {
      dbUpdates++;
      if (APPLY)
        await supabase
          .from("products")
          .update({ image_url: nextImg, images: nextImgs })
          .eq("id", p.id);
      else console.log(`[dry-run] update products media for ${p.id}`);
    }
  }

  // 4. tenant_pages (and legacy pages if present)
  for (const table of ["tenant_pages", "pages"]) {
    const pgQuery = supabase.from(table).select("id, blocks");
    if (tenantArg) pgQuery.eq("tenant_id", tenantArg);
    const { data: pages, error } = await pgQuery;
    if (error) continue;
    for (const pg of pages || []) {
      const { value, changed } = rewriteJson(pg.blocks);
      if (changed) {
        dbUpdates++;
        if (APPLY) await supabase.from(table).update({ blocks: value }).eq("id", pg.id);
        else console.log(`[dry-run] update ${table}.blocks for ${pg.id}`);
      }
    }
  }

  console.log(`DB rewrite complete: ${dbUpdates} row(s) ${APPLY ? "updated" : "would be updated"}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
