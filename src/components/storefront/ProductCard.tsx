"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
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
}: {
  product: Product;
  currency: string;
  basePath: string;
  disabled?: boolean;
  primaryColor?: string;
  accentColor?: string;
}) {
  const { addItem } = useCart();
  const firstVariant = product.variants?.[0] ?? null;
  const price = Number(product.price) + Number(firstVariant?.priceDelta ?? 0);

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
      maxStock: firstVariant?.stock ?? product.stock,
      quantity: 1,
    });
  }

  return (
    <div
      className="group flex flex-col overflow-hidden rounded-sm border bg-white p-2.5 shadow-xs transition hover:shadow-md"
      style={{ borderColor: accentColor }}
    >
      <Link
        href={`${basePath}/products/${product.slug}`}
        className="relative aspect-[4/3] overflow-hidden bg-[#f2ece0]"
      >
        <img
          src={product.image_url}
          alt={product.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <span className="absolute left-2.5 top-2.5 bg-white/90 px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] uppercase text-slate-700 backdrop-blur">
          {product.category}
        </span>
      </Link>

      <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-3 text-center">
        <Link
          href={`${basePath}/products/${product.slug}`}
          className="font-editorial line-clamp-2 text-sm font-medium tracking-wide text-slate-900 hover:underline"
        >
          {product.title}
        </Link>
        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
          {product.description}
        </p>

        <div className="mt-auto pt-3">
          <div className="mb-2.5 flex items-baseline justify-center gap-2">
            <span className="text-xs font-bold tracking-wide" style={{ color: primaryColor }}>
              {formatCurrency(price, currency)}
            </span>
            {product.compare_at_price && product.compare_at_price > price && (
              <span className="text-[11px] text-slate-400 line-through">
                {formatCurrency(product.compare_at_price, currency)}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={disabled || product.stock <= 0}
            onClick={handleQuickAdd}
            style={disabled || product.stock <= 0 ? undefined : { backgroundColor: primaryColor }}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-sm px-3 py-2 text-[10px] font-semibold tracking-[0.14em] uppercase text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <ShoppingBag className="h-3 w-3" />
            {product.stock <= 0 ? "Sold Out" : "Add to Bag"}
          </button>
        </div>
      </div>
    </div>
  );
}
