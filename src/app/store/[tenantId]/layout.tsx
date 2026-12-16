import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CartProvider } from "@/components/storefront/CartProvider";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { getProductCategories, getTenantPages, getTenantThemeSettings } from "@/lib/data-service";
import { getStorefrontRoutingContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}): Promise<Metadata> {
  const { tenantId } = await params;
  const { tenant } = await getStorefrontRoutingContext(tenantId);
  if (!tenant) return {};
  const theme = await getTenantThemeSettings(tenant.id);
  const logoUrl = theme?.logo_url || tenant.logo_url;
  return {
    title: tenant.name,
    icons: logoUrl
      ? {
          icon: logoUrl,
          apple: logoUrl,
        }
      : undefined,
  };
}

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

  const [theme, categories, pages] = await Promise.all([
    getTenantThemeSettings(tenant.id),
    getProductCategories(tenant.id),
    getTenantPages(tenant.id),
  ]);
  const navPages = pages
    .filter((p) => p.is_published !== false)
    .map((p) => ({ slug: p.slug, title: p.title }));

  const lock = getTenantLockState(tenant);

  return (
    <CartProvider tenantSlug={tenant.slug}>
      <StorefrontShell
        tenant={tenant}
        theme={theme}
        basePath={basePath}
        categories={categories}
        navPages={navPages}
        lockedMessage={lock.locked ? lock.message : null}
      >
        {children}
      </StorefrontShell>
    </CartProvider>
  );
}
