import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/storefront/ProductDetailClient";
import { getProductBySlug } from "@/lib/data-service";
import { getRequestHostOrigin, getStorefrontRoutingContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenantId: string; slug: string }>;
}): Promise<Metadata> {
  const { tenantId, slug } = await params;
  const [{ tenant, basePath }, { origin }] = await Promise.all([
    getStorefrontRoutingContext(tenantId),
    getRequestHostOrigin(),
  ]);
  if (!tenant) return { title: "Product Not Found" };
  const product = await getProductBySlug(tenant.id, slug);
  if (!product) return { title: "Product Not Found" };
  const title = product.seo_title || `${product.title} | ${tenant.name}`;
  const description = product.seo_description || product.description;
  const canonical = `${origin}${basePath}/products/${product.slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: tenant.name,
      type: "website",
      ...(product.image_url ? { images: [product.image_url] } : {}),
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ tenantId: string; slug: string }>;
}) {
  const { tenantId, slug } = await params;
  const { tenant, basePath } = await getStorefrontRoutingContext(tenantId);
  if (!tenant) notFound();

  const product = await getProductBySlug(tenant.id, slug);
  if (!product) notFound();

  const lock = getTenantLockState(tenant);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-4 text-xs text-slate-500">
        <Link href={basePath || "/"} className="hover:text-slate-900">
          Home
        </Link>{" "}
        /{" "}
        <Link href={`${basePath}/shop`} className="hover:text-slate-900">
          Shop
        </Link>{" "}
        / <span className="text-slate-900">{product.title}</span>
      </div>

      <ProductDetailClient product={product} currency={tenant.currency} locked={lock.locked} />
    </div>
  );
}
