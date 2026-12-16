"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { formatCurrency } from "@/lib/utils";
import type { Product } from "@/types/store";

export function ProductDetailClient({
  product,
  currency,
  locked,
}: {
  product: Product;
  currency: string;
  locked: boolean;
}) {
  const { addItem } = useCart();
  const variants = product.variants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState<string>(variants[0]?.id || "");
  const [quantity, setQuantity] = useState(1);
  const gallery =
    product.images && product.images.length > 0
      ? product.images
      : product.image_url
        ? [product.image_url]
        : ["/images/cat-skincare-serum.jpg"];
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [manualInteractionCount, setManualInteractionCount] = useState(0);

  // Auto-slide gallery from right to left every 0.3s (300ms) when multiple images exist
  useEffect(() => {
    if (gallery.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveImageIdx((prev) => (prev + 1) % gallery.length);
    }, 300);
    return () => window.clearInterval(timer);
  }, [gallery.length, manualInteractionCount]);

  const safeIdx = activeImageIdx % gallery.length;
  const selectedVariant = variants.find((v) => v.id === selectedVariantId) ?? null;
  const price = Number(product.price) + Number(selectedVariant?.priceDelta ?? 0);
  const availableStock = selectedVariant ? selectedVariant.stock : product.stock;
  const shortDesc = product.short_description?.trim() || product.description || "";
  const longDesc = product.long_description?.trim() || "";
  const beforeAfterUrl = product.before_after_image_url?.trim() || "";

  function selectSlide(nextIdx: number) {
    setActiveImageIdx((nextIdx + gallery.length) % gallery.length);
    setManualInteractionCount((c) => c + 1);
  }

  function handleAddToCart() {
    addItem({
      key: `${product.id}:${selectedVariant?.id || "default"}`,
      productId: product.id,
      title: product.title,
      slug: product.slug,
      sku: selectedVariant?.sku || product.sku,
      imageUrl: product.image_url,
      variantId: selectedVariant?.id ?? null,
      variantName: selectedVariant?.name ?? null,
      unitPrice: price,
      maxStock: availableStock,
      quantity,
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 rounded-2xl border border-[#e6decb] bg-white p-4 shadow-xs sm:gap-8 sm:p-6 md:grid-cols-2 md:p-8">
        <div className="space-y-3">
          <div className="relative aspect-square overflow-hidden rounded-xl bg-slate-50">
            <div
              className="flex h-full w-full transition-transform duration-200 ease-linear"
              style={{ transform: `translateX(-${safeIdx * 100}%)` }}
            >
              {gallery.map((src, idx) => (
                <div key={`${idx}-${src.slice(0, 20)}`} className="h-full w-full shrink-0">
                  <img
                    src={src}
                    alt={`${product.title} ${idx + 1}`}
                    className="h-full w-full object-contain"
                  />
                </div>
              ))}
            </div>
            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() => selectSlide(safeIdx - 1)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-2 text-slate-800 shadow-sm transition hover:bg-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => selectSlide(safeIdx + 1)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-2 text-slate-800 shadow-sm transition hover:bg-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {gallery.map((src, i) => (
                <button
                  key={`${i}-${src.slice(0, 20)}`}
                  type="button"
                  onClick={() => selectSlide(i)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    i === safeIdx ? "border-slate-900" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={src} alt={`${product.title} ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col">
          <span className="inline-flex w-fit rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
            {product.category}
          </span>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {product.title}
          </h1>

          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-2xl font-bold text-slate-900">
              {formatCurrency(price, currency)}
            </span>
            {product.compare_at_price && product.compare_at_price > price && (
              <span className="text-sm text-slate-400 line-through">
                {formatCurrency(product.compare_at_price, currency)}
              </span>
            )}
          </div>

          {shortDesc && (
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {shortDesc}
            </p>
          )}

          {variants.length > 0 && (
            <div className="mt-6">
              <label className="block text-xs font-semibold text-slate-800">Select Option</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      selectedVariantId === v.id
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex w-fit items-center rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                -
              </button>
              <span className="w-8 text-center text-xs font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, availableStock), q + 1))}
                className="px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={locked || availableStock <= 0}
              onClick={handleAddToCart}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <ShoppingBag className="h-4 w-4" />
              {locked
                ? "Checkout Locked"
                : availableStock <= 0
                  ? "Out of Stock"
                  : "Add to Cart"}
            </button>
          </div>

          <div className="mt-5 flex items-center gap-1.5 text-xs text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {availableStock > 0
                ? `${availableStock} units in stock and ready to ship`
                : "Currently out of stock"}
            </span>
          </div>
        </div>
      </div>

      {beforeAfterUrl && (
        <div className="overflow-hidden rounded-2xl border border-[#e6decb] bg-white p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            Before &amp; After Effect
          </h2>
          <div className="mt-3 overflow-hidden rounded-xl border border-[#f0e9da] bg-[#faf7f2]">
            <img
              src={beforeAfterUrl}
              alt={`${product.title} Before & After Effect`}
              className="max-h-[460px] w-full object-contain"
            />
          </div>
        </div>
      )}

      {longDesc && (
        <div className="rounded-2xl border border-[#e6decb] bg-white p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            Product Details &amp; Benefits
          </h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {longDesc}
          </p>
        </div>
      )}
    </div>
  );
}
