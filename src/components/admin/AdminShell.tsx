"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingCart,
} from "lucide-react";
import { formatShortDate } from "@/lib/utils";
import type { Tenant } from "@/types/store";

export function AdminShell({
  tenant,
  email,
  lockedMessage,
  isCustomDomain,
  children,
}: {
  tenant: Tenant;
  email: string;
  lockedMessage: string | null;
  isCustomDomain: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const storeHref = isCustomDomain ? "/" : `/store/${tenant.slug}`;

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push(storeHref);
    router.refresh();
  }

  const nav = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
    { href: "/admin/products", label: "Products", icon: Package },
    { href: "/admin/pages", label: "Pages", icon: FileText },
    { href: "/admin/analytics", label: "ROI & Ads", icon: BarChart3 },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6">
          <div className="no-scrollbar flex min-w-0 items-center gap-3 overflow-x-auto sm:gap-5">
            <Link href="/admin" className="flex shrink-0 items-center gap-2">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white"
                style={{ backgroundColor: tenant.theme_color || "#0f172a" }}
              >
                {tenant.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="leading-tight">
                <span className="block text-sm font-bold text-slate-900">{tenant.name}</span>
                <span className="block text-[11px] text-slate-500">
                  {tenant.subscription_plan} · Exp {formatShortDate(tenant.subscription_expires_at)}
                </span>
              </div>
            </Link>

            <nav className="flex items-center gap-1">
              {nav.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={storeHref}
              target="_blank"
              className="hidden items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View Store
            </Link>
            <span className="hidden text-xs text-slate-500 lg:inline">{email}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {lockedMessage && (
        <div className="border-b border-red-200 bg-red-50 px-4 py-2.5 text-center text-xs font-medium text-red-800">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
            {lockedMessage} Editing and storefront checkout are disabled until renewed.
          </span>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
