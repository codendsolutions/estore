"use client";

import { useEffect, useState } from "react";

interface CachedEntry<T> {
  data: T;
  updatedAt: string;
  cachedAt: number;
}

export function useBrowserCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  options?: { tenantId?: string; ttlMs?: number; initialData?: T }
) {
  const ttlMs = options?.ttlMs ?? 300_000;
  const [data, setData] = useState<T | undefined>(options?.initialData);
  const [loading, setLoading] = useState<boolean>(!options?.initialData);

  useEffect(() => {
    let active = true;
    const storageKey = `estore_cache:${key}`;
    let cached: CachedEntry<T> | null = null;

    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        cached = JSON.parse(raw) as CachedEntry<T>;
        if (cached?.data !== undefined) {
          setData(cached.data);
          setLoading(false);
        }
      }
    } catch {
      // Ignore storage parse errors
    }

    async function revalidateIfNeeded() {
      try {
        const isFresh = cached && Date.now() - cached.cachedAt < ttlMs;
        if (options?.tenantId && cached) {
          const verRes = await fetch(
            `/api/store/version?tenant=${encodeURIComponent(options.tenantId)}`
          );
          if (verRes.ok) {
            const ver = (await verRes.json()) as { updated_at?: string };
            if (ver.updated_at && ver.updated_at <= cached.updatedAt && isFresh) {
              return;
            }
          }
        } else if (isFresh) {
          return;
        }

        const fresh = await fetcher();
        if (!active) return;
        setData(fresh);
        setLoading(false);
        try {
          localStorage.setItem(
            storageKey,
            JSON.stringify({
              data: fresh,
              updatedAt: new Date().toISOString(),
              cachedAt: Date.now(),
            } satisfies CachedEntry<T>)
          );
        } catch {
          // Ignore quota errors
        }
      } catch {
        if (active) setLoading(false);
      }
    }

    void revalidateIfNeeded();
    return () => {
      active = false;
    };
  }, [key, ttlMs, options?.tenantId, fetcher]);

  return { data, loading };
}
