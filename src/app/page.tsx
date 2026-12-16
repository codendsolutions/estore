import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { CartProvider } from "@/components/storefront/CartProvider";
import { normalizeHomeBlocks, PageBlockRenderer } from "@/components/storefront/PageBlockRenderer";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import {
  getPaginatedProducts,
  getProductCategories,
  getTenantPageBySlug,
  getTenantPages,
  getTenantTestimonials,
  getTenantThemeSettings,
  resolveDefaultRootTenant,
  resolveTenantByHost,
} from "@/lib/data-service";
import { isPlatformRootHost, normalizeHost } from "@/lib/supabase/edge-tenant";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function RootStorefrontPage() {
  const h = await headers();
  const rawHost = h.get("x-forwarded-host") || h.get("host");
  const host = normalizeHost(rawHost);
  const isCustomOrDomainRoot = !isPlatformRootHost(host) || h.get("x-custom-domain") === "1";

  const tenant =
    (isCustomOrDomainRoot ? await resolveTenantByHost(rawHost) : null) ??
    (await resolveDefaultRootTenant());
  if (!tenant) {
    notFound();
  }

  const basePath = isCustomOrDomainRoot ? "" : `/store/${tenant.slug}`;
  const [pages, productsResult, theme, categories, testimonials] = await Promise.all([
    getTenantPages(tenant.id),
    getPaginatedProducts({
      tenantId: tenant.id,
      page: 1,
      limit: 12,
      onlyActive: true,
      includeFullDetails: false,
    }),
    getTenantThemeSettings(tenant.id),
    getProductCategories(tenant.id),
    getTenantTestimonials(tenant.id, { onlyPublished: true }),
  ]);
  const homePage = pages.find((p) => p.slug.toLowerCase() === "home") ?? (await getTenantPageBySlug(tenant.id, "home"));
  const navPages = pages
    .filter((p) => p.is_published !== false)
    .map((p) => ({ slug: p.slug, title: p.title }));

  const lock = getTenantLockState(tenant);
  const blocks = normalizeHomeBlocks(
    homePage?.blocks ?? [
      {
        id: "default-hero",
        type: "hero_banner" as const,
        data: {
          badge: tenant.name,
          headline: `The Art of ${tenant.name}`,
          subheadline: "Authentic | Natural | Clinical",
          ctaLabel: "Shop The Collection",
          ctaHref: "/shop",
          imageUrl: "/images/editorial-botanical-hero.jpg",
        },
      },
      {
        id: "default-grid",
        type: "product_grid" as const,
        data: {
          title: "Featured Products",
          subtitle: "Top picks & exclusive savings ready to order",
          limit: 8,
          onlyFeatured: false,
        },
      },
    ]
  );

  return (
    <CartProvider tenantSlug={tenant.slug}>
      <StorefrontShell
        tenant={tenant}
        theme={theme}
        basePath={basePath}
        categories={categories}
        navPages={navPages}
        lockedMessage={lock.locked ? lock.message : null}
      >
        <PageBlockRenderer
          blocks={blocks}
          products={productsResult.items}
          tenant={tenant}
          theme={theme}
          basePath={basePath}
          locked={lock.locked}
          testimonials={testimonials}
          isHomePage
          pageSlug="home"
        />
      </StorefrontShell>
    </CartProvider>
  );
}
