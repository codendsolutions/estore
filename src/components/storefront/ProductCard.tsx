"use client";

import Link from "next/link";
import { ShoppingBag, Sparkles, Tag } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { formatCurrency } from "@/lib/utils";
import type { Product } from "@/types/store";

export function ProductCard({
  product,
  currency,
  basePath,
  disabled,
  primaryColor = "#1d4332",
  accentColor = "#c5a869",
  promoHint,
}: {
  product: Product;
  currency: string;
  basePath: string;
  disabled?: boolean;
  primaryColor?: string;
  accentColor?: string;
  promoHint?: string | null;
}) {
  const { addItem } = useCart();
  const firstVariant = product.variants?.[0] ?? null;
  const price = Number(product.price) + Number(firstVariant?.priceDelta ?? 0);
  const compareAt = product.compare_at_price
    ? Number(product.compare_at_price) + Number(firstVariant?.priceDelta ?? 0)
    : null;
  const hasDiscount = Boolean(compareAt && compareAt > price);
  const savings = hasDiscount && compareAt ? compareAt - price : 0;
  const discountPct = hasDiscount && compareAt ? Math.round((savings / compareAt) * 100) : 0;
  const effectiveStock = firstVariant ? Number(firstVariant.stock ?? 0) : Number(product.stock ?? 0);
  const variantCount = product.variants?.length ?? 0;

  function handleQuickAdd() {
    addItem({
      key: `${product.id}:${firstVariant?.id || "default"}`,
      productId: product.id,
      title: product.title,
      slug: product.slug,
      sku: firstVariant?.sku || product.sku,
      imageUrl: product.image_url,
      variantId: firstVariant?.id ?? null,
      variantName: firstVariant?.name ?? null,
      unitPrice: price,
      maxStock: effectiveStock,
      quantity: 1,
    });
  }

  return (
    <div
      className="group flex flex-col overflow-hidden rounded-2xl border bg-white p-3 shadow-xs transition hover:shadow-md"
      style={{ borderColor: accentColor }}
    >
      <Link
        href={`${basePath}/products/${product.slug}`}
        className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#f2ece0]"
      >
        <img
          src={product.image_url}
          alt={product.title}
          className="h-full w-full object-contain p-2 transition duration-300 group-hover:scale-105"
        />
        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase text-slate-700 backdrop-blur">
          {product.category}
        </span>

        <div className="absolute right-2.5 top-2.5 flex flex-col items-end gap-1">
          {discountPct > 0 && (
            <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase text-white shadow-xs">
              {discountPct}% OFF
            </span>
          )}
          {product.is_featured && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-white shadow-xs"
              style={{ backgroundColor: primaryColor }}
            >
              <Sparkles className="h-2.5 w-2.5" />
              Featured
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-3 text-center">
        <Link
          href={`${basePath}/products/${product.slug}`}
          className="line-clamp-2 text-base font-semibold tracking-tight text-slate-900 hover:underline"
        >
          {product.title}
        </Link>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {product.description || `${product.category} essential crafted for everyday results.`}
        </p>

        {/* Rich Offer & Availability Highlights */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
          {savings > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              <Tag className="h-2.5 w-2.5" />
              Save {formatCurrency(savings, currency)}
            </span>
          )}
          {promoHint && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
              {promoHint}
            </span>
          )}
          {variantCount > 0 && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
              {variantCount} {variantCount === 1 ? "Option" : "Options"}
              {firstVariant ? ` • ${firstVariant.name}` : ""}
            </span>
          )}
        </div>

        <div className="mt-1.5 flex items-center justify-center gap-2 text-[11px]">
          <span
            className={`font-medium ${
              effectiveStock <= 0
                ? "text-rose-600"
                : effectiveStock <= 5
                  ? "text-amber-700"
                  : "text-emerald-700"
            }`}
          >
            {effectiveStock <= 0
              ? "Out of Stock"
              : effectiveStock <= 5
                ? `Only ${effectiveStock} left`
                : `In Stock (${effectiveStock})`}
          </span>
          <span className="text-slate-300">•</span>
          <span className="font-mono text-[10px] text-slate-500">
            SKU {firstVariant?.sku || product.sku}
          </span>
        </div>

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
                <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                  -{discountPct}%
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
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <ShoppingBag className="h-3 w-3" />
              {effectiveStock <= 0 ? "Sold Out" : "Add to Bag"}
            </button>
            <Link
              href={`${basePath}/products/${product.slug}`}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-2.5 py-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              View
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
