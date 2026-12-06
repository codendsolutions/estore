export interface EdgeTenantMatch {
  id: string;
  slug: string;
  name: string;
  subdomain: string | null;
  custom_domain: string | null;
  root_domain?: string | null;
  is_suspended: boolean;
  subscription_status: string;
  subscription_expires_at: string;
}

interface CacheEntry {
  tenant: EdgeTenantMatch | null;
  expiresAt: number;
}

const CACHE_TTL_MS = 30_000;
const hostCache = new Map<string, CacheEntry>();
const slugCache = new Map<string, CacheEntry>();

export function normalizeHost(rawHost: string | null): string {
  if (!rawHost) return "";
  return rawHost.split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
}

export function stripWwwPrefix(host: string): string {
  return host.startsWith("www.") ? host.slice(4) : host;
}

export function isPlatformRootHost(host: string): boolean {
  if (!host) return true;
  if (host === "localhost" || host === "127.0.0.1") return true;

  const platformCandidates = [
    process.env.NEXT_PUBLIC_ROOT_DOMAIN,
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/^https?:\/\//i, "").replace(/\/.*$/, ""),
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
    "estore.codendsolutions.com",
  ];

  for (const raw of platformCandidates) {
    const clean = normalizeHost(raw || "");
    if (clean && (host === clean || host === `www.${clean}`)) {
      return true;
    }
  }

  if (host.endsWith(".vercel.app") && !host.includes("--")) {
    return true;
  }
  return false;
}

export function extractSubdomainSlug(host: string): string | null {
  const configuredRoot = normalizeHost(process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000");
  if (host.endsWith(".localhost")) {
    const sub = host.slice(0, -".localhost".length);
    return sub && sub !== "www" ? sub : null;
  }
  if (configuredRoot && configuredRoot !== "localhost" && host.endsWith(`.${configuredRoot}`)) {
    const sub = host.slice(0, -(`.${configuredRoot}`.length));
    return sub && sub !== "www" ? sub : null;
  }
  return null;
}

export function invalidateEdgeTenantCache(host?: string): void {
  if (!host) {
    hostCache.clear();
    slugCache.clear();
    return;
  }
  const clean = normalizeHost(host);
  const bare = stripWwwPrefix(clean);
  hostCache.delete(clean);
  hostCache.delete(bare);
  hostCache.delete(`www.${bare}`);
  slugCache.clear();
}

export async function getTenantBySlugEdge(rawSlug: string): Promise<EdgeTenantMatch | null> {
  const slug = rawSlug.trim().toLowerCase();
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) return null;

  const cached = slugCache.get(slug);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.tenant;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes("your-project-id")) {
    const demoMatch: EdgeTenantMatch | null =
      slug === "demo"
        ? {
            id: "11111111-1111-4111-8111-111111111111",
            slug: "demo",
            name: "CodEnd E-Commerce",
            subdomain: "demo.platform.local",
            custom_domain: null,
            root_domain: null,
            is_suspended: false,
            subscription_status: "active",
            subscription_expires_at: new Date(Date.now() + 30 * 86400_000).toISOString(),
          }
        : slug === "aura-atelier"
          ? {
              id: "55555555-5555-4555-8555-555555555501",
              slug: "aura-atelier",
              name: "Aura Atelier",
              subdomain: "aura-atelier.platform.local",
              custom_domain: "shop.auraatelier.example",
              root_domain: "shop.auraatelier.example",
              is_suspended: false,
              subscription_status: "active",
              subscription_expires_at: new Date(Date.now() + 30 * 86400_000).toISOString(),
            }
          : null;
    slugCache.set(slug, { tenant: demoMatch, expiresAt: Date.now() + 5_000 });
    return demoMatch;
  }

  try {
    const endpoint = new URL(`${supabaseUrl}/rest/v1/tenants`);
    endpoint.searchParams.set(
      "select",
      "id,slug,name,subdomain,custom_domain,root_domain,is_suspended,subscription_status,subscription_expires_at"
    );
    endpoint.searchParams.set("slug", `eq.${slug}`);
    endpoint.searchParams.set("limit", "1");

    const res = await fetch(endpoint.toString(), {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
      cache: "no-store",
    });
    if (!res.ok) return null;

    const rows = (await res.json()) as EdgeTenantMatch[];
    const match = rows[0] ?? null;
    if (match) {
      slugCache.set(slug, { tenant: match, expiresAt: Date.now() + CACHE_TTL_MS });
    }
    return match;
  } catch {
    return null;
  }
}

export async function getTenantByHostEdge(rawHost: string | null): Promise<EdgeTenantMatch | null> {
  const host = normalizeHost(rawHost);
  if (!host) return null;

  const cached = hostCache.get(host);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.tenant;
  }

  const hostWithoutWww = stripWwwPrefix(host);
  const hostWithWww = host.startsWith("www.") ? host : `www.${host}`;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes("your-project-id")) {
    const slugFromSub = extractSubdomainSlug(host);
    const demoTenant: EdgeTenantMatch | null =
      host === "shop.auraatelier.example" ||
      host === "auraatelier.example" ||
      host === "www.auraatelier.example" ||
      slugFromSub === "aura-atelier"
        ? {
            id: "55555555-5555-4555-8555-555555555501",
            slug: "aura-atelier",
            name: "Aura Atelier",
            subdomain: "aura-atelier.platform.local",
            custom_domain: "shop.auraatelier.example",
            root_domain: "shop.auraatelier.example",
            is_suspended: false,
            subscription_status: "active",
            subscription_expires_at: new Date(Date.now() + 30 * 86400_000).toISOString(),
          }
        : slugFromSub === "demo" || host === "demo.platform.local" || host === "demo.platform.com"
        ? {
            id: "11111111-1111-4111-8111-111111111111",
            slug: "demo",
            name: "CodEnd E-Commerce",
            subdomain: "demo.platform.local",
            custom_domain: null,
            root_domain: null,
            is_suspended: false,
            subscription_status: "active",
            subscription_expires_at: new Date(Date.now() + 30 * 86400_000).toISOString(),
          }
        : slugFromSub
          ? {
              id: slugFromSub,
              slug: slugFromSub,
              name: slugFromSub,
              subdomain: host,
              custom_domain: null,
              root_domain: null,
              is_suspended: false,
              subscription_status: "active",
              subscription_expires_at: new Date(Date.now() + 30 * 86400_000).toISOString(),
            }
          : null;

    hostCache.set(host, { tenant: demoTenant, expiresAt: Date.now() + 5_000 });
    return demoTenant;
  }

  try {
    const subSlug = extractSubdomainSlug(host);
    const orFilters = [
      `custom_domain.eq.${host}`,
      `custom_domain.eq.${hostWithWww}`,
      `root_domain.eq.${hostWithoutWww}`,
      `root_domain.eq.${host}`,
      `subdomain.eq.${host}`,
      ...(subSlug ? [`slug.eq.${subSlug}`] : []),
    ].join(",");

    const endpoint = new URL(`${supabaseUrl}/rest/v1/tenants`);
    endpoint.searchParams.set(
      "select",
      "id,slug,name,subdomain,custom_domain,root_domain,is_suspended,subscription_status,subscription_expires_at"
    );
    endpoint.searchParams.set("or", `(${orFilters})`);
    endpoint.searchParams.set("limit", "1");

    const res = await fetch(endpoint.toString(), {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return null;
    }

    const rows = (await res.json()) as EdgeTenantMatch[];
    const match = rows[0] ?? null;
    if (match) {
      hostCache.set(host, { tenant: match, expiresAt: Date.now() + CACHE_TTL_MS });
    }
    return match;
  } catch {
    return null;
  }
}
