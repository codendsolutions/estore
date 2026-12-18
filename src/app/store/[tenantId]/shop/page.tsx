import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PaginationControls } from "@/components/PaginationControls";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ShopFilterBar } from "@/components/storefront/ShopFilterBar";
import { getPaginatedProducts, getProductCategories, getTenantThemeSettings } from "@/lib/data-service";
import { buildPaginatedSeoMetadata } from "@/lib/seo-pagination";
import { formatCurrency } from "@/lib/utils";
import { getStorefrontRoutingContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const revalidate = 60;

type SortKey = "newest" | "price_asc" | "price_desc" | "title_asc";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { tenantId } = await params;
  const sp = await searchParams;
  const { tenant, basePath } = await getStorefrontRoutingContext(tenantId);
  if (!tenant) return { title: "Shop" };

  const page = Math.max(1, Number(sp.page || 1) || 1);
  const limit = Math.min(48, Math.max(1, Number(sp.limit || 12) || 12));
  const q = typeof sp.q === "string" ? sp.q : "";
  const category = typeof sp.category === "string" ? sp.category : "";
  const sort = (typeof sp.sort === "string" ? sp.sort : "newest") as SortKey;

  const result = await getPaginatedProducts({
    tenantId: tenant.id,
    page,
    limit,
    q,
    category,
    onlyActive: true,
    sort,
    includeFullDetails: false,
  });

  return buildPaginatedSeoMetadata({
    title: category ? `${category} | Shop ${tenant.name}` : `Shop All Products | ${tenant.name}`,
    description: tenant.seo_description || `Browse all products from ${tenant.name}.`,
    pathname: `${basePath}/shop`,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
    extraParams: { q, category, sort },
  });
}

export default async function StorefrontShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const { tenant, basePath } = await getStorefrontRoutingContext(tenantId);
  if (!tenant) notFound();

  const page = Math.max(1, Number(sp.page || 1) || 1);
  const limit = Math.min(48, Math.max(1, Number(sp.limit || 12) || 12));
  const q = typeof sp.q === "string" ? sp.q : "";
  const category = typeof sp.category === "string" ? sp.category : "all";
  const featured = sp.featured === "1";
  const sort = (typeof sp.sort === "string" ? sp.sort : "newest") as SortKey;

  const [paginated, categories, theme] = await Promise.all([
    getPaginatedProducts({
      tenantId: tenant.id,
      page,
      limit,
      q,
      category: category === "all" ? "" : category,
      onlyActive: true,
      onlyFeatured: featured,
      sort,
      includeFullDetails: false,
    }),
    getProductCategories(tenant.id),
    getTenantThemeSettings(tenant.id),
  ]);

  const primaryColor = theme?.theme_color || tenant.theme_color || "#1d4332";
  const accentColor = theme?.accent_color || tenant.accent_color || "#c5a869";
  const lock = getTenantLockState(tenant);
  const shopPath = `${basePath}/shop`;
  const activePromo = theme?.promo_codes?.find((p) => p.is_active);
  const promoHint = activePromo
    ? activePromo.discount_type === "percent"
      ? `Extra ${activePromo.discount_value}% Off • Code: ${activePromo.code}`
      : `Extra ${formatCurrency(activePromo.discount_value, tenant.currency)} Off • Code: ${activePromo.code}`
    : null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-row items-start justify-between gap-3 border-b border-[#dfd7c6] pb-5">
        <div className="min-w-0 flex-1">
          <h1
            className="font-editorial text-xl font-bold tracking-wide uppercase sm:text-3xl"
            style={{ color: primaryColor }}
          >
            {featured
              ? "Featured Products"
              : category !== "all"
                ? `${category} Collection`
                : "All Products"}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Showing {paginated.total} active products from {tenant.name}
          </p>
        </div>

        <ShopFilterBar
          shopPath={shopPath}
          q={q}
          category={category}
          sort={sort}
          featured={featured}
          limit={paginated.limit}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link
          href={`${shopPath}?page=1&limit=${paginated.limit}&featured=1${q ? `&q=${encodeURIComponent(q)}` : ""}`}
          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
            featured
              ? "text-white"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
          style={featured ? { backgroundColor: primaryColor } : undefined}
        >
          Featured Products
        </Link>
        <Link
          href={`${shopPath}?page=1&limit=${paginated.limit}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
          className={`rounded-full px-3 py-1 text-xs font-medium transition ${
            !featured && category === "all"
              ? "bg-slate-900 text-white"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          All
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat}
            href={`${shopPath}?page=1&limit=${paginated.limit}&category=${encodeURIComponent(cat)}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              !featured && category.toLowerCase() === cat.toLowerCase()
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {cat}
          </Link>
        ))}
      </div>

      {paginated.items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No products found matching your search or category filter.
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
              promoHint={promoHint}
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
          basePath={shopPath}
          queryParams={{ q, category, sort, ...(featured ? { featured: "1" } : {}) }}
          itemLabel="products"
        />
      </div>
    </div>
  );
}
