import { notFound } from "next/navigation";
import { CheckoutClient } from "@/components/storefront/CheckoutClient";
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

  const lock = getTenantLockState(tenant);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <CheckoutClient
        tenantId={tenant.id}
        tenantName={tenant.name}
        currency={tenant.currency}
        basePath={basePath}
        lockedMessage={lock.locked ? lock.message : null}
      />
    </div>
  );
}
