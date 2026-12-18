import { notFound, redirect } from "next/navigation";
import { CheckoutClient } from "@/components/storefront/CheckoutClient";
import { getCustomerSession } from "@/lib/auth";
import { getCustomerPortalData, getTenantThemeSettings } from "@/lib/data-service";
import { getStorefrontRoutingContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function StorefrontCheckoutPage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;
  const { tenant, basePath } = await getStorefrontRoutingContext(tenantId);
  if (!tenant) notFound();

  const [theme, lock, customerSession] = await Promise.all([
    getTenantThemeSettings(tenant.id),
    Promise.resolve(getTenantLockState(tenant)),
    getCustomerSession(tenant.id),
  ]);

  if (customerSession) {
    const portal = await getCustomerPortalData(tenant.id, customerSession.email, tenant.currency);
    if (portal.profile) {
      redirect(`${basePath}/account?tab=checkout`);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <CheckoutClient
        tenantId={tenant.id}
        tenantName={tenant.name}
        currency={tenant.currency}
        basePath={basePath}
        primaryColor={theme?.theme_color || tenant.theme_color || "#1d4332"}
        accentColor={theme?.accent_color || tenant.accent_color || "#c5a869"}
        shippingRules={theme?.shipping_rules ?? []}
        promoCodes={theme?.promo_codes ?? []}
        lockedMessage={lock.locked ? lock.message : null}
      />
    </div>
  );
}
