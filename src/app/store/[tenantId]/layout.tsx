import { notFound } from "next/navigation";
import { CartProvider } from "@/components/storefront/CartProvider";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { getProductCategories, getTenantThemeSettings } from "@/lib/data-service";
import { getStorefrontRoutingContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export default async function StorefrontLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;
  const { tenant, basePath } = await getStorefrontRoutingContext(tenantId);

  if (!tenant) {
    notFound();
  }

  const [theme, categories] = await Promise.all([
    getTenantThemeSettings(tenant.id),
    getProductCategories(tenant.id),
  ]);

  const lock = getTenantLockState(tenant);

  return (
    <CartProvider tenantSlug={tenant.slug}>
      <StorefrontShell
        tenant={tenant}
        theme={theme}
        basePath={basePath}
        categories={categories}
        lockedMessage={lock.locked ? lock.message : null}
      >
        {children}
      </StorefrontShell>
    </CartProvider>
  );
}
