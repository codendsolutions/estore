"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { formatCurrency } from "@/lib/utils";

export function BagPageClient({
  currency,
  basePath,
  primaryColor,
  accentColor,
  lockedMessage,
}: {
  currency: string;
  basePath: string;
  primaryColor: string;
  accentColor: string;
  lockedMessage: string | null;
}) {
  const { items, updateQty, removeItem, clearCart, totalCount, subtotal } = useCart();

  const freeShippingThreshold = currency === "PKR" ? 4500 : 75;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));

  if (items.length === 0) {
    return (
      <div
        className="mx-auto max-w-xl rounded-2xl border bg-white p-10 text-center shadow-xs"
        style={{ borderColor: accentColor }}
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#faf7f2]">
          <ShoppingBag className="h-6 w-6" style={{ color: primaryColor }} />
        </div>
        <h1
          className="font-editorial mt-4 text-2xl font-normal"
          style={{ color: primaryColor }}
        >
          Your Shopping Bag is Empty
        </h1>
        <p className="mt-2 text-xs text-slate-500">
          Explore our botanical formulations and add your favorites to begin checkout.
        </p>
        <Link
          href={`${basePath}/shop`}
          style={{ backgroundColor: primaryColor }}
          className="mt-6 inline-flex items-center gap-2 rounded-lg px-6 py-3 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90"
        >
          Browse Products
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <div className="flex items-center justify-between border-b border-[#dfd7c6] pb-3">
          <div>
            <h1
              className="font-editorial text-2xl font-normal uppercase tracking-wide"
              style={{ color: primaryColor }}
            >
              Your Bag ({totalCount})
            </h1>
            <p className="text-xs text-slate-500">Review quantities before proceeding to checkout.</p>
          </div>
          <button
            type="button"
            onClick={clearCart}
            className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500 hover:text-red-600"
          >
            Clear Bag
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.key}
              className="flex flex-col gap-4 rounded-2xl border bg-white p-4 shadow-xs sm:flex-row sm:items-center"
              style={{ borderColor: accentColor }}
            >
              <Link
                href={`${basePath}/products/${item.slug}`}
                className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#f2ece0]"
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="min-w-0 flex-1">
                <Link
                  href={`${basePath}/products/${item.slug}`}
                  className="font-editorial text-base font-medium text-slate-900 hover:underline"
                >
                  {item.title}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span>SKU: {item.sku}</span>
                  {item.variantName && (
                    <span className="rounded-md bg-[#faf7f2] px-2 py-0.5 font-medium text-slate-700">
                      {item.variantName}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs font-semibold" style={{ color: primaryColor }}>
                  {formatCurrency(item.unitPrice, currency)} each
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <span className="text-sm font-bold text-slate-900">
                  {formatCurrency(item.unitPrice * item.quantity, currency)}
                </span>

                <div className="flex items-center gap-2">
                  <div className="flex items-center rounded-lg border border-slate-200 bg-[#faf7f2]">
                    <button
                      type="button"
                      onClick={() => updateQty(item.key, item.quantity - 1)}
                      className="p-1.5 text-slate-700 hover:bg-black/5"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-8 text-center text-xs font-semibold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.key, item.quantity + 1)}
                      className="p-1.5 text-slate-700 hover:bg-black/5"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.key)}
                    aria-label={`Remove ${item.title}`}
                    className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-4">
        <div
          className="rounded-2xl border bg-white p-6 shadow-xs"
          style={{ borderColor: accentColor }}
        >
          <h2
            className="font-editorial text-lg font-normal uppercase tracking-wide"
            style={{ color: primaryColor }}
          >
            Order Summary
          </h2>

          <div className="mt-4 rounded-xl bg-[#faf7f2] p-3 text-xs">
            <p className="font-medium text-slate-800">
              {remainingForFreeShipping === 0
                ? "You unlocked complimentary shipping!"
                : `Add ${formatCurrency(remainingForFreeShipping, currency)} more for complimentary shipping`}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e6decb]">
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${progressPct}%`, backgroundColor: primaryColor }}
              />
            </div>
          </div>

          <div className="mt-5 space-y-2.5 border-b border-[#e6decb] pb-4 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Items ({totalCount})</span>
              <span>{formatCurrency(subtotal, currency)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span>{remainingForFreeShipping === 0 ? "Complimentary" : "Calculated at checkout"}</span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-sm font-bold text-slate-900">
            <span>Estimated Total</span>
            <span style={{ color: primaryColor }}>{formatCurrency(subtotal, currency)}</span>
          </div>

          <Link
            href={`${basePath}/checkout`}
            style={lockedMessage ? undefined : { backgroundColor: primaryColor }}
            className={`mt-5 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-xs font-semibold tracking-wider uppercase text-white transition ${
              lockedMessage ? "pointer-events-none bg-slate-300" : "hover:opacity-90"
            }`}
          >
            {lockedMessage ? "Checkout Locked" : "Proceed to Checkout"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <Link
            href={`${basePath}/shop`}
            className="mt-3 block text-center text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500 hover:text-slate-900"
          >
            Continue Shopping
          </Link>

          <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            <span>Secure Checkout · Cash on Delivery &amp; Card</span>
          </div>
        </div>
      </div>
    </div>
  );
}
