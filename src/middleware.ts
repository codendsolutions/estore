import { NextResponse, type NextRequest } from "next/server";
import {
  extractSubdomainSlug,
  getTenantByHostEdge,
  isPlatformRootHost,
  normalizeHost,
} from "@/lib/supabase/edge-tenant";

const PUBLIC_FILE_REGEX = /\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2|css|js|map|txt|xml)$/i;

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/fonts") ||
    PUBLIC_FILE_REGEX.test(pathname)
  ) {
    return NextResponse.next();
  }

  const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const host = normalizeHost(rawHost);
  const subSlug = extractSubdomainSlug(host);
  const isCustomOrSubdomain = !isPlatformRootHost(host) || subSlug !== null;

  if (!isCustomOrSubdomain) {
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
    return NextResponse.next();
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-tenant-id", tenant.id);
  requestHeaders.set("x-tenant-slug", tenant.slug);
  requestHeaders.set("x-custom-domain", "1");

  // Keep /admin and /api paths at their clean URLs while injecting resolved tenant context
  if (pathname.startsWith("/admin") || pathname.startsWith("/api")) {
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // Already prefixed with /store/[tenantId]
  if (pathname.startsWith("/store/")) {
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // Rewrite storefront request cleanly while preserving custom domain in browser URL bar
  const targetPath = `/store/${tenant.slug}${pathname === "/" ? "" : pathname}`;
  const rewriteUrl = new URL(`${targetPath}${search}`, request.url);
  return NextResponse.rewrite(rewriteUrl, {
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
