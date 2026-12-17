import type { ProductVariant } from "@/types/store";

export function inferOfferQuantity(variant?: ProductVariant | null): number {
  if (!variant) return 1;
  if (typeof variant.quantity === "number" && variant.quantity >= 1) {
    return Math.floor(variant.quantity);
  }
  const name = (variant.name || "").toLowerCase();
  const buyGetMatch = name.match(/buy\s+(\d+)\s+get\s+(\d+)/i);
  if (buyGetMatch) {
    return Math.max(1, Number(buyGetMatch[1]) + Number(buyGetMatch[2]));
  }
  const packMatch = name.match(/(?:pack\s+of|set\s+of|combo\s+of)\s*(\d+)/i);
  if (packMatch) {
    return Math.max(1, Number(packMatch[1]));
  }
  const xMatch = name.match(/\b(\d+)\s*(?:x|pcs|pieces|units|bottles|bars)\b/i);
  if (xMatch) {
    return Math.max(1, Number(xMatch[1]));
  }
  return 1;
}

export function resolveVariantOfferPricing(
  basePrice: number,
  variant?: ProductVariant | null
): {
  offerQty: number;
  offerTotalPrice: number;
  perUnitPrice: number;
} {
  const safeBase = Number(basePrice) || 0;
  if (!variant) {
    return { offerQty: 1, offerTotalPrice: safeBase, perUnitPrice: safeBase };
  }
  const offerQty = inferOfferQuantity(variant);
  const offerTotalPrice = Math.max(0, safeBase + Number(variant.priceDelta ?? 0));
  const perUnitPrice =
    offerQty > 1 ? Number((offerTotalPrice / offerQty).toFixed(2)) : offerTotalPrice;
  return { offerQty, offerTotalPrice, perUnitPrice };
}
