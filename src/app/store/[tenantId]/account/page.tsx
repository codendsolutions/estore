import { notFound } from "next/navigation";
import { CustomerAccountClient } from "@/components/storefront/CustomerAccountClient";
import { getCustomerSession } from "@/lib/auth";
import {
  getCustomerPortalData,
  getPaginatedProducts,
  getTenantThemeSettings,
} from "@/lib/data-service";
import { getStorefrontRoutingContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function CustomerAccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const rawTab = typeof sp.tab === "string" ? sp.tab : "dashboard";
  const allowedTabs = new Set([
    "dashboard",
    "orders",
    "refunds",
    "tracking",
    "address",
    "settings",
    "rewards",
    "shop",
    "checkout",
  ]);
  const initialTab = allowedTabs.has(rawTab)
    ? (rawTab as
        | "dashboard"
        | "orders"
        | "refunds"
        | "tracking"
        | "address"
        | "settings"
        | "rewards"
        | "shop"
        | "checkout")
    : "dashboard";

  const { tenant, basePath } = await getStorefrontRoutingContext(tenantId);
  if (!tenant) {
    notFound();
  }

  const [theme, customerSession, productsPage, lock] = await Promise.all([
    getTenantThemeSettings(tenant.id),
    getCustomerSession(tenant.id),
    getPaginatedProducts({
      tenantId: tenant.id,
      page: 1,
      limit: 24,
      onlyActive: true,
      includeFullDetails: false,
    }),
    Promise.resolve(getTenantLockState(tenant)),
  ]);

  const portal = customerSession
    ? await getCustomerPortalData(tenant.id, customerSession.email, tenant.currency)
    : {
        profile: null,
        orders: [],
        pointsSummary: null,
        refundRequests: [],
        alerts: [],
        rewardsConfig: theme?.rewards_config || null,
      };

  return (
    <CustomerAccountClient
      tenant={tenant}
      theme={theme}
      basePath={basePath}
      initialAuthenticated={Boolean(customerSession && portal.profile)}
      initialProfile={portal.profile}
      initialOrders={portal.orders}
      initialPointsSummary={portal.pointsSummary}
      initialRefundRequests={portal.refundRequests}
      initialAlerts={portal.alerts}
      initialRewardsConfig={portal.rewardsConfig ?? theme?.rewards_config ?? null}
      initialTab={initialTab}
      storeProducts={productsPage.items}
      shippingRules={theme?.shipping_rules ?? []}
      promoCodes={theme?.promo_codes ?? []}
      lockedMessage={lock.locked ? lock.message : null}
    />
  );
}
