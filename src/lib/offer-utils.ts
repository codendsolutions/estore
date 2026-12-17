import type { ProductVariant } from "@/types/store";

export function inferOfferQuantities(variant?: ProductVariant | null): {
  totalQty: number;
  paidQty: number;
} {
  if (!variant) return { totalQty: 1, paidQty: 1 };
  const name = (variant.name || "").toLowerCase();
  const buyGetMatch = name.match(/buy\s+(\d+)\s+get\s+(\d+)/i);
  if (buyGetMatch) {
    const buyQty = Math.max(1, Number(buyGetMatch[1]));
    const freeQty = Math.max(0, Number(buyGetMatch[2]));
    const inferredTotal = buyQty + freeQty;
    const totalQty =
      typeof variant.quantity === "number" && variant.quantity >= 1
        ? Math.floor(variant.quantity)
        : inferredTotal;
    return { totalQty, paidQty: buyQty };
  }
  if (typeof variant.quantity === "number" && variant.quantity >= 1) {
    const q = Math.floor(variant.quantity);
    return { totalQty: q, paidQty: q };
  }
  const packMatch = name.match(/(?:pack\s+of|set\s+of|combo\s+of)\s*(\d+)/i);
  if (packMatch) {
    const q = Math.max(1, Number(packMatch[1]));
    return { totalQty: q, paidQty: q };
  }
  const xMatch = name.match(/\b(\d+)\s*(?:x|pcs|pieces|units|bottles|bars)\b/i);
  if (xMatch) {
    const q = Math.max(1, Number(xMatch[1]));
    return { totalQty: q, paidQty: q };
  }
  return { totalQty: 1, paidQty: 1 };
}

export function inferOfferQuantity(variant?: ProductVariant | null): number {
  return inferOfferQuantities(variant).totalQty;
}

export function resolveVariantOfferPricing(
  basePrice: number,
  variant?: ProductVariant | null
): {
  offerQty: number;
  paidQty: number;
  offerTotalPrice: number;
  perUnitPrice: number;
} {
  const safeBase = Number(basePrice) || 0;
  if (!variant) {
    return { offerQty: 1, paidQty: 1, offerTotalPrice: safeBase, perUnitPrice: safeBase };
  }
  const { totalQty, paidQty } = inferOfferQuantities(variant);
  const unitOfferPrice = Math.max(0, safeBase + Number(variant.priceDelta ?? 0));
  const offerTotalPrice = Number((unitOfferPrice * paidQty).toFixed(2));
  const perUnitPrice =
    totalQty > 1 ? Number((offerTotalPrice / totalQty).toFixed(2)) : offerTotalPrice;
  return { offerQty: totalQty, paidQty, offerTotalPrice, perUnitPrice };
}
