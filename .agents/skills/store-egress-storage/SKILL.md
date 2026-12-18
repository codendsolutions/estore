---
name: store-egress-storage
description: Runbook for managing tenant media storage (Cloudflare R2 / AWS S3 / Supabase fallback), minimizing Supabase egress, and migrating existing assets via scripts/migrate-to-r2.mjs.
---

# Store Egress & Portable Storage Runbook

## 1. Environment Variables (`.env.local` & Vercel)
`src/lib/storage.ts` auto-detects `s3` when these are set (otherwise falls back to Supabase Storage):

```env
STORAGE_PROVIDER=s3
STORAGE_ENDPOINT=https://<CLOUDFLARE_ACCOUNT_ID>.r2.cloudflarestorage.com
STORAGE_REGION=auto
STORAGE_BUCKET=store-media
STORAGE_ACCESS_KEY_ID=<key>
STORAGE_SECRET_ACCESS_KEY=<secret>
STORAGE_PUBLIC_BASE_URL=https://media.yourdomain.com
```

### Shifting to AWS S3 + CloudFront Later (Zero Code Change)
1. Remove `STORAGE_ENDPOINT` (or set AWS endpoint) and set `STORAGE_REGION` (e.g. `ap-south-1`).
2. Update `STORAGE_ACCESS_KEY_ID` and `STORAGE_SECRET_ACCESS_KEY` to your AWS IAM credentials.
3. Copy bucket contents with `rclone copy r2:store-media s3:store-media` (or `aws s3 sync`).
4. Point the `media.yourdomain.com` CNAME to AWS CloudFront (zero DB URL updates required).

## 2. Migrating Existing Supabase Storage Assets (Option 2)
Always run a dry run first:

```powershell
cd "D:\CodEnd Solutions\store"
node scripts/migrate-to-r2.mjs
```

Single tenant dry run:
```powershell
node scripts/migrate-to-r2.mjs --tenant=<TENANT_UUID>
```

Apply migration + compress >120KB branding logos to WebP (512px max width):
```powershell
node scripts/migrate-to-r2.mjs --apply --optimize-logos
```

## 3. Egress Prevention Checklist
- Keep `SERVER_READ_CACHE_TTL_MS` at `300_000` (5 min) in `src/lib/data-service.ts`.
- Keep `systemJsonPageCache` populated on read/write and invalidated in `invalidateTenantReadCaches`.
- Keep polling intervals at `60_000`–`90_000` ms (`CustomerAccountClient`, `AdminOrdersClient`, `AdminProductsClient`).
- Keep `optimizeImage: true` on `uploadTenantAsset()` so large PNG/JPEG uploads convert to WebP automatically.
