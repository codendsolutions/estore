"use client";

import { useState } from "react";
import Link from "next/link";
import { ShoppingBag, Sparkles, Tag } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { resolveVariantOfferPricing } from "@/lib/offer-utils";
import { formatCurrency } from "@/lib/utils";
import type { Product, ProductCardStyle } from "@/types/store";

export function ProductCard({
  product,
  currency,
  basePath,
  disabled,
  primaryColor = "#1d4332",
  accentColor = "#c5a869",
  promoHint,
  cardStyle = "classic",
}: {
  product: Product;
  currency: string;
  basePath: string;
  disabled?: boolean;
  primaryColor?: string;
  accentColor?: string;
  promoHint?: string | null;
  cardStyle?: ProductCardStyle;
}) {
  const { addItem } = useCart();
  const variants = product.variants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const activeVariant = variants.find((v) => v.id === selectedVariantId) ?? null;
  const { offerQty, offerTotalPrice, perUnitPrice } = resolveVariantOfferPricing(
    product.price,
    activeVariant
  );
  const price = offerTotalPrice;
  const compareAt = product.compare_at_price
    ? Number(product.compare_at_price) * offerQty
    : null;
  const hasDiscount = Boolean(compareAt && compareAt > price);
  const savings = hasDiscount && compareAt ? compareAt - price : 0;
  const discountPct = hasDiscount && compareAt ? Math.round((savings / compareAt) * 100) : 0;
  const effectiveStock = activeVariant ? Number(activeVariant.stock ?? 0) : Number(product.stock ?? 0);
  const variantCount = variants.length;

  function handleQuickAdd() {
    addItem({
      key: `${product.id}:${activeVariant?.id || "default"}`,
      productId: product.id,
      title: product.title,
      slug: product.slug,
      sku: activeVariant?.sku || product.sku,
      imageUrl: product.image_url,
      variantId: activeVariant?.id ?? null,
      variantName: activeVariant?.name ?? null,
      unitPrice: perUnitPrice,
      maxStock: effectiveStock,
      quantity: offerQty,
    });
  }

  const cardContainerClass =
    cardStyle === "rounded"
      ? "group flex flex-col overflow-hidden rounded-3xl border bg-white p-3.5 shadow-sm transition hover:shadow-md"
      : cardStyle === "minimal"
      ? "group flex flex-col overflow-hidden rounded-lg border border-slate-200/80 bg-white/80 p-2.5 transition hover:border-slate-300"
      : cardStyle === "elevated"
      ? "group flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white p-3.5 shadow-md transition hover:-translate-y-0.5 hover:shadow-xl"
      : "group flex flex-col overflow-hidden rounded-2xl border bg-white p-3 shadow-xs transition hover:shadow-md";

  const imageRadiusClass =
    cardStyle === "rounded"
      ? "rounded-2xl"
      : cardStyle === "minimal"
      ? "rounded-md"
      : "rounded-xl";

  return (
    <div
      className={cardContainerClass}
      style={
        cardStyle === "minimal" || cardStyle === "elevated"
          ? undefined
          : { borderColor: accentColor }
      }
    >
      <Link
        href={`${basePath}/products/${product.slug}`}
        prefetch={false}
        className={`relative aspect-[4/3] overflow-hidden bg-[#f2ece0] ${imageRadiusClass}`}
      >
        <img
          src={product.image_url}
          alt={product.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <span className="absolute left-2 top-2 max-w-[44%] truncate rounded-full bg-white/95 px-2 py-0.5 text-[9px] font-semibold tracking-wider uppercase text-slate-700 backdrop-blur">
          {product.category}
        </span>

        <div className="absolute right-2 top-2 flex max-w-[54%] flex-col items-end gap-1">
          {product.is_featured ? (
            <span
              className="inline-flex max-w-full items-center gap-1 truncate rounded-full border border-amber-300/60 px-2 py-0.5 text-[9px] font-semibold tracking-wider uppercase text-white shadow-xs"
              style={{ backgroundColor: primaryColor }}
            >
              <Sparkles className="h-2.5 w-2.5 shrink-0 text-amber-300" />
              <span className="truncate">Featured</span>
            </span>
          ) : (
            <span
              className={`inline-flex max-w-full items-center truncate rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-medium shadow-2xs backdrop-blur ${
                effectiveStock <= 0
                  ? "text-rose-600"
                  : effectiveStock <= 5
                    ? "text-amber-700"
                    : "text-emerald-700"
              }`}
            >
              Available Qty: {effectiveStock}
            </span>
          )}
        </div>
        {product.is_featured && (
          <span
            className={`absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-medium shadow-2xs backdrop-blur ${
              effectiveStock <= 0
                ? "text-rose-600"
                : effectiveStock <= 5
                  ? "text-amber-700"
                  : "text-emerald-700"
            }`}
          >
            Available Qty: {effectiveStock}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-3 text-center">
        <Link
          href={`${basePath}/products/${product.slug}`}
          prefetch={false}
          className="line-clamp-2 text-base font-semibold tracking-tight text-slate-900 hover:underline"
        >
          {product.title}
        </Link>
        <p
          className={`mt-1 text-xs leading-relaxed text-slate-600 ${
            variantCount > 0 ? "line-clamp-2" : "line-clamp-3"
          }`}
        >
          {product.short_description ||
            product.description ||
            `${product.category} essential crafted for everyday results.`}
        </p>

        {/* Rich Offer & Availability Highlights */}
        {variantCount > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1">
            <button
              type="button"
              onClick={() => setSelectedVariantId("")}
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                selectedVariantId === ""
                  ? "border-transparent text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
              style={selectedVariantId === "" ? { backgroundColor: primaryColor } : undefined}
            >
              Single
            </button>
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedVariantId(v.id)}
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                  selectedVariantId === v.id
                    ? "border-transparent text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
                style={
                  selectedVariantId === v.id ? { backgroundColor: primaryColor } : undefined
                }
              >
                {v.name}
              </button>
            ))}
          </div>
        )}

        <div className="mt-auto pt-3">
          <div className="mb-2.5 flex flex-wrap items-baseline justify-center gap-1.5">
            <span className="text-base font-bold tracking-wide" style={{ color: primaryColor }}>
              {formatCurrency(price, currency)}
            </span>
            {hasDiscount && compareAt && (
              <>
                <span className="text-xs text-slate-400 line-through">
                  {formatCurrency(compareAt, currency)}
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                  <Tag className="h-2.5 w-2.5 shrink-0" />
                  Save {formatCurrency(savings, currency)} · -{discountPct}%
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={disabled || effectiveStock <= 0}
              onClick={handleQuickAdd}
              style={
                disabled || effectiveStock <= 0 ? undefined : { backgroundColor: primaryColor }
              }
              className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-[11px] font-semibold tracking-wider uppercase text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <ShoppingBag className="h-3 w-3" />
              {effectiveStock <= 0 ? "Sold Out" : "Add to Cart"}
            </button>
            <Link
              href={`${basePath}/products/${product.slug}`}
              prefetch={false}
              className="inline-flex flex-1 items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Buy it now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
