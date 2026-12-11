import { notFound } from "next/navigation";
import { TrackingPageClient } from "@/components/storefront/TrackingPageClient";
import { getTenantThemeSettings } from "@/lib/data-service";
import { getStorefrontRoutingContext } from "@/lib/tenant-context";

export default async function StorefrontTrackPage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;
  const { tenant } = await getStorefrontRoutingContext(tenantId);
  if (!tenant) notFound();

  const theme = await getTenantThemeSettings(tenant.id);
  const primaryColor = theme?.theme_color || tenant.theme_color || "#1d4332";

  return <TrackingPageClient tenantId={tenant.id} primaryColor={primaryColor} />;
}
