# AGENTS.md — CodEnd Multi-Tenant Store SaaS

Single source of truth for AI agents working in `D:\CodEnd Solutions\store`. Read this first before scanning the codebase.

## 1. Stack & Environment
- **Framework:** Next.js 15 (App Router), React 19, TypeScript 5, Tailwind CSS v4
- **Database:** Supabase PostgreSQL (RLS + service-role server client in `src/lib/supabase/server.ts`). Falls back to in-memory demo store (`src/lib/demo-store.ts`) when `SUPABASE_SERVICE_ROLE_KEY` is absent.
- **Media Storage:** Portable S3-compatible adapter in `src/lib/storage.ts` (`@aws-sdk/client-s3`). Supports **Cloudflare R2** today and **AWS S3 + CloudFront** tomorrow via `STORAGE_*` env vars; auto-falls back to Supabase Storage (`store-media` bucket) when unset.
- **Hosting:** Vercel (`main` auto-deploys to production, e.g. `https://www.skinorchard.com/`).
- **OS / Shell:** Windows PowerShell 5.1 (no `rg`, no `&&`/`||` chaining — use `;` and `$?`/`$LASTEXITCODE`, `Select-String`, `Get-ChildItem`).

## 2. Commands
Run inside `D:\CodEnd Solutions\store`:
- `npm run dev` — local dev server
- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — `eslint` (must have 0 errors before commit)
- `npm run build` — production Next.js build
- `node scripts/migrate-to-r2.mjs` — dry-run media migration from Supabase Storage to R2/S3 (add `--apply` to execute, `--tenant=<id>` for one tenant, `--optimize-logos` to compress >120KB logos to WebP)

## 3. Architecture (Multi-Tenant)
- Every table row and storage object is scoped by `tenant_id` (UUID).
- **Routing (`src/middleware.ts`):**
  - Custom domains (e.g. `www.skinorchard.com`) and subdomains rewrite transparently to `/store/[tenantId]/*`.
  - Admin routes: `/admin/*` (and `/store/[tenantId]/admin/*` rewritten to `/admin/*`).
  - Superadmin routes: `/superadmin/*`.
- **System JSON Configs (No DDL required):**
  - `readSystemJsonPage` / `writeSystemJsonPage` in `src/lib/data-service.ts` store tenant-scoped JSON configs in `tenant_pages` (with legacy fallback to `pages`) under hidden slugs (`SYSTEM_HIDDEN_SLUGS`):
    - `system-testimonials`
    - `system-social-links`
    - `system-product-meta`
    - `system-rewards-config`
    - `system-storefront-prefs` (`product_card_style`)
    - `system-customer-meta` (`avatar_url`, `saved_addresses`, `read_alert_ids`)
    - `system-refund-requests`
  - **Caching:** `SERVER_READ_CACHE_TTL_MS = 300_000` (5 min). Always call `invalidateTenantReadCaches(tenantId)` after tenant/theme/product/page mutations. `writeSystemJsonPage` updates `systemJsonPageCache` immediately.
- **Storage Key Format:** `${tenantId}/${folder}/${timestamp}-${rand}.${ext}`. Always upload via `uploadTenantAsset()` from `src/lib/storage.ts` with `optimizeImage: true` so large PNG/JPEG files (>120KB) auto-compress to WebP with `Cache-Control: public, max-age=31536000, immutable`.

## 4. Key Files Map
- `src/types/store.ts` — All TypeScript domain types
- `src/lib/data-service.ts` — Server data layer (Supabase + demo store + caches)
- `src/lib/storage.ts` — Portable S3/R2/Supabase media adapter + Sharp optimization
- `src/lib/rbac.ts` — `ADMIN_MODULES`, `ROLE_DEFAULT_PERMISSIONS`, permission checks
- `src/lib/tenant-context.ts` — Tenant resolution & `requireAdminApiAccess`
- `src/lib/offer-utils.ts` — Multi-offer variant pricing (`resolveVariantOfferPricing`)
- `src/components/storefront/StorefrontShell.tsx` — Fixed header, search, footer, WhatsApp CTA, loader
- `src/components/storefront/ProductCard.tsx` — Supports `cardStyle`: `classic | rounded | minimal | elevated`
- `src/components/storefront/CustomerAccountClient.tsx` — Customer portal (Dashboard, Orders, Refunds, Tracking, Address, Settings, Rewards, Shop, Checkout)
- `src/components/storefront/CheckoutClient.tsx` — Checkout with saved delivery address selector, promos, courier rules, rewards redemption
- `src/components/admin/AdminShell.tsx` — Fixed sidebar + header, RBAC nav groups, version, loader
- `src/components/admin/AdminRewardsClient.tsx` — Rewards program, active policies, Silver/Gold/Platinum streak tiers
- `src/components/admin/AdminSettingsClient.tsx` — Brand, theme, social links, couriers, promos, Product Card Style, domains

## 5. Non-Negotiable Rules
1. **Never push to `origin` when the user asks to test locally or work on a local-only branch.**
2. **Never break live multi-tenant flows or delete user/DB data.**
3. **Never commit `tsconfig.tsbuildinfo`:** run `git checkout -- tsconfig.tsbuildinfo 2>$null` before committing.
4. **Never store large base64 images in DB columns** (causes massive HTML & Supabase egress). Always use `uploadTenantAsset()`.
5. **Never add aggressive polling (< 60s).** Use 60–90s intervals with `document.visibilityState === "visible"` + immediate refresh after user mutations.
6. **Never expose or log `SUPABASE_SERVICE_ROLE_KEY`, `STORAGE_SECRET_ACCESS_KEY`, or session secrets.**
7. **Always verify** with `npm run typecheck`, `npm run lint` (0 errors), and `npm run build` after code changes.

## 6. Reference Docs
- Product requirements & flows: `docs/PRD.md`
- UI/UX & design system: `docs/DESIGN.md`
- Workspace agent rules: `.agents/rules/store-saas.md`
- Storage & egress runbook: `.agents/skills/store-egress-storage/SKILL.md`
