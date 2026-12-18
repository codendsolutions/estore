"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Gift, Lock, Tag, Truck, User } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { PhoneNumberInput } from "@/components/ui/PhoneNumberInput";
import {
  calculateRewardRedemption,
  evaluatePromoCode,
  getCityCourierOptions,
  getRewardPointValue,
} from "@/lib/checkout-pricing";
import { formatCurrency } from "@/lib/utils";
import type {
  CourierShippingRule,
  CustomerAccount,
  CustomerPointsSummary,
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
  initialCustomer = null,
  initialPointsSummary = null,
  embeddedInPortal = false,
  onOrderPlacedInPortal,
  onViewOrdersInPortal,
  onContinueShoppingInPortal,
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
  initialCustomer?: CustomerAccount | null;
  initialPointsSummary?: CustomerPointsSummary | null;
  embeddedInPortal?: boolean;
  onOrderPlacedInPortal?: (order: Order, nextPoints?: CustomerPointsSummary) => void;
  onViewOrdersInPortal?: () => void;
  onContinueShoppingInPortal?: () => void;
}) {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCart();

  const [activeCustomer, setActiveCustomer] = useState<CustomerAccount | null>(initialCustomer);
  const [pointsSummary, setPointsSummary] = useState<CustomerPointsSummary | null>(
    initialPointsSummary
  );
  const initialDefaultAddr =
    initialCustomer?.saved_addresses?.find((a) => a.is_default) ||
    initialCustomer?.saved_addresses?.[0] ||
    null;
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    initialDefaultAddr?.id || ""
  );

  // Guest 1st-time account creation vs Returning customer login
  const [guestMode, setGuestMode] = useState<"signup" | "login">("signup");
  const [accountPassword, setAccountPassword] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);

  const [customerName, setCustomerName] = useState(
    initialDefaultAddr?.recipient_name || initialCustomer?.full_name || ""
  );
  const [customerEmail, setCustomerEmail] = useState(initialCustomer?.email || "");
  const [customerPhone, setCustomerPhone] = useState(
    initialDefaultAddr?.phone || initialCustomer?.phone || ""
  );
  const [shippingAddress, setShippingAddress] = useState(
    initialDefaultAddr?.address || initialCustomer?.address || ""
  );
  const [city, setCity] = useState(
    initialDefaultAddr?.city || initialCustomer?.city || ""
  );
  const [postalCode, setPostalCode] = useState("");
  const [selectedCourierId, setSelectedCourierId] = useState<string>("");

  const [promoInput, setPromoInput] = useState("");
  const [appliedPromoCode, setAppliedPromoCode] = useState<string>("");
  const [promoError, setPromoError] = useState("");

  const [pointsToRedeem, setPointsToRedeem] = useState<number>(0);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [createdAccountNow, setCreatedAccountNow] = useState(false);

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
  const pointValue = pointsSummary?.pointValue ?? getRewardPointValue(currency);
  const availablePoints = pointsSummary?.availablePoints ?? 0;

  const rewardEval = useMemo(
    () =>
      calculateRewardRedemption({
        requestedPoints: activeCustomer ? pointsToRedeem : 0,
        availablePoints,
        remainingSubtotal: Math.max(0, subtotal - discountAmount),
        pointValue,
      }),
    [activeCustomer, pointsToRedeem, availablePoints, subtotal, discountAmount, pointValue]
  );

  const rewardsDiscount = rewardEval.rewardsDiscount;
  const redeemedPoints = rewardEval.redeemedPoints;
  const deliveryFee = city.trim() && activeCourier ? Number(activeCourier.fee) || 0 : 0;
  const grandTotal =
    Math.max(0, subtotal - discountAmount - rewardsDiscount) + deliveryFee;

  async function handleReturningSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoginBusy(true);
    try {
      const res = await fetch(`/api/store/${tenantId}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "login",
          email: loginEmail,
          password: loginPassword,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setLoginError(json.error || "Invalid email or password.");
        return;
      }

      const portalRes = await fetch(`/api/store/${tenantId}/auth`);
      const portalJson = (await portalRes.json()) as {
        authenticated?: boolean;
        profile?: CustomerAccount | null;
        pointsSummary?: CustomerPointsSummary;
      };
      if (portalJson.authenticated && portalJson.profile) {
        const defAddr =
          portalJson.profile.saved_addresses?.find((a) => a.is_default) ||
          portalJson.profile.saved_addresses?.[0];
        setActiveCustomer(portalJson.profile);
        setPointsSummary(portalJson.pointsSummary ?? null);
        setSelectedAddressId(defAddr?.id || "");
        setCustomerName(defAddr?.recipient_name || portalJson.profile.full_name || "");
        setCustomerEmail(portalJson.profile.email || "");
        setCustomerPhone(defAddr?.phone || portalJson.profile.phone || "");
        setCity(defAddr?.city || portalJson.profile.city || "");
        setShippingAddress(defAddr?.address || portalJson.profile.address || "");
        setLoginPassword("");
        router.refresh();
      }
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoginBusy(false);
    }
  }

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

  function handleRedeemMax() {
    const maxUsable = Math.min(
      availablePoints,
      Math.floor(Math.max(0, subtotal - discountAmount) / pointValue)
    );
    setPointsToRedeem(maxUsable);
  }

  if (lockedMessage) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900">Checkout Temporarily Locked</h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">{lockedMessage}</p>
        {embeddedInPortal && onContinueShoppingInPortal ? (
          <button
            type="button"
            onClick={onContinueShoppingInPortal}
            className="mt-5 inline-flex rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Back to Products
          </button>
        ) : (
          <Link
            href={`${basePath}/shop`}
            className="mt-5 inline-flex rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Return to Catalog
          </Link>
        )}
      </div>
    );
  }

  if (placedOrder) {
    return (
      <div
        className="mx-auto max-w-xl rounded-2xl border bg-white p-8 text-center shadow-xs"
        style={{ borderColor: accentColor }}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Order Confirmed!</h1>
        <p className="mt-1 text-xs text-slate-600">
          Thank you for shopping with {tenantName}. Order reference:{" "}
          <strong className="text-slate-900">{placedOrder.order_number}</strong>.
        </p>
        {placedOrder.tracking_number && (
          <p className="mt-1.5 text-xs text-slate-700">
            Tracking #:{" "}
            <code className="rounded bg-slate-100 px-2 py-0.5 font-mono font-bold text-slate-900">
              {placedOrder.tracking_number}
            </code>
          </p>
        )}
        {createdAccountNow && (
          <p className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            Your Customer Account has been created and signed in! Manage all orders and rewards inside your Customer Portal.
          </p>
        )}

        <div className="mt-5 space-y-2 rounded-xl border border-[#e6decb] bg-[#faf7f2] p-4 text-left text-xs">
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
              <span>Promo Discount ({placedOrder.promo_code})</span>
              <span>-{formatCurrency(Number(placedOrder.discount_amount), currency)}</span>
            </div>
          )}
          {Number(placedOrder.rewards_discount || 0) > 0 && (
            <div className="flex justify-between text-amber-800">
              <span>Rewards Redeemed ({placedOrder.rewards_points_redeemed} pts)</span>
              <span>-{formatCurrency(Number(placedOrder.rewards_discount), currency)}</span>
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
          {Number(placedOrder.rewards_points_earned || 0) > 0 && (
            <div className="flex justify-between font-medium text-emerald-700">
              <span>Rewards Earned</span>
              <span>+{placedOrder.rewards_points_earned} pts</span>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {embeddedInPortal && onViewOrdersInPortal ? (
            <>
              <button
                type="button"
                onClick={onViewOrdersInPortal}
                style={{ backgroundColor: primaryColor }}
                className="inline-flex rounded-xl px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:opacity-90"
              >
                View My Orders
              </button>
              {onContinueShoppingInPortal && (
                <button
                  type="button"
                  onClick={onContinueShoppingInPortal}
                  className="inline-flex rounded-xl border border-[#e6decb] bg-[#faf7f2] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-800 hover:bg-[#f0e9da]"
                >
                  Continue Shopping
                </button>
              )}
            </>
          ) : (
            <Link
              href={`${basePath}/account`}
              style={{ backgroundColor: primaryColor }}
              className="inline-flex rounded-xl px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:opacity-90"
            >
              Open Customer Portal
            </Link>
          )}
        </div>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) {
      setError("Your bag is empty.");
      return;
    }
    if (!activeCustomer && accountPassword.trim().length < 6) {
      setError("Please enter a password (at least 6 characters) to create your 1st-time Customer Account.");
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
          redeem_points: activeCustomer ? redeemedPoints : 0,
          account_password: !activeCustomer ? accountPassword : undefined,
          notes,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
      const json = (await res.json()) as {
        order?: Order;
        customerCreated?: boolean;
        code?: string;
        error?: string;
      };
      if (!res.ok || !json.order) {
        if (json.code === "ACCOUNT_EXISTS") {
          setGuestMode("login");
          setLoginEmail(customerEmail);
          setLoginError(json.error || "Please sign in with your existing account.");
        }
        setError(json.error || "Order submission failed.");
        return;
      }

      clearCart();
      setCreatedAccountNow(Boolean(json.customerCreated));
      setPlacedOrder(json.order);

      if (embeddedInPortal && onOrderPlacedInPortal) {
        const portalRes = await fetch(`/api/store/${tenantId}/auth`);
        const portalJson = portalRes.ok
          ? ((await portalRes.json()) as { pointsSummary?: CustomerPointsSummary })
          : {};
        onOrderPlacedInPortal(json.order, portalJson.pointsSummary);
      } else {
        router.refresh();
      }
    } catch {
      setError("Network error while placing order.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        {/* Account Identity Strip: Signed-in vs 1st-Time Account Creation vs Returning Login */}
        {activeCustomer ? (
          <div
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-[#faf7f2] px-5 py-3.5 text-xs"
            style={{ borderColor: accentColor }}
          >
            <div className="flex items-center gap-2">
              <User className="h-4 w-4" style={{ color: primaryColor }} />
              <span>
                Signed in as <strong>{activeCustomer.full_name}</strong> ({activeCustomer.email})
              </span>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900">
              {availablePoints} Rewards pts available
            </span>
          </div>
        ) : (
          <div
            className="rounded-2xl border bg-white p-5 shadow-xs"
            style={{ borderColor: accentColor }}
          >
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#e6decb] bg-[#faf7f2] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setGuestMode("signup");
                  setLoginError("");
                }}
                style={guestMode === "signup" ? { backgroundColor: primaryColor } : undefined}
                className={`rounded-lg py-2 transition ${
                  guestMode === "signup" ? "text-white" : "text-slate-600"
                }`}
              >
                1st-Time Checkout (Create Account)
              </button>
              <button
                type="button"
                onClick={() => {
                  setGuestMode("login");
                  setLoginError("");
                }}
                style={guestMode === "login" ? { backgroundColor: primaryColor } : undefined}
                className={`rounded-lg py-2 transition ${
                  guestMode === "login" ? "text-white" : "text-slate-600"
                }`}
              >
                Returning Customer? Sign In
              </button>
            </div>

            {guestMode === "login" && (
              <form onSubmit={handleReturningSignIn} className="mt-4 space-y-3">
                <p className="text-xs text-slate-600">
                  Sign in to auto-fill your saved address and redeem your Rewards points.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="email"
                    inputMode="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="Account email"
                    className="rounded-xl border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
                  />
                  <input
                    type="password"
                    inputMode="text"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Password"
                    className="rounded-xl border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
                  />
                </div>
                {loginError && <p className="text-xs text-red-600">{loginError}</p>}
                <button
                  type="submit"
                  disabled={loginBusy}
                  style={{ backgroundColor: primaryColor }}
                  className="rounded-xl px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90 disabled:opacity-60"
                >
                  {loginBusy ? "Signing In..." : "Sign In & Use Rewards"}
                </button>
              </form>
            )}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border bg-white p-6 shadow-xs"
          style={{ borderColor: accentColor }}
        >
          <div>
            <h1
              className="text-lg font-semibold uppercase tracking-wide"
              style={{ color: primaryColor }}
            >
              1. Customer &amp; Shipping Address
            </h1>
            <p className="text-xs text-slate-500">
              Enter your city to calculate courier company delivery charges automatically.
            </p>
          </div>

          {activeCustomer?.saved_addresses && activeCustomer.saved_addresses.length > 0 && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-xs font-semibold text-slate-700">
                Select Saved Delivery Address
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {activeCustomer.saved_addresses.map((addr) => {
                  const isSel = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setSelectedAddressId(addr.id);
                        setCustomerName(addr.recipient_name || activeCustomer.full_name);
                        setCustomerPhone(addr.phone || activeCustomer.phone);
                        setCity(addr.city);
                        setShippingAddress(addr.address);
                      }}
                      className={`cursor-pointer rounded-lg border p-2.5 text-left transition ${
                        isSel
                          ? "border-emerald-600 bg-white ring-1 ring-emerald-600"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {addr.label || "Saved Address"}
                        </span>
                        {addr.is_default && (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-[11px] text-slate-600">
                        {addr.address}, {addr.city}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {addr.recipient_name} • {addr.phone}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Full Name *</label>
              <input
                type="text"
                inputMode="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Email Address *</label>
              <input
                type="email"
                inputMode="email"
                required
                readOnly={Boolean(activeCustomer)}
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className={`mt-1 w-full rounded-xl border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700 ${
                  activeCustomer ? "bg-[#faf7f2] text-slate-600" : ""
                }`}
              />
            </div>
          </div>

          {!activeCustomer && (
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Create Account Password *{" "}
                <span className="font-normal text-slate-500">
                  (Used for your 1st-time Customer Portal account &amp; future logins)
                </span>
              </label>
              <input
                type="password"
                inputMode="text"
                required
                minLength={6}
                value={accountPassword}
                onChange={(e) => setAccountPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="mt-1 w-full rounded-xl border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
              />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Phone Number *</label>
              <PhoneNumberInput
                required
                value={customerPhone}
                onChange={setCustomerPhone}
                className="mt-1"
                selectClassName="shrink-0 rounded-xl border border-[#e6decb] bg-[#faf7f2] px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-slate-700"
                inputClassName="min-w-0 flex-1 rounded-xl border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">City *</label>
              <input
                type="text"
                inputMode="text"
                required
                list="checkout-city-list"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Lahore, Karachi, Islamabad"
                className="mt-1 w-full rounded-xl border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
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
              <label className="block text-xs font-medium text-slate-700">
                Shipping Address *
              </label>
              <input
                type="text"
                inputMode="text"
                required
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Postal Code</label>
              <input
                type="text"
                inputMode="numeric"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, ""))}
                className="mt-1 w-full rounded-xl border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
              />
            </div>
          </div>

          {/* Dynamic City-Wise Courier Delivery Selector */}
          <div className="rounded-xl border border-[#e6decb] bg-[#faf7f2] p-4">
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
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs transition ${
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
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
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
              className="mt-1 w-full rounded-xl border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || items.length === 0}
            style={loading || items.length === 0 ? undefined : { backgroundColor: primaryColor }}
            className="w-full rounded-xl px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90 disabled:bg-slate-300"
          >
            {loading
              ? "Placing Order..."
              : `Pay & Complete Order (${formatCurrency(grandTotal, currency)})`}
          </button>
        </form>
      </div>

      {/* Order Summary with Promo, Rewards Points Redemption, City Delivery & Grand Total */}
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
              type="text"
              inputMode="text"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              placeholder="e.g. CODEND10"
              className="flex-1 rounded-xl border border-[#e6decb] bg-[#faf7f2] px-3 py-1.5 font-mono text-xs uppercase text-slate-900 outline-none focus:border-slate-700"
            />
            {appliedPromoCode ? (
              <button
                type="button"
                onClick={handleRemovePromo}
                className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                Remove
              </button>
            ) : (
              <button
                type="button"
                onClick={handleApplyPromo}
                style={{ backgroundColor: primaryColor }}
                className="rounded-xl px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-white hover:opacity-90"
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

        {/* Redeem Rewards Points */}
        {activeCustomer && (
          <div className="space-y-2 border-b border-[#e6decb] pb-4">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-700">
                <Gift className="h-3.5 w-3.5 text-amber-600" />
                Rewards Points
              </span>
              <span className="font-semibold text-amber-800">{availablePoints} pts</span>
            </div>
            <p className="text-[11px] text-slate-500">
              1 point = {formatCurrency(pointValue, currency)} discount
            </p>
            {availablePoints > 0 ? (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={availablePoints}
                  value={pointsToRedeem}
                  onChange={(e) => setPointsToRedeem(Number(e.target.value) || 0)}
                  placeholder="Points"
                  className="w-24 rounded-xl border border-[#e6decb] bg-[#faf7f2] px-3 py-1.5 text-xs font-semibold text-slate-900 outline-none focus:border-slate-700"
                />
                <button
                  type="button"
                  onClick={handleRedeemMax}
                  style={{ backgroundColor: primaryColor }}
                  className="rounded-xl px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
                >
                  Use Max
                </button>
                {redeemedPoints > 0 && (
                  <button
                    type="button"
                    onClick={() => setPointsToRedeem(0)}
                    className="rounded-xl border border-[#e6decb] px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-[#faf7f2]"
                  >
                    Clear
                  </button>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-slate-500">
                Complete orders to earn redeemable Rewards points.
              </p>
            )}
          </div>
        )}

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
              {discountAmount > 0
                ? `-${formatCurrency(discountAmount, currency)}`
                : formatCurrency(0, currency)}
            </span>
          </div>
          {redeemedPoints > 0 && (
            <div className="flex items-center justify-between text-amber-800">
              <span>Rewards ({redeemedPoints} pts)</span>
              <span className="font-semibold">-{formatCurrency(rewardsDiscount, currency)}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-slate-600">
            <span>
              Delivery
              {city.trim() && activeCourier ? ` (${activeCourier.courier_name})` : ""}
            </span>
            <span className="font-medium text-slate-900">
              {!city.trim() ? "Enter city" : formatCurrency(deliveryFee, currency)}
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
