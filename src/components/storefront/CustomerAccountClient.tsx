"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
} from "lucide-react";
import { CUSTOMER_RIGHTS } from "@/lib/rbac";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import type { CustomerAccount, Order, Tenant, TenantThemeSettings } from "@/types/store";

export function CustomerAccountClient({
  tenant,
  theme,
  basePath,
  initialAuthenticated,
  initialProfile,
  initialOrders,
}: {
  tenant: Tenant;
  theme: TenantThemeSettings | null;
  basePath: string;
  initialAuthenticated: boolean;
  initialProfile: CustomerAccount | null;
  initialOrders: Order[];
}) {
  const router = useRouter();
  const primaryColor = theme?.theme_color || tenant.theme_color || "#1d4332";
  const accentColor = theme?.accent_color || tenant.accent_color || "#c5a869";

  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [profile, setProfile] = useState<CustomerAccount | null>(initialProfile);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [activeTab, setActiveTab] = useState<"orders" | "profile" | "rights">("orders");

  // Unauthenticated Customer Login/Register state
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Editable Profile state
  const [fullName, setFullName] = useState(initialProfile?.full_name || "");
  const [phone, setPhone] = useState(initialProfile?.phone || "");
  const [city, setCity] = useState(initialProfile?.city || "");
  const [address, setAddress] = useState(initialProfile?.address || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleCustomerAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch(`/api/store/${tenant.id}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: authMode,
          full_name: authName,
          email: authEmail,
          password: authPassword,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setAuthError(json.error || "Sign in failed.");
        return;
      }

      const portalRes = await fetch(`/api/store/${tenant.id}/auth`);
      const portalJson = (await portalRes.json()) as {
        authenticated?: boolean;
        profile?: CustomerAccount | null;
        orders?: Order[];
      };
      if (portalJson.authenticated && portalJson.profile) {
        setAuthenticated(true);
        setProfile(portalJson.profile);
        setOrders(portalJson.orders ?? []);
        setFullName(portalJson.profile.full_name || "");
        setPhone(portalJson.profile.phone || "");
        setCity(portalJson.profile.city || "");
        setAddress(portalJson.profile.address || "");
      }
      router.refresh();
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await fetch(`/api/store/${tenant.id}/auth`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          city,
          address,
        }),
      });
      const json = (await res.json()) as { profile?: CustomerAccount; error?: string };
      if (!res.ok || !json.profile) {
        setProfileMsg({ type: "err", text: json.error || "Failed to update profile." });
        return;
      }
      setProfile(json.profile);
      setProfileMsg({ type: "ok", text: "Saved your delivery profile." });
      router.refresh();
    } catch {
      setProfileMsg({ type: "err", text: "Network error saving profile." });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleLogout() {
    await fetch(`/api/store/${tenant.id}/auth`, { method: "DELETE" });
    setAuthenticated(false);
    setProfile(null);
    setOrders([]);
    router.push(basePath || "/");
    router.refresh();
  }

  if (!authenticated || !profile) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div
          className="overflow-hidden rounded-2xl border bg-white shadow-lg"
          style={{ borderColor: accentColor }}
        >
          <div
            className="px-6 py-5 text-center text-[#faf7f2]"
            style={{ backgroundColor: primaryColor }}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/10">
              <User className="h-5 w-5" />
            </div>
            <h1 className="font-editorial mt-2 text-2xl font-normal">Customer Account</h1>
            <p className="mt-0.5 text-xs opacity-80">
              View your orders, track deliveries, and manage your address.
            </p>
          </div>

          <div className="p-6">
            <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl border border-[#e6decb] bg-[#faf7f2] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                }}
                style={authMode === "login" ? { backgroundColor: primaryColor } : undefined}
                className={`rounded-lg py-2 transition ${
                  authMode === "login" ? "text-white" : "text-slate-600"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setAuthError("");
                }}
                style={authMode === "register" ? { backgroundColor: primaryColor } : undefined}
                className={`rounded-lg py-2 transition ${
                  authMode === "register" ? "text-white" : "text-slate-600"
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleCustomerAuth} className="space-y-3.5">
              {authMode === "register" && (
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Ayesha Khan"
                    className="mt-1 w-full rounded-lg border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
                  />
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="mt-1 w-full rounded-lg border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-lg border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
                />
              </div>

              {authError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                style={{ backgroundColor: primaryColor }}
                className="w-full rounded-lg px-4 py-2.5 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {authLoading
                  ? "Please wait..."
                  : authMode === "register"
                    ? "Create Customer Account"
                    : "Sign In as Customer"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Customer Portal Left Sidebar */}
        <aside
          className="flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs"
          style={{ borderColor: "#e6decb" }}
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3 border-b border-[#f0e9da] pb-4">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                style={{ backgroundColor: primaryColor }}
              >
                {profile.full_name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
                  Customer Account
                </span>
                <h2 className="mt-1 truncate text-sm font-bold text-slate-900">
                  {profile.full_name}
                </h2>
                <p className="truncate text-[11px] text-slate-500">{profile.email}</p>
              </div>
            </div>

            <nav className="space-y-1">
              <button
                type="button"
                onClick={() => setActiveTab("orders")}
                style={activeTab === "orders" ? { backgroundColor: primaryColor } : undefined}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                  activeTab === "orders"
                    ? "text-white"
                    : "text-slate-600 hover:bg-[#faf7f2] hover:text-slate-900"
                }`}
              >
                <Package className="h-4 w-4" />
                My Orders ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                style={activeTab === "profile" ? { backgroundColor: primaryColor } : undefined}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                  activeTab === "profile"
                    ? "text-white"
                    : "text-slate-600 hover:bg-[#faf7f2] hover:text-slate-900"
                }`}
              >
                <MapPin className="h-4 w-4" />
                Saved Address &amp; Profile
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("rights")}
                style={activeTab === "rights" ? { backgroundColor: primaryColor } : undefined}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                  activeTab === "rights"
                    ? "text-white"
                    : "text-slate-600 hover:bg-[#faf7f2] hover:text-slate-900"
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                My Account Rights
              </button>
            </nav>
          </div>

          <div className="mt-6 space-y-2 border-t border-[#f0e9da] pt-4">
            <Link
              href={`${basePath}/shop`}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#e6decb] px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-[#faf7f2]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Continue Shopping
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Customer Portal Main Panel */}
        <section className="space-y-4">
          {activeTab === "orders" && (
            <div
              className="rounded-2xl border bg-white p-5 shadow-xs sm:p-6"
              style={{ borderColor: "#e6decb" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e9da] pb-4">
                <div>
                  <h1 className="font-editorial text-2xl text-slate-900">My Orders</h1>
                  <p className="text-xs text-slate-500">
                    Orders placed under {profile.email} at {tenant.name}.
                  </p>
                </div>
                <Link
                  href={`${basePath}/shop`}
                  style={{ backgroundColor: primaryColor }}
                  className="rounded-xl px-4 py-2 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90"
                >
                  Shop Products
                </Link>
              </div>

              {orders.length === 0 ? (
                <div className="py-12 text-center">
                  <Package className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-slate-700">
                    You have not placed any orders yet.
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Orders placed using {profile.email} appear automatically here.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-xl border border-[#e6decb] bg-[#faf7f2]/50 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-bold text-slate-900">
                            {order.order_number}
                          </span>
                          <span className="ml-2 text-xs text-slate-500">
                            {formatShortDate(order.created_at)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 border border-[#e6decb]">
                            {order.status}
                          </span>
                          <span
                            className="text-sm font-bold"
                            style={{ color: primaryColor }}
                          >
                            {formatCurrency(order.total_amount, tenant.currency)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span>City: {order.city}</span>
                        <span>· Payment: {order.payment_method.toUpperCase()}</span>
                        {order.courier_company && (
                          <span>· Courier: {order.courier_company}</span>
                        )}
                        {order.tracking_number && (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <Truck className="h-3.5 w-3.5" />
                            {order.tracking_number}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "profile" && (
            <div
              className="rounded-2xl border bg-white p-5 shadow-xs sm:p-6"
              style={{ borderColor: "#e6decb" }}
            >
              <h1 className="font-editorial text-2xl text-slate-900">
                Saved Address &amp; Profile
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                Keep your contact and shipping address ready for quick checkout.
              </p>

              <form onSubmit={handleSaveProfile} className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 3xx xxxxxxx"
                    className="mt-1 w-full rounded-xl border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Lahore"
                    className="mt-1 w-full rounded-xl border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">
                    Delivery Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street, House / Apt"
                    className="mt-1 w-full rounded-xl border border-[#e6decb] px-3 py-2 text-sm outline-none focus:border-slate-700"
                  />
                </div>

                {profileMsg && (
                  <div
                    className={`sm:col-span-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                      profileMsg.type === "ok"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {profileMsg.text}
                  </div>
                )}

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    style={{ backgroundColor: primaryColor }}
                    className="rounded-xl px-5 py-2.5 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90 disabled:opacity-60"
                  >
                    {savingProfile ? "Saving..." : "Save Profile"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === "rights" && (
            <div
              className="rounded-2xl border bg-white p-5 shadow-xs sm:p-6"
              style={{ borderColor: "#e6decb" }}
            >
              <h1 className="font-editorial text-2xl text-slate-900">
                Customer Account Rights
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Role: <strong className="text-slate-800">Customer</strong> — Storefront shopping
                &amp; order tracking access only (Admin store controls remain restricted to Admin
                &amp; Staff accounts).
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {CUSTOMER_RIGHTS.map((r) => (
                  <div
                    key={r.key}
                    className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs font-medium text-emerald-900"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    {r.label}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
