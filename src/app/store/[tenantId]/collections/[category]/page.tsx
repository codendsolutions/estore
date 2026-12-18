import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PaginationControls } from "@/components/PaginationControls";
import { ProductCard } from "@/components/storefront/ProductCard";
import { getPaginatedProducts, getTenantThemeSettings } from "@/lib/data-service";
import { buildPaginatedSeoMetadata } from "@/lib/seo-pagination";
import { getStorefrontRoutingContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ tenantId: string; category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { tenantId, category } = await params;
  const sp = await searchParams;
  const { tenant, basePath } = await getStorefrontRoutingContext(tenantId);
  if (!tenant) return { title: "Collection" };

  const decodedCategory = decodeURIComponent(category);
  const page = Math.max(1, Number(sp.page || 1) || 1);
  const limit = Math.min(48, Math.max(1, Number(sp.limit || 12) || 12));

  const result = await getPaginatedProducts({
    tenantId: tenant.id,
    page,
    limit,
    category: decodedCategory,
    onlyActive: true,
    includeFullDetails: false,
  });

  return buildPaginatedSeoMetadata({
    title: `${decodedCategory.charAt(0).toUpperCase() + decodedCategory.slice(1)} Collection | ${tenant.name}`,
    description: `Explore ${decodedCategory} products from ${tenant.name}.`,
    pathname: `${basePath}/collections/${category}`,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
  });
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantId: string; category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tenantId, category } = await params;
  const sp = await searchParams;
  const { tenant, basePath } = await getStorefrontRoutingContext(tenantId);
  if (!tenant) notFound();

  const decodedCategory = decodeURIComponent(category);
  const page = Math.max(1, Number(sp.page || 1) || 1);
  const limit = Math.min(48, Math.max(1, Number(sp.limit || 12) || 12));

  const [paginated, theme] = await Promise.all([
    getPaginatedProducts({
      tenantId: tenant.id,
      page,
      limit,
      category: decodedCategory,
      onlyActive: true,
      includeFullDetails: false,
    }),
    getTenantThemeSettings(tenant.id),
  ]);

  const primaryColor = theme?.theme_color || tenant.theme_color || "#1d4332";
  const accentColor = theme?.accent_color || tenant.accent_color || "#c5a869";
  const lock = getTenantLockState(tenant);
  const collectionPath = `${basePath}/collections/${category}`;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex items-end justify-between border-b border-[#dfd7c6] pb-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em]" style={{ color: accentColor }}>
            Collection
          </p>
          <h1
            className="font-editorial text-2xl font-normal capitalize tracking-wide sm:text-3xl"
            style={{ color: primaryColor }}
          >
            {decodedCategory}
          </h1>
        </div>
        <Link
          href={`${basePath}/shop`}
          className="text-xs font-semibold uppercase tracking-[0.12em] hover:underline"
          style={{ color: primaryColor }}
        >
          View All Products →
        </Link>
      </div>

      {paginated.items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No active products in this collection yet.
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {paginated.items.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              currency={tenant.currency}
              basePath={basePath}
              disabled={lock.locked}
              primaryColor={primaryColor}
              accentColor={accentColor}
              cardStyle={theme?.product_card_style}
            />
          ))}
        </div>
      )}

      <div className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <PaginationControls
          page={paginated.page}
          limit={paginated.limit}
          total={paginated.total}
          totalPages={paginated.totalPages}
          basePath={collectionPath}
          itemLabel="products"
        />
      </div>
    </div>
  );
}
