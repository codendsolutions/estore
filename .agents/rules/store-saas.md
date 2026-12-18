# Workspace Rules — Store SaaS (`D:\CodEnd Solutions\store`)

- Always read `AGENTS.md` first for architecture, key file paths, and commands.
- Respond concisely in Roman Urdu / Urdu-English mix when the user writes in Roman Urdu.
- **Git & Deploy Safety:**
  - Never run `git push` unless the user explicitly asks to deploy/push.
  - Never work directly on `main` when the user asks for a new branch or local-only testing.
  - Always discard `tsconfig.tsbuildinfo` before committing (`git checkout -- tsconfig.tsbuildinfo 2>$null`).
- **Windows PowerShell 5.1:**
  - Do not use `&&`, `||`, `rg`, `head`, `tail`, `rm -rf`, or `grep`. Use `;`, `$?`, `Select-String`, `Get-ChildItem`, and `Remove-Item`.
- **Multi-Tenant & Egress Discipline:**
  - Scope every DB query, cache key, and storage key by `tenant_id`.
  - Never save raw base64 images to DB; route all uploads through `uploadTenantAsset()` in `src/lib/storage.ts`.
  - Keep `Cache-Control: public, max-age=31536000, immutable` on uploaded media.
  - Keep background polling >= 60s and gated by `document.visibilityState === "visible"`.
  - Always call `invalidateTenantReadCaches(tenantId)` when mutating tenant/theme/product/page data.
- **Verification:**
  - Run `npm run typecheck`, `npm run lint` (0 errors), and `npm run build` before finishing code changes.
