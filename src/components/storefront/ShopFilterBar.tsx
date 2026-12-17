"use client";

import { useRouter } from "next/navigation";

export function ShopFilterBar({
  shopPath,
  q,
  category,
  sort,
  featured,
  limit,
}: {
  shopPath: string;
  q: string;
  category: string;
  sort: string;
  featured: boolean;
  limit: number;
}) {
  const router = useRouter();

  function pushSort(nextSort: string) {
    const params = new URLSearchParams();
    params.set("page", "1");
    params.set("limit", String(limit));
    if (category && category !== "all") params.set("category", category);
    if (featured) params.set("featured", "1");
    if (q.trim()) params.set("q", q.trim());
    if (nextSort && nextSort !== "newest") params.set("sort", nextSort);
    router.push(`${shopPath}?${params.toString()}`);
  }

  return (
    <div className="flex shrink-0 items-center justify-end">
      <select
        value={sort}
        onChange={(e) => pushSort(e.target.value)}
        aria-label="Sort products"
        className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] outline-none focus:border-slate-900 sm:w-auto sm:px-3 sm:text-xs"
      >
        <option value="newest">Newest</option>
        <option value="price_asc">Price: Low to High</option>
        <option value="price_desc">Price: High to Low</option>
        <option value="title_asc">Name: A–Z</option>
      </select>
    </div>
  );
}
