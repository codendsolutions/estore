import type { CourierShippingRule, PromoCodeRule } from "@/types/store";

export function getCityCourierOptions(
  rules: CourierShippingRule[] | undefined,
  cityInput: string
): CourierShippingRule[] {
  const active = (rules ?? []).filter((r) => r.is_active !== false);
  const cleanCity = cityInput.trim().toLowerCase();
  if (!cleanCity) {
    return active.filter((r) => {
      const c = r.city.trim().toLowerCase();
      return c === "*" || c === "all" || c === "other";
    });
  }

  const exact = active.filter((r) => r.city.trim().toLowerCase() === cleanCity);
  if (exact.length > 0) return exact;

  return active.filter((r) => {
    const c = r.city.trim().toLowerCase();
    return c === "*" || c === "all" || c === "other";
  });
}

export function resolveCourierRule(
  rules: CourierShippingRule[] | undefined,
  cityInput: string,
  selectedRuleId?: string | null
): CourierShippingRule | null {
  const options = getCityCourierOptions(rules, cityInput);
  if (options.length === 0) return null;
  if (selectedRuleId) {
    const picked = options.find((o) => o.id === selectedRuleId);
    if (picked) return picked;
  }
  return options[0];
}

export function evaluatePromoCode(
  promos: PromoCodeRule[] | undefined,
  rawCode: string,
  subtotal: number
): {
  valid: boolean;
  promo: PromoCodeRule | null;
  discountAmount: number;
  error?: string;
} {
  const clean = rawCode.trim().toUpperCase();
  if (!clean) {
    return { valid: false, promo: null, discountAmount: 0, error: "Enter a promo code." };
  }

  const rule = (promos ?? []).find(
    (p) => p.is_active !== false && p.code.trim().toUpperCase() === clean
  );

  if (!rule) {
    return { valid: false, promo: null, discountAmount: 0, error: "Invalid or expired promo code." };
  }

  const minSub = Number(rule.min_subtotal || 0);
  if (subtotal < minSub) {
    return {
      valid: false,
      promo: null,
      discountAmount: 0,
      error: `Minimum order subtotal of ${minSub} required for ${rule.code}.`,
    };
  }

  const rawDiscount =
    rule.discount_type === "percent"
      ? Math.round((subtotal * Number(rule.discount_value || 0)) / 100)
      : Number(rule.discount_value || 0);

  const discountAmount = Math.max(0, Math.min(subtotal, rawDiscount));
  return { valid: true, promo: rule, discountAmount };
}

export function getRewardPointValue(currency: string): number {
  return currency.trim().toUpperCase() === "PKR" ? 5 : 0.5;
}

export function calculateRewardRedemption({
  requestedPoints,
  availablePoints,
  remainingSubtotal,
  pointValue,
}: {
  requestedPoints: number;
  availablePoints: number;
  remainingSubtotal: number;
  pointValue: number;
}): { redeemedPoints: number; rewardsDiscount: number } {
  const safeRequested = Math.max(0, Math.floor(Number(requestedPoints) || 0));
  const safeAvailable = Math.max(0, Math.floor(Number(availablePoints) || 0));
  const safeValue = Math.max(0.01, Number(pointValue) || 1);
  const maxBySubtotal = Math.max(0, Math.floor(Math.max(0, remainingSubtotal) / safeValue));
  const redeemedPoints = Math.min(safeRequested, safeAvailable, maxBySubtotal);
  const rewardsDiscount = Number((redeemedPoints * safeValue).toFixed(2));
  return { redeemedPoints, rewardsDiscount };
}
