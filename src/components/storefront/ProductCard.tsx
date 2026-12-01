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
}: {
  product: Product;
  currency: string;
  basePath: string;
  disabled?: boolean;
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
    <div className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-slate-300">
      <Link
        href={`${basePath}/products/${product.slug}`}
        className="relative aspect-[4/3] overflow-hidden bg-slate-100"
      >
        <img
          src={product.image_url}
          alt={product.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-slate-700 backdrop-blur">
          {product.category}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-3.5">
        <Link
          href={`${basePath}/products/${product.slug}`}
          className="line-clamp-2 text-xs font-semibold text-slate-900 hover:underline sm:text-sm"
        >
          {product.title}
        </Link>
        <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{product.description}</p>

        <div className="mt-auto flex items-center justify-between pt-3">
          <div>
            <span className="text-sm font-bold text-slate-900">
              {formatCurrency(price, currency)}
            </span>
            {product.compare_at_price && product.compare_at_price > price && (
              <span className="ml-1.5 text-[11px] text-slate-400 line-through">
                {formatCurrency(product.compare_at_price, currency)}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={disabled || product.stock <= 0}
            onClick={handleQuickAdd}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <ShoppingBag className="h-3 w-3" />
            {product.stock <= 0 ? "Sold Out" : "Add"}
          </button>
        </div>
      </div>
    </div>
  );
}
