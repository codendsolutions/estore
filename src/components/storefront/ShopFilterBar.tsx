"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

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
  const debounceRef = useRef<number | null>(null);

  function pushFilters(nextQ: string, nextSort: string) {
    const params = new URLSearchParams();
    params.set("page", "1");
    params.set("limit", String(limit));
    if (category && category !== "all") params.set("category", category);
    if (featured) params.set("featured", "1");
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextSort && nextSort !== "newest") params.set("sort", nextSort);
    router.push(`${shopPath}?${params.toString()}`);
  }

  return (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      <div className="relative min-w-[180px] flex-1 sm:flex-initial">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
        <input
          type="search"
          defaultValue={q}
          placeholder="Search products..."
          onChange={(e) => {
            const val = e.target.value;
            if (debounceRef.current) window.clearTimeout(debounceRef.current);
            debounceRef.current = window.setTimeout(() => pushFilters(val, sort), 350);
          }}
          className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-slate-900"
        />
      </div>
      <select
        value={sort}
        onChange={(e) => pushFilters(q, e.target.value)}
        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
      >
        <option value="newest">Newest</option>
        <option value="price_asc">Price: Low to High</option>
        <option value="price_desc">Price: High to Low</option>
        <option value="title_asc">Name: A–Z</option>
      </select>
    </div>
  );
}
