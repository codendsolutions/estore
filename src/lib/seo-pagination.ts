import type { Metadata } from "next";
import { headers } from "next/headers";

export async function buildPaginatedSeoMetadata(opts: {
  title: string;
  description: string;
  pathname: string;
  page: number;
  limit: number;
  totalPages: number;
  extraParams?: Record<string, string | undefined>;
}): Promise<Metadata> {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") || headerStore.get("host") || "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  const origin = `${proto}://${host}`;

  const makeUrl = (p: number) => {
    const params = new URLSearchParams();
    if (opts.extraParams) {
      for (const [k, v] of Object.entries(opts.extraParams)) {
        if (v && v !== "all") params.set(k, v);
      }
    }
    params.set("page", String(p));
    params.set("limit", String(opts.limit));
    return `${origin}${opts.pathname}?${params.toString()}`;
  };

  const canonicalUrl = makeUrl(opts.page);

  return {
    title: opts.page > 1 ? `${opts.title} (Page ${opts.page})` : opts.title,
    description: opts.description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: opts.page > 1 ? `${opts.title} (Page ${opts.page})` : opts.title,
      description: opts.description,
      url: canonicalUrl,
      type: "website",
    },
    pagination: {
      previous: opts.page > 1 ? makeUrl(opts.page - 1) : null,
      next: opts.page < opts.totalPages ? makeUrl(opts.page + 1) : null,
    },
  };
}
