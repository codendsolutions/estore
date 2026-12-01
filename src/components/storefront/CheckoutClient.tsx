"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { formatCurrency } from "@/lib/utils";
import type { Order, PaymentMethod } from "@/types/store";

export function CheckoutClient({
  tenantId,
  tenantName,
  currency,
  basePath,
  lockedMessage,
}: {
  tenantId: string;
  tenantName: string;
  currency: string;
  basePath: string;
  lockedMessage: string | null;
}) {
  const { items, subtotal, clearCart } = useCart();
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  if (lockedMessage) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-xs">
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
      <div className="mx-auto max-w-xl rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Order Confirmed!</h1>
        <p className="mt-1 text-xs text-slate-600">
          Thank you for shopping with {tenantName}. Your order reference is{" "}
          <strong className="text-slate-900">{placedOrder.order_number}</strong>.
        </p>
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500">Customer</span>
            <span className="font-medium text-slate-900">{placedOrder.customer_name}</span>
          </div>
          <div className="mt-1.5 flex justify-between">
            <span className="text-slate-500">Total Amount</span>
            <span className="font-bold text-slate-900">
              {formatCurrency(placedOrder.total_amount, currency)}
            </span>
          </div>
          <div className="mt-1.5 flex justify-between">
            <span className="text-slate-500">Payment</span>
            <span className="uppercase font-medium text-slate-900">
              {placedOrder.payment_method}
            </span>
          </div>
        </div>
        <Link
          href={`${basePath}/shop`}
          className="mt-6 inline-flex rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) {
      setError("Your cart is empty.");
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
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2"
      >
        <h1 className="text-lg font-bold text-slate-900">Shipping &amp; Payment</h1>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Full Name *</label>
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Email Address *</label>
            <input
              type="email"
              required
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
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
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">City *</label>
            <input
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">Shipping Address *</label>
            <input
              required
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Postal Code</label>
            <input
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Payment Method</label>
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
                className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                  paymentMethod === m.id
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700"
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
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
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
          className="w-full rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white hover:bg-slate-800 disabled:bg-slate-300"
        >
          {loading ? "Placing Order..." : `Complete Order (${formatCurrency(subtotal, currency)})`}
        </button>
      </form>

      <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900">Order Summary</h2>
        <div className="mt-4 space-y-3">
          {items.length === 0 ? (
            <p className="text-xs text-slate-500">No items in cart.</p>
          ) : (
            items.map((item) => (
              <div key={item.key} className="flex items-center justify-between text-xs">
                <div>
                  <p className="font-medium text-slate-900">{item.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {item.variantName ? `${item.variantName} · ` : ""}Qty {item.quantity}
                  </p>
                </div>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(item.unitPrice * item.quantity, currency)}
                </span>
              </div>
            ))
          )}
        </div>
        <div className="mt-4 border-t border-slate-200 pt-4 flex items-center justify-between text-sm font-bold text-slate-900">
          <span>Total</span>
          <span>{formatCurrency(subtotal, currency)}</span>
        </div>
      </div>
    </div>
  );
}
