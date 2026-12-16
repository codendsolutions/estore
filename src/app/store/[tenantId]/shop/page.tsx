import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Search } from "lucide-react";
import { PaginationControls } from "@/components/PaginationControls";
import { ProductCard } from "@/components/storefront/ProductCard";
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
  const sort = (typeof sp.sort === "string" ? sp.sort : "newest") as SortKey;

  const [paginated, categories, theme] = await Promise.all([
    getPaginatedProducts({
      tenantId: tenant.id,
      page,
      limit,
      q,
      category: category === "all" ? "" : category,
      onlyActive: true,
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#dfd7c6] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1
            className="font-editorial text-2xl font-normal tracking-wide uppercase sm:text-3xl"
            style={{ color: primaryColor }}
          >
            {category !== "all" ? `${category} Collection` : "All Products"}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Showing {paginated.total} active products from {tenant.name}
          </p>
        </div>

        <form action={shopPath} method="GET" className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <input type="hidden" name="page" value="1" />
          <input type="hidden" name="limit" value={String(paginated.limit)} />
          {category !== "all" && <input type="hidden" name="category" value={category} />}
          <div className="relative min-w-[160px] flex-1 sm:flex-initial">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Search products..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-slate-900"
            />
          </div>
          <select
            name="sort"
            defaultValue={sort}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="title_asc">Name: A–Z</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            Apply
          </button>
        </form>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link
          href={`${shopPath}?page=1&limit=${paginated.limit}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
          className={`rounded-full px-3 py-1 text-xs font-medium transition ${
            category === "all"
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
              category.toLowerCase() === cat.toLowerCase()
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
          queryParams={{ q, category, sort }}
          itemLabel="products"
        />
      </div>
    </div>
  );
}
