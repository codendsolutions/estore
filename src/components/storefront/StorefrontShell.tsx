"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import {
  getSocialPlatformLabel,
  resolveThemeSocialLinks,
  SocialPlatformIcon,
} from "@/components/storefront/SocialIcon";
import { PhoneNumberInput } from "@/components/ui/PhoneNumberInput";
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
  navPages?: { slug: string; title: string }[];
  lockedMessage: string | null;
  children: React.ReactNode;
}

export function StorefrontShell({
  tenant,
  theme,
  basePath,
  navPages,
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
  const [navigating, setNavigating] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [searching, setSearching] = useState(false);

  const [loginOpen, setLoginOpen] = useState(false);
  const [customerMode, setCustomerMode] = useState<"login" | "register">("login");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loggedInCustomer, setLoggedInCustomer] = useState<{
    fullName: string;
    email: string;
    avatarUrl?: string | null;
  } | null>(null);
  const [headerProfileOpen, setHeaderProfileOpen] = useState(false);
  const headerProfileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!headerProfileOpen) return;
    function handleOutside(e: MouseEvent | TouchEvent) {
      if (
        headerProfileRef.current &&
        !headerProfileRef.current.contains(e.target as Node)
      ) {
        setHeaderProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [headerProfileOpen]);
  const [loggedInAdmin, setLoggedInAdmin] = useState<{
    email: string;
    fullName: string;
    role: string;
  } | null>(null);

  const accountHref = `${basePath}/account`;
  const adminHref = `${basePath}/admin`;

  const [trackingOpen, setTrackingOpen] = useState(false);
  const [trackingCode, setTrackingCode] = useState("");
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const [trackingResult, setTrackingResult] = useState<PublicOrderTracking | null>(null);

  const brandLogoUrl = theme?.logo_url || tenant.logo_url;

  const homeHref = basePath || "/";
  const shopHref = `${basePath}/shop`;
  const hasAdminPages = Array.isArray(navPages);
  const middleCmsPages = hasAdminPages
    ? navPages.filter(
        (p) =>
          p.slug !== "home" &&
          p.slug !== "contact" &&
          p.slug !== "privacy" &&
          p.slug !== "privacy-policy"
      )
    : [{ slug: "about", title: "About" }];
  const contactNavPage = hasAdminPages
    ? navPages.find((p) => p.slug === "contact")
    : { slug: "contact", title: "Contact" };
  const hasHomePage = hasAdminPages ? navPages.some((p) => p.slug === "home") : true;

  const isHomeActive = pathname === homeHref || pathname === `${basePath}/`;
  const isProductsActive =
    pathname.startsWith(`${basePath}/shop`) ||
    pathname.startsWith(`${basePath}/collections`) ||
    pathname.startsWith(`${basePath}/products`);
  const isTrackingActive = trackingOpen || pathname.startsWith(`${basePath}/track`);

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
    setNavigating(false);
  }, [pathname]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    let resetTimer: number | null = null;
    const handleDocClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const anchor = (e.target as HTMLElement | null)?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href") || "";
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        return;
      }
      try {
        const dest = new URL(anchor.href, window.location.href);
        if (dest.origin !== window.location.origin) return;
        const current = `${window.location.pathname}${window.location.search}`;
        const next = `${dest.pathname}${dest.search}`;
        if (next === current) return;
        setNavigating(true);
        if (resetTimer) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => setNavigating(false), 3500);
      } catch {
        // ignore invalid URL
      }
    };
    document.addEventListener("click", handleDocClick, true);
    return () => {
      document.removeEventListener("click", handleDocClick, true);
      if (resetTimer) window.clearTimeout(resetTimer);
    };
  }, []);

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

  const searchablePages: { title: string; keywords: string; href: string }[] = [
    { title: "Home", keywords: "home main start", href: homeHref },
    { title: "Products / All Products", keywords: "products shop catalog store all products", href: shopHref },
    { title: "Featured Products", keywords: "featured products best sellers", href: `${shopHref}?featured=1` },
    { title: "Tracking", keywords: "tracking track order status shipment", href: `${basePath}/track` },
    { title: "Shopping Bag", keywords: "bag cart basket", href: `${basePath}/bag` },
    { title: "Checkout", keywords: "checkout order pay", href: `${basePath}/checkout` },
    { title: "Account", keywords: "account profile my orders", href: accountHref },
    { title: "Privacy Policy", keywords: "privacy policy terms", href: `${basePath}/pages/privacy` },
    ...(Array.isArray(navPages)
      ? navPages
          .filter((p) => p.slug !== "home")
          .map((p) => ({
            title: p.title,
            keywords: `${p.title} ${p.slug}`.toLowerCase(),
            href: `${basePath}/pages/${p.slug}`,
          }))
      : [
          { title: "About", keywords: "about story", href: `${basePath}/pages/about` },
          { title: "Contact", keywords: "contact reach us support", href: `${basePath}/pages/contact` },
        ]),
  ];

  const qLower = searchQuery.trim().toLowerCase();
  const matchedPages = qLower
    ? searchablePages.filter(
        (pg, idx, arr) =>
          (pg.title.toLowerCase().includes(qLower) || pg.keywords.includes(qLower)) &&
          arr.findIndex((x) => x.href === pg.href) === idx
      )
    : [];

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    if (!q) {
      router.push(shopHref);
      return;
    }
    const exactPage = matchedPages.find(
      (pg) => pg.title.toLowerCase() === qLower || pg.keywords.split(" ").includes(qLower)
    );
    if (exactPage || (searchResults.length === 0 && matchedPages.length > 0)) {
      router.push((exactPage || matchedPages[0]).href);
      return;
    }
    const targetListing =
      pathname.startsWith(shopHref) || pathname.startsWith(`${basePath}/collections`)
        ? pathname
        : shopHref;
    router.push(`${targetListing}?page=1&limit=12&q=${encodeURIComponent(q)}`);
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
    const clearLoggedIn = () => {
      if (active) setLoggedInCustomer(null);
    };
    window.addEventListener("estore-customer-logout", clearLoggedIn);

    const syncAuth = () => {
      fetch(`/api/store/${tenant.id}/auth?quiet=1`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then(
          (
            json: {
              authenticated?: boolean;
              session?: { fullName: string; email: string };
              profile?: { full_name?: string; avatar_url?: string | null } | null;
            } | null
          ) => {
            if (!active) return;
            if (json?.authenticated && json.session) {
              setLoggedInCustomer({
                fullName: json.profile?.full_name || json.session.fullName,
                email: json.session.email,
                avatarUrl: json.profile?.avatar_url ?? null,
              });
            } else {
              setLoggedInCustomer(null);
            }
          }
        )
        .catch(() => undefined);

      fetch("/api/admin/auth", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then(
          (
            json: {
              authenticated?: boolean;
              session?: { tenantId?: string; email: string; fullName: string; role: string };
            } | null
          ) => {
            if (!active) return;
            if (json?.authenticated && json.session?.tenantId === tenant.id) {
              setLoggedInAdmin({
                email: json.session.email,
                fullName: json.session.fullName,
                role: json.session.role,
              });
            } else {
              setLoggedInAdmin(null);
            }
          }
        )
        .catch(() => undefined);
    };

    syncAuth();
    window.addEventListener("estore-auth-changed", syncAuth);
    return () => {
      active = false;
      window.removeEventListener("estore-customer-logout", clearLoggedIn);
      window.removeEventListener("estore-auth-changed", syncAuth);
    };
  }, [tenant.id]);

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      if (customerMode === "register") {
        const res = await fetch(`/api/store/${tenant.id}/auth`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "register",
            full_name: customerName,
            email: loginEmail,
            phone: customerPhone,
            password: loginPassword,
          }),
        });
        const json = (await res.json()) as {
          customer?: { full_name: string; email: string };
          error?: string;
        };
        if (!res.ok || !json.customer) {
          setLoginError(json.error || "Sign up failed.");
          return;
        }
        setLoggedInCustomer({
          fullName: json.customer.full_name,
          email: json.customer.email,
        });
        setLoginOpen(false);
        setCustomerMode("login");
        setCustomerName("");
        setCustomerPhone("");
        setLoginEmail("");
        setLoginPassword("");
        window.location.assign(accountHref);
        return;
      }

      const res = await fetch(`/api/store/${tenant.id}/unified-auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
        }),
      });
      const json = (await res.json()) as {
        kind?: "admin" | "customer";
        customer?: { full_name: string; email: string };
        redirectTo?: string;
        error?: string;
      };
      if (!res.ok) {
        setLoginError(json.error || "Invalid email or password.");
        return;
      }

      setLoginOpen(false);
      setLoginPassword("");
      if (json.kind === "customer" && json.customer) {
        setLoggedInCustomer({
          fullName: json.customer.full_name,
          email: json.customer.email,
        });
        window.location.assign(accountHref);
      } else {
        window.location.assign(json.redirectTo || "/admin");
      }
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
      className="flex min-h-screen flex-col overflow-x-clip text-slate-900"
      style={{ backgroundColor: pageBg }}
    >
      {navigating && (
        <>
          <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-black/10">
            <div
              className="h-full w-2/5 animate-[marquee-scroll_0.75s_linear_infinite]"
              style={{ backgroundColor: primaryColor }}
            />
          </div>
          <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="flex flex-col items-center gap-1.5"
              style={{ color: primaryColor }}
            >
              <img
                src="/codend-icon.png"
                alt={tenant.name}
                className="h-12 w-12 object-contain"
              />
              <div className="flex items-center gap-1.5 text-xs font-medium tracking-wide">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>please wait...</span>
              </div>
            </div>
          </div>
        </>
      )}
      <div className="sticky top-0 z-40 w-full">
        <div
          className="overflow-hidden py-2 text-xs font-normal tracking-wider uppercase text-[#faf7f2]"
          style={{
            backgroundColor:
              (theme as { announcement_bg_color?: string } | null)?.announcement_bg_color ||
              primaryColor,
          }}
        >
          <div
            className="animate-marquee flex w-max whitespace-nowrap"
            style={{
              animationDuration: `${(theme as { announcement_speed?: number } | null)?.announcement_speed || 18}s`,
            }}
          >
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center gap-8 px-4">
                {[0, 1, 2].map((rep) => (
                  <span key={rep} className="inline-flex items-center gap-8">
                    <span>{theme?.announcement_bar || tenant.tagline}</span>
                    <span aria-hidden="true" style={{ color: accentColor }}>
                      •
                    </span>
                  </span>
                ))}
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
          className="relative z-40 border-b"
          style={{
            backgroundColor: "rgba(250, 247, 242, 0.98)",
            borderColor: "#e6decb",
          }}
        >
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3.5">
          {/* Mobile Hamburger Trigger */}
          <div className="flex shrink-0 items-center md:hidden">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen((prev) => !prev);
                setSearchOpen(false);
                setHeaderProfileOpen(false);
              }}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-lg transition hover:bg-black/5 active:bg-black/10"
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
            {hasHomePage && (
              <Link
                href={homeHref}
                className={navItemClass(isHomeActive)}
                style={{ color: isHomeActive ? primaryColor : undefined }}
              >
                Home
              </Link>
            )}
            {middleCmsPages.map((pg) => {
              const pgHref = `${basePath}/pages/${pg.slug}`;
              const active = pathname === pgHref;
              return (
                <Link
                  key={pg.slug}
                  href={pgHref}
                  className={navItemClass(active)}
                  style={{ color: active ? primaryColor : undefined }}
                >
                  {pg.title}
                </Link>
              );
            })}
            <Link
              href={shopHref}
              className={navItemClass(isProductsActive)}
              style={{ color: isProductsActive ? primaryColor : undefined }}
            >
              Products
            </Link>
            <Link
              href={`${basePath}/track`}
              className={navItemClass(isTrackingActive)}
              style={{ color: isTrackingActive ? primaryColor : undefined }}
            >
              Tracking
            </Link>
            {contactNavPage && (
              <Link
                href={`${basePath}/pages/${contactNavPage.slug}`}
                className={navItemClass(pathname === `${basePath}/pages/${contactNavPage.slug}`)}
                style={{
                  color:
                    pathname === `${basePath}/pages/${contactNavPage.slug}`
                      ? primaryColor
                      : undefined,
                }}
              >
                {contactNavPage.title}
              </Link>
            )}
          </nav>

          {/* Brand Emblem & Wordmark */}
          <Link
            href={homeHref}
            aria-label={tenant.name}
            className={`mr-auto flex min-w-0 max-w-[125px] shrink items-center touch-manipulation text-left sm:max-w-[180px] md:mr-0 md:max-w-none md:shrink-0 md:flex-col md:justify-center md:text-center ${headerStyle === "centered" ? "md:flex-none" : ""
              }`}
          >
            {brandLogoUrl ? (
              <img
                src={brandLogoUrl}
                alt={tenant.name}
                className="h-8 w-auto max-w-full object-contain sm:h-9 md:h-10"
              />
            ) : (
              <>
                <svg viewBox="0 0 40 22" className="h-5 w-9 shrink-0 md:h-4 md:w-8" aria-hidden="true">
                  <path d="M20 19C16 11 9 6 2 7c3 7 10 12 18 12Z" fill={primaryColor} />
                  <path d="M20 19C24 11 31 6 38 7c-3 7-10 12-18 12Z" fill={accentColor} />
                </svg>
                <span
                  className="font-editorial hidden text-xl font-normal tracking-tight md:inline"
                  style={{ color: primaryColor }}
                >
                  {tenant.name}
                </span>
              </>
            )}
          </Link>

          {/* Right Utility Actions: Search icon -> Login -> Bag */}
          <div
            className={`flex shrink-0 items-center justify-end gap-2 text-[11px] font-semibold tracking-wider uppercase text-[#2d3b32] sm:gap-3.5 sm:text-xs ${headerStyle === "centered" ? "md:flex-1" : ""
              }`}
          >
            <button
              type="button"
              onClick={() => {
                setSearchOpen((prev) => !prev);
                setMobileMenuOpen(false);
                setHeaderProfileOpen(false);
              }}
              aria-label="Toggle search"
              className="inline-flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-md transition hover:bg-black/5 active:bg-black/10 md:h-9 md:w-9"
              style={{ color: primaryColor }}
            >
              <Search className="h-4.5 w-4.5" />
            </button>
            {loggedInCustomer ? (
              <div ref={headerProfileRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setHeaderProfileOpen((prev) => !prev);
                    setMobileMenuOpen(false);
                    setSearchOpen(false);
                  }}
                  className="flex h-9 w-9 cursor-pointer touch-manipulation items-center justify-center overflow-hidden rounded-full border-2 text-xs font-bold text-white shadow-xs transition hover:opacity-90 active:scale-95"
                  style={{
                    backgroundColor: primaryColor,
                    borderColor: pathname === accountHref ? primaryColor : accentColor,
                  }}
                  title={`Signed in as ${loggedInCustomer.email}`}
                  aria-label="Customer profile menu"
                  aria-expanded={headerProfileOpen}
                >
                  {loggedInCustomer.avatarUrl ? (
                    <img
                      src={loggedInCustomer.avatarUrl}
                      alt={loggedInCustomer.fullName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (loggedInCustomer.fullName || loggedInCustomer.email)
                      .slice(0, 2)
                      .toUpperCase()
                  )}
                </button>
                {headerProfileOpen && (
                  <div
                    className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border bg-white text-slate-900 shadow-2xl"
                    style={{ borderColor: accentColor }}
                  >
                      <div
                        className="px-4 py-3 text-[#faf7f2]"
                        style={{ backgroundColor: primaryColor }}
                      >
                        <p className="truncate text-sm font-bold">{loggedInCustomer.fullName}</p>
                        <p className="truncate text-xs opacity-85">{loggedInCustomer.email}</p>
                      </div>
                      <div className="space-y-1 p-2 text-xs">
                        <Link
                          href={accountHref}
                          onClick={() => setHeaderProfileOpen(false)}
                          className="block w-full rounded-xl px-3 py-2 font-semibold text-slate-700 transition hover:bg-slate-100"
                        >
                          My Account
                        </Link>
                        <Link
                          href={`${accountHref}?tab=settings`}
                          onClick={() => setHeaderProfileOpen(false)}
                          className="block w-full rounded-xl px-3 py-2 font-semibold text-slate-700 transition hover:bg-slate-100"
                        >
                          Settings
                        </Link>
                        <div className="border-t border-slate-100 pt-1">
                          <button
                            type="button"
                            onClick={async () => {
                              setHeaderProfileOpen(false);
                              await fetch(`/api/store/${tenant.id}/auth`, { method: "DELETE" }).catch(
                                () => undefined
                              );
                              window.dispatchEvent(new Event("estore-customer-logout"));
                              setLoggedInCustomer(null);
                              window.location.assign(basePath || "/");
                            }}
                            className="block w-full cursor-pointer rounded-xl px-3 py-2 text-left font-semibold text-rose-600 transition hover:bg-rose-50"
                          >
                            Sign Out
                          </button>
                        </div>
                      </div>
                    </div>
                )}
              </div>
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
            {!loggedInCustomer && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSearchOpen(false);
                  setHeaderProfileOpen(false);
                  setDrawerOpen(true);
                }}
                aria-label={`Shopping cart with ${totalCount} items`}
                className="relative inline-flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-md transition hover:bg-black/5 active:bg-black/10 md:h-9 md:w-9"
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
                    inputMode="search"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products or pages (e.g. About, Contact, Tracking)..."
                    className="w-full rounded-lg border bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-slate-700"
                    style={{ borderColor: accentColor }}
                  />
                </div>
                <button
                  type="submit"
                  style={{ backgroundColor: primaryColor }}
                  className="rounded-lg px-4 py-2 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90"
                >
                  Find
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
                  {matchedPages.length > 0 && (
                    <div className="border-b border-[#f2ece0] bg-[#faf7f2]/60 px-3 py-2">
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Pages
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {matchedPages.map((pg) => (
                          <Link
                            key={pg.href}
                            href={pg.href}
                            onClick={() => setSearchOpen(false)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#e6decb] bg-white px-2.5 py-1 text-xs font-medium text-slate-800 transition hover:bg-slate-50"
                          >
                            <span>{pg.title}</span>
                            <ArrowRight className="h-3 w-3 opacity-60" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.length === 0 && !searching && matchedPages.length === 0 ? (
                    <div className="px-4 py-5 text-center text-sm text-slate-500">
                      No matching products or pages found.
                    </div>
                  ) : searchResults.length > 0 ? (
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
                  ) : null}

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
              {hasHomePage && (
                <Link
                  href={homeHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 transition hover:bg-black/5"
                  style={{ color: isHomeActive ? primaryColor : undefined }}
                >
                  Home
                </Link>
              )}
              {middleCmsPages.map((pg) => {
                const pgHref = `${basePath}/pages/${pg.slug}`;
                const active = pathname === pgHref;
                return (
                  <Link
                    key={pg.slug}
                    href={pgHref}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2.5 transition hover:bg-black/5"
                    style={{ color: active ? primaryColor : undefined }}
                  >
                    {pg.title}
                  </Link>
                );
              })}
              <Link
                href={shopHref}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 transition hover:bg-black/5"
                style={{ color: isProductsActive ? primaryColor : undefined }}
              >
                Products
              </Link>
              <Link
                href={`${basePath}/track`}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 transition hover:bg-black/5"
                style={{ color: isTrackingActive ? primaryColor : undefined }}
              >
                Tracking
              </Link>
              {contactNavPage && (
                <Link
                  href={`${basePath}/pages/${contactNavPage.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 transition hover:bg-black/5"
                  style={{
                    color:
                      pathname === `${basePath}/pages/${contactNavPage.slug}`
                        ? primaryColor
                        : undefined,
                  }}
                >
                  {contactNavPage.title}
                </Link>
              )}
            </div>
          </nav>
        )}
        </header>
      </div>

      <main className="relative z-0 flex flex-1 flex-col">{children}</main>

      <footer className="text-[#f6f2ea]" style={{ backgroundColor: primaryColor }}>
        <div className="mx-auto w-full max-w-6xl px-4 py-4 text-[11px] font-light tracking-wide sm:px-6 sm:py-5 sm:text-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-1 items-center justify-start text-left">
              <Link href={`${basePath}/pages/privacy`} className="font-light transition hover:opacity-75">
                Privacy Policy
              </Link>
            </div>

            <div className="flex shrink-0 items-center justify-center text-center font-light opacity-95">
              <span>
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

            <div className="flex flex-1 shrink-0 items-center justify-end gap-4">
              {resolveThemeSocialLinks(theme).map((social) => (
                <a
                  key={social.id}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={getSocialPlatformLabel(social.platform)}
                  title={getSocialPlatformLabel(social.platform)}
                  className="text-white transition hover:opacity-80"
                >
                  <SocialPlatformIcon platform={social.platform} className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
          <div className="mt-2 border-t border-white/10 pt-2 text-center text-[10px] font-light opacity-80">
            All rights reserved.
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
                aria-label="Close shopping cart"
                className="absolute right-3 top-3 rounded-md p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10">
                <ShoppingBag className="h-5 w-5 text-white" />
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-tight">
                Your Shopping Cart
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
                    Your cart is currently empty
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
                href={loggedInCustomer ? `${accountHref}?tab=checkout` : `${basePath}/checkout`}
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

              {items.length > 0 && !loggedInCustomer && (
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
              className="relative border-b px-6 py-5 text-center"
              style={{
                backgroundColor: "#faf7f2",
                borderColor: accentColor,
                color: primaryColor,
              }}
            >
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                aria-label="Close login modal"
                className="absolute right-3 top-3 rounded-md p-1.5 text-slate-500 hover:bg-black/5 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>

              {brandLogoUrl ? (
                <img
                  src={brandLogoUrl}
                  alt={tenant.name}
                  className="mx-auto h-11 w-auto max-w-[220px] object-contain"
                />
              ) : (
                <h2 className="font-editorial text-2xl font-normal tracking-wide">
                  {tenant.name}
                </h2>
              )}
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4 p-6">
              {customerMode === "register" ? (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                      Full Name
                    </label>
                    <input
                      type="text"
                      inputMode="text"
                      required
                      autoFocus
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter your name"
                      className="mt-1 w-full rounded-lg border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                      Email Address
                    </label>
                    <input
                      type="email"
                      inputMode="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="Enter your email"
                      className="mt-1 w-full rounded-lg border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                      Phone Number
                    </label>
                    <PhoneNumberInput
                      required
                      value={customerPhone}
                      onChange={setCustomerPhone}
                      className="mt-1"
                      selectClassName="shrink-0 rounded-lg border border-[#e6decb] bg-[#faf7f2] px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-slate-700"
                      inputClassName="min-w-0 flex-1 rounded-lg border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                      Password
                    </label>
                    <input
                      type="password"
                      inputMode="text"
                      required
                      minLength={6}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Create a password (min 6 chars)"
                      className="mt-1 w-full rounded-lg border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                      Email Address
                    </label>
                    <input
                      type="email"
                      inputMode="email"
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
                      inputMode="text"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="mt-1 w-full rounded-lg border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
                    />
                  </div>
                </>
              )}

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
                  ? "Please wait..."
                  : customerMode === "register"
                    ? "Sign Up & Enter Portal"
                    : "Sign In"}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <p className="text-center text-xs text-slate-500">
                {customerMode === "login" ? (
                  <>
                    If you are new,{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerMode("register");
                        setLoginError("");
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
                        setCustomerMode("login");
                        setLoginError("");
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
                  type="text"
                  inputMode="text"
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
          className="animate-whatsapp-float fixed bottom-5 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 hover:bg-[#1ebe5d] sm:bottom-6 sm:right-6 md:bottom-7 md:right-7"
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
