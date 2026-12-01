"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Minus, Plus, Search, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { formatCurrency } from "@/lib/utils";
import type { Tenant, TenantThemeSettings } from "@/types/store";

interface StorefrontShellProps {
  tenant: Tenant;
  theme: TenantThemeSettings | null;
  basePath: string;
  categories: string[];
  lockedMessage: string | null;
  children: React.ReactNode;
}

export function StorefrontShell({
  tenant,
  theme,
  basePath,
  categories,
  lockedMessage,
  children,
}: StorefrontShellProps) {
  const router = useRouter();
  const { items, drawerOpen, setDrawerOpen, updateQty, removeItem, totalCount, subtotal } =
    useCart();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const homeHref = basePath || "/";
  const shopHref = `${basePath}/shop`;

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    router.push(q ? `${shopHref}?page=1&limit=12&q=${encodeURIComponent(q)}` : shopHref);
  }
  const primaryColor = theme?.theme_color || tenant.theme_color || "#1d4332";
  const accentColor = theme?.accent_color || tenant.accent_color || "#c5a869";
  const pageBg = theme?.background_color || "#f6f2ea";
  const headerStyle = theme?.header_style || "centered";

  return (
    <div
      className="flex min-h-screen flex-col text-slate-900"
      style={{ backgroundColor: pageBg }}
    >
      <div
        className="px-4 py-1.5 text-center text-[11px] font-medium tracking-[0.12em] uppercase text-[#faf7f2]"
        style={{ backgroundColor: primaryColor }}
      >
        {theme?.announcement_bar || tenant.tagline}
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
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          {/* Left Navigation */}
          <nav
            className={`items-center gap-6 text-[11px] font-medium tracking-[0.15em] uppercase text-[#2d3b32] ${
              headerStyle === "centered" ? "hidden md:flex md:flex-1" : "hidden md:flex"
            }`}
          >
            <Link href={shopHref} className="transition hover:opacity-70">
              Shop
            </Link>
            <Link href={`${basePath}/pages/about`} className="transition hover:opacity-70">
              Our Story
            </Link>
            {categories[0] && (
              <Link
                href={`${basePath}/collections/${encodeURIComponent(categories[0].toLowerCase())}`}
                className="transition hover:opacity-70"
              >
                {categories[0]}
              </Link>
            )}
            <Link href={`${basePath}/pages/contact`} className="transition hover:opacity-70">
              Contact
            </Link>
          </nav>

          {/* Brand Emblem & Wordmark */}
          <Link
            href={homeHref}
            className={`flex flex-col items-center justify-center text-center ${
              headerStyle === "centered" ? "md:flex-none" : ""
            }`}
          >
            {tenant.logo_url && headerStyle !== "centered" ? (
              <img
                src={tenant.logo_url}
                alt={tenant.name}
                className="h-8 w-8 rounded-lg border border-slate-200 object-contain p-0.5"
              />
            ) : (
              <svg
                viewBox="0 0 40 22"
                className="h-4 w-8"
                aria-hidden="true"
              >
                <path
                  d="M20 19C16 11 9 6 2 7c3 7 10 12 18 12Z"
                  fill={primaryColor}
                />
                <path
                  d="M20 19C24 11 31 6 38 7c-3 7-10 12-18 12Z"
                  fill={accentColor}
                />
              </svg>
            )}
            <span
              className="font-editorial text-lg font-normal tracking-tight sm:text-xl"
              style={{ color: primaryColor }}
            >
              {tenant.name}
            </span>
          </Link>

          {/* Right Utility Actions */}
          <div
            className={`flex items-center justify-end gap-4 text-[11px] font-medium tracking-[0.15em] uppercase text-[#2d3b32] ${
              headerStyle === "centered" ? "flex-1" : ""
            }`}
          >
            <Link href="/admin/login" className="transition hover:opacity-70">
              Login
            </Link>
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Toggle search"
              className="inline-flex items-center justify-center rounded-md p-1.5 transition hover:bg-black/5"
              style={{ color: primaryColor }}
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Shopping bag with ${totalCount} items`}
              className="relative inline-flex items-center justify-center rounded-md p-1.5 transition hover:bg-black/5"
              style={{ color: primaryColor }}
            >
              <ShoppingBag className="h-4.5 w-4.5" />
              <span
                className="absolute -right-1 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold leading-none text-white"
                style={{ backgroundColor: primaryColor }}
              >
                {totalCount}
              </span>
            </button>
          </div>
        </div>

        {searchOpen && (
          <div
            className="border-t bg-[#faf7f2] px-4 py-3 sm:px-6"
            style={{ borderColor: "#e6decb" }}
          >
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto flex max-w-2xl items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, serums, fragrances..."
                  className="w-full rounded-sm border bg-white py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-slate-700"
                  style={{ borderColor: accentColor }}
                />
              </div>
              <button
                type="submit"
                style={{ backgroundColor: primaryColor }}
                className="rounded-sm px-4 py-2 text-[11px] font-semibold tracking-[0.14em] uppercase text-white transition hover:opacity-90"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search bar"
                className="rounded-sm p-2 text-slate-500 hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer
        className="mt-12 text-[#f6f2ea]"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-[11px] tracking-[0.14em] uppercase sm:flex-row sm:px-6">
          <div className="flex flex-wrap items-center justify-center gap-6 opacity-90">
            <Link href={`${basePath}/pages/contact`} className="hover:opacity-75">
              Contact Us
            </Link>
            <Link href={shopHref} className="hover:opacity-75">
              Shop Catalog
            </Link>
            <Link href={`${basePath}/pages/about`} className="hover:opacity-75">
              Our Story
            </Link>
            <Link href={`${basePath}/checkout`} className="hover:opacity-75">
              Checkout
            </Link>
          </div>

          <div className="flex items-center gap-4 text-[10px] tracking-[0.1em] opacity-80">
            <span>{theme?.footer_text || tenant.name}</span>
          </div>
        </div>
      </footer>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <div className="flex h-full w-full max-w-md flex-col bg-[#faf7f2] shadow-2xl">
            <div
              className="flex items-center justify-between border-b px-5 py-4"
              style={{ borderColor: "#e6decb" }}
            >
              <h2
                className="font-editorial text-base font-semibold"
                style={{ color: primaryColor }}
              >
                Your Bag ({totalCount})
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {items.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  Your shopping bag is empty.
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center gap-3 rounded-lg border bg-white p-3"
                    style={{ borderColor: accentColor }}
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-14 w-14 rounded object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900">{item.title}</p>
                      {item.variantName && (
                        <p className="text-[11px] text-slate-500">{item.variantName}</p>
                      )}
                      <p className="mt-1 text-xs font-semibold" style={{ color: primaryColor }}>
                        {formatCurrency(item.unitPrice, tenant.currency)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateQty(item.key, item.quantity - 1)}
                        className="rounded border border-slate-200 p-1 hover:bg-slate-50"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.key, item.quantity + 1)}
                        className="rounded border border-slate-200 p-1 hover:bg-slate-50"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="ml-1 rounded p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div
              className="border-t bg-white p-5"
              style={{ borderColor: "#e6decb" }}
            >
              <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal, tenant.currency)}</span>
              </div>
              <Link
                href={`${basePath}/checkout`}
                onClick={() => setDrawerOpen(false)}
                style={
                  items.length === 0 || lockedMessage
                    ? undefined
                    : { backgroundColor: primaryColor }
                }
                className={`mt-4 flex w-full items-center justify-center rounded-sm px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase text-white transition ${
                  items.length === 0 || lockedMessage
                    ? "pointer-events-none bg-slate-300"
                    : "hover:opacity-90"
                }`}
              >
                {lockedMessage ? "Checkout Locked (Subscription Inactive)" : "Proceed to Checkout"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
