import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { normalizeHomeBlocks, PageBlockRenderer } from "@/components/storefront/PageBlockRenderer";
import {
  getPaginatedProducts,
  getTenantPageBySlug,
  getTenantTestimonials,
  getTenantThemeSettings,
} from "@/lib/data-service";
import { getRequestHostOrigin, getStorefrontRoutingContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}): Promise<Metadata> {
  const { tenantId } = await params;
  const [{ tenant, basePath }, { origin }] = await Promise.all([
    getStorefrontRoutingContext(tenantId),
    getRequestHostOrigin(),
  ]);
  if (!tenant) return { title: "Store Not Found" };
  const title = tenant.name;
  const description = tenant.seo_description || tenant.tagline;
  const canonical = `${origin}${basePath || "/"}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: tenant.name,
      type: "website",
    },
  };
}

export default async function StorefrontHomePage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;
  const { tenant, basePath } = await getStorefrontRoutingContext(tenantId);
  if (!tenant) notFound();

  const [homePage, productsResult, theme, testimonials] = await Promise.all([
    getTenantPageBySlug(tenant.id, "home"),
    getPaginatedProducts({
      tenantId: tenant.id,
      page: 1,
      limit: 12,
      onlyActive: true,
      includeFullDetails: false,
    }),
    getTenantThemeSettings(tenant.id),
    getTenantTestimonials(tenant.id, { onlyPublished: true }),
  ]);

  const lock = getTenantLockState(tenant);
  const blocks = normalizeHomeBlocks(
    homePage?.blocks ?? [
      {
        id: "default-hero",
        type: "hero_banner" as const,
        data: {
          badge: tenant.name,
          headline: "The Art of Botanical Glow",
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
  );
}
