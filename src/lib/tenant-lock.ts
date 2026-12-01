import type { Tenant } from "@/types/store";

export interface TenantLockState {
  locked: boolean;
  reason: "suspended" | "expired" | null;
  message: string | null;
}

export function isTenantExpired(
  tenant: Pick<Tenant, "subscription_status" | "subscription_expires_at">
): boolean {
  if (tenant.subscription_status === "expired") return true;
  const expiresMs = new Date(tenant.subscription_expires_at).getTime();
  if (Number.isNaN(expiresMs)) return false;
  return expiresMs <= Date.now();
}

export function getTenantLockState(
  tenant: Pick<Tenant, "is_suspended" | "subscription_status" | "subscription_expires_at">
): TenantLockState {
  if (tenant.is_suspended) {
    return {
      locked: true,
      reason: "suspended",
      message:
        "This store is currently suspended by platform administration. Storefront checkout and admin editing are locked.",
    };
  }
  if (isTenantExpired(tenant)) {
    return {
      locked: true,
      reason: "expired",
      message:
        "This store's SaaS subscription has expired. Renew the monthly plan in Super Admin to unlock checkout and admin editing.",
    };
  }
  return { locked: false, reason: null, message: null };
}
