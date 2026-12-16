import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBlockRenderer } from "@/components/storefront/PageBlockRenderer";
import { getPaginatedProducts, getTenantPageBySlug, getTenantThemeSettings } from "@/lib/data-service";
import { getRequestHostOrigin, getStorefrontRoutingContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenantId: string; slug: string }>;
}): Promise<Metadata> {
  const { tenantId, slug } = await params;
  const [{ tenant, basePath }, { origin }] = await Promise.all([
    getStorefrontRoutingContext(tenantId),
    getRequestHostOrigin(),
  ]);
  if (!tenant) return { title: "Page" };
  const page = await getTenantPageBySlug(tenant.id, slug);
  const title = page?.seo_title || `${page?.title || slug} | ${tenant.name}`;
  const description = page?.seo_description || tenant.tagline;
  const canonical = `${origin}${basePath}/pages/${slug}`;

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

export default async function StorefrontCmsPage({
  params,
}: {
  params: Promise<{ tenantId: string; slug: string }>;
}) {
  const { tenantId, slug } = await params;
  const { tenant, basePath } = await getStorefrontRoutingContext(tenantId);
  if (!tenant) notFound();

  const [page, productsResult, theme] = await Promise.all([
    getTenantPageBySlug(tenant.id, slug),
    getPaginatedProducts({ tenantId: tenant.id, page: 1, limit: 8, onlyActive: true }),
    getTenantThemeSettings(tenant.id),
  ]);

  const lock = getTenantLockState(tenant);

  if ((!page || !page.is_published) && slug.toLowerCase() === "privacy") {
    return (
      <div className="py-4">
        <PageBlockRenderer
          blocks={[
            {
              id: "default-privacy",
              type: "rich_text",
              data: {
                title: `Privacy Policy — ${tenant.name}`,
                body: `${tenant.name} respects your privacy and protects your personal order and shipping information. Customer details collected at checkout are used solely for order fulfillment, delivery tracking, and customer support.`,
              },
            },
          ]}
          products={productsResult.items}
          tenant={tenant}
          theme={theme}
          basePath={basePath}
          locked={lock.locked}
        />
      </div>
    );
  }

  if (!page || !page.is_published) {
    notFound();
  }

  const slugLower = slug.toLowerCase();
  const hasProductGrid = Boolean(page?.blocks?.some((b) => b.type === "product_grid"));

  return (
    <div className="py-4">
      <PageBlockRenderer
        blocks={page.blocks}
        products={hasProductGrid ? productsResult.items : []}
        testimonials={[]}
        tenant={tenant}
        theme={theme}
        basePath={basePath}
        locked={lock.locked}
        isHomePage={false}
        pageSlug={slugLower}
      />
    </div>
  );
}
