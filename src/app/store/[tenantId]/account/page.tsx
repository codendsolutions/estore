import { notFound } from "next/navigation";
import { CustomerAccountClient } from "@/components/storefront/CustomerAccountClient";
import { getCustomerSession } from "@/lib/auth";
import {
  getCustomerPortalData,
  getPaginatedProducts,
  getTenantThemeSettings,
} from "@/lib/data-service";
import { getStorefrontRoutingContext } from "@/lib/tenant-context";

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

  const [theme, customerSession, productsPage] = await Promise.all([
    getTenantThemeSettings(tenant.id),
    getCustomerSession(tenant.id),
    getPaginatedProducts({
      tenantId: tenant.id,
      page: 1,
      limit: 12,
      onlyActive: true,
    }),
  ]);

  const portal = customerSession
    ? await getCustomerPortalData(tenant.id, customerSession.email)
    : { profile: null, orders: [] };

  return (
    <CustomerAccountClient
      tenant={tenant}
      theme={theme}
      basePath={basePath}
      initialAuthenticated={Boolean(customerSession && portal.profile)}
      initialProfile={portal.profile}
      initialOrders={portal.orders}
      storeProducts={productsPage.items}
    />
  );
}
