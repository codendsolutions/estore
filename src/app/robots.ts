import type { MetadataRoute } from "next";
import { getRequestHostOrigin } from "@/lib/tenant-context";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { origin } = await getRequestHostOrigin();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/", "/superadmin/", "/checkout", "/bag", "/account"],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
