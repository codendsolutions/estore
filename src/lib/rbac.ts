import type { AdminPermission, AdminRole } from "@/types/store";

export interface AdminModuleDefinition {
  permission: AdminPermission;
  href: string;
  label: string;
  shortDesc: string;
}

export const ADMIN_MODULES: AdminModuleDefinition[] = [
  {
    permission: "overview",
    href: "/admin",
    label: "Overview",
    shortDesc: "KPI cards & store summary",
  },
  {
    permission: "orders",
    href: "/admin/orders",
    label: "Orders",
    shortDesc: "Manage & track customer orders",
  },
  {
    permission: "customers",
    href: "/admin/customers",
    label: "Signups",
    shortDesc: "Customer signups, checkout leads & contact",
  },
  {
    permission: "products",
    href: "/admin/products",
    label: "Products",
    shortDesc: "Catalog, stock & pricing",
  },
  {
    permission: "pages",
    href: "/admin/pages",
    label: "Pages",
    shortDesc: "Storefront sections & CMS blocks",
  },
  {
    permission: "testimonials",
    href: "/admin/testimonials",
    label: "Testimonials",
    shortDesc: "Customer reviews curated for Home page",
  },
  {
    permission: "analytics",
    href: "/admin/analytics",
    label: "ROI & Ads",
    shortDesc: "Ad spend & profit analytics",
  },
  {
    permission: "users",
    href: "/admin/users",
    label: "Users & Rights",
    shortDesc: "Team accounts & role permissions",
  },
  {
    permission: "settings",
    href: "/admin/settings",
    label: "Settings",
    shortDesc: "Theme, couriers, promos & domain",
  },
];

export const ROLE_LABELS: Record<AdminRole, string> = {
  owner: "Admin",
  manager: "Manager",
  staff: "User / Staff",
};

export const ROLE_DEFAULT_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  owner: [
    "overview",
    "orders",
    "customers",
    "products",
    "pages",
    "testimonials",
    "analytics",
    "users",
    "settings",
  ],
  manager: ["overview", "orders", "customers", "products", "pages", "testimonials", "analytics"],
  staff: ["overview", "orders", "products"],
};

export const CUSTOMER_RIGHTS = [
  { key: "orders", label: "My Orders History" },
  { key: "tracking", label: "Live Order Tracking" },
  { key: "profile", label: "Saved Address & Contact" },
  { key: "checkout", label: "Faster Checkout" },
] as const;

export function normalizeAdminPermissions(
  role: AdminRole,
  explicit?: AdminPermission[]
): AdminPermission[] {
  if (role === "owner") {
    return [...ROLE_DEFAULT_PERMISSIONS.owner];
  }
  const source = explicit && explicit.length > 0 ? explicit : ROLE_DEFAULT_PERMISSIONS[role];
  const valid = new Set<AdminPermission>(ADMIN_MODULES.map((m) => m.permission));
  const filtered = source.filter((p): p is AdminPermission => valid.has(p));
  return filtered.length > 0 ? Array.from(new Set(filtered)) : ["overview"];
}

export function hasAdminPermission(
  session: { role: AdminRole; permissions?: AdminPermission[] } | null | undefined,
  permission: AdminPermission
): boolean {
  if (!session) return false;
  if (session.role === "owner") return true;
  const effective = normalizeAdminPermissions(session.role, session.permissions);
  if (permission === "testimonials" && effective.includes("pages")) {
    return true;
  }
  return effective.includes(permission);
}

export function getFirstAllowedAdminRoute(
  session: { role: AdminRole; permissions?: AdminPermission[] } | null | undefined
): string {
  if (!session) return "/admin/login";
  const effective = normalizeAdminPermissions(session.role, session.permissions);
  const firstMod = ADMIN_MODULES.find((m) => effective.includes(m.permission));
  return firstMod?.href || "/admin";
}
