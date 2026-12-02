"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Menu,
  Minus,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  User,
  X,
} from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import type {
  OrderStatus,
  Product,
  PublicOrderTracking,
  Tenant,
  TenantThemeSettings,
} from "@/types/store";

interface StorefrontShellProps {
  tenant: Tenant;
  theme: TenantThemeSettings | null;
  basePath: string;
  categories?: string[];
  lockedMessage: string | null;
  children: React.ReactNode;
}

export function StorefrontShell({
  tenant,
  theme,
  basePath,
  lockedMessage,
  children,
}: StorefrontShellProps) {
  const router = useRouter();
  const pathname = usePathname() || "";
  const {
    items,
    drawerOpen,
    setDrawerOpen,
    addItem,
    updateQty,
    removeItem,
    clearCart,
    totalCount,
    subtotal,
  } = useCart();

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [searching, setSearching] = useState(false);

  const [loginOpen, setLoginOpen] = useState(false);
  const [loginRole, setLoginRole] = useState<"customer" | "admin">("customer");
  const [customerMode, setCustomerMode] = useState<"login" | "register">("login");
  const [customerName, setCustomerName] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loggedInCustomer, setLoggedInCustomer] = useState<{
    fullName: string;
    email: string;
    phone: string;
    avatarUrl?: string | null;
  } | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const accountHref = `${basePath}/account`;

  const [trackingOpen, setTrackingOpen] = useState(false);
  const [trackingCode, setTrackingCode] = useState("");
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const [trackingResult, setTrackingResult] = useState<PublicOrderTracking | null>(null);

  const brandLogoUrl = theme?.logo_url || tenant.logo_url;

  const homeHref = basePath || "/";
  const shopHref = `${basePath}/shop`;
  const aboutHref = `${basePath}/pages/about`;
  const contactHref = `${basePath}/pages/contact`;

  const isHomeActive = pathname === homeHref || pathname === `${basePath}/`;
  const isAboutActive = pathname === aboutHref;
  const isProductsActive =
    pathname.startsWith(`${basePath}/shop`) ||
    pathname.startsWith(`${basePath}/collections`) ||
    pathname.startsWith(`${basePath}/products`);
  const isTrackingActive = trackingOpen || pathname.startsWith(`${basePath}/tracking`);
  const isContactActive = pathname === contactHref;

  const navItemClass = (active: boolean) =>
    `uppercase underline-offset-8 decoration-2 transition hover:underline ${active ? "underline" : ""
    }`;
  const primaryColor = theme?.theme_color || tenant.theme_color || "#1d4332";
  const accentColor = theme?.accent_color || tenant.accent_color || "#c5a869";
  const pageBg = theme?.background_color || "#f6f2ea";
  const headerStyle = theme?.header_style || "centered";
  const whatsappDigits = (theme?.whatsapp_number || "").replace(/[^0-9]/g, "");
  const whatsappHref =
    whatsappDigits.length >= 7
      ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
        `Hi ${tenant.name}, I need help.`
      )}`
      : null;

  const freeShippingThreshold = tenant.currency === "PKR" ? 4500 : 75;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const shippingProgress = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));

  useEffect(() => {
    if (!searchOpen) return;

    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setSearchTotal(0);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/store/${tenant.id}/products?q=${encodeURIComponent(q)}&limit=6`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const json = (await res.json()) as { items?: Product[]; total?: number };
          setSearchResults(json.items ?? []);
          setSearchTotal(json.total ?? 0);
        }
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          setSearchResults([]);
          setSearchTotal(0);
        }
      } finally {
        setSearching(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchOpen, searchQuery, tenant.id]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    router.push(q ? `${shopHref}?page=1&limit=12&q=${encodeURIComponent(q)}` : shopHref);
  }

  function handleQuickAddFromSearch(product: Product) {
    const firstVariant = product.variants?.[0] ?? null;
    const price = Number(product.price) + Number(firstVariant?.priceDelta ?? 0);
    addItem({
      key: `${product.id}:${firstVariant?.id || "default"}`,
      productId: product.id,
      title: product.title,
      slug: product.slug,
      sku: firstVariant?.sku || product.sku,
      imageUrl: product.image_url,
      variantId: firstVariant?.id ?? null,
      variantName: firstVariant?.name ?? null,
      unitPrice: price,
      maxStock: firstVariant?.stock ?? product.stock,
      quantity: 1,
    });
    setSearchOpen(false);
  }

  useEffect(() => {
    let active = true;
    fetch(`/api/store/${tenant.id}/auth?quiet=1`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          json: {
            authenticated?: boolean;
            session?: { fullName: string; email: string };
            profile?: { full_name: string; email: string; phone: string; avatar_url?: string | null } | null;
          } | null
        ) => {
          if (!active) return;
          if (json?.authenticated && json.session) {
            setLoggedInCustomer({
              fullName: json.profile?.full_name || json.session.fullName,
              email: json.profile?.email || json.session.email,
              phone: json.profile?.phone || "",
              avatarUrl: json.profile?.avatar_url || null,
            });
          } else {
            setLoggedInCustomer(null);
          }
        }
      )
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [tenant.id, pathname]);

  async function handleCustomerLogout() {
    await fetch(`/api/store/${tenant.id}/auth`, { method: "DELETE" });
    setLoggedInCustomer(null);
    setProfileMenuOpen(false);
    router.push(homeHref);
    router.refresh();
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      if (loginRole === "customer") {
        const res = await fetch(`/api/store/${tenant.id}/auth`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: customerMode,
            full_name: customerName,
            email: loginEmail,
            password: loginPassword,
          }),
        });
        const json = (await res.json()) as {
          customer?: { full_name: string; email: string; phone?: string; avatar_url?: string | null };
          error?: string;
        };
        if (!res.ok || !json.customer) {
          setLoginError(json.error || "Invalid customer credentials.");
          return;
        }
        setLoggedInCustomer({
          fullName: json.customer.full_name,
          email: json.customer.email,
          phone: json.customer.phone || "",
          avatarUrl: json.customer.avatar_url || null,
        });
        setLoginOpen(false);
        setLoginPassword("");
        router.push(accountHref);
        router.refresh();
        return;
      }

      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantIdentifier: tenant.slug,
          email: loginEmail,
          password: loginPassword,
        }),
      });
      const json = (await res.json()) as { redirectTo?: string; error?: string };
      if (!res.ok) {
        setLoginError(json.error || "Invalid admin or staff credentials.");
        return;
      }
      setLoginOpen(false);
      setLoginPassword("");
      router.push(json.redirectTo || "/admin");
      router.refresh();
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoginLoading(false);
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

  const TRACKING_STEPS: OrderStatus[] = [
    "Pending",
    "Confirmed",
    "Packed",
    "Shipped",
    "Delivered",
  ];

  return (
    <div
      className="flex min-h-screen flex-col text-slate-900"
      style={{ backgroundColor: pageBg }}
    >
      <div
        className="overflow-hidden py-2 text-xs font-normal tracking-wider uppercase text-[#faf7f2]"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="animate-marquee">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center gap-8 px-4">
              <span>{theme?.announcement_bar || tenant.tagline}</span>
              <span aria-hidden="true" style={{ color: accentColor }}>
                •
              </span>
              <span>Complimentary Same-Day Dispatch Available</span>
              <span aria-hidden="true" style={{ color: accentColor }}>
                •
              </span>
              <span>{tenant.name} — Pure Botanical Quality</span>
              <span aria-hidden="true" style={{ color: accentColor }}>
                •
              </span>
            </div>
          ))}
        </div>
      </div>

      {lockedMessage && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            {lockedMessage}
          </span>
        </div>
      )}

      <header
        className="sticky top-0 z-30 border-b backdrop-blur"
        style={{
          backgroundColor: "rgba(250, 247, 242, 0.96)",
          borderColor: "#e6decb",
        }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-3.5">
          {/* Mobile Hamburger Trigger */}
          <div className="flex shrink-0 items-center md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex items-center justify-center rounded-lg p-1.5 transition hover:bg-black/5"
              style={{ color: primaryColor }}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {/* Left Navigation */}
          <nav
            className={`items-center gap-5 text-xs font-semibold tracking-wider uppercase text-[#2d3b32] ${headerStyle === "centered" ? "hidden md:flex md:flex-1" : "hidden md:flex"
              }`}
          >
            <Link
              href={homeHref}
              className={navItemClass(isHomeActive)}
              style={{ color: isHomeActive ? primaryColor : undefined }}
            >
              Home
            </Link>
            <Link
              href={aboutHref}
              className={navItemClass(isAboutActive)}
              style={{ color: isAboutActive ? primaryColor : undefined }}
            >
              About
            </Link>
            <Link
              href={shopHref}
              className={navItemClass(isProductsActive)}
              style={{ color: isProductsActive ? primaryColor : undefined }}
            >
              Products
            </Link>
            <button
              type="button"
              onClick={() => {
                setTrackingError("");
                setTrackingOpen(true);
              }}
              className={navItemClass(isTrackingActive)}
              style={{ color: isTrackingActive ? primaryColor : undefined }}
            >
              Tracking
            </button>
            <Link
              href={contactHref}
              className={navItemClass(isContactActive)}
              style={{ color: isContactActive ? primaryColor : undefined }}
            >
              Contact
            </Link>
          </nav>

          {/* Brand Emblem & Wordmark */}
          <Link
            href={homeHref}
            aria-label={tenant.name}
            className={`mr-auto flex shrink-0 items-center text-left md:mr-0 md:flex-col md:justify-center md:text-center ${headerStyle === "centered" ? "md:flex-none" : ""
              }`}
          >
            {tenant.logo_url && headerStyle !== "centered" ? (
              <img
                src={tenant.logo_url}
                alt={tenant.name}
                className="h-7 w-7 shrink-0 rounded-lg border border-slate-200 object-contain p-0.5 md:h-8 md:w-8"
              />
            ) : (
              <svg viewBox="0 0 40 22" className="h-5 w-9 shrink-0 md:h-4 md:w-8" aria-hidden="true">
                <path d="M20 19C16 11 9 6 2 7c3 7 10 12 18 12Z" fill={primaryColor} />
                <path d="M20 19C24 11 31 6 38 7c-3 7-10 12-18 12Z" fill={accentColor} />
              </svg>
            )}
            <span
              className="font-editorial hidden text-xl font-normal tracking-tight md:inline"
              style={{ color: primaryColor }}
            >
              {tenant.name}
            </span>
          </Link>

          {/* Right Utility Actions: Search icon -> Login -> Bag */}
          <div
            className={`flex shrink-0 items-center justify-end gap-2 text-[11px] font-semibold tracking-wider uppercase text-[#2d3b32] sm:gap-3.5 sm:text-xs ${headerStyle === "centered" ? "md:flex-1" : ""
              }`}
          >
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Toggle search"
              className="inline-flex items-center justify-center rounded-md p-1.5 transition hover:bg-black/5"
              style={{ color: primaryColor }}
            >
              <Search className="h-4.5 w-4.5" />
            </button>
            {loggedInCustomer ? (
              <Link
                href={accountHref}
                className={navItemClass(pathname === accountHref)}
                style={{ color: pathname === accountHref ? primaryColor : undefined }}
                title={`Signed in as ${loggedInCustomer.email}`}
              >
                LOGIN
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setLoginError("");
                  setLoginOpen(true);
                }}
                className={navItemClass(loginOpen)}
                style={{ color: loginOpen ? primaryColor : undefined }}
              >
                LOGIN
              </button>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Shopping bag with ${totalCount} items`}
              className="relative inline-flex items-center justify-center rounded-md p-1.5 transition hover:bg-black/5"
              style={{ color: primaryColor }}
            >
              <ShoppingBag className="h-5 w-5" />
              <span
                className="absolute -right-1 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-xs font-bold leading-none text-white"
                style={{ backgroundColor: primaryColor }}
              >
                {totalCount}
              </span>
            </button>

            {loggedInCustomer && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-label="Customer profile menu"
                  aria-expanded={profileMenuOpen}
                  className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 text-[11px] font-bold text-white shadow-xs transition hover:opacity-90"
                  style={{
                    backgroundColor: primaryColor,
                    borderColor: accentColor,
                  }}
                >
                  {loggedInCustomer.avatarUrl ? (
                    <img
                      src={loggedInCustomer.avatarUrl}
                      alt={loggedInCustomer.fullName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{loggedInCustomer.fullName.slice(0, 2).toUpperCase()}</span>
                  )}
                </button>

                {profileMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setProfileMenuOpen(false)}
                    />
                    <div
                      className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border bg-white normal-case tracking-normal text-slate-900 shadow-2xl"
                      style={{ borderColor: accentColor }}
                    >
                      <div
                        className="flex items-center gap-3 px-4 py-3.5 text-[#faf7f2]"
                        style={{ backgroundColor: primaryColor }}
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/30 bg-white/15 text-sm font-bold text-white">
                          {loggedInCustomer.avatarUrl ? (
                            <img
                              src={loggedInCustomer.avatarUrl}
                              alt={loggedInCustomer.fullName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span>{loggedInCustomer.fullName.slice(0, 2).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{loggedInCustomer.fullName}</p>
                          <p className="text-[10px] uppercase tracking-wider opacity-80">
                            Customer Profile
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2.5 p-4 text-xs">
                        <div className="flex items-center gap-2 text-slate-600">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">
                            {loggedInCustomer.phone || "No phone saved"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-600">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{loggedInCustomer.email}</span>
                        </div>

                        <div className="flex gap-2 border-t border-[#f0e9da] pt-3">
                          <Link
                            href={accountHref}
                            onClick={() => setProfileMenuOpen(false)}
                            className="flex-1 rounded-xl border border-[#e6decb] bg-[#faf7f2] px-3 py-2 text-center text-[11px] font-semibold text-slate-800 hover:bg-[#f2ece0]"
                          >
                            Dashboard
                          </Link>
                          <button
                            type="button"
                            onClick={handleCustomerLogout}
                            className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700 hover:bg-red-100"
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
            )}
          </div>
        </div>

        {/* Live Search Expandable Bar + Instant Product Results */}
        {searchOpen && (
          <div
            className="border-t bg-[#faf7f2] px-4 py-4 shadow-md sm:px-6"
            style={{ borderColor: "#e6decb" }}
          >
            <div className="mx-auto max-w-2xl">
              <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <div className="relative min-w-[180px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="search"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search serums, lipsticks, grooming, SKU..."
                    className="w-full rounded-lg border bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-slate-700"
                    style={{ borderColor: accentColor }}
                  />
                </div>
                <button
                  type="submit"
                  style={{ backgroundColor: primaryColor }}
                  className="rounded-lg px-4 py-2 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search bar"
                  className="rounded-lg p-2 text-slate-500 hover:bg-black/5"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>

              {searchQuery.trim().length > 0 && (
                <div className="mt-3 overflow-hidden rounded-lg border border-[#e6decb] bg-white">
                  {searchResults.length === 0 && !searching ? (
                    <div className="px-4 py-5 text-center text-sm text-slate-500">
                      No matching products found.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#f2ece0]">
                      {searchResults.map((product) => (
                        <div
                          key={product.id}
                          className="flex items-center justify-between gap-3 px-3 py-2.5 transition hover:bg-[#faf7f2]"
                        >
                          <Link
                            href={`${basePath}/products/${product.slug}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex min-w-0 flex-1 items-center gap-3"
                          >
                            <img
                              src={product.image_url}
                              alt={product.title}
                              className="h-11 w-11 shrink-0 rounded-lg border border-[#e6decb] object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-slate-900">
                                {product.title}
                              </p>
                              <p className="text-xs uppercase tracking-wider text-slate-500">
                                {product.category} · {product.sku}
                              </p>
                            </div>
                          </Link>
                          <div className="flex shrink-0 items-center gap-2.5">
                            <span
                              className="text-sm font-bold"
                              style={{ color: primaryColor }}
                            >
                              {formatCurrency(product.price, tenant.currency)}
                            </span>
                            <button
                              type="button"
                              disabled={Boolean(lockedMessage) || product.stock <= 0}
                              onClick={() => handleQuickAddFromSearch(product)}
                              style={
                                lockedMessage || product.stock <= 0
                                  ? undefined
                                  : { backgroundColor: primaryColor }
                              }
                              className="rounded-lg px-2.5 py-1 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90 disabled:bg-slate-300"
                            >
                              {product.stock <= 0 ? "Sold" : "+ Bag"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {searchTotal > 0 && (
                    <Link
                      href={`${shopHref}?page=1&limit=12&q=${encodeURIComponent(searchQuery.trim())}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-center gap-1.5 border-t border-[#f0e9da] bg-[#faf7f2] px-3 py-2 text-xs font-semibold tracking-wider uppercase transition hover:opacity-80"
                      style={{ color: primaryColor }}
                    >
                      View all {searchTotal} products
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobile Slide-Down Navigation Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t bg-[#faf7f2] px-4 py-4 shadow-md md:hidden"
            style={{ borderColor: "#e6decb" }}
          >
            <div className="flex flex-col gap-1 text-xs font-semibold tracking-wider uppercase text-[#2d3b32]">
              <Link
                href={homeHref}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 transition hover:bg-black/5"
                style={{ color: isHomeActive ? primaryColor : undefined }}
              >
                Home
              </Link>
              <Link
                href={aboutHref}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 transition hover:bg-black/5"
                style={{ color: isAboutActive ? primaryColor : undefined }}
              >
                About
              </Link>
              <Link
                href={shopHref}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 transition hover:bg-black/5"
                style={{ color: isProductsActive ? primaryColor : undefined }}
              >
                Products
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setTrackingError("");
                  setTrackingOpen(true);
                }}
                className="rounded-lg px-3 py-2.5 text-left uppercase transition hover:bg-black/5"
                style={{ color: isTrackingActive ? primaryColor : undefined }}
              >
                Tracking
              </button>
              <Link
                href={contactHref}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 transition hover:bg-black/5"
                style={{ color: isContactActive ? primaryColor : undefined }}
              >
                Contact
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-10 text-[#f6f2ea] sm:mt-12" style={{ backgroundColor: primaryColor }}>
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-[11px] font-light tracking-wide sm:flex-row sm:flex-nowrap sm:items-center sm:gap-4 sm:px-6 sm:py-6 sm:text-xs">
          <div className="flex w-full min-w-0 flex-wrap items-center justify-start gap-x-2.5 gap-y-1.5 text-left font-light opacity-95 sm:w-auto sm:gap-x-3">
            <Link href={`${basePath}/pages/privacy`} className="font-light transition hover:opacity-75">
              Privacy
            </Link>
            <span aria-hidden="true" className="font-light opacity-50">
              |
            </span>
            <span className="font-light">All rights reserved.</span>
            <span aria-hidden="true" className="font-light opacity-50">
              |
            </span>
            <span className="font-light">
              Powered by{" "}
              <a
                href="https://codendsolutions.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-light transition hover:opacity-80"
              >
                CodEnd Solutions
              </a>
            </span>
          </div>

          <div className="flex w-full shrink-0 items-center justify-center gap-4 sm:ml-auto sm:w-auto sm:justify-end">
            {theme?.twitter_url && (
              <a
                href={theme.twitter_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Twitter"
                className="transition hover:opacity-80"
                style={{ color: accentColor }}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                  <path d="M22.46 6c-.77.35-1.6.58-2.46.69.88-.53 1.56-1.37 1.88-2.38-.83.5-1.75.85-2.72 1.05C18.37 4.5 17.26 4 16 4c-2.35 0-4.27 1.92-4.27 4.29 0 .34.04.67.11.98C8.28 9.09 5.11 7.38 3 4.79c-.37.63-.58 1.37-.58 2.15 0 1.49.75 2.81 1.91 3.56-.71 0-1.37-.2-1.95-.5v.03c0 2.08 1.48 3.82 3.44 4.21a4.22 4.22 0 0 1-1.93.07 4.28 4.28 0 0 0 4 2.98 8.521 8.521 0 0 1-5.33 1.84c-.34 0-.68-.02-1.02-.06C3.44 20.29 5.7 21 8.12 21 16 21 20.33 14.46 20.33 8.79c0-.19 0-.37-.01-.56.84-.6 1.56-1.36 2.14-2.23Z" />
                </svg>
              </a>
            )}
            {theme?.instagram_url && (
              <a
                href={theme.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="transition hover:opacity-80"
                style={{ color: accentColor }}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                  <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 2A3.75 3.75 0 0 0 4 7.75v8.5A3.75 3.75 0 0 0 7.75 20h8.5A3.75 3.75 0 0 0 20 16.25v-8.5A3.75 3.75 0 0 0 16.25 4h-8.5Zm9.5 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
                </svg>
              </a>
            )}
            {theme?.facebook_url && (
              <a
                href={theme.facebook_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="transition hover:opacity-80"
                style={{ color: accentColor }}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                  <path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7v-7h-2v-3h2V9.5A3.5 3.5 0 0 1 15.5 6H18v3h-2a1 1 0 0 0-1 1v1h3l-.5 3H15v7h4a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Z" />
                </svg>
              </a>
            )}
          </div>
        </div>
      </footer>

      {/* Centered Branded Shopping Bag Modal (matching Login & Tracking style) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border bg-[#faf7f2] shadow-2xl"
            style={{ borderColor: accentColor }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="relative px-6 py-5 text-center text-[#faf7f2]"
              style={{ backgroundColor: primaryColor }}
            >
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="absolute left-4 top-4 text-xs font-semibold uppercase tracking-wider text-white/80 hover:text-white"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close shopping bag"
                className="absolute right-3 top-3 rounded-md p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10">
                <ShoppingBag className="h-5 w-5 text-white" />
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-tight">
                Your Shopping Bag
              </h2>
              <p className="mt-0.5 text-xs tracking-wider uppercase opacity-80">
                {totalCount} {totalCount === 1 ? "item" : "items"} selected — {tenant.name}
              </p>
            </div>

            {items.length > 0 && (
              <div
                className="border-b bg-white px-5 py-3 text-xs"
                style={{ borderColor: "#e6decb" }}
              >
                <div className="flex items-center justify-between font-medium text-slate-700">
                  <span>
                    {remainingForFreeShipping === 0
                      ? "Complimentary shipping unlocked"
                      : `Add ${formatCurrency(remainingForFreeShipping, tenant.currency)} for free shipping`}
                  </span>
                  <span style={{ color: primaryColor }}>{shippingProgress}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e6decb]">
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${shippingProgress}%`, backgroundColor: primaryColor }}
                  />
                </div>
              </div>
            )}

            <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-5">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#e6decb] bg-white">
                    <ShoppingBag className="h-6 w-6" style={{ color: primaryColor }} />
                  </div>
                  <p className="mt-4 text-lg font-semibold" style={{ color: primaryColor }}>
                    Your bag is currently empty
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-slate-500">
                    Discover our natural skincare serums, cosmetics, and botanical rituals.
                  </p>
                  <Link
                    href={shopHref}
                    onClick={() => setDrawerOpen(false)}
                    style={{ backgroundColor: primaryColor }}
                    className="mt-5 inline-flex items-center gap-1.5 rounded-lg px-5 py-2.5 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90"
                  >
                    Explore Products
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.key}
                    className="flex gap-3.5 rounded-lg border bg-white p-3 shadow-xs"
                    style={{ borderColor: accentColor }}
                  >
                    <Link
                      href={`${basePath}/products/${item.slug}`}
                      onClick={() => setDrawerOpen(false)}
                      className="h-20 w-20 shrink-0 overflow-hidden bg-[#f2ece0]"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`${basePath}/products/${item.slug}`}
                            onClick={() => setDrawerOpen(false)}
                            className="block truncate text-sm font-medium text-slate-900 hover:underline"
                          >
                            {item.title}
                          </Link>
                          {item.variantName && (
                            <span className="mt-0.5 inline-block rounded-lg bg-[#faf7f2] px-2 py-0.5 text-xs text-slate-600">
                              {item.variantName}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          aria-label={`Remove ${item.title}`}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center border border-[#e6decb] bg-[#faf7f2]">
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, item.quantity - 1)}
                            className="px-2 py-1 text-slate-700 hover:bg-black/5"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, item.quantity + 1)}
                            className="px-2 py-1 text-slate-700 hover:bg-black/5"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="text-right">
                          <span
                            className="text-sm font-bold"
                            style={{ color: primaryColor }}
                          >
                            {formatCurrency(item.unitPrice * item.quantity, tenant.currency)}
                          </span>
                          {item.quantity > 1 && (
                            <p className="text-xs text-slate-400">
                              {formatCurrency(item.unitPrice, tenant.currency)} ea
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="border-t bg-white p-5" style={{ borderColor: "#e6decb" }}>
              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Shipping</span>
                  <span>
                    {items.length === 0
                      ? "—"
                      : remainingForFreeShipping === 0
                        ? "Complimentary"
                        : "Calculated at checkout"}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 text-sm font-bold text-slate-900">
                  <span>Subtotal</span>
                  <span style={{ color: primaryColor }}>
                    {formatCurrency(subtotal, tenant.currency)}
                  </span>
                </div>
              </div>

              <Link
                href={`${basePath}/checkout`}
                onClick={() => setDrawerOpen(false)}
                style={
                  items.length === 0 || lockedMessage
                    ? undefined
                    : { backgroundColor: primaryColor }
                }
                className={`mt-4 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-xs font-semibold tracking-wider uppercase text-white transition ${items.length === 0 || lockedMessage
                  ? "pointer-events-none bg-slate-300"
                  : "hover:opacity-90"
                  }`}
              >
                {lockedMessage ? "Checkout Locked (Subscription Inactive)" : "Proceed to Checkout"}
                {!lockedMessage && items.length > 0 && <ArrowRight className="h-3.5 w-3.5" />}
              </Link>

              {items.length > 0 && (
                <Link
                  href={`${basePath}/bag`}
                  onClick={() => setDrawerOpen(false)}
                  className="mt-2.5 block text-center text-xs font-medium uppercase tracking-wider text-slate-500 hover:text-slate-900"
                >
                  View Full Bag Page
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Same-Screen Branded Store Login Modal */}
      {loginOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          onClick={() => setLoginOpen(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border bg-white shadow-2xl"
            style={{ borderColor: accentColor }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="relative px-6 py-6 text-center text-[#faf7f2]"
              style={{ backgroundColor: primaryColor }}
            >
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                aria-label="Close login modal"
                className="absolute right-3 top-3 rounded-md p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-white p-2 shadow-xs">
                {brandLogoUrl ? (
                  <img
                    src={brandLogoUrl}
                    alt={tenant.name}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <svg viewBox="0 0 40 22" className="h-5 w-9" aria-hidden="true">
                    <path d="M20 19C16 11 9 6 2 7c3 7 10 12 18 12Z" fill={primaryColor} />
                    <path d="M20 19C24 11 31 6 38 7c-3 7-10 12-18 12Z" fill={accentColor} />
                  </svg>
                )}
              </div>

              <h2 className="font-editorial mt-3 text-2xl font-normal tracking-wide">
                {tenant.name}
              </h2>
              <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.14em] opacity-85">
                {loginRole === "customer" ? "Customer Account" : "Admin & Team Panel"}
              </p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4 p-6">
              {/* Role Switcher: Separate UI & Rights for Customer vs Admin/User */}
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#e6decb] bg-[#faf7f2] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setLoginRole("customer");
                    setLoginError("");
                  }}
                  style={loginRole === "customer" ? { backgroundColor: primaryColor } : undefined}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
                    loginRole === "customer" ? "text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginRole("admin");
                    setLoginError("");
                  }}
                  style={loginRole === "admin" ? { backgroundColor: primaryColor } : undefined}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
                    loginRole === "admin" ? "text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin / User
                </button>
              </div>

              {loginRole === "customer" && (
                <div className="flex items-center justify-between rounded-xl border border-[#e6decb] bg-[#faf7f2]/60 px-3 py-2 text-[11px] text-slate-600">
                  <span>
                    {customerMode === "login" ? "New customer?" : "Already registered?"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerMode((m) => (m === "login" ? "register" : "login"));
                      setLoginError("");
                    }}
                    className="font-semibold underline underline-offset-2"
                    style={{ color: primaryColor }}
                  >
                    {customerMode === "login" ? "Create Account" : "Back to Sign In"}
                  </button>
                </div>
              )}

              {loginRole === "customer" && customerMode === "register" && (
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your name"
                    className="mt-1 w-full rounded-lg border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  autoFocus
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="mt-1 w-full rounded-lg border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-lg border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
                />
              </div>

              {loginError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={loginLoading}
                style={{ backgroundColor: primaryColor }}
                className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-[11px] font-semibold tracking-[0.15em] uppercase text-white transition hover:opacity-90 disabled:opacity-60"
              >
                <Lock className="h-3.5 w-3.5" />
                {loginLoading
                  ? "Signing In..."
                  : loginRole === "customer"
                    ? customerMode === "register"
                      ? "Create Customer Account"
                      : "Sign In as Customer"
                    : "Sign In to Admin Panel"}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Same-Screen Admin-Allowed Order Tracking Modal */}
      {trackingOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          onClick={() => setTrackingOpen(false)}
        >
          <div
            className="no-scrollbar max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border bg-white shadow-2xl"
            style={{ borderColor: accentColor }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="relative px-6 py-5 text-center text-[#faf7f2]"
              style={{ backgroundColor: primaryColor }}
            >
              <button
                type="button"
                onClick={() => setTrackingOpen(false)}
                aria-label="Close tracking modal"
                className="absolute right-3 top-3 rounded-md p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/10">
                <Truck
                  className={`h-5 w-5 text-white ${trackingLoading || trackingResult?.status === "Shipped"
                    ? "animate-truck-glide"
                    : ""
                    }`}
                />
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-tight">
                Track Your Order
              </h2>
              <p className="mt-0.5 text-xs tracking-wider uppercase opacity-80">
                Live Dispatch &amp; Shipment Status — {tenant.name}
              </p>
            </div>

            <div className="space-y-4 p-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void lookupTracking();
                }}
                className="flex gap-2"
              >
                <input
                  value={trackingCode}
                  autoFocus
                  onChange={(e) => setTrackingCode(e.target.value)}
                  placeholder="Enter tracking number (e.g. TRK-MZ-1002)"
                  className="flex-1 rounded-lg border border-[#e6decb] bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-slate-700"
                />
                <button
                  type="submit"
                  disabled={trackingLoading}
                  style={{ backgroundColor: primaryColor }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90 disabled:opacity-60"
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
                <div className="space-y-3 rounded-lg border border-[#e6decb] bg-[#faf7f2] p-4">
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
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
                  {trackingError}
                </div>
              )}

              {trackingResult && !trackingLoading && (
                <div className="space-y-4 rounded-lg border border-[#e6decb] bg-[#faf7f2] p-4 transition-all duration-300">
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
                                  className={`block break-words text-[10px] font-semibold leading-tight sm:text-xs ${done ? "text-slate-900" : "text-slate-400"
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

                  {trackingResult.notes && (
                    <p className="rounded-lg bg-white px-3 py-2 text-[11px] text-slate-600">
                      <strong className="text-slate-800">Update Note:</strong>{" "}
                      {trackingResult.notes}
                    </p>
                  )}

                  {trackingResult.items.length > 0 && (
                    <div className="space-y-1.5 border-t border-[#e6decb] pt-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                        Items in Shipment
                      </p>
                      {trackingResult.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between text-xs text-slate-700"
                        >
                          <span className="truncate">
                            {item.product_title}
                            {item.variant_name ? ` (${item.variant_name})` : ""} × {item.quantity}
                          </span>
                          <span className="shrink-0 font-semibold text-slate-900">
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
        </div>
      )}

      {/* Floating WhatsApp Chat Icon (Only when admin configured whatsapp_number) */}
      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat on WhatsApp with ${tenant.name}`}
          title={`WhatsApp Chat (${tenant.name})`}
          className="animate-whatsapp-float fixed bottom-20 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 hover:bg-[#1ebe5d] sm:bottom-20 sm:right-5"
        >
          <svg
            viewBox="0 0 32 32"
            className="h-6 w-6 fill-current"
            aria-hidden="true"
          >
            <path d="M16.04 2.67c-7.36 0-13.33 5.97-13.33 13.33 0 2.35.61 4.64 1.77 6.66L2.67 29.33l6.85-1.79a13.28 13.28 0 0 0 6.52 1.71c7.36 0 13.33-5.97 13.33-13.33S23.4 2.67 16.04 2.67Zm7.77 18.88c-.33.92-1.91 1.76-2.64 1.87-.68.1-1.54.14-2.49-.16-.58-.18-1.32-.43-2.27-.84-3.99-1.72-6.6-5.73-6.8-6-.2-.26-1.62-2.16-1.62-4.12 0-1.96 1.03-2.92 1.39-3.32.36-.4.79-.5 1.05-.5.26 0 .53 0 .76.01.24.01.57-.09.89.68.33.79 1.12 2.74 1.22 2.94.1.2.17.43.03.69-.13.26-.2.43-.4.66-.2.23-.42.51-.6.69-.2.2-.41.42-.18.82.23.4 1.04 1.71 2.23 2.77 1.53 1.36 2.82 1.78 3.22 1.98.4.2.63.17.86-.1.23-.26.99-1.15 1.25-1.55.26-.4.53-.33.89-.2.36.13 2.31 1.09 2.7 1.29.4.2.66.3.76.46.1.17.1.96-.23 1.88Z" />
          </svg>
        </a>
      )}
    </div>
  );
}
