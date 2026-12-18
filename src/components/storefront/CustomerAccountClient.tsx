"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  Gift,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Minus,
  Package,
  Phone,
  Plus,
  RotateCcw,
  Settings,
  ShoppingBag,
  Trash2,
  Truck,
  Upload,
  X,
} from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { CheckoutClient } from "@/components/storefront/CheckoutClient";
import { PhoneNumberInput } from "@/components/ui/PhoneNumberInput";
import { getRewardPointValue } from "@/lib/checkout-pricing";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import type {
  CourierShippingRule,
  CustomerAccount,
  CustomerAlertItem,
  CustomerPointsSummary,
  CustomerSavedAddress,
  Order,
  OrderStatus,
  Product,
  PromoCodeRule,
  PublicOrderTracking,
  RefundRequest,
  RewardsConfig,
  Tenant,
  TenantThemeSettings,
} from "@/types/store";

const TRACKING_STEPS: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
];

function getStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case "Delivered":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "Shipped":
      return "border-blue-200 bg-blue-50 text-blue-800";
    case "Packed":
    case "Confirmed":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "Cancelled":
      return "border-red-200 bg-red-50 text-red-700";
    default:
      return "border-[#e6decb] bg-[#faf7f2] text-slate-700";
  }
}

export function CustomerAccountClient({
  tenant,
  theme,
  basePath,
  initialAuthenticated,
  initialProfile,
  initialOrders,
  initialPointsSummary = null,
  initialRefundRequests = [],
  initialAlerts = [],
  initialRewardsConfig = null,
  initialTab = "dashboard",
  storeProducts = [],
  shippingRules = [],
  promoCodes = [],
  lockedMessage = null,
}: {
  tenant: Tenant;
  theme: TenantThemeSettings | null;
  basePath: string;
  initialAuthenticated: boolean;
  initialProfile: CustomerAccount | null;
  initialOrders: Order[];
  initialPointsSummary?: CustomerPointsSummary | null;
  initialRefundRequests?: RefundRequest[];
  initialAlerts?: CustomerAlertItem[];
  initialRewardsConfig?: RewardsConfig | null;
  initialTab?:
    | "dashboard"
    | "orders"
    | "refunds"
    | "tracking"
    | "address"
    | "settings"
    | "rewards"
    | "shop"
    | "checkout";
  storeProducts?: Product[];
  shippingRules?: CourierShippingRule[];
  promoCodes?: PromoCodeRule[];
  lockedMessage?: string | null;
}) {
  const router = useRouter();
  const {
    items: cartItems,
    totalCount: cartCount,
    subtotal: cartSubtotal,
    addItem,
    updateQty,
    removeItem,
    setDrawerOpen,
  } = useCart();
  const primaryColor = theme?.theme_color || tenant.theme_color || "#1d4332";
  const accentColor = theme?.accent_color || tenant.accent_color || "#c5a869";
  const brandLogoUrl = theme?.logo_url || tenant.logo_url;

  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [profile, setProfile] = useState<CustomerAccount | null>(initialProfile);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [statusNotice, setStatusNotice] = useState<string>("");
  const [pointsSummary, setPointsSummary] = useState<CustomerPointsSummary | null>(
    initialPointsSummary
  );
  const [activeTab, setActiveTab] = useState<
    | "dashboard"
    | "orders"
    | "refunds"
    | "tracking"
    | "address"
    | "settings"
    | "rewards"
    | "shop"
    | "checkout"
  >(initialTab);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [quickViewVariantId, setQuickViewVariantId] = useState<string | null>(null);
  const [trackingCode, setTrackingCode] = useState("");
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const [trackingResult, setTrackingResult] = useState<PublicOrderTracking | null>(null);
  const [orderFilter, setOrderFilter] = useState<"all" | "active" | "delivered" | "cancelled">(
    "all"
  );
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(
    initialOrders[0]?.id || null
  );
  const [copiedTracking, setCopiedTracking] = useState<string | null>(null);
  const [refundOrderNumber, setRefundOrderNumber] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundRequests, setRefundRequests] = useState<RefundRequest[]>(initialRefundRequests);
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [refundMsg, setRefundMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [alerts, setAlerts] = useState<CustomerAlertItem[]>(initialAlerts);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [rewardsConfig, setRewardsConfig] = useState<RewardsConfig | null>(initialRewardsConfig);
  const [savedAddresses, setSavedAddresses] = useState<CustomerSavedAddress[]>(
    initialProfile?.saved_addresses || []
  );
  const [addrLabel, setAddrLabel] = useState("");
  const [addrRecipient, setAddrRecipient] = useState(initialProfile?.full_name || "");
  const [addrPhone, setAddrPhone] = useState(initialProfile?.phone || "");
  const [addrCity, setAddrCity] = useState("");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrDefault, setAddrDefault] = useState(false);
  const [addrSaving, setAddrSaving] = useState(false);
  const [addrMsg, setAddrMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  // Unauthenticated Customer Login/Register state
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Editable Profile / Address state
  const [fullName, setFullName] = useState(initialProfile?.full_name || "");
  const [phone, setPhone] = useState(initialProfile?.phone || "");
  const [city, setCity] = useState(initialProfile?.city || "");
  const [country, setCountry] = useState(
    initialProfile?.country || (tenant.currency === "PKR" ? "Pakistan" : "")
  );
  const [address, setAddress] = useState(initialProfile?.address || "");
  const [avatarUrl, setAvatarUrl] = useState(initialProfile?.avatar_url || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!profileMsg || profileMsg.type !== "ok") return;
    const timer = setTimeout(() => setProfileMsg(null), 3000);
    return () => clearTimeout(timer);
  }, [profileMsg]);

  useEffect(() => {
    setProfileMsg(null);
    if (!authenticated || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (activeTab === "dashboard") {
      url.searchParams.delete("tab");
    } else {
      url.searchParams.set("tab", activeTab);
    }
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(window.history.state, "", nextUrl);
  }, [activeTab, authenticated]);

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    const syncPortal = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const res = await fetch(`/api/store/${tenant.id}/auth`, { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as {
          authenticated?: boolean;
          profile?: CustomerAccount | null;
          orders?: Order[];
          pointsSummary?: CustomerPointsSummary;
          refundRequests?: RefundRequest[];
          alerts?: CustomerAlertItem[];
          rewardsConfig?: RewardsConfig | null;
        };
        if (!active || !json.authenticated || !json.profile) return;
        setProfile(json.profile);
        setPointsSummary(json.pointsSummary ?? null);
        if (Array.isArray(json.refundRequests)) setRefundRequests(json.refundRequests);
        if (Array.isArray(json.alerts)) setAlerts(json.alerts);
        if (json.rewardsConfig !== undefined) setRewardsConfig(json.rewardsConfig);
        if (Array.isArray(json.profile.saved_addresses)) {
          setSavedAddresses(json.profile.saved_addresses);
        }
        if (Array.isArray(json.orders)) {
          setOrders((prev) => {
            const prevById = new Map(prev.map((o) => [o.id, o.status]));
            const changed = json.orders!.find((o) => {
              const oldStatus = prevById.get(o.id);
              return oldStatus && oldStatus !== o.status;
            });
            if (changed) {
              setStatusNotice(
                `Order ${changed.order_number} status updated to ${changed.status}${
                  changed.tracking_number ? ` (Tracking: ${changed.tracking_number})` : ""
                }`
              );
            }
            return json.orders!;
          });
        }
        const activeTag = document.activeElement?.tagName;
        const isTyping = activeTag && ["INPUT", "TEXTAREA", "SELECT"].includes(activeTag);
        if (!isTyping) {
          setFullName(json.profile.full_name || "");
          setPhone(json.profile.phone || "");
          setCity(json.profile.city || "");
          setCountry(json.profile.country || (tenant.currency === "PKR" ? "Pakistan" : ""));
          setAddress(json.profile.address || "");
          setAvatarUrl(json.profile.avatar_url || "");
        }
      } catch {
        // Keep current portal state on transient network failure
      }
    };

    let lastSyncAt = Date.now();
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastSyncAt < 60_000) return;
      lastSyncAt = Date.now();
      void syncPortal();
    };
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        lastSyncAt = Date.now();
        void syncPortal();
      }
    }, 60_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [authenticated, tenant.id, tenant.currency]);

  async function handleCustomerAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch(
        authMode === "login"
          ? `/api/store/${tenant.id}/unified-auth`
          : `/api/store/${tenant.id}/auth`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            authMode === "login"
              ? { email: authEmail, password: authPassword }
              : {
                  mode: "register",
                  full_name: authName,
                  email: authEmail,
                  phone: authPhone,
                  password: authPassword,
                }
          ),
        }
      );
      const json = (await res.json()) as {
        kind?: "admin" | "customer";
        redirectTo?: string;
        error?: string;
      };
      if (!res.ok) {
        setAuthError(json.error || "Sign in failed.");
        return;
      }
      if (json.kind === "admin") {
        window.location.assign(json.redirectTo || "/admin");
        return;
      }

      const portalRes = await fetch(`/api/store/${tenant.id}/auth`);
      const portalJson = (await portalRes.json()) as {
        authenticated?: boolean;
        profile?: CustomerAccount | null;
        orders?: Order[];
        pointsSummary?: CustomerPointsSummary;
      };
      if (portalJson.authenticated && portalJson.profile) {
        setAuthenticated(true);
        setProfile(portalJson.profile);
        setPointsSummary(portalJson.pointsSummary ?? null);
        const loadedOrders = portalJson.orders ?? [];
        setOrders(loadedOrders);
        setExpandedOrderId(loadedOrders[0]?.id || null);
        setFullName(portalJson.profile.full_name || "");
        setPhone(portalJson.profile.phone || "");
        setCity(portalJson.profile.city || "");
        setCountry(
          portalJson.profile.country || (tenant.currency === "PKR" ? "Pakistan" : "")
        );
        setAddress(portalJson.profile.address || "");
        setAvatarUrl(portalJson.profile.avatar_url || "");
        window.location.assign(basePath ? `${basePath}/account` : "/account");
        return;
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
          country,
          address,
          avatar_url: avatarUrl || null,
        }),
      });
      const json = (await res.json()) as { profile?: CustomerAccount; error?: string };
      if (!res.ok || !json.profile) {
        setProfileMsg({ type: "err", text: json.error || "Failed to update address." });
        return;
      }
      setProfile(json.profile);
      setProfileMsg({ type: "ok", text: "Profile settings saved." });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("estore-auth-changed"));
      }
      router.refresh();
    } catch {
      setProfileMsg({ type: "err", text: "Network error saving profile." });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    await fetch(`/api/store/${tenant.id}/auth`, { method: "DELETE" }).catch(() => undefined);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("estore-customer-logout"));
    }
    setTimeout(() => {
      setAuthenticated(false);
      setProfile(null);
      setOrders([]);
      window.location.assign(basePath || "/");
    }, 600);
  }

  async function handleMarkAlertRead(alertId: string) {
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
    try {
      await fetch(`/api/store/${tenant.id}/auth`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mark_alerts_read: [alertId] }),
      });
    } catch {
      // ignore transient error
    }
  }

  async function persistSavedAddresses(nextAddresses: CustomerSavedAddress[]) {
    setAddrSaving(true);
    setAddrMsg(null);
    try {
      const defaultAddr = nextAddresses.find((a) => a.is_default) || nextAddresses[0];
      const res = await fetch(`/api/store/${tenant.id}/auth`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          saved_addresses: nextAddresses,
          ...(defaultAddr
            ? {
                city: defaultAddr.city,
                country: defaultAddr.country || country,
                address: defaultAddr.address,
                phone: defaultAddr.phone || phone,
              }
            : {}),
        }),
      });
      const json = (await res.json()) as { profile?: CustomerAccount; error?: string };
      if (!res.ok || !json.profile) {
        setAddrMsg({ type: "err", text: json.error || "Failed to save delivery addresses." });
        return false;
      }
      setProfile(json.profile);
      setSavedAddresses(json.profile.saved_addresses || nextAddresses);
      setAddrMsg({ type: "ok", text: "Delivery addresses updated." });
      router.refresh();
      return true;
    } catch {
      setAddrMsg({ type: "err", text: "Network error saving delivery addresses." });
      return false;
    } finally {
      setAddrSaving(false);
    }
  }

  async function handleAddSavedAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!addrStreet.trim() || !addrCity.trim()) return;
    const isFirst = savedAddresses.length === 0;
    const makeDefault = isFirst || addrDefault;
    const newEntry: CustomerSavedAddress = {
      id: `addr-${Date.now()}`,
      label: addrLabel.trim() || `Address ${savedAddresses.length + 1}`,
      recipient_name: addrRecipient.trim() || fullName || profile?.full_name || "",
      phone: addrPhone.trim() || phone || profile?.phone || "",
      city: addrCity.trim(),
      country: country || (tenant.currency === "PKR" ? "Pakistan" : "Global"),
      address: addrStreet.trim(),
      is_default: makeDefault,
    };
    const next = makeDefault
      ? [...savedAddresses.map((a) => ({ ...a, is_default: false })), newEntry]
      : [...savedAddresses, newEntry];
    const ok = await persistSavedAddresses(next);
    if (ok) {
      setAddrLabel("");
      setAddrCity("");
      setAddrStreet("");
      setAddrDefault(false);
    }
  }

  async function handleDeleteSavedAddress(id: string) {
    const filtered = savedAddresses.filter((a) => a.id !== id);
    if (filtered.length > 0 && !filtered.some((a) => a.is_default)) {
      filtered[0] = { ...filtered[0], is_default: true };
    }
    await persistSavedAddresses(filtered);
  }

  async function handleSetDefaultAddress(id: string) {
    const next = savedAddresses.map((a) => ({ ...a, is_default: a.id === id }));
    await persistSavedAddresses(next);
  }

  function handleAvatarFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setProfileMsg({ type: "err", text: "Please select a valid image file." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileMsg({ type: "err", text: "Image size must be 5MB or smaller." });
      return;
    }
    setProfileMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!rawDataUrl) return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          setAvatarUrl(canvas.toDataURL("image/jpeg", 0.85));
        } else {
          setAvatarUrl(rawDataUrl);
        }
      };
      img.onerror = () => setAvatarUrl(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function handleCopyTracking(code: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => undefined);
    }
    setCopiedTracking(code);
    setTimeout(() => setCopiedTracking((prev) => (prev === code ? null : prev)), 1800);
  }

  async function handleSubmitRefundRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!refundOrderNumber.trim() || !refundReason.trim()) return;
    setRefundSubmitting(true);
    setRefundMsg(null);
    try {
      const res = await fetch(`/api/store/${tenant.id}/refunds`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_number: refundOrderNumber.trim(),
          reason: refundReason.trim(),
        }),
      });
      const json = (await res.json()) as {
        items?: RefundRequest[];
        alerts?: CustomerAlertItem[];
        error?: string;
      };
      if (!res.ok) {
        setRefundMsg({ type: "err", text: json.error || "Failed to submit refund request." });
        return;
      }
      if (Array.isArray(json.items)) setRefundRequests(json.items);
      if (Array.isArray(json.alerts)) setAlerts(json.alerts);
      setRefundOrderNumber("");
      setRefundReason("");
      setRefundMsg({ type: "ok", text: "Refund request submitted." });
    } catch {
      setRefundMsg({ type: "err", text: "Network error submitting refund request." });
    } finally {
      setRefundSubmitting(false);
    }
  }

  async function lookupTracking(codeToCheck?: string) {
    const code = (codeToCheck ?? trackingCode).trim();
    if (!code) {
      setTrackingError("Please enter a tracking number.");
      return;
    }
    setTrackingLoading(true);
    setTrackingError("");
    setTrackingResult(null);
    try {
      const res = await fetch(
        `/api/store/${tenant.id}/track?trackingNumber=${encodeURIComponent(code)}`
      );
      const json = (await res.json()) as {
        tracking?: PublicOrderTracking;
        error?: string;
      };
      if (!res.ok || !json.tracking) {
        setTrackingError(json.error || "Tracking details unavailable.");
        return;
      }
      setTrackingResult(json.tracking);
    } catch {
      setTrackingError("Network error while checking tracking.");
    } finally {
      setTrackingLoading(false);
    }
  }

  if (!authenticated || !profile) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div
          className="grid overflow-hidden rounded-2xl border bg-white shadow-xl md:grid-cols-12"
          style={{ borderColor: accentColor }}
        >
          <div
            className="flex flex-col items-center justify-center border-b px-6 py-8 text-center sm:px-8 sm:py-12 md:col-span-5 md:border-b-0 md:border-r"
            style={{ backgroundColor: "#faf7f2", borderColor: "#e6decb", color: primaryColor }}
          >
            {brandLogoUrl ? (
              <img
                src={brandLogoUrl}
                alt={tenant.name}
                className="mx-auto h-14 w-auto max-w-[220px] object-contain"
              />
            ) : (
              <h1 className="font-editorial text-2xl font-normal tracking-wide sm:text-3xl">
                {tenant.name}
              </h1>
            )}
            {brandLogoUrl && (
              <h1 className="font-editorial mt-4 text-xl font-normal tracking-wide sm:text-2xl">
                {tenant.name}
              </h1>
            )}
            {tenant.tagline && (
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-600 sm:text-sm">
                {tenant.tagline}
              </p>
            )}
          </div>

          <div className="flex items-center justify-center p-6 sm:p-10 md:col-span-7">
            <form onSubmit={handleCustomerAuth} className="w-full max-w-md space-y-4">
              {authMode === "register" ? (
                <>
                  <input
                    type="text"
                    inputMode="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full rounded-xl border border-[#e6decb] px-3 py-2.5 text-sm outline-none focus:border-slate-700"
                  />
                  <input
                    type="email"
                    inputMode="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full rounded-xl border border-[#e6decb] px-3 py-2.5 text-sm outline-none focus:border-slate-700"
                  />
                  <PhoneNumberInput
                    required
                    value={authPhone}
                    onChange={setAuthPhone}
                    selectClassName="shrink-0 rounded-xl border border-[#e6decb] bg-[#faf7f2] px-2.5 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-slate-700"
                    inputClassName="min-w-0 flex-1 rounded-xl border border-[#e6decb] bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-700"
                  />
                  <input
                    type="password"
                    inputMode="text"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Password (min 6 characters)"
                    className="w-full rounded-xl border border-[#e6decb] px-3 py-2.5 text-sm outline-none focus:border-slate-700"
                  />
                </>
              ) : (
                <>
                  <input
                    type="email"
                    inputMode="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full rounded-xl border border-[#e6decb] px-3 py-2.5 text-sm outline-none focus:border-slate-700"
                  />
                  <input
                    type="password"
                    inputMode="text"
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full rounded-xl border border-[#e6decb] px-3 py-2.5 text-sm outline-none focus:border-slate-700"
                  />
                </>
              )}

              {authError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                style={{ backgroundColor: primaryColor }}
                className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {authLoading
                  ? "Please wait..."
                  : authMode === "register"
                    ? "Sign Up & Enter Portal"
                    : "Sign In"}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <p className="text-center text-xs text-slate-500">
                {authMode === "login" ? (
                  <>
                    If you are new,{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("register");
                        setAuthError("");
                      }}
                      className="font-semibold underline underline-offset-2"
                      style={{ color: primaryColor }}
                    >
                      Sign Up
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("login");
                        setAuthError("");
                      }}
                      className="font-semibold underline underline-offset-2"
                      style={{ color: primaryColor }}
                    >
                      Sign In
                    </button>
                  </>
                )}
              </p>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const totalSpent = orders
    .filter((o) => o.status !== "Cancelled")
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const activeOrdersCount = orders.filter(
    (o) => o.status !== "Delivered" && o.status !== "Cancelled"
  ).length;
  const cancelledOrders = orders.filter((o) => o.status === "Cancelled");
  const latestOrder = orders[0] || null;
  const fallbackEarned = Math.floor(totalSpent / 100);
  const pointValue = pointsSummary?.pointValue ?? getRewardPointValue(tenant.currency);
  const rewardPoints = pointsSummary?.availablePoints ?? fallbackEarned;
  const eligibleRefundOrders = orders.filter((o) => o.status !== "Pending");
  const sortedTiers = [...(rewardsConfig?.tiers || [])].sort(
    (a, b) => b.min_orders - a.min_orders
  );
  const currentTierRule =
    sortedTiers.find((t) => orders.length >= t.min_orders) ||
    sortedTiers[sortedTiers.length - 1] ||
    null;
  const rewardTier = currentTierRule
    ? `${currentTierRule.tier} Member`
    : rewardPoints >= 500
    ? "Platinum Member"
    : rewardPoints >= 150
    ? "Gold Member"
    : "Silver Member";

  const filteredOrders = orders.filter((order) => {
    if (orderFilter === "active") {
      return order.status !== "Delivered" && order.status !== "Cancelled";
    }
    if (orderFilter === "delivered") {
      return order.status === "Delivered";
    }
    if (orderFilter === "cancelled") {
      return order.status === "Cancelled";
    }
    return true;
  });

  const navItems: {
    id: "dashboard" | "orders" | "refunds" | "tracking" | "address" | "settings" | "rewards";
    label: string;
    icon: typeof LayoutDashboard;
    badge?: string;
  }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "orders", label: "My Orders", icon: Package, badge: String(orders.length) },
    { id: "refunds", label: "Refunds", icon: RotateCcw },
    { id: "tracking", label: "Tracking", icon: Truck },
    { id: "address", label: "Address", icon: MapPin },
    { id: "settings", label: "Settings", icon: Settings },
    { id: "rewards", label: "Rewards", icon: Gift },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-5 sm:px-6">
      {loggingOut && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-2 bg-white/85 backdrop-blur-xs">
          <img
            src="/codend-icon.png"
            alt="Thank you"
            className="h-12 w-12 animate-pulse object-contain"
          />
          <p className="text-base font-semibold text-slate-900">Thank you for visiting...</p>
          <p className="text-xs text-slate-500">Returning to {tenant.name}</p>
        </div>
      )}
      {!loggingOut && (trackingLoading || savingProfile || addrSaving || refundSubmitting) && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 pointer-events-none">
          <img
            src="/codend-icon.png"
            alt="Loading"
            className="h-12 w-12 animate-pulse object-contain drop-shadow-md"
          />
          <span className="text-xs font-medium tracking-wide text-slate-700">
            please wait...
          </span>
        </div>
      )}
      {/* Compact Welcome Banner with Customer Profile Icon */}
      <div
        className="flex items-center justify-between rounded-2xl border px-5 py-3 text-[#faf7f2] shadow-sm sm:px-6 sm:py-3.5"
        style={{ backgroundColor: primaryColor, borderColor: accentColor }}
      >
        <div className="flex items-center gap-3">
          <h1 className="font-editorial text-lg font-normal tracking-tight sm:text-xl">
            Welcome back, {profile.full_name}
          </h1>
          <span className="hidden items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-emerald-200 sm:inline-flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
            Live Panel
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Customer Alert Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAlertsOpen((prev) => !prev);
                setProfileMenuOpen(false);
              }}
              aria-label="Customer alerts"
              className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white/20"
            >
              <Bell className="h-4 w-4" />
              {alerts.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {alerts.length}
                </span>
              )}
            </button>

            {alertsOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setAlertsOpen(false)}
                />
                <div
                  className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border bg-white text-slate-900 shadow-2xl"
                  style={{ borderColor: accentColor }}
                >
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                    <span className="text-xs font-bold text-slate-900">
                      Alerts ({alerts.length})
                    </span>
                    <span className="text-[11px] text-slate-500">Click to mark read</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {alerts.length === 0 ? (
                      <p className="px-4 py-5 text-center text-xs text-slate-500">
                        No unread alerts.
                      </p>
                    ) : (
                      alerts.map((al) => (
                        <button
                          key={al.id}
                          type="button"
                          onClick={() => void handleMarkAlertRead(al.id)}
                          className="block w-full cursor-pointer px-4 py-3 text-left transition hover:bg-slate-50"
                        >
                          <p className="text-xs font-semibold text-slate-900">{al.title}</p>
                          <p className="mt-0.5 text-xs text-slate-600">{al.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Profile Avatar */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen((prev) => !prev);
                setAlertsOpen(false);
              }}
              aria-label="Customer profile details"
              aria-expanded={profileMenuOpen}
              className="flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 bg-white/15 text-xs font-bold text-white shadow-xs transition hover:bg-white/25"
              style={{ borderColor: accentColor }}
            >
              {avatarUrl || profile.avatar_url ? (
                <img
                  src={avatarUrl || profile.avatar_url || ""}
                  alt={profile.full_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{profile.full_name.slice(0, 2).toUpperCase()}</span>
              )}
            </button>

            {profileMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setProfileMenuOpen(false)}
                />
                <div
                  className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border bg-white text-slate-900 shadow-2xl"
                  style={{ borderColor: accentColor }}
                >
                  <div
                    className="flex items-start gap-3 px-4 py-3.5 text-[#faf7f2]"
                    style={{ backgroundColor: primaryColor }}
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/30 bg-white/15 text-sm font-bold text-white">
                      {avatarUrl || profile.avatar_url ? (
                        <img
                          src={avatarUrl || profile.avatar_url || ""}
                          alt={profile.full_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>{profile.full_name.slice(0, 2).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{profile.full_name}</p>
                      <p className="mt-0.5 truncate text-xs opacity-85">
                        {profile.city || "City"} &nbsp;|&nbsp;{" "}
                        {profile.country || (tenant.currency === "PKR" ? "Pakistan" : "Global")}
                      </p>
                    </div>
                  </div>

                <div className="space-y-2.5 p-4 text-xs">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{profile.phone || "No phone saved"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{profile.email}</span>
                  </div>

                  <div className="border-t border-[#f0e9da] pt-3">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
        </div>
      </div>

      {/* Mobile Pill Navigation */}
      <div className="no-scrollbar sticky top-14 z-20 -mx-3 flex gap-2 overflow-x-auto bg-[#faf7f2]/95 px-3 py-2 backdrop-blur lg:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              style={active ? { backgroundColor: primaryColor } : { borderColor: "#e6decb" }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                active ? "border-transparent text-white" : "bg-white text-slate-700"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
              {item.badge !== undefined && (
                <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-[10px]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setActiveTab("shop")}
          style={activeTab === "shop" ? { backgroundColor: primaryColor } : { borderColor: "#e6decb" }}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
            activeTab === "shop" ? "border-transparent text-white" : "bg-white text-slate-700"
          }`}
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          Continue Shopping
          {cartCount > 0 && (
            <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-[10px]">
              {cartCount}
            </span>
          )}
        </button>
      </div>

      {statusNotice && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 shadow-xs">
          <span>🔔 {statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice("")}
            className="text-[11px] font-semibold underline hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[240px_1fr] lg:items-stretch">
        {/* Customer Portal Left Sidebar (Desktop) */}
        <aside
          className="hidden flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs lg:flex lg:h-[580px]"
          style={{ borderColor: "#e6decb" }}
        >
          <div className="space-y-4">
            {/* Centered Website Brand Logo Only */}
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className="flex w-full items-center justify-center border-b border-[#f0e9da] pb-4 text-center transition hover:opacity-85"
            >
              {brandLogoUrl ? (
                <img
                  src={brandLogoUrl}
                  alt={tenant.name}
                  className="h-11 w-auto max-w-[160px] object-contain"
                />
              ) : (
                <svg viewBox="0 0 40 22" className="h-6 w-10" aria-hidden="true">
                  <path d="M20 19C16 11 9 6 2 7c3 7 10 12 18 12Z" fill={primaryColor} />
                  <path d="M20 19C24 11 31 6 38 7c-3 7-10 12-18 12Z" fill={accentColor} />
                </svg>
              )}
            </button>

            <nav aria-label="Customer account sidebar" className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    style={active ? { backgroundColor: primaryColor } : undefined}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                      active
                        ? "text-white shadow-xs"
                        : "text-slate-600 hover:bg-[#faf7f2] hover:text-slate-900"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-[#faf7f2] text-slate-700"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="mt-5 border-t border-[#f0e9da] pt-4">
            <button
              type="button"
              onClick={() => setActiveTab("shop")}
              style={
                activeTab === "shop"
                  ? { backgroundColor: primaryColor, borderColor: primaryColor }
                  : { borderColor: "#e6decb" }
              }
              className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                activeTab === "shop"
                  ? "text-white shadow-xs"
                  : "text-slate-700 hover:bg-[#faf7f2]"
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Continue Shopping
              {cartCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    activeTab === "shop"
                      ? "bg-white/20 text-white"
                      : "bg-[#faf7f2] text-slate-900"
                  }`}
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </aside>

        {/* Main Content Panel (Fixed Height & Internal Scroll on Desktop) */}
        <section className="no-scrollbar flex flex-col lg:h-[580px] lg:overflow-y-auto">
          {/* DASHBOARD TAB */}
          {activeTab === "dashboard" && (
            <div className="flex flex-1 flex-col gap-5">
              {/* Compact Dashboard KPI Row */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div
                  className="rounded-2xl border bg-white p-4 shadow-xs"
                  style={{ borderColor: "#e6decb" }}
                >
                  <span className="text-[11px] font-medium text-slate-500">Total Orders</span>
                  <p className="mt-1 text-xl font-bold text-slate-900">{orders.length}</p>
                </div>
                <div
                  className="rounded-2xl border bg-white p-4 shadow-xs"
                  style={{ borderColor: "#e6decb" }}
                >
                  <span className="text-[11px] font-medium text-slate-500">Active</span>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    {activeOrdersCount}
                  </p>
                </div>
                <div
                  className="rounded-2xl border bg-white p-4 shadow-xs"
                  style={{ borderColor: "#e6decb" }}
                >
                  <span className="text-[11px] font-medium text-slate-500">Total Spent</span>
                  <p
                    className="mt-1 text-lg font-bold sm:text-xl"
                    style={{ color: primaryColor }}
                  >
                    {formatCurrency(totalSpent, tenant.currency)}
                  </p>
                </div>
                <div
                  className="rounded-2xl border bg-white p-4 shadow-xs"
                  style={{ borderColor: "#e6decb" }}
                >
                  <span className="text-[11px] font-medium text-slate-500">Rewards</span>
                  <p className="mt-1 text-xl font-bold text-amber-700">{rewardPoints} pts</p>
                </div>
              </div>

              {/* Latest Order Snapshot */}
              <div
                className="flex flex-1 flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs sm:p-6"
                style={{ borderColor: "#e6decb" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e9da] pb-4">
                  <div>
                    <h2 className="font-editorial text-xl text-slate-900">
                      Latest Order &amp; Shipment Status
                    </h2>
                    <p className="text-xs text-slate-500">
                      Real-time fulfillment progress for your most recent order.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("orders")}
                    className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                    style={{ color: primaryColor }}
                  >
                    View My Orders
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {latestOrder ? (
                  <div className="mt-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {latestOrder.order_number}
                        </p>
                        <p className="text-xs text-slate-500">
                          Placed {formatShortDate(latestOrder.created_at)} · {latestOrder.city}
                          {latestOrder.courier_company
                            ? ` · ${latestOrder.courier_company}`
                            : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${getStatusBadgeClass(latestOrder.status)}`}
                        >
                          {latestOrder.status}
                        </span>
                        <span
                          className="text-base font-bold"
                          style={{ color: primaryColor }}
                        >
                          {formatCurrency(latestOrder.total_amount, tenant.currency)}
                        </span>
                      </div>
                    </div>

                    {latestOrder.status !== "Cancelled" && (
                      <div className="rounded-xl border border-[#f0e9da] bg-[#faf7f2]/70 p-4">
                        <div className="grid grid-cols-5 gap-1.5 text-center">
                          {TRACKING_STEPS.map((step, idx) => {
                            const currentIdx = TRACKING_STEPS.indexOf(latestOrder.status);
                            const done = idx <= currentIdx;
                            return (
                              <div key={step} className="space-y-1.5">
                                <div
                                  className="h-1.5 w-full rounded-full transition-colors"
                                  style={{
                                    backgroundColor: done ? primaryColor : "#e6decb",
                                  }}
                                />
                                <span
                                  className={`block break-words text-[10px] font-semibold leading-tight sm:text-xs ${
                                    done ? "text-slate-900" : "text-slate-400"
                                  }`}
                                >
                                  {step}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-8 text-center">
                    <Package className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2 text-sm font-medium text-slate-700">
                      No orders placed yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("shop")}
                      style={{ backgroundColor: primaryColor }}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90"
                    >
                      Explore Catalog
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MY ORDERS TAB */}
          {activeTab === "orders" && (
            <div
              className="flex flex-1 flex-col rounded-2xl border bg-white p-5 shadow-xs sm:p-6"
              style={{ borderColor: "#e6decb" }}
            >
              <div className="flex flex-col justify-between gap-3 border-b border-[#f0e9da] pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-editorial text-2xl text-slate-900">My Orders</h2>
                  <p className="text-xs text-slate-500">
                    Orders placed using {profile.email}.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
                    {(
                      [
                        { key: "all", label: "All" },
                        { key: "active", label: "Active" },
                        { key: "delivered", label: "Delivered" },
                        { key: "cancelled", label: "Cancelled" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setOrderFilter(f.key)}
                        style={
                          orderFilter === f.key
                            ? { backgroundColor: primaryColor }
                            : { borderColor: "#e6decb" }
                        }
                        className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                          orderFilter === f.key
                            ? "border-transparent text-white"
                            : "bg-[#faf7f2] text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  {orders.length === 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("shop")}
                      style={{ backgroundColor: primaryColor }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Shop Now
                    </button>
                  )}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="py-12 text-center">
                  <Package className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-slate-700">
                    No matching orders found.
                  </p>
                  {orders.length === 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("shop")}
                      style={{ backgroundColor: primaryColor }}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90"
                    >
                      Browse Products
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {filteredOrders.map((order) => {
                    const isExpanded = expandedOrderId === order.id;
                    return (
                      <div
                        key={order.id}
                        className="overflow-hidden rounded-2xl border border-[#e6decb] bg-[#faf7f2]/45"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">
                                {order.order_number}
                              </span>
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(order.status)}`}
                              >
                                {order.status}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                              <span>{formatShortDate(order.created_at)}</span>
                              <span>· {order.city}</span>
                              <span className="inline-flex items-center gap-1">
                                · <CreditCard className="h-3 w-3" />{" "}
                                {order.payment_method.toUpperCase()}
                              </span>
                              {order.courier_company && (
                                <span>· {order.courier_company}</span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span
                              className="text-base font-bold"
                              style={{ color: primaryColor }}
                            >
                              {formatCurrency(order.total_amount, tenant.currency)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedOrderId(isExpanded ? null : order.id)
                              }
                              className="inline-flex items-center gap-1 rounded-xl border border-[#e6decb] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-[#faf7f2]"
                            >
                              {isExpanded ? "Hide" : "Details"}
                              {isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="space-y-4 border-t border-[#e6decb] bg-white p-4">
                            {order.tracking_number && (
                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs">
                                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-900">
                                  <Truck className="h-4 w-4 text-emerald-700" />
                                  Tracking #: <code>{order.tracking_number}</code>
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyTracking(order.tracking_number!)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50"
                                >
                                  {copiedTracking === order.tracking_number ? (
                                    <>
                                      <Check className="h-3 w-3" /> Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" /> Copy
                                    </>
                                  )}
                                </button>
                              </div>
                            )}

                            {order.items && order.items.length > 0 && (
                              <div className="divide-y divide-[#f2ece0] rounded-xl border border-[#f0e9da]">
                                {order.items.map((item) => (
                                  <div
                                    key={item.id}
                                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <p className="truncate font-semibold text-slate-900">
                                        {item.product_title}
                                      </p>
                                      <p className="text-[11px] text-slate-500">
                                        {item.variant_name
                                          ? `${item.variant_name} · `
                                          : ""}
                                        Qty {item.quantity} ×{" "}
                                        {formatCurrency(item.unit_price, tenant.currency)}
                                      </p>
                                    </div>
                                    <span className="shrink-0 font-semibold text-slate-900">
                                      {formatCurrency(item.line_total, tenant.currency)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            <div className="grid gap-1.5 rounded-xl bg-[#faf7f2] p-3.5 text-xs text-slate-600">
                              <div className="flex justify-between">
                                <span>Subtotal</span>
                                <span>
                                  {formatCurrency(order.subtotal, tenant.currency)}
                                </span>
                              </div>
                              {Number(order.discount_amount || 0) > 0 && (
                                <div className="flex justify-between text-emerald-700">
                                  <span>
                                    Discount
                                    {order.promo_code ? ` (${order.promo_code})` : ""}
                                  </span>
                                  <span>
                                    -
                                    {formatCurrency(
                                      Number(order.discount_amount),
                                      tenant.currency
                                    )}
                                  </span>
                                </div>
                              )}
                              <div className="flex justify-between">
                                <span>
                                  Delivery
                                  {order.courier_company
                                    ? ` (${order.courier_company})`
                                    : ""}
                                </span>
                                <span>
                                  {Number(order.shipping_fee) === 0
                                    ? "Free"
                                    : formatCurrency(order.shipping_fee, tenant.currency)}
                                </span>
                              </div>
                              <div className="flex justify-between border-t border-[#e6decb] pt-1.5 text-sm font-bold text-slate-900">
                                <span>Total</span>
                                <span style={{ color: primaryColor }}>
                                  {formatCurrency(order.total_amount, tenant.currency)}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* REFUNDS TAB */}
          {activeTab === "refunds" && (
            <div className="flex flex-1 flex-col gap-4">
              <div
                className="rounded-2xl border bg-white p-5 shadow-xs"
                style={{ borderColor: "#e6decb" }}
              >
                <h2 className="font-editorial text-lg font-semibold text-slate-900">
                  Refunds &amp; Return Requests
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Refund requests are available once the store updates your order status from Pending.
                </p>

                <form
                  onSubmit={handleSubmitRefundRequest}
                  className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center"
                >
                  <select
                    required
                    value={refundOrderNumber}
                    onChange={(e) => {
                      setRefundOrderNumber(e.target.value);
                      setRefundMsg(null);
                    }}
                    className="rounded-xl border border-[#e6decb] bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-700 sm:w-56"
                  >
                    <option value="">
                      {eligibleRefundOrders.length === 0
                        ? "No eligible orders yet"
                        : "Select eligible order..."}
                    </option>
                    {eligibleRefundOrders.map((o) => (
                      <option key={o.id} value={o.order_number}>
                        #{o.order_number} ({o.status})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    inputMode="text"
                    required
                    value={refundReason}
                    onChange={(e) => {
                      setRefundReason(e.target.value);
                      setRefundMsg(null);
                    }}
                    placeholder="Reason for refund or return"
                    className="flex-1 rounded-xl border border-[#e6decb] px-3 py-2.5 text-sm outline-none focus:border-slate-700"
                  />
                  <button
                    type="submit"
                    disabled={refundSubmitting || eligibleRefundOrders.length === 0}
                    style={{ backgroundColor: primaryColor }}
                    className="shrink-0 cursor-pointer rounded-xl px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90 disabled:opacity-50"
                  >
                    {refundSubmitting ? "Submitting..." : "Submit"}
                  </button>
                </form>

                {refundMsg && (
                  <p
                    className={`mt-2.5 text-xs font-medium ${
                      refundMsg.type === "ok" ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {refundMsg.text}
                  </p>
                )}
              </div>

              <div
                className="flex-1 rounded-2xl border bg-white p-5 shadow-xs"
                style={{ borderColor: "#e6decb" }}
              >
                <h3 className="text-sm font-semibold text-slate-900">Refund Activity</h3>
                {refundRequests.length === 0 && cancelledOrders.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">
                    No active refund requests or cancelled orders right now.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {refundRequests.map((req) => (
                      <div
                        key={req.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e6decb] bg-[#faf7f2]/60 px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            #{req.order_number}
                          </p>
                          <p className="text-xs text-slate-600">{req.reason}</p>
                        </div>
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          {req.status}
                        </span>
                      </div>
                    ))}
                    {cancelledOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50/50 px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{ord.order_number}</p>
                          <p className="text-xs text-slate-500">
                            {formatShortDate(ord.created_at)} ·{" "}
                            {formatCurrency(ord.total_amount, tenant.currency)}
                          </p>
                        </div>
                        <span className="rounded-full border border-red-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-red-700">
                          Cancelled
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TRACKING TAB (Same Website Live Tracking Logic) */}
          {activeTab === "tracking" && (
            <div
              className="flex flex-1 flex-col rounded-2xl border bg-white p-5 shadow-xs sm:p-6"
              style={{ borderColor: "#e6decb" }}
            >
              <div className="flex items-center gap-3 border-b border-[#f0e9da] pb-4">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Truck
                    className={`h-5 w-5 ${
                      trackingLoading || trackingResult?.status === "Shipped"
                        ? "animate-truck-glide"
                        : ""
                    }`}
                  />
                </div>
                <div>
                  <h2 className="font-editorial text-2xl text-slate-900">Track Your Order</h2>
                  <p className="text-xs text-slate-500">
                    Live Dispatch &amp; Shipment Status — {tenant.name}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void lookupTracking();
                  }}
                  className="flex flex-wrap gap-2 sm:flex-nowrap"
                >
                  <input
                    type="text"
                    inputMode="text"
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    placeholder="Enter tracking number (e.g. TRK-MZ-1002)"
                    className="min-w-[200px] flex-1 rounded-xl border border-[#e6decb] bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-slate-700"
                  />
                  <button
                    type="submit"
                    disabled={trackingLoading}
                    style={{ backgroundColor: primaryColor }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90 disabled:opacity-60"
                  >
                    {trackingLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {trackingLoading ? "Checking" : "Track"}
                  </button>
                </form>

                {tenant.slug === "demo" && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>Allowed demo codes:</span>
                    {["TRK-MZ-1001", "TRK-MZ-1002"].map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => {
                          setTrackingCode(sample);
                          void lookupTracking(sample);
                        }}
                        className="rounded-lg border border-[#e6decb] bg-[#faf7f2] px-2.5 py-1 font-mono text-xs font-semibold text-slate-800 hover:bg-[#f1eadc]"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                )}

                {trackingLoading && (
                  <div className="space-y-3 rounded-xl border border-[#e6decb] bg-[#faf7f2] p-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-9 w-9 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: primaryColor }}
                      >
                        <Truck className="h-4 w-4 animate-truck-glide" />
                      </div>
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-40 animate-pulse rounded bg-[#e6decb]" />
                        <div className="h-2.5 w-28 animate-pulse rounded bg-[#ede6d7]" />
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-2 pt-2">
                      {[0, 1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className="h-2 animate-pulse rounded-full bg-[#e6decb]"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {trackingError && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
                    {trackingError}
                  </div>
                )}

                {trackingResult && !trackingLoading && (
                  <div className="space-y-4 rounded-xl border border-[#e6decb] bg-[#faf7f2] p-4 transition-all duration-300">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6decb] pb-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Tracking #{trackingResult.tracking_number}
                        </p>
                        <p className="text-base font-semibold text-slate-900">
                          Order {trackingResult.order_number}
                        </p>
                      </div>
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white"
                        style={{
                          backgroundColor:
                            trackingResult.status === "Cancelled" ? "#dc2626" : primaryColor,
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 animate-pulse" />
                        {trackingResult.status}
                      </span>
                    </div>

                    {trackingResult.status !== "Cancelled" && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-5 gap-1.5 text-center">
                          {TRACKING_STEPS.map((step, idx) => {
                            const currentIdx = TRACKING_STEPS.indexOf(trackingResult.status);
                            const done = currentIdx >= idx;
                            const isCurrent = currentIdx === idx;
                            return (
                              <div key={step} className="space-y-1.5">
                                <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#e6decb]">
                                  <div
                                    className="h-full rounded-full transition-all duration-700 ease-out"
                                    style={{
                                      width: done ? "100%" : "0%",
                                      backgroundColor: primaryColor,
                                    }}
                                  />
                                </div>
                                <div className="flex items-center justify-center gap-1">
                                  {isCurrent && (
                                    <span
                                      className="inline-block h-2 w-2 animate-ping rounded-full"
                                      style={{ backgroundColor: primaryColor }}
                                    />
                                  )}
                                  <span
                                    className={`block break-words text-[10px] font-semibold leading-tight sm:text-xs ${
                                      done ? "text-slate-900" : "text-slate-400"
                                    }`}
                                  >
                                    {step}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="grid gap-2 text-sm sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500">Destination:</span>{" "}
                        <strong className="text-slate-900">{trackingResult.city}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Last Updated:</span>{" "}
                        <strong className="text-slate-900">
                          {formatShortDate(trackingResult.updated_at)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Payment:</span>{" "}
                        <strong className="uppercase text-slate-900">
                          {trackingResult.payment_method}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Total:</span>{" "}
                        <strong style={{ color: primaryColor }}>
                          {formatCurrency(trackingResult.total_amount, tenant.currency)}
                        </strong>
                      </div>
                    </div>

                    {trackingResult.items.length > 0 && (
                      <div className="space-y-1.5 border-t border-[#e6decb] pt-3">
                        {trackingResult.items.map((item) => (
                          <div key={item.id} className="flex justify-between text-xs">
                            <span className="text-slate-700">
                              {item.product_title}
                              {item.variant_name ? ` (${item.variant_name})` : ""} ×{" "}
                              {item.quantity}
                            </span>
                            <span className="font-semibold text-slate-900">
                              {formatCurrency(item.line_total, tenant.currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ADDRESS TAB (Multiple Saved Delivery Addresses) */}
          {activeTab === "address" && (
            <div className="flex flex-1 flex-col gap-4">
              <div
                className="rounded-2xl border bg-white p-5 shadow-xs"
                style={{ borderColor: "#e6decb" }}
              >
                <h2 className="font-editorial text-lg font-semibold text-slate-900">
                  Saved Delivery Addresses
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Save multiple shipping addresses and choose one quickly at checkout.
                </p>

                <form onSubmit={handleAddSavedAddress} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    inputMode="text"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Address Label (e.g. Home, Office)"
                    className="w-full rounded-xl border border-[#e6decb] px-3 py-2.5 text-sm outline-none focus:border-slate-700"
                  />
                  <input
                    type="text"
                    inputMode="text"
                    value={addrRecipient}
                    onChange={(e) => setAddrRecipient(e.target.value)}
                    placeholder="Recipient Full Name"
                    className="w-full rounded-xl border border-[#e6decb] px-3 py-2.5 text-sm outline-none focus:border-slate-700"
                  />
                  <PhoneNumberInput
                    value={addrPhone}
                    onChange={setAddrPhone}
                    selectClassName="shrink-0 rounded-xl border border-[#e6decb] bg-[#faf7f2] px-2.5 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-slate-700"
                    inputClassName="min-w-0 flex-1 rounded-xl border border-[#e6decb] bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-700"
                  />
                  <input
                    type="text"
                    inputMode="text"
                    required
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    placeholder="City (e.g. Lahore)"
                    className="w-full rounded-xl border border-[#e6decb] px-3 py-2.5 text-sm outline-none focus:border-slate-700"
                  />
                  <input
                    type="text"
                    inputMode="text"
                    required
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    placeholder="Complete Street Delivery Address"
                    className="w-full rounded-xl border border-[#e6decb] px-3 py-2.5 text-sm outline-none focus:border-slate-700 sm:col-span-2"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={addrDefault}
                        onChange={(e) => setAddrDefault(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300"
                      />
                      Set as default delivery address
                    </label>
                    <button
                      type="submit"
                      disabled={addrSaving}
                      style={{ backgroundColor: primaryColor }}
                      className="cursor-pointer rounded-xl px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90 disabled:opacity-60"
                    >
                      {addrSaving ? "Saving..." : "Add Address"}
                    </button>
                  </div>
                </form>

                {addrMsg && (
                  <p
                    className={`mt-2.5 text-xs font-medium ${
                      addrMsg.type === "ok" ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {addrMsg.text}
                  </p>
                )}
              </div>

              <div
                className="flex-1 rounded-2xl border bg-white p-5 shadow-xs"
                style={{ borderColor: "#e6decb" }}
              >
                <h3 className="text-sm font-semibold text-slate-900">
                  Your Addresses ({savedAddresses.length})
                </h3>
                {savedAddresses.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">
                    No saved delivery addresses yet. Add your first address above.
                  </p>
                ) : (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {savedAddresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="flex flex-col justify-between rounded-xl border border-[#e6decb] bg-[#faf7f2]/50 p-3.5 text-xs"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {addr.label}
                            </span>
                            {addr.is_default && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-slate-700">{addr.address}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {addr.city} · {addr.recipient_name} · {addr.phone}
                          </p>
                        </div>
                        <div className="mt-3 flex items-center justify-end gap-2 border-t border-[#e6decb] pt-2">
                          {!addr.is_default && (
                            <button
                              type="button"
                              onClick={() => void handleSetDefaultAddress(addr.id)}
                              className="cursor-pointer text-xs font-semibold text-slate-700 hover:underline"
                            >
                              Set Default
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteSavedAddress(addr.id)}
                            className="cursor-pointer text-xs font-semibold text-rose-600 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SETTINGS TAB (Profile & Avatar) */}
          {activeTab === "settings" && (
            <div
              className="flex flex-1 flex-col rounded-2xl border bg-white p-5 shadow-xs"
              style={{ borderColor: "#e6decb" }}
            >
              <h2 className="font-editorial text-lg font-semibold text-slate-900">
                Account Settings
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Update your profile details, contact phone, and profile photo.
              </p>

              <form onSubmit={handleSaveProfile} className="mt-4 grid gap-3.5 sm:grid-cols-2">
                <input
                  type="text"
                  inputMode="text"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setProfileMsg(null);
                  }}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-[#e6decb] px-3 py-2.5 text-sm outline-none focus:border-slate-700"
                />
                <input
                  type="email"
                  inputMode="email"
                  disabled
                  value={profile.email}
                  placeholder="Email Address"
                  className="w-full rounded-xl border border-[#e6decb] bg-[#faf7f2] px-3 py-2.5 text-sm text-slate-500"
                />
                <PhoneNumberInput
                  value={phone}
                  onChange={(nextVal) => {
                    setPhone(nextVal);
                    setProfileMsg(null);
                  }}
                  selectClassName="shrink-0 rounded-xl border border-[#e6decb] bg-[#faf7f2] px-2.5 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-slate-700"
                  inputClassName="min-w-0 flex-1 rounded-xl border border-[#e6decb] bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-700"
                />
                <input
                  type="text"
                  inputMode="text"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setProfileMsg(null);
                  }}
                  placeholder="City"
                  className="w-full rounded-xl border border-[#e6decb] px-3 py-2.5 text-sm outline-none focus:border-slate-700"
                />
                <input
                  type="text"
                  inputMode="text"
                  value={country}
                  onChange={(e) => {
                    setCountry(e.target.value);
                    setProfileMsg(null);
                  }}
                  placeholder="Country"
                  className="w-full rounded-xl border border-[#e6decb] px-3 py-2.5 text-sm outline-none focus:border-slate-700"
                />
                <div className="flex items-center gap-3 rounded-xl border border-[#e6decb] bg-[#faf7f2]/50 px-3 py-1.5">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: primaryColor }}
                  >
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={fullName || profile.full_name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>{(fullName || profile.full_name).slice(0, 2).toUpperCase()}</span>
                    )}
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#e6decb] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-[#faf7f2]">
                    <Upload className="h-3.5 w-3.5" />
                    {avatarUrl ? "Change Photo" : "Upload Profile Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFileChange}
                      className="hidden"
                    />
                  </label>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarUrl("");
                        setProfileMsg(null);
                      }}
                      className="ml-auto cursor-pointer text-xs font-semibold text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {profileMsg && (
                  <div
                    className={`sm:col-span-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                      profileMsg.type === "ok"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {profileMsg.text}
                  </div>
                )}

                <div className="flex justify-end sm:col-span-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    style={{ backgroundColor: primaryColor }}
                    className="cursor-pointer rounded-xl px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90 disabled:opacity-60"
                  >
                    {savingProfile ? "Saving..." : "Save Settings"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* REWARDS TAB */}
          {activeTab === "rewards" && (
            <div className="flex flex-1 flex-col gap-4">
              <div
                className="flex flex-1 flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs"
                style={{ borderColor: "#e6decb" }}
              >
                {rewardsConfig && !rewardsConfig.is_active ? (
                  <div className="py-10 text-center">
                    <Gift className="mx-auto h-8 w-8 text-slate-300" />
                    <h2 className="mt-2 text-base font-semibold text-slate-900">
                      Rewards Program Paused
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Rewards are currently disabled by {tenant.name}. Check back soon for new loyalty perks.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                          <Award className="h-3.5 w-3.5" />
                          {rewardTier} · {orders.length} Orders
                        </span>
                        <h2 className="font-editorial mt-2 text-lg font-semibold text-slate-900">
                          Member Rewards &amp; Streak Tiers
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Earn {rewardsConfig?.points_per_100 ?? 1} point(s) for every{" "}
                          {formatCurrency(100, tenant.currency)} spent at {tenant.name}.
                        </p>
                      </div>

                      <div
                        className="rounded-2xl border px-5 py-3 text-center"
                        style={{ borderColor: accentColor, backgroundColor: "#faf7f2" }}
                      >
                        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Available Points
                        </span>
                        <span
                          className="text-xl font-bold"
                          style={{ color: primaryColor }}
                        >
                          {rewardPoints}
                        </span>
                        <span className="block text-xs text-slate-500">
                          Worth {formatCurrency(rewardPoints * pointValue, tenant.currency)}
                        </span>
                      </div>
                    </div>

                    {pointsSummary && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e6decb] bg-[#faf7f2] px-4 py-3 text-xs">
                        <div className="flex flex-wrap gap-4 text-slate-600">
                          <span>Earned: <strong>{pointsSummary.earnedPoints}</strong></span>
                          <span>Bonus: <strong>{pointsSummary.bonusPoints}</strong></span>
                          <span>Redeemed: <strong>{pointsSummary.redeemedPoints}</strong></span>
                          <span>Rate: <strong>1 pt = {formatCurrency(pointValue, tenant.currency)}</strong></span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab(cartItems.length > 0 ? "checkout" : "shop")}
                          style={{ backgroundColor: primaryColor }}
                          className="cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90"
                        >
                          {cartItems.length > 0 ? "Redeem at Checkout" : "Shop & Earn"}
                        </button>
                      </div>
                    )}

                    {/* Member Streak Tiers */}
                    {rewardsConfig?.tiers && rewardsConfig.tiers.length > 0 && (
                      <div className="mt-4 grid gap-3 sm:grid-cols-3">
                        {rewardsConfig.tiers.map((tier) => {
                          const unlocked = orders.length >= tier.min_orders;
                          return (
                            <div
                              key={tier.tier}
                              className={`rounded-xl border p-3.5 ${
                                unlocked
                                  ? "border-amber-300 bg-amber-50/40"
                                  : "border-[#e6decb] bg-[#faf7f2]/50"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-900">
                                  {tier.tier}
                                </span>
                                <span className="text-xs font-medium text-slate-600">
                                  {tier.min_orders}+ orders ({tier.points_multiplier}x)
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-slate-600">{tier.perk}</p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Active Reward Policies from Admin */}
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {(rewardsConfig?.policies || [])
                        .filter((p) => p.is_active)
                        .map((pol) => (
                          <div
                            key={pol.id}
                            className="rounded-xl border border-[#e6decb] bg-[#faf7f2]/60 p-3.5"
                          >
                            <p className="text-xs font-bold text-slate-900">{pol.title}</p>
                            <p className="mt-1 text-xs text-slate-600">{pol.description}</p>
                          </div>
                        ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* CONTINUE SHOPPING TAB (Add-to-Cart Items + Store Products) */}
          {activeTab === "shop" && (
            <div className="flex flex-1 flex-col gap-5">
              {/* Added to Cart Summary */}
              <div
                className="rounded-2xl border bg-white p-5 shadow-xs sm:p-6"
                style={{ borderColor: "#e6decb" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e9da] pb-4">
                  <div>
                    <h2 className="font-editorial text-2xl text-slate-900">
                      Your Cart ({cartCount})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Review products added to your bag or proceed to checkout.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(true)}
                      className="rounded-xl border border-[#e6decb] bg-[#faf7f2] px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-[#f2ece0]"
                    >
                      View Bag Modal
                    </button>
                    {cartItems.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab("checkout")}
                        style={{ backgroundColor: primaryColor }}
                        className="rounded-xl px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90"
                      >
                        Checkout · {formatCurrency(cartSubtotal, tenant.currency)}
                      </button>
                    )}
                  </div>
                </div>

                {cartItems.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    Your bag is currently empty. Add products below to get started.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-[#f0e9da] rounded-xl border border-[#e6decb]">
                    {cartItems.map((item) => (
                      <div
                        key={item.key}
                        className="flex flex-wrap items-center justify-between gap-3 p-3.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <img
                            src={item.imageUrl || "/images/placeholder-product.svg"}
                            alt={item.title}
                            className="h-12 w-12 shrink-0 rounded-lg border border-[#e6decb] object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {item.variantName ? `${item.variantName} · ` : ""}
                              {formatCurrency(item.unitPrice, tenant.currency)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex items-center rounded-lg border border-[#e6decb] bg-[#faf7f2]">
                            <button
                              type="button"
                              onClick={() => updateQty(item.key, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="p-1.5 text-slate-600 hover:text-slate-900"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-2 text-xs font-semibold text-slate-900">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.key, item.quantity + 1)}
                              aria-label="Increase quantity"
                              className="p-1.5 text-slate-600 hover:text-slate-900"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            aria-label="Remove item"
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Store Products Grid with Add to Cart */}
              <div
                className="rounded-2xl border bg-white p-5 shadow-xs sm:p-6"
                style={{ borderColor: "#e6decb" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e9da] pb-4">
                  <div>
                    <h2 className="font-editorial text-2xl text-slate-900">
                      Store Products
                    </h2>
                    <p className="text-xs text-slate-500">
                      Add products straight to your cart from {tenant.name}.
                    </p>
                  </div>
                  {cartItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("checkout")}
                      className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                      style={{ color: primaryColor }}
                    >
                      Go to Checkout ({cartCount})
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {storeProducts.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    No active products available right now.
                  </p>
                ) : (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {storeProducts.map((product) => {
                      const firstVariant = product.variants?.[0] ?? null;
                      const unitPrice =
                        Number(product.price) + Number(firstVariant?.priceDelta ?? 0);
                      const maxStock = firstVariant?.stock ?? product.stock;
                      return (
                        <div
                          key={product.id}
                          className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#e6decb] bg-[#faf7f2]/40"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setQuickViewProduct(product);
                              setQuickViewVariantId(firstVariant?.id ?? null);
                            }}
                            className="block aspect-4/3 w-full overflow-hidden bg-white text-left"
                          >
                            <img
                              src={product.image_url || "/images/placeholder-product.svg"}
                              alt={product.title}
                              className="h-full w-full object-cover transition hover:scale-105"
                            />
                          </button>
                          <div className="flex flex-1 flex-col justify-between p-4">
                            <div>
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                {product.category}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setQuickViewProduct(product);
                                  setQuickViewVariantId(firstVariant?.id ?? null);
                                }}
                                className="mt-0.5 block w-full truncate text-left text-sm font-bold text-slate-900 hover:underline"
                              >
                                {product.title}
                              </button>
                              <p
                                className="mt-1 text-sm font-bold"
                                style={{ color: primaryColor }}
                              >
                                {formatCurrency(unitPrice, tenant.currency)}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={maxStock <= 0}
                              onClick={() =>
                                addItem({
                                  key: `${product.id}:${firstVariant?.id || "default"}`,
                                  productId: product.id,
                                  title: product.title,
                                  slug: product.slug,
                                  sku: firstVariant?.sku || product.sku,
                                  imageUrl: product.image_url,
                                  variantId: firstVariant?.id ?? null,
                                  variantName: firstVariant?.name ?? null,
                                  unitPrice,
                                  maxStock,
                                  quantity: 1,
                                })
                              }
                              style={
                                maxStock > 0 ? { backgroundColor: primaryColor } : undefined
                              }
                              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90 disabled:bg-slate-300"
                            >
                              <ShoppingBag className="h-3.5 w-3.5" />
                              {maxStock <= 0 ? "Out of Stock" : "Add to Cart"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* IN-PORTAL CHECKOUT TAB (Rewards Points Redemption + Stay Inside Portal) */}
          {activeTab === "checkout" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-2xl text-slate-900">Checkout</h2>
                  <p className="text-xs text-slate-500">
                    Complete your order and redeem your Rewards points inside your portal.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("shop")}
                  className="rounded-xl border border-[#e6decb] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-[#faf7f2]"
                >
                  Back to Cart &amp; Products
                </button>
              </div>

              <CheckoutClient
                tenantId={tenant.id}
                tenantName={tenant.name}
                currency={tenant.currency}
                basePath={basePath}
                primaryColor={primaryColor}
                accentColor={accentColor}
                shippingRules={shippingRules}
                promoCodes={promoCodes}
                lockedMessage={lockedMessage}
                initialCustomer={profile}
                initialPointsSummary={pointsSummary}
                embeddedInPortal={true}
                onOrderPlacedInPortal={(newOrder, nextPoints) => {
                  setOrders((prev) => [newOrder, ...prev]);
                  setExpandedOrderId(newOrder.id);
                  if (nextPoints) setPointsSummary(nextPoints);
                }}
                onViewOrdersInPortal={() => setActiveTab("orders")}
                onContinueShoppingInPortal={() => setActiveTab("shop")}
              />
            </div>
          )}
        </section>
      </div>

      {/* In-Portal Product Quick View Modal */}
      {quickViewProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          onClick={() => setQuickViewProduct(null)}
        >
          <div
            className="no-scrollbar max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border bg-white shadow-2xl"
            style={{ borderColor: accentColor }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-4/3 bg-[#faf7f2]">
              <img
                src={quickViewProduct.image_url || "/images/placeholder-product.svg"}
                alt={quickViewProduct.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setQuickViewProduct(null)}
                aria-label="Close product quick view"
                className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 text-slate-700 shadow hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {quickViewProduct.category}
                </span>
                <h3 className="font-editorial mt-0.5 text-xl text-slate-900">
                  {quickViewProduct.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {quickViewProduct.description}
                </p>
              </div>

              {quickViewProduct.variants && quickViewProduct.variants.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    Select Variant
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {quickViewProduct.variants.map((v) => {
                      const active = v.id === quickViewVariantId;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setQuickViewVariantId(v.id)}
                          style={active ? { backgroundColor: primaryColor } : { borderColor: "#e6decb" }}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                            active ? "border-transparent text-white" : "bg-[#faf7f2] text-slate-700"
                          }`}
                        >
                          {v.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {(() => {
                const variant =
                  quickViewProduct.variants?.find((v) => v.id === quickViewVariantId) ??
                  quickViewProduct.variants?.[0] ??
                  null;
                const price =
                  Number(quickViewProduct.price) + Number(variant?.priceDelta ?? 0);
                const maxStock = variant?.stock ?? quickViewProduct.stock;
                return (
                  <div className="flex items-center justify-between border-t border-[#f0e9da] pt-4">
                    <span className="text-lg font-bold" style={{ color: primaryColor }}>
                      {formatCurrency(price, tenant.currency)}
                    </span>
                    <button
                      type="button"
                      disabled={maxStock <= 0}
                      onClick={() => {
                        addItem({
                          key: `${quickViewProduct.id}:${variant?.id || "default"}`,
                          productId: quickViewProduct.id,
                          title: quickViewProduct.title,
                          slug: quickViewProduct.slug,
                          sku: variant?.sku || quickViewProduct.sku,
                          imageUrl: quickViewProduct.image_url,
                          variantId: variant?.id ?? null,
                          variantName: variant?.name ?? null,
                          unitPrice: price,
                          maxStock,
                          quantity: 1,
                        });
                        setQuickViewProduct(null);
                      }}
                      style={maxStock > 0 ? { backgroundColor: primaryColor } : undefined}
                      className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90 disabled:bg-slate-300"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      {maxStock <= 0 ? "Out of Stock" : "Add to Cart"}
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
