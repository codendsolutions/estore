# Velvet & Vow — Local Setup

## Database (Postgres via Docker)

```bash
npm install
npm run db:up       # starts Postgres in Docker (docker-compose.yml)
npm run db:migrate   # applies Prisma migrations
npm run db:seed      # seeds categories/products/orders from src/data/initialData.ts
npm run dev
```

- `npm run db:reset` — drops and recreates the database, then re-runs migrations (destructive, local dev only).
- Re-running `npm run db:seed` is safe — it upserts by id/slug/sku, so it never duplicates rows.
- The seed populates categories, products, orders, blog posts, and the single site-settings row (branding, contact, announcements) — everything the Admin Panel manages.

## Admin Panel

Open the store, click **Admin Panel** (top bar or footer), and sign in with the `ADMIN_PASSWORD` from `.env`. From there you can manage:

- **Products & Categories** — full create/edit/delete, stock, variants, SEO fields.
- **Orders** — status updates, courier/tracking info.
- **Blog** — posts are stored in the database now, not `src/data/blogData.ts`. That file is only the seed source for a fresh install.
- **Site Settings** — brand name, contact details, free-shipping threshold, and the announcement ticker (add/edit/reorder/remove lines). `src/config/site.ts` and `src/config/announcements.ts` are only fallback defaults (used for the first paint before the API responds, and to seed the database) — edit content from the Admin Panel, not those files.

All admin writes require the session cookie issued by `POST /api/admin/login`; public reads (catalog, blog, settings, order tracking) stay open.

### Seeding a cloud database (Vercel Postgres / Neon / Supabase)

Point `DATABASE_URL` in `.env` at the cloud connection string, then run the same command:

```bash
npm run db:migrate
npm run db:seed
```

This is the same seed script used for local dev — it just runs against whatever `DATABASE_URL` currently points to.

### Deployment note

This app is a long-running Express server (`server.ts`), not a set of serverless functions — it doesn't map cleanly onto Vercel's serverless model. Deploy the Express API to a Node host (Railway / Render / Fly) with the built frontend served statically, or convert the routes to serverless functions if you need to stay on Vercel. The Postgres/Prisma layer works the same either way.
