import { NextResponse, type NextRequest } from "next/server";
import {
  extractSubdomainSlug,
  getTenantByHostEdge,
  getTenantBySlugEdge,
  isPlatformRootHost,
  normalizeHost,
} from "@/lib/supabase/edge-tenant";

const BOT_PROBE_REGEX =
  /(?:^\/(?:\.env|\.git|wp-login\.php|wp-admin|wp-content|wp-includes|xmlrpc\.php|phpmyadmin|cgi-bin|vendor\/phpunit)|\.(?:php|asp|aspx|jsp|cgi|sql|bak|tar|gz|zip)$)/i;
const PLATFORM_RESERVED_PREFIXES = new Set([
  "admin",
  "superadmin",
  "api",
  "store",
  "robots.txt",
  "sitemap.xml",
]);

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (BOT_PROBE_REGEX.test(pathname)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/fonts") ||
    /\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2|css|js|map)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const host = normalizeHost(rawHost);
  const subSlug = extractSubdomainSlug(host);
  const explicitPlatformHost =
    !host ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "estore.codendsolutions.com" ||
    host === "www.estore.codendsolutions.com" ||
    (host.endsWith(".vercel.app") && !host.includes("--"));

  const matchedCustomTenant = !explicitPlatformHost ? await getTenantByHostEdge(rawHost) : null;
  const isCustomOrSubdomain = Boolean(matchedCustomTenant) || !isPlatformRootHost(host) || subSlug !== null;

  if (!isCustomOrSubdomain) {
    // Support clean store-scoped admin URLs like /store/<slug>/admin/login
    const storeAdminMatch = pathname.match(/^\/store\/([^/]+)\/admin(\/.*)?$/);
    if (storeAdminMatch) {
      const storeSlug = decodeURIComponent(storeAdminMatch[1]);
      const adminSubPath = storeAdminMatch[2] || "";
      const targetUrl = new URL(`/admin${adminSubPath}${search}`, request.url);
      if (!targetUrl.searchParams.has("store")) {
        targetUrl.searchParams.set("store", storeSlug);
      }
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set("x-tenant-slug", storeSlug);
      return NextResponse.rewrite(targetUrl, {
        request: {
          headers: requestHeaders,
        },
      });
    }

    // Support direct /<slug> and /<slug>/... storefront & admin URLs on the main domain
    const directMatch = pathname.match(/^\/([^/]+)(\/.*)?$/);
    if (directMatch) {
      const candidate = decodeURIComponent(directMatch[1]).toLowerCase();
      const restPath = directMatch[2] || "";
      if (!PLATFORM_RESERVED_PREFIXES.has(candidate)) {
        const slugTenant = await getTenantBySlugEdge(candidate);
        if (slugTenant) {
          if (restPath === "/admin" || restPath.startsWith("/admin/")) {
            const adminSubPath = restPath.slice("/admin".length);
            const targetUrl = new URL(`/admin${adminSubPath}${search}`, request.url);
            if (!targetUrl.searchParams.has("store")) {
              targetUrl.searchParams.set("store", slugTenant.slug);
            }
            const requestHeaders = new Headers(request.headers);
            requestHeaders.set("x-tenant-slug", slugTenant.slug);
            return NextResponse.rewrite(targetUrl, {
              request: {
                headers: requestHeaders,
              },
            });
          }
          const normalizedRest = restPath.startsWith("/product/")
            ? `/products/${restPath.slice("/product/".length)}`
            : restPath;
          const rewriteUrl = new URL(`/store/${slugTenant.slug}${normalizedRest}${search}`, request.url);
          return NextResponse.rewrite(rewriteUrl);
        }
      }
    }

    // Platform root host: Super Admin, Demo & direct /store/[tenantId] routes
    return NextResponse.next();
  }

  // Prevent accessing platform-wide /superadmin from tenant custom domains
  if (pathname.startsWith("/superadmin") || pathname.startsWith("/api/superadmin")) {
    return NextResponse.json(
      { error: "Super Admin is only accessible from the primary platform host." },
      { status: 403 }
    );
  }

  const tenant = await getTenantByHostEdge(rawHost);
  if (!tenant) {
    // Allow dynamic in-memory demo tenant resolution in Node API/SSR when Supabase isn't configured
    const hasLiveDb =
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("your-project-id");
    if (!hasLiveDb) {
      return NextResponse.next();
    }
    return new NextResponse("Store not found for this custom domain.", { status: 404 });
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-tenant-id", tenant.id);
  requestHeaders.set("x-tenant-slug", tenant.slug);
  requestHeaders.set("x-custom-domain", "1");
  requestHeaders.set("x-resolved-host", host);

  // Keep /admin, /api, /sitemap.xml, and /robots.txt at clean URLs with injected tenant context
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt"
  ) {
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // Support /store/<slug>/admin/... and redirect /store/admin on custom domains
  const customStoreAdminMatch = pathname.match(/^\/store\/([^/]+)\/admin(\/.*)?$/);
  if (customStoreAdminMatch) {
    const requestedSlug = decodeURIComponent(customStoreAdminMatch[1]).toLowerCase();
    if (
      requestedSlug !== tenant.slug.toLowerCase() &&
      requestedSlug !== tenant.id.toLowerCase()
    ) {
      return new NextResponse("Forbidden: Domain belongs to a different store.", { status: 403 });
    }
    const adminSubPath = customStoreAdminMatch[2] || "";
    const targetUrl = new URL(`/admin${adminSubPath}${search}`, request.url);
    return NextResponse.redirect(targetUrl);
  }

  // Redirect /store/<slug>/... on a custom domain cleanly back to root URLs (/account, /shop, /)
  if (pathname.startsWith("/store/")) {
    const rawSegment = pathname.slice("/store/".length).split("/")[0] || "";
    const requestedSlug = rawSegment.toLowerCase();
    const restAfterSlug = pathname.slice("/store/".length + rawSegment.length);
    if (
      requestedSlug === "admin" &&
      tenant.slug.toLowerCase() !== "admin" &&
      tenant.id.toLowerCase() !== "admin"
    ) {
      return NextResponse.redirect(new URL(`/admin${restAfterSlug}${search}`, request.url));
    }
    if (
      requestedSlug &&
      requestedSlug !== tenant.slug.toLowerCase() &&
      requestedSlug !== tenant.id.toLowerCase()
    ) {
      return new NextResponse("Forbidden: Domain belongs to a different store.", { status: 403 });
    }
    return NextResponse.redirect(new URL(`${restAfterSlug || "/"}${search}`, request.url));
  }

  // Map singular /product/[slug] -> /products/[slug] alongside standard storefront routes
  const normalizedStorePath = pathname.startsWith("/product/")
    ? `/products/${pathname.slice("/product/".length)}`
    : pathname === "/"
      ? ""
      : pathname;

  const targetPath = `/store/${tenant.slug}${normalizedStorePath}`;
  const rewriteUrl = new URL(`${targetPath}${search}`, request.url);
  return NextResponse.rewrite(rewriteUrl, {
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)",
  ],
};
