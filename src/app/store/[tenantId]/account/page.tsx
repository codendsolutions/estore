import { notFound } from "next/navigation";
import { CustomerAccountClient } from "@/components/storefront/CustomerAccountClient";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { getCustomerSession } from "@/lib/auth";
import { getCustomerPortalData, getTenantThemeSettings } from "@/lib/data-service";
import { getStorefrontRoutingContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function CustomerAccountPage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;
  const { tenant, basePath } = await getStorefrontRoutingContext(tenantId);
  if (!tenant) {
    notFound();
  }

  const [theme, customerSession] = await Promise.all([
    getTenantThemeSettings(tenant.id),
    getCustomerSession(tenant.id),
  ]);
  const lock = getTenantLockState(tenant);

  const portal = customerSession
    ? await getCustomerPortalData(tenant.id, customerSession.email)
    : { profile: null, orders: [] };

  return (
    <StorefrontShell
      tenant={tenant}
      theme={theme}
      basePath={basePath}
      lockedMessage={lock.locked ? lock.message : null}
    >
      <CustomerAccountClient
        tenant={tenant}
        theme={theme}
        basePath={basePath}
        initialAuthenticated={Boolean(customerSession && portal.profile)}
        initialProfile={portal.profile}
        initialOrders={portal.orders}
      />
    </StorefrontShell>
  );
}
