"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  ChevronRight,
  ExternalLink,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  ADMIN_MODULES,
  hasAdminPermission,
  normalizeAdminPermissions,
  ROLE_LABELS,
} from "@/lib/rbac";
import { formatShortDate } from "@/lib/utils";
import type { AdminPermission, AdminRole, Tenant } from "@/types/store";

const PERMISSION_ICONS: Record<AdminPermission, typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  orders: ShoppingCart,
  customers: UserCheck,
  products: Package,
  pages: FileText,
  analytics: BarChart3,
  users: Users,
  settings: Settings,
};

const NAV_GROUPS: { title: string; permissions: AdminPermission[] }[] = [
  { title: "Operations", permissions: ["overview", "orders", "customers", "products"] },
  { title: "Growth & Brand", permissions: ["pages", "analytics"] },
  { title: "Administration", permissions: ["users", "settings"] },
];

export function AdminShell({
  tenant,
  email,
  fullName,
  role = "owner",
  permissions,
  lockedMessage,
  isCustomDomain,
  children,
}: {
  tenant: Tenant;
  email: string;
  fullName?: string;
  role?: AdminRole;
  permissions?: AdminPermission[];
  lockedMessage: string | null;
  isCustomDomain: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/admin";
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const storeHref = isCustomDomain ? "/" : `/store/${tenant.slug}`;
  const effectivePermissions = normalizeAdminPermissions(role, permissions);
  const allowedModules = ADMIN_MODULES.filter((mod) =>
    hasAdminPermission({ role, permissions: effectivePermissions }, mod.permission)
  );
  const activeModule =
    allowedModules.find((m) =>
      m.href === "/admin" ? pathname === "/admin" : pathname.startsWith(m.href)
    ) ?? allowedModules[0];
  const roleLabel = ROLE_LABELS[role] || "Admin";
  const primaryColor = tenant.theme_color || "#1d4332";
  const accentColor = tenant.accent_color || "#c5a869";
  const initials = (fullName || email || tenant.name).slice(0, 2).toUpperCase();

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push(storeHref);
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white text-slate-900">
      {/* Store Identity */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-4">
        <Link
          href={allowedModules[0]?.href || "/admin"}
          onClick={() => setMobileSidebarOpen(false)}
          className="flex min-w-0 items-center gap-3"
        >
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border text-xs font-bold text-white shadow-xs"
            style={{ backgroundColor: primaryColor, borderColor: accentColor }}
          >
            {tenant.logo_url ? (
              <img src={tenant.logo_url} alt={tenant.name} className="h-full w-full bg-white object-contain p-1" />
            ) : (
              tenant.name.slice(0, 2).toUpperCase()
            )}
          </div>
          <div className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-bold text-slate-900">
              {tenant.name}
            </span>
            <span className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500">
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  lockedMessage ? "bg-rose-500" : "bg-emerald-500"
                }`}
              />
              {tenant.subscription_plan} · Exp {formatShortDate(tenant.subscription_expires_at)}
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Categorized Navigation */}
      <nav
        aria-label="Admin sidebar navigation"
        className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {NAV_GROUPS.map((group) => {
          const items = allowedModules.filter((m) => group.permissions.includes(m.permission));
          if (items.length === 0) return null;
          return (
            <div key={group.title} className="space-y-1">
              <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                {group.title}
              </p>
              {items.map((item) => {
                const Icon = PERMISSION_ICONS[item.permission];
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileSidebarOpen(false)}
                    style={active ? { backgroundColor: primaryColor } : undefined}
                    className={`group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                      active
                        ? "text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-white" : "text-slate-400 group-hover:text-slate-700"
                      }`}
                    />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {active && <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-80" />}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Account Summary & Storefront Shortcut */}
      <div className="space-y-2.5 border-t border-slate-200 bg-slate-50/60 p-3">
        <div className="rounded-xl border border-slate-200 bg-white p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
              <ShieldCheck className="h-3 w-3" />
              {roleLabel}
            </span>
            <span className="text-[10px] font-medium text-slate-400">
              {effectivePermissions.length}/{ADMIN_MODULES.length} Rights
            </span>
          </div>
          {fullName && (
            <p className="mt-1.5 truncate text-xs font-semibold text-slate-800">{fullName}</p>
          )}
          <p className="truncate text-[11px] text-slate-500">{email}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href={storeHref}
            target="_blank"
            className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-100/80 text-slate-900">
      {/* Desktop Sticky Full-Height Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Slide-Over Sidebar */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin sidebar drawer"
        >
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-68 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column: Top Header -> Content -> Footer */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Unified Desktop + Mobile Sticky Top Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open admin sidebar"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Store className="h-3 w-3 shrink-0" />
                  <span className="truncate">{tenant.name}</span>
                  <span>/</span>
                  <span className="text-slate-600">{activeModule?.label || "Admin"}</span>
                </div>
                <p className="truncate text-sm font-bold text-slate-900">
                  {activeModule?.label || "Admin Workspace"}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              {/* Custom Domain / Store Path Badge */}
              <span className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-600 md:inline-flex">
                <Globe className="h-3 w-3 text-slate-400" />
                {tenant.custom_domain || `/${tenant.slug}`}
              </span>

              {/* Visit Live Storefront */}
              <Link
                href={storeHref}
                target="_blank"
                style={{ borderColor: accentColor, color: primaryColor }}
                className="inline-flex items-center gap-1.5 rounded-xl border bg-white px-3 py-1.5 text-xs font-semibold transition hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">View Store</span>
              </Link>

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((p) => !p)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left transition hover:bg-slate-50"
                >
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-bold text-white"
                    style={{ backgroundColor: primaryColor }}
                  >
                    {initials}
                  </span>
                  <div className="hidden min-w-0 sm:block">
                    <p className="max-w-[120px] truncate text-xs font-semibold text-slate-800">
                      {fullName || roleLabel}
                    </p>
                    <p className="max-w-[120px] truncate text-[10px] text-slate-500">
                      {roleLabel}
                    </p>
                  </div>
                </button>

                {profileOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setProfileOpen(false)}
                    />
                    <div className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                      <div className="border-b border-slate-100 px-3 py-2">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {fullName || tenant.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">{email}</p>
                        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {tenant.subscription_plan} Plan
                        </span>
                      </div>
                      <div className="mt-1 space-y-1">
                        {hasAdminPermission({ role, permissions: effectivePermissions }, "settings") && (
                          <Link
                            href="/admin/settings"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <Settings className="h-3.5 w-3.5 text-slate-400" />
                            Store Settings
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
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

        {/* Main Workspace */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>

        {/* Admin Footer */}
        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 text-[11px] text-slate-500 sm:flex-row sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-700">{tenant.name}</span>
              <span>·</span>
              <span>
                {tenant.subscription_plan} Plan (Expires{" "}
                {formatShortDate(tenant.subscription_expires_at)})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {allowedModules.slice(0, 5).map((mod) => (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="font-medium text-slate-600 transition hover:text-slate-900"
                >
                  {mod.label}
                </Link>
              ))}
              <span className="text-slate-300">|</span>
              <span>
                Powered by{" "}
                <a
                  href="https://codendsolutions.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-slate-700 hover:underline"
                >
                  CodEnd Solutions
                </a>
              </span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
