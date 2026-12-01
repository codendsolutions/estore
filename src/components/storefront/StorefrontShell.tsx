"use client";

import Link from "next/link";
import { AlertTriangle, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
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
  const { items, drawerOpen, setDrawerOpen, updateQty, removeItem, totalCount, subtotal } =
    useCart();

  const homeHref = basePath || "/";
  const shopHref = `${basePath}/shop`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <div
        className="px-4 py-1.5 text-center text-[11px] font-medium text-white"
        style={{ backgroundColor: theme?.theme_color || tenant.theme_color || "#0f172a" }}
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

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href={homeHref} className="flex items-center gap-2.5">
            {tenant.logo_url ? (
              <img
                src={tenant.logo_url}
                alt={tenant.name}
                className="h-8 w-8 rounded-lg border border-slate-200 object-contain p-0.5"
              />
            ) : (
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white"
                style={{ backgroundColor: tenant.accent_color || "#2563eb" }}
              >
                {tenant.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <span className="text-sm font-bold tracking-tight text-slate-900">{tenant.name}</span>
          </Link>

          <nav className="hidden items-center gap-5 text-xs font-medium text-slate-600 md:flex">
            <Link href={homeHref} className="hover:text-slate-900">
              Home
            </Link>
            <Link href={shopHref} className="hover:text-slate-900">
              Shop All
            </Link>
            {categories.slice(0, 4).map((cat) => (
              <Link
                key={cat}
                href={`${basePath}/collections/${encodeURIComponent(cat.toLowerCase())}`}
                className="hover:text-slate-900"
              >
                {cat}
              </Link>
            ))}
            <Link href={`${basePath}/pages/about`} className="hover:text-slate-900">
              About
            </Link>
            <Link href={`${basePath}/pages/contact`} className="hover:text-slate-900">
              Contact
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href={shopHref}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 md:hidden"
            >
              Shop
            </Link>
            <Link
              href="/admin"
              className="hidden rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              Store Admin
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Cart ({totalCount})
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-semibold text-slate-900">{tenant.name}</p>
            <p className="mt-0.5">{theme?.footer_text || tenant.tagline}</p>
            {tenant.support_email && (
              <p className="mt-1">
                {tenant.support_email} {tenant.support_phone ? `· ${tenant.support_phone}` : ""}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-4 font-medium text-slate-600">
            <Link href={shopHref} className="hover:text-slate-900">
              Catalog
            </Link>
            <Link href={`${basePath}/pages/about`} className="hover:text-slate-900">
              About
            </Link>
            <Link href={`${basePath}/pages/contact`} className="hover:text-slate-900">
              Contact
            </Link>
            <Link href={`${basePath}/checkout`} className="hover:text-slate-900">
              Checkout
            </Link>
          </div>
        </div>
      </footer>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-sm font-bold text-slate-900">Your Cart ({totalCount})</h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {items.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  Your shopping cart is empty.
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-14 w-14 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900">{item.title}</p>
                      {item.variantName && (
                        <p className="text-[11px] text-slate-500">{item.variantName}</p>
                      )}
                      <p className="mt-1 text-xs font-semibold text-slate-900">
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

            <div className="border-t border-slate-200 p-5">
              <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal, tenant.currency)}</span>
              </div>
              <Link
                href={`${basePath}/checkout`}
                onClick={() => setDrawerOpen(false)}
                className={`mt-4 flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition ${
                  items.length === 0 || lockedMessage
                    ? "pointer-events-none bg-slate-300"
                    : "bg-slate-900 hover:bg-slate-800"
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
