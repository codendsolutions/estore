"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  Camera,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  MessageSquareQuote,
  Package,
  Pencil,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Trash2,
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
import { APP_VERSION } from "@/lib/app-version";
import { formatShortDate } from "@/lib/utils";
import type { AdminPermission, AdminRole, Tenant } from "@/types/store";

const PERMISSION_ICONS: Record<AdminPermission, typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  orders: ShoppingCart,
  refunds: RotateCcw,
  customers: UserCheck,
  products: Package,
  contact: Mail,
  pages: FileText,
  testimonials: MessageSquareQuote,
  analytics: BarChart3,
  marketing: Megaphone,
  users: Users,
  rewards: Award,
  settings: Settings,
  recycle_bin: Trash2,
};

const NAV_GROUPS: { title: string; permissions: AdminPermission[] }[] = [
  { title: "", permissions: ["overview", "orders", "refunds"] },
  { title: "Brand & Growth", permissions: ["products", "analytics", "testimonials", "rewards", "marketing"] },
  { title: "Supports", permissions: ["contact", "customers"] },
  { title: "Administration", permissions: ["pages", "users", "settings"] },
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [navLoading, setNavLoading] = useState(false);

  useEffect(() => {
    setNavLoading(false);
  }, [pathname]);

  useEffect(() => {
    if (!navLoading) return;
    const t = setTimeout(() => setNavLoading(false), 6000);
    return () => clearTimeout(t);
  }, [navLoading]);

  const alertsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const storeHref = isCustomDomain ? "/" : `/store/${tenant.slug}`;
  const adminBase = isCustomDomain ? "/admin" : `/store/${tenant.slug}/admin`;
  function toAdminHref(moduleHref: string) {
    if (moduleHref === "/admin") return adminBase;
    if (moduleHref.startsWith("/admin/")) {
      return `${adminBase}${moduleHref.slice("/admin".length)}`;
    }
    if (moduleHref.startsWith("/admin?")) {
      return `${adminBase}${moduleHref.slice("/admin".length)}`;
    }
    return moduleHref;
  }
  function isModuleActive(moduleHref: string) {
    const scopedHref = toAdminHref(moduleHref);
    if (moduleHref === "/admin") {
      return pathname === "/admin" || pathname === adminBase;
    }
    return pathname.startsWith(moduleHref) || pathname.startsWith(scopedHref);
  }

  const effectivePermissions = normalizeAdminPermissions(role, permissions);
  const allowedModules = ADMIN_MODULES.filter((mod) =>
    hasAdminPermission({ role, permissions: effectivePermissions }, mod.permission)
  );
  const activeModule =
    allowedModules.find((m) => isModuleActive(m.href)) ?? allowedModules[0];
  const roleLabel = ROLE_LABELS[role] || "Admin";
  const profileStorageKey = `store_admin_profile_${tenant.id}_${email}`;
  const [profileName, setProfileName] = useState(fullName || "");
  const [profileAvatar, setProfileAvatar] = useState<string>("");
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editNameInput, setEditNameInput] = useState(fullName || "");
  const [editAvatarInput, setEditAvatarInput] = useState<string>("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(profileStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.name) setProfileName(parsed.name);
        if (parsed?.avatarUrl) setProfileAvatar(parsed.avatarUrl);
      }
    } catch (_) {}
  }, [profileStorageKey]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("store_admin_sidebar_collapsed");
      if (saved === "1") setSidebarCollapsed(true);
    } catch (_) {}
  }, []);

  function toggleSidebarCollapsed() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("store_admin_sidebar_collapsed", next ? "1" : "0");
      } catch (_) {}
      return next;
    });
  }

  const displayName = profileName || fullName || email || tenant.name;
  const initials = displayName.slice(0, 2).toUpperCase();

  function handleAvatarFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setEditAvatarInput(canvas.toDataURL("image/jpeg", 0.85));
        } else {
          setEditAvatarInput(rawDataUrl);
        }
      };
      img.onerror = () => setEditAvatarInput(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  }

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = editNameInput.trim() || fullName || "";
    setProfileName(cleanName);
    setProfileAvatar(editAvatarInput);
    try {
      localStorage.setItem(
        profileStorageKey,
        JSON.stringify({ name: cleanName, avatarUrl: editAvatarInput })
      );
    } catch (_) {}
    setEditProfileOpen(false);
  }

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (alertsRef.current && !alertsRef.current.contains(target)) {
        setAlertsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    let lastRefreshAt = Date.now();
    const safeRefresh = () => {
      if (document.visibilityState === "hidden") return;
      if (Date.now() - lastRefreshAt < 60_000) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag && ["INPUT", "TEXTAREA", "SELECT"].includes(activeTag)) return;
      lastRefreshAt = Date.now();
      router.refresh();
    };
    document.addEventListener("visibilitychange", safeRefresh);
    return () => {
      document.removeEventListener("visibilitychange", safeRefresh);
    };
  }, [router]);

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    window.location.assign(storeHref);
  }

  const daysUntilExpiry = (() => {
    const ms = new Date(tenant.subscription_expires_at).getTime() - Date.now();
    return Number.isNaN(ms) ? 999 : Math.ceil(ms / 86_400_000);
  })();

  const quickNotices = [
    ...(lockedMessage
      ? [
          {
            id: "locked",
            tag: "ACCOUNT LOCKED",
            text: lockedMessage,
            href: toAdminHref("/admin/settings"),
          },
        ]
      : []),
    ...(daysUntilExpiry <= 15 && !lockedMessage
      ? [
          {
            id: "expiry",
            tag: "SUBSCRIPTION",
            text: `Your ${tenant.subscription_plan} plan expires in ${Math.max(0, daysUntilExpiry)} day(s).`,
            href: toAdminHref("/admin/settings"),
          },
        ]
      : []),
    {
      id: "orders",
      tag: "ORDERS",
      text: "Review Pending & Confirmed storefront orders and update courier tracking.",
      href: toAdminHref("/admin/orders?status=Pending"),
    },
    {
      id: "signups",
      tag: "LEADS",
      text: "Follow up with registered store signups via WhatsApp or email.",
      href: toAdminHref("/admin/customers"),
    },
  ];

  const renderSidebarContent = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col bg-[#0f172a] text-slate-200">
      {/* DMS-Style Business Logo Header (click logo to collapse/expand sidebar) */}
      <div
        className={`flex items-center border-b border-slate-800 py-3.5 ${
          isCollapsed ? "justify-center px-2" : "justify-between px-3"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined" && window.innerWidth >= 1024) {
              toggleSidebarCollapsed();
            } else {
              setMobileSidebarOpen(false);
            }
          }}
          title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          aria-label={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          className={`flex cursor-pointer items-center justify-center rounded-md transition-opacity hover:opacity-90 ${
            isCollapsed ? "w-10" : "min-w-0 flex-1 gap-2.5"
          }`}
        >
          {isCollapsed ? (
            tenant.logo_url ? (
              <img
                src={tenant.logo_url}
                alt={tenant.name}
                className="h-10 w-10 rounded-lg bg-white/95 object-contain p-1 shadow-xs"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white shadow-xs">
                {tenant.name.slice(0, 2).toUpperCase()}
              </div>
            )
          ) : tenant.logo_url ? (
            <img
              src={tenant.logo_url}
              alt={tenant.name}
              className="mx-auto h-12 w-full max-w-[205px] rounded-md bg-white/95 object-contain px-2.5 py-1"
            />
          ) : (
            <div className="flex min-w-0 items-center gap-2.5 py-1 text-left">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white shadow-xs">
                {tenant.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold tracking-tight text-white">
                  {tenant.name}
                </p>
                <p className="truncate text-[11px] text-slate-400">E-Commerce Admin</p>
              </div>
            </div>
          )}
        </button>

        {!isCollapsed && (
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-md p-1 text-slate-400 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Categorized Navigation */}
      <nav
        aria-label="Admin sidebar navigation"
        className={`no-scrollbar flex-1 overflow-y-auto py-3 ${
          isCollapsed ? "space-y-2.5 px-2" : "space-y-4 px-2.5"
        }`}
      >
        {NAV_GROUPS.map((group, groupIdx) => {
          const items = allowedModules
            .filter((m) => group.permissions.includes(m.permission))
            .sort(
              (a, b) =>
                group.permissions.indexOf(a.permission) -
                group.permissions.indexOf(b.permission)
            );
          if (items.length === 0) return null;
          return (
            <div
              key={group.title || "primary"}
              className={`space-y-0.5 ${
                isCollapsed && groupIdx > 0 ? "border-t border-slate-800/80 pt-2" : ""
              }`}
            >
              {!isCollapsed && group.title && (
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {group.title}
                </p>
              )}
              {items.map((item) => {
                const Icon = PERMISSION_ICONS[item.permission];
                const href = toAdminHref(item.href);
                const active = isModuleActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={href}
                    prefetch={true}
                    title={isCollapsed ? item.label : undefined}
                    onClick={() => {
                      setMobileSidebarOpen(false);
                      if (!active) setNavLoading(true);
                    }}
                    className={`flex w-full items-center rounded-md text-xs font-medium transition-colors ${
                      isCollapsed ? "justify-center px-2 py-2.5" : "gap-2.5 px-3 py-2"
                    } ${
                      active
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Recycle Bin above CodEnd footer */}
      {hasAdminPermission({ role, permissions: effectivePermissions }, "recycle_bin") && (
        <div className={`border-t border-slate-800 py-2 ${isCollapsed ? "px-2" : "px-3"}`}>
          <Link
            href={toAdminHref("/admin/recycle-bin")}
            prefetch={true}
            title={isCollapsed ? "Recycle Bin" : undefined}
            onClick={() => {
              setMobileSidebarOpen(false);
              if (!isModuleActive("/admin/recycle-bin")) setNavLoading(true);
            }}
            className={`flex w-full items-center rounded-md text-xs font-medium transition-colors ${
              isCollapsed ? "justify-center px-2 py-2.5" : "gap-2.5 px-3 py-2"
            } ${
              isModuleActive("/admin/recycle-bin")
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Trash2 className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span className="truncate">Recycle Bin</span>}
          </Link>
        </div>
      )}

      {/* DMS-Style Clean Workspace Footer */}
      {isCollapsed ? (
        <div className="flex flex-col items-center gap-1 border-t border-slate-800 px-1.5 py-2.5 text-[9px] text-slate-400">
          <span
            title={lockedMessage ? "Locked" : "Store Live"}
            className={`h-2 w-2 rounded-full ${lockedMessage ? "bg-rose-400" : "bg-emerald-400"}`}
          />
          <span className="font-mono font-medium text-slate-300 tabular-nums">
            {APP_VERSION}
          </span>
        </div>
      ) : (
        <div className="space-y-1.5 border-t border-slate-800 px-3.5 py-2.5 text-[11px] text-slate-400">
          <div className="flex items-center justify-between gap-2">
            <a
              href="https://codendsolutions.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="truncate font-medium text-slate-300 transition-colors hover:text-white"
            >
              CodEnd Solutions
            </a>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                lockedMessage
                  ? "border-rose-500/30 bg-rose-500/15 text-rose-300"
                  : "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  lockedMessage ? "bg-rose-400" : "bg-emerald-400"
                }`}
              />
              <span>{lockedMessage ? "Locked" : "Store Live"}</span>
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-slate-800 pt-1.5 text-[10px] text-slate-400">
            <span>Version</span>
            <span className="font-mono font-medium text-slate-300 tabular-nums">
              {APP_VERSION}
            </span>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="admin-no-scrollbars flex h-screen w-full overflow-hidden bg-[#f8fafc] text-slate-900">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`no-print hidden lg:block lg:h-full lg:shrink-0 transition-all duration-200 ${
          sidebarCollapsed ? "lg:w-16" : "lg:w-60"
        }`}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile & Tablet Drawer Sidebar (always expanded) */}
      {mobileSidebarOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin sidebar drawer"
        >
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 max-w-[82vw] shadow-xl">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content Column: Fixed Header -> Scrollable Feature Area */}
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        {navLoading && (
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
        {/* DMS Fixed Top Bar (h-14) */}
        <header className="no-print z-30 flex h-14 shrink-0 items-center justify-between gap-2 sm:gap-3 border-b border-slate-200 bg-white/95 px-3 sm:px-4 backdrop-blur-xs">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
              className="cursor-pointer rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">{tenant.name}</h1>
            </div>
          </div>

          {/* Right Header Controls: Storefront Link, Alerts Bell, Profile Pill */}
          <div className="flex items-center gap-2">
            <Link
              href={storeHref}
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5 text-blue-600" />
              <span className="hidden sm:inline">View Store</span>
            </Link>

            {/* Activity / Store Alerts Bell */}
            <div className="relative" ref={alertsRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setAlertsOpen((prev) => !prev);
                }}
                title="Store Shortcuts & Notices"
                className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                  alertsOpen
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-slate-50"
                }`}
              >
                <Bell className="h-4 w-4" />
                {(lockedMessage || daysUntilExpiry <= 15) && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white">
                    !
                  </span>
                )}
              </button>

              {alertsOpen && (
                <div className="fixed inset-x-3 top-14 z-50 flex max-h-[80vh] w-auto flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-88">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
                    <div>
                      <p className="text-xs font-bold text-slate-900">Store Activity &amp; Shortcuts</p>
                      <p className="text-[10px] text-slate-500">
                        Quick status checks for {tenant.name}
                      </p>
                    </div>
                  </div>
                  <div className="divide-y divide-slate-100 overflow-y-auto">
                    {quickNotices.map((n) => (
                      <Link
                        key={n.id}
                        href={n.href}
                        onClick={() => setAlertsOpen(false)}
                        className="block px-4 py-2.5 text-xs transition-colors hover:bg-slate-50"
                      >
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-slate-600">
                          {n.tag}
                        </span>
                        <p className="mt-1 leading-snug text-slate-800">{n.text}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Top-Right Profile Icon -> Opens DMS Header Profile Popover */}
            <div className="relative border-l border-slate-200 pl-2" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setAlertsOpen(false);
                  setProfileOpen((prev) => !prev);
                }}
                title={profileOpen ? "Close User Profile" : `${profileName || fullName || roleLabel} (${roleLabel})`}
                aria-label="Open User Profile"
                className={`flex cursor-pointer items-center justify-center rounded-full border p-0.5 transition-all ${
                  profileOpen
                    ? "border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/20"
                    : "border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50"
                }`}
              >
                {profileAvatar ? (
                  <img
                    src={profileAvatar}
                    alt={displayName}
                    className="h-8 w-8 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                    {initials}
                  </span>
                )}
              </button>

              {profileOpen && (
                <div className="fixed inset-x-3 top-14 z-50 overflow-hidden rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {profileAvatar ? (
                        <img
                          src={profileAvatar}
                          alt={displayName}
                          className="h-10 w-10 shrink-0 rounded-full object-cover border border-slate-200"
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                          {initials}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {profileName || fullName || tenant.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">{email}</p>
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                          <ShieldCheck className="h-3 w-3" />
                          {roleLabel} · {effectivePermissions.length}/{ADMIN_MODULES.length} Rights
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      title="Edit Profile"
                      onClick={() => {
                        setEditNameInput(profileName || fullName || "");
                        setEditAvatarInput(profileAvatar || "");
                        setEditProfileOpen(true);
                        setProfileOpen(false);
                      }}
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* DMS Subscription Strip */}
                  <div className="mt-3 flex items-center justify-center gap-4 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-center text-xs">
                    <div className="space-y-0.5">
                      <p className="text-[10px] font-medium text-slate-400">Subscription Plan</p>
                      <p className="font-semibold text-slate-800">{tenant.subscription_plan}</p>
                    </div>
                    <div className="h-7 w-px bg-slate-200" />
                    <div className="space-y-0.5">
                      <p className="text-[10px] font-medium text-slate-400">Expiry</p>
                      <p className="font-semibold text-rose-600 tabular-nums">
                        {formatShortDate(tenant.subscription_expires_at)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-md bg-rose-50/70 px-2.5 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {editProfileOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
            <form
              onSubmit={handleSaveProfile}
              className="w-full max-w-sm space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">Edit User Profile</h3>
                <button
                  type="button"
                  onClick={() => setEditProfileOpen(false)}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center gap-4">
                {editAvatarInput ? (
                  <img
                    src={editAvatarInput}
                    alt="Profile"
                    className="h-14 w-14 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                    {initials}
                  </span>
                )}
                <div className="flex flex-col gap-1.5">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Camera className="h-3.5 w-3.5" />
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFileChange}
                      className="hidden"
                    />
                  </label>
                  {editAvatarInput && (
                    <button
                      type="button"
                      onClick={() => setEditAvatarInput("")}
                      className="text-left text-[11px] font-medium text-rose-600 hover:underline"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Display Name</label>
                <input
                  type="text"
                  value={editNameInput}
                  onChange={(e) => setEditNameInput(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditProfileOpen(false)}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        )}

        {lockedMessage && (
          <div className="no-print shrink-0 border-b border-rose-200 bg-rose-50 px-4 py-2 text-center text-xs font-medium text-rose-800">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
              {lockedMessage} Editing and storefront checkout are disabled until renewed.
            </span>
          </div>
        )}

        {/* Scrollable Feature Viewport Only (all scrollbars hidden) */}
        <div className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
          {/* Active Module Viewport (matches DMS max-w-[1600px] p-3 sm:p-4 lg:p-5) */}
          <main className="mx-auto w-full max-w-[1600px] flex-1 p-3 sm:p-4 lg:p-5">{children}</main>
        </div>
      </div>
    </div>
  );
}
