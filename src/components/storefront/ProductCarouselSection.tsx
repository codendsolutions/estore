"use client";

import { useEffect, useMemo, useState } from "react";
import { ProductCard } from "@/components/storefront/ProductCard";
import type { Product } from "@/types/store";

export function ProductCarouselSection({
  title,
  subtitle,
  products,
  basePath,
  currency,
  primaryColor,
  accentColor,
  showCategoryTabs = false,
}: {
  title: string;
  subtitle?: string;
  products: Product[];
  basePath: string;
  currency: string;
  primaryColor: string;
  accentColor: string;
  showCategoryTabs?: boolean;
}) {
  const categories = useMemo(() => {
    const cats = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
    return ["All", ...cats];
  }, [products]);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const filtered = useMemo(() => {
    if (!showCategoryTabs || selectedCategory === "All") return products;
    return products.filter(
      (p) => p.category.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [products, showCategoryTabs, selectedCategory]);

  useEffect(() => {
    setSlideIdx(0);
  }, [selectedCategory, filtered.length]);

  useEffect(() => {
    if (filtered.length <= 1 || paused) return;
    const t = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % filtered.length);
    }, 3000);
    return () => clearInterval(t);
  }, [filtered.length, paused]);

  if (products.length === 0) return null;

  const visibleCount = Math.min(4, filtered.length);

  return (
    <section
      className="border-b py-12"
      style={{ borderColor: "#e6decb" }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p
              className="text-[11px] font-semibold tracking-[0.2em] uppercase"
              style={{ color: accentColor }}
            >
              Curated Collection
            </p>
            <h2
              className="font-editorial mt-1 text-2xl font-bold tracking-wide uppercase"
              style={{ color: primaryColor }}
            >
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
          </div>

          {showCategoryTabs && categories.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    selectedCategory === cat
                      ? "text-white"
                      : "border border-[#dfd7c6] bg-white text-slate-700 hover:bg-[#f2ece0]"
                  }`}
                  style={
                    selectedCategory === cat ? { backgroundColor: primaryColor } : undefined
                  }
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: visibleCount }).map((_, offset) => {
            const product = filtered[(slideIdx + offset) % filtered.length];
            return (
              <ProductCard
                key={`${product.id}-${offset}`}
                product={product}
                basePath={basePath}
                currency={currency}
                primaryColor={primaryColor}
                accentColor={accentColor}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
