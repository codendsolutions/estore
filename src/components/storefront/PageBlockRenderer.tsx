import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import type { PageBlock, Product, Tenant } from "@/types/store";

export function PageBlockRenderer({
  blocks,
  products,
  tenant,
  basePath,
  locked,
}: {
  blocks: PageBlock[];
  products: Product[];
  tenant: Tenant;
  basePath: string;
  locked: boolean;
}) {
  return (
    <div className="space-y-10">
      {blocks.map((block) => {
        if (block.type === "hero_banner") {
          const href = block.data.ctaHref.startsWith("/")
            ? `${basePath}${block.data.ctaHref}`
            : block.data.ctaHref;
          return (
            <section
              key={block.id}
              className="mx-auto max-w-6xl px-4 pt-6 sm:px-6"
            >
              <div className="grid items-center gap-6 overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:grid-cols-2 md:p-10">
                <div>
                  {block.data.badge && (
                    <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700">
                      {block.data.badge}
                    </span>
                  )}
                  <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                    {block.data.headline}
                  </h1>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {block.data.subheadline}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href={href}
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      {block.data.ctaLabel}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`${basePath}/shop`}
                      className="inline-flex items-center rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View All Products
                    </Link>
                  </div>
                </div>
                <div className="aspect-[16/10] overflow-hidden rounded-xl bg-slate-100">
                  <img
                    src={block.data.imageUrl}
                    alt={block.data.headline}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </section>
          );
        }

        if (block.type === "feature_highlights") {
          return (
            <section key={block.id} className="mx-auto max-w-6xl px-4 sm:px-6">
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">{block.data.title}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {block.data.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <h3 className="text-xs font-semibold text-slate-900">{item.title}</h3>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          );
        }

        if (block.type === "product_grid") {
          let filtered = products.filter((p) => p.is_active);
          if (block.data.onlyFeatured) {
            filtered = filtered.filter((p) => p.is_featured);
          }
          if (block.data.categoryFilter) {
            filtered = filtered.filter(
              (p) => p.category.toLowerCase() === block.data.categoryFilter?.toLowerCase()
            );
          }
          const visible = filtered.slice(0, block.data.limit || 8);

          return (
            <section id="catalog" key={block.id} className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{block.data.title}</h2>
                  {block.data.subtitle && (
                    <p className="text-xs text-slate-500">{block.data.subtitle}</p>
                  )}
                </div>
                <Link
                  href={`${basePath}/shop`}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Browse Full Catalog →
                </Link>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {visible.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    currency={tenant.currency}
                    basePath={basePath}
                    disabled={locked}
                  />
                ))}
              </div>
            </section>
          );
        }

        if (block.type === "rich_text") {
          return (
            <section key={block.id} className="mx-auto max-w-4xl px-4 sm:px-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-lg font-bold text-slate-900">{block.data.title}</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {block.data.body}
                </p>
              </div>
            </section>
          );
        }

        if (block.type === "faq") {
          return (
            <section key={block.id} className="mx-auto max-w-4xl px-4 sm:px-6">
              <h2 className="text-lg font-bold text-slate-900">{block.data.title}</h2>
              <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {block.data.items.map((item, idx) => (
                  <div key={idx} className="p-4">
                    <h3 className="text-xs font-semibold text-slate-900">{item.question}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.answer}</p>
                  </div>
                ))}
              </div>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
