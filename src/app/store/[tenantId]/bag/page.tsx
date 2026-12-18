import { notFound } from "next/navigation";
import { BagPageClient } from "@/components/storefront/BagPageClient";
import { getTenantThemeSettings } from "@/lib/data-service";
import { getStorefrontRoutingContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function StorefrontBagPage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;
  const { tenant, basePath } = await getStorefrontRoutingContext(tenantId);
  if (!tenant) notFound();

  const theme = await getTenantThemeSettings(tenant.id);
  const lock = getTenantLockState(tenant);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <BagPageClient
        currency={tenant.currency}
        basePath={basePath}
        primaryColor={theme?.theme_color || tenant.theme_color || "#1d4332"}
        accentColor={theme?.accent_color || tenant.accent_color || "#c5a869"}
        lockedMessage={lock.locked ? lock.message : null}
      />
    </div>
  );
}
