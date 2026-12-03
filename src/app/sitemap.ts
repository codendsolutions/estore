import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import {
  getPaginatedProducts,
  getPaginatedTenants,
  getProductCategories,
  getTenantPages,
  resolveTenantByHost,
  resolveTenantByIdentifier,
} from "@/lib/data-service";
import { extractSubdomainSlug, isPlatformRootHost, normalizeHost } from "@/lib/supabase/edge-tenant";
import { getRequestHostOrigin } from "@/lib/tenant-context";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { host, origin } = await getRequestHostOrigin();
  const headerStore = await headers();
  const headerTenantId = headerStore.get("x-tenant-id");
  const normalizedHost = normalizeHost(host);
  const subSlug = extractSubdomainSlug(normalizedHost);
  const isCustomHost =
    headerStore.get("x-custom-domain") === "1" ||
    !isPlatformRootHost(normalizedHost) ||
    subSlug !== null;

  if (isCustomHost) {
    const tenant = headerTenantId
      ? await resolveTenantByIdentifier(headerTenantId)
      : await resolveTenantByHost(host);
    if (!tenant) return [];

    const [productsRes, pages, categories] = await Promise.all([
      getPaginatedProducts({ tenantId: tenant.id, page: 1, limit: 1000, onlyActive: true }),
      getTenantPages(tenant.id),
      getProductCategories(tenant.id),
    ]);

    const entries: MetadataRoute.Sitemap = [
      {
        url: `${origin}/`,
        lastModified: new Date(tenant.updated_at || Date.now()),
        changeFrequency: "daily",
        priority: 1,
      },
      {
        url: `${origin}/shop`,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 0.9,
      },
    ];

    for (const p of pages) {
      if (!p.is_published || p.slug === "home") continue;
      entries.push({
        url: `${origin}/pages/${p.slug}`,
        lastModified: new Date(p.updated_at || Date.now()),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }

    for (const category of categories) {
      entries.push({
        url: `${origin}/collections/${encodeURIComponent(category.toLowerCase())}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }

    for (const prod of productsRes.items) {
      entries.push({
        url: `${origin}/products/${prod.slug}`,
        lastModified: new Date(prod.updated_at || Date.now()),
        changeFrequency: "daily",
        priority: 0.85,
      });
    }

    return entries;
  }

  const tenants = await getPaginatedTenants({ page: 1, limit: 100, status: "active" });
  const rootEntries: MetadataRoute.Sitemap = [
    {
      url: `${origin}/`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];

  for (const t of tenants.items) {
    rootEntries.push({
      url: `${origin}/store/${t.slug}`,
      lastModified: new Date(t.updated_at || Date.now()),
      changeFrequency: "daily",
      priority: 0.8,
    });
  }

  return rootEntries;
}
