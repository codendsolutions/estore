"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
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
  const pathname = usePathname();
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const storeHref = isCustomDomain ? "/" : `/store/${tenant.slug}`;
  const effectivePermissions = normalizeAdminPermissions(role, permissions);
  const allowedModules = ADMIN_MODULES.filter((mod) =>
    hasAdminPermission({ role, permissions: effectivePermissions }, mod.permission)
  );
  const roleLabel = ROLE_LABELS[role] || "Admin";
  const primaryColor = tenant.theme_color || "#0f172a";

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push(storeHref);
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white text-slate-900">
      {/* Brand / Store Identity */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-4">
        <Link
          href={allowedModules[0]?.href || "/admin"}
          onClick={() => setMobileSidebarOpen(false)}
          className="flex min-w-0 items-center gap-2.5"
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-xs"
            style={{ backgroundColor: primaryColor }}
          >
            {tenant.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-bold text-slate-900">
              {tenant.name}
            </span>
            <span className="block truncate text-[11px] text-slate-500">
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

      {/* Signed-in Role & Rights Summary */}
      <div className="border-b border-slate-100 px-4 py-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
              <ShieldCheck className="h-3 w-3" />
              {roleLabel}
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              {effectivePermissions.length}/{ADMIN_MODULES.length} Rights
            </span>
          </div>
          {fullName && (
            <p className="mt-1.5 truncate text-xs font-semibold text-slate-800">{fullName}</p>
          )}
          <p className="truncate text-[11px] text-slate-500">{email}</p>
        </div>
      </div>

      {/* Sidebar Navigation (Strictly scoped to assigned role/user rights) */}
      <nav
        aria-label="Admin sidebar navigation"
        className="no-scrollbar flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Workspace
        </p>
        {allowedModules.map((item) => {
          const Icon = PERMISSION_ICONS[item.permission];
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileSidebarOpen(false)}
              style={active ? { backgroundColor: primaryColor } : undefined}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                active
                  ? "text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <div className="min-w-0 flex-1">
                <span className="block truncate">{item.label}</span>
              </div>
            </Link>
          );
        })}

        {/* Active Rights Pills */}
        <div className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            Your Active Rights
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {allowedModules.map((mod) => (
              <span
                key={mod.permission}
                className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700"
              >
                {mod.label}
              </span>
            ))}
          </div>
        </div>
      </nav>

      {/* Sidebar Footer Actions */}
      <div className="space-y-2 border-t border-slate-200 p-3">
        <Link
          href={storeHref}
          target="_blank"
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          View Storefront
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-red-50 hover:border-red-200 hover:text-red-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col lg:flex-row lg:items-start lg:gap-6 lg:px-6 lg:py-5">
        {/* Desktop Sticky Sidebar Card matching website width */}
        <aside className="hidden lg:sticky lg:top-5 lg:flex lg:h-[calc(100vh-2.5rem)] lg:w-[240px] lg:shrink-0 lg:flex-col lg:overflow-hidden lg:rounded-2xl lg:border lg:border-slate-200 lg:bg-white lg:shadow-xs">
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
            <aside className="relative z-10 flex h-full w-64 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-2xl">
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Compact Mobile Trigger Bar (Hidden on Desktop where Sidebar is always visible) */}
          <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Menu className="h-4 w-4" />
              Menu
            </button>
            <span className="truncate text-sm font-bold text-slate-900">{tenant.name}</span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-700">
              {roleLabel}
            </span>
          </div>

          {lockedMessage && (
            <div className="border-b border-red-200 bg-red-50 px-4 py-2.5 text-center text-xs font-medium text-red-800 lg:mb-4 lg:rounded-xl lg:border">
              <span className="inline-flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
                {lockedMessage} Editing and storefront checkout are disabled until renewed.
              </span>
            </div>
          )}

          <main className="w-full flex-1 px-4 py-5 sm:px-6 lg:px-0 lg:py-0">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
