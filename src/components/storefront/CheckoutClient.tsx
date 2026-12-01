"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, Tag, Truck } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { evaluatePromoCode, getCityCourierOptions } from "@/lib/checkout-pricing";
import { formatCurrency } from "@/lib/utils";
import type {
  CourierShippingRule,
  Order,
  PaymentMethod,
  PromoCodeRule,
} from "@/types/store";

export function CheckoutClient({
  tenantId,
  tenantName,
  currency,
  basePath,
  primaryColor,
  accentColor,
  shippingRules,
  promoCodes,
  lockedMessage,
}: {
  tenantId: string;
  tenantName: string;
  currency: string;
  basePath: string;
  primaryColor: string;
  accentColor: string;
  shippingRules: CourierShippingRule[];
  promoCodes: PromoCodeRule[];
  lockedMessage: string | null;
}) {
  const { items, subtotal, clearCart } = useCart();
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [selectedCourierId, setSelectedCourierId] = useState<string>("");

  const [promoInput, setPromoInput] = useState("");
  const [appliedPromoCode, setAppliedPromoCode] = useState<string>("");
  const [promoError, setPromoError] = useState("");

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const citySuggestions = useMemo(
    () =>
      Array.from(
        new Set(
          shippingRules
            .filter((r) => r.is_active !== false && r.city !== "*" && r.city.trim() !== "")
            .map((r) => r.city.trim())
        )
      ),
    [shippingRules]
  );

  const courierOptions = useMemo(
    () => getCityCourierOptions(shippingRules, city),
    [shippingRules, city]
  );

  useEffect(() => {
    if (courierOptions.length === 0) {
      setSelectedCourierId("");
      return;
    }
    if (!courierOptions.some((c) => c.id === selectedCourierId)) {
      setSelectedCourierId(courierOptions[0].id);
    }
  }, [courierOptions, selectedCourierId]);

  const activeCourier =
    courierOptions.find((c) => c.id === selectedCourierId) ?? courierOptions[0] ?? null;

  const promoResult = useMemo(() => {
    if (!appliedPromoCode) return { valid: false, promo: null, discountAmount: 0 };
    return evaluatePromoCode(promoCodes, appliedPromoCode, subtotal);
  }, [promoCodes, appliedPromoCode, subtotal]);

  const discountAmount = promoResult.valid ? promoResult.discountAmount : 0;
  const deliveryFee = city.trim() && activeCourier ? Number(activeCourier.fee) || 0 : 0;
  const grandTotal = Math.max(0, subtotal - discountAmount) + deliveryFee;

  function handleApplyPromo() {
    setPromoError("");
    const check = evaluatePromoCode(promoCodes, promoInput, subtotal);
    if (!check.valid || !check.promo) {
      setAppliedPromoCode("");
      setPromoError(check.error || "Invalid promo code.");
      return;
    }
    setAppliedPromoCode(check.promo.code);
    setPromoInput(check.promo.code);
  }

  function handleRemovePromo() {
    setAppliedPromoCode("");
    setPromoInput("");
    setPromoError("");
  }

  if (lockedMessage) {
    return (
      <div className="mx-auto max-w-xl rounded-lg border border-amber-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900">Checkout Temporarily Locked</h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">{lockedMessage}</p>
        <Link
          href={`${basePath}/shop`}
          className="mt-5 inline-flex rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Return to Catalog
        </Link>
      </div>
    );
  }

  if (placedOrder) {
    return (
      <div
        className="mx-auto max-w-xl rounded-lg border bg-white p-8 text-center shadow-xs"
        style={{ borderColor: accentColor }}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Order Confirmed!</h1>
        <p className="mt-1 text-xs text-slate-600">
          Thank you for shopping with {tenantName}. Your order reference is{" "}
          <strong className="text-slate-900">{placedOrder.order_number}</strong>.
        </p>
        <div className="mt-5 space-y-2 rounded-lg border border-[#e6decb] bg-[#faf7f2] p-4 text-left text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500">Customer &amp; City</span>
            <span className="font-medium text-slate-900">
              {placedOrder.customer_name} · {placedOrder.city}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Subtotal</span>
            <span className="text-slate-900">
              {formatCurrency(placedOrder.subtotal, currency)}
            </span>
          </div>
          {Number(placedOrder.discount_amount || 0) > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount ({placedOrder.promo_code})</span>
              <span>-{formatCurrency(Number(placedOrder.discount_amount), currency)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-slate-500">
              Delivery ({placedOrder.courier_company || "Standard Courier"})
            </span>
            <span className="text-slate-900">
              {formatCurrency(placedOrder.shipping_fee, currency)}
            </span>
          </div>
          <div className="flex justify-between border-t border-[#e6decb] pt-2 text-sm font-bold text-slate-900">
            <span>Total Paid / Payable</span>
            <span style={{ color: primaryColor }}>
              {formatCurrency(placedOrder.total_amount, currency)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment Mode</span>
            <span className="font-medium uppercase text-slate-900">
              {placedOrder.payment_method}
            </span>
          </div>
        </div>
        <Link
          href={`${basePath}/shop`}
          style={{ backgroundColor: primaryColor }}
          className="mt-6 inline-flex rounded-lg px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:opacity-90"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) {
      setError("Your bag is empty.");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/store/${tenantId}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
          shipping_address: shippingAddress,
          city,
          postal_code: postalCode,
          payment_method: paymentMethod,
          promo_code: appliedPromoCode || undefined,
          courier_rule_id: activeCourier?.id || undefined,
          notes,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
      const json = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !json.order) {
        setError(json.error || "Order submission failed.");
        return;
      }
      clearCart();
      setPlacedOrder(json.order);
    } catch {
      setError("Network error while placing order.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border bg-white p-6 shadow-xs lg:col-span-2"
        style={{ borderColor: accentColor }}
      >
        <div>
          <h1 className="text-lg font-semibold uppercase tracking-wide" style={{ color: primaryColor }}>
            1. Customer &amp; Shipping Address
          </h1>
          <p className="text-xs text-slate-500">
            Enter your city to calculate courier company delivery charges automatically.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Full Name *</label>
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Email Address *</label>
            <input
              type="email"
              required
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Phone Number *</label>
            <input
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+92 300 1234567"
              className="mt-1 w-full rounded-lg border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">City *</label>
            <input
              required
              list="checkout-city-list"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Lahore, Karachi, Islamabad"
              className="mt-1 w-full rounded-lg border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
            />
            <datalist id="checkout-city-list">
              {citySuggestions.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            {citySuggestions.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {citySuggestions.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCity(c)}
                    className={`rounded-lg border px-2 py-0.5 text-xs transition ${
                      city.trim().toLowerCase() === c.toLowerCase()
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-[#e6decb] bg-[#faf7f2] text-slate-700 hover:bg-[#f0e9da]"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">Shipping Address *</label>
            <input
              required
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Postal Code</label>
            <input
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
            />
          </div>
        </div>

        {/* Dynamic City-Wise Courier Delivery Selector */}
        <div className="rounded-lg border border-[#e6decb] bg-[#faf7f2] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-800">
            <Truck className="h-4 w-4" style={{ color: primaryColor }} />
            <span>2. Courier Delivery Company &amp; Charges</span>
          </div>

          {!city.trim() ? (
            <p className="mt-2 text-xs text-slate-500">
              Enter your city above to see available courier services and delivery charges.
            </p>
          ) : courierOptions.length === 0 ? (
            <p className="mt-2 text-xs text-emerald-700">
              Standard Courier — Free Delivery ({formatCurrency(0, currency)})
            </p>
          ) : (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {courierOptions.map((opt) => {
                const selected = activeCourier?.id === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedCourierId(opt.id)}
                    style={
                      selected
                        ? { borderColor: primaryColor, backgroundColor: "#ffffff" }
                        : undefined
                    }
                    className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs transition ${
                      selected
                        ? "ring-1 ring-inset ring-slate-900/10"
                        : "border-[#e6decb] bg-white/60 hover:bg-white"
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{opt.courier_name}</p>
                      <p className="text-xs text-slate-500">
                        {opt.city === "*" ? "Nationwide" : opt.city}
                        {opt.estimated_days ? ` · ${opt.estimated_days}` : ""}
                      </p>
                    </div>
                    <span className="font-bold" style={{ color: primaryColor }}>
                      {formatCurrency(opt.fee, currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-800">
            3. Select Payment Mode
          </label>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {[
              { id: "cod", label: "Cash on Delivery" },
              { id: "card", label: "Card Payment" },
              { id: "bank", label: "Bank Transfer" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPaymentMethod(m.id as PaymentMethod)}
                style={
                  paymentMethod === m.id ? { backgroundColor: primaryColor } : undefined
                }
                className={`rounded-lg border px-3 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                  paymentMethod === m.id
                    ? "border-transparent text-white"
                    : "border-[#e6decb] bg-white text-slate-700 hover:bg-[#faf7f2]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Delivery Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
          />
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || items.length === 0}
          style={loading || items.length === 0 ? undefined : { backgroundColor: primaryColor }}
          className="w-full rounded-lg px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90 disabled:bg-slate-300"
        >
          {loading
            ? "Placing Order..."
            : `Pay & Complete Order (${formatCurrency(grandTotal, currency)})`}
        </button>
      </form>

      {/* Order Summary with Promo / Discount, City Delivery & Grand Total */}
      <div
        className="h-fit space-y-4 rounded-2xl border bg-white p-6 shadow-xs"
        style={{ borderColor: accentColor }}
      >
        <h2
          className="text-base font-semibold uppercase tracking-wide"
          style={{ color: primaryColor }}
        >
          Order Summary
        </h2>

        <div className="space-y-3 border-b border-[#e6decb] pb-4">
          {items.length === 0 ? (
            <p className="text-xs text-slate-500">No items in bag.</p>
          ) : (
            items.map((item) => (
              <div key={item.key} className="flex items-center justify-between text-xs">
                <div className="min-w-0 pr-2">
                  <p className="truncate font-medium text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-500">
                    {item.variantName ? `${item.variantName} · ` : ""}Qty {item.quantity}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-slate-900">
                  {formatCurrency(item.unitPrice * item.quantity, currency)}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Promo / Discount Code Input */}
        <div className="space-y-2 border-b border-[#e6decb] pb-4">
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700">
            <Tag className="h-3.5 w-3.5" style={{ color: primaryColor }} />
            Promo / Discount Code
          </label>
          <div className="flex gap-2">
            <input
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              placeholder="e.g. CODEND10"
              className="flex-1 rounded-lg border border-[#e6decb] bg-[#faf7f2] px-3 py-1.5 font-mono text-xs uppercase text-slate-900 outline-none focus:border-slate-700"
            />
            {appliedPromoCode ? (
              <button
                type="button"
                onClick={handleRemovePromo}
                className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                Remove
              </button>
            ) : (
              <button
                type="button"
                onClick={handleApplyPromo}
                style={{ backgroundColor: primaryColor }}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-white hover:opacity-90"
              >
                Apply
              </button>
            )}
          </div>
          {promoCodes.some((p) => p.is_active !== false) && !appliedPromoCode && (
            <div className="flex flex-wrap gap-1.5 text-xs text-slate-500">
              <span>Available:</span>
              {promoCodes
                .filter((p) => p.is_active !== false)
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPromoInput(p.code)}
                    className="rounded-lg border border-[#e6decb] bg-[#faf7f2] px-2 py-0.5 font-mono text-xs font-semibold text-slate-800 hover:bg-[#f0e9da]"
                  >
                    {p.code}
                  </button>
                ))}
            </div>
          )}
          {promoError && <p className="text-xs text-red-600">{promoError}</p>}
          {promoResult.valid && promoResult.promo && (
            <p className="text-xs font-medium text-emerald-700">
              Applied {promoResult.promo.code} (
              {promoResult.promo.discount_type === "percent"
                ? `${promoResult.promo.discount_value}% off`
                : `${formatCurrency(promoResult.promo.discount_value, currency)} off`}
              )
            </p>
          )}
        </div>

        {/* Totals Breakdown */}
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between text-slate-600">
            <span>Subtotal</span>
            <span className="font-medium text-slate-900">
              {formatCurrency(subtotal, currency)}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>
              Discount{promoResult.valid && promoResult.promo ? ` (${promoResult.promo.code})` : ""}
            </span>
            <span className={discountAmount > 0 ? "font-semibold text-emerald-700" : "text-slate-500"}>
              {discountAmount > 0 ? `-${formatCurrency(discountAmount, currency)}` : formatCurrency(0, currency)}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>
              Delivery
              {city.trim() && activeCourier ? ` (${activeCourier.courier_name})` : ""}
            </span>
            <span className="font-medium text-slate-900">
              {!city.trim()
                ? "Enter city"
                : formatCurrency(deliveryFee, currency)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#e6decb] pt-3 text-base font-bold text-slate-900">
            <span>Total</span>
            <span style={{ color: primaryColor }}>
              {formatCurrency(grandTotal, currency)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
