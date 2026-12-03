"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock } from "lucide-react";
import type { Tenant, TenantThemeSettings } from "@/types/store";

export function AdminLoginClient({
  initialTenant,
  theme,
  isCustomDomain,
}: {
  initialTenant: Tenant | null;
  theme: TenantThemeSettings | null;
  isCustomDomain: boolean;
}) {
  const router = useRouter();
  const [urlSlugFallback, setUrlSlugFallback] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialTenant?.slug) return;
    const sp = new URLSearchParams(window.location.search);
    const q = sp.get("store") || sp.get("tenant") || sp.get("slug");
    if (q?.trim()) {
      setUrlSlugFallback(q.trim());
      return;
    }
    const pathMatch = window.location.pathname.match(/^\/store\/([^/]+)/);
    if (pathMatch) {
      setUrlSlugFallback(decodeURIComponent(pathMatch[1]));
    }
  }, [initialTenant?.slug]);

  const resolvedSlug = initialTenant?.slug || urlSlugFallback;

  const primaryColor = theme?.theme_color || initialTenant?.theme_color || "#1d4332";
  const accentColor = theme?.accent_color || initialTenant?.accent_color || "#c5a869";
  const pageBg = theme?.background_color || "#f6f2ea";
  const brandName = initialTenant?.name || "Store Admin";
  const logoUrl = theme?.logo_url || initialTenant?.logo_url;
  const backHref = isCustomDomain
    ? "/"
    : resolvedSlug
      ? `/store/${resolvedSlug}`
      : "/";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(resolvedSlug ? { tenantIdentifier: resolvedSlug } : {}),
          email,
          password,
        }),
      });
      const json = (await res.json()) as { redirectTo?: string; error?: string };
      if (!res.ok) {
        setError(json.error || "Sign in failed.");
        return;
      }
      router.push(json.redirectTo || "/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center px-4 py-8 sm:px-6 sm:py-10"
      style={{ backgroundColor: pageBg }}
    >
      <div
        className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-2xl border bg-white shadow-lg md:grid-cols-12"
        style={{ borderColor: accentColor }}
      >
        <div
          className="flex flex-col items-center justify-center px-6 py-8 text-center text-[#faf7f2] sm:px-8 sm:py-12 md:col-span-5"
          style={{ backgroundColor: primaryColor }}
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-white p-2.5 shadow-xs">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={brandName}
                className="h-full w-full object-contain"
              />
            ) : (
              <svg viewBox="0 0 40 22" className="h-6 w-10" aria-hidden="true">
                <path d="M20 19C16 11 9 6 2 7c3 7 10 12 18 12Z" fill={primaryColor} />
                <path d="M20 19C24 11 31 6 38 7c-3 7-10 12-18 12Z" fill={accentColor} />
              </svg>
            )}
          </div>
          <h1 className="font-editorial mt-4 text-2xl font-normal tracking-wide sm:text-3xl">
            {brandName}
          </h1>
          {initialTenant?.tagline && (
            <p className="mt-2 max-w-xs text-xs leading-relaxed opacity-85 sm:text-sm">
              {initialTenant.tagline}
            </p>
          )}
        </div>

        <div className="flex items-center justify-center p-6 sm:p-10 md:col-span-7">
          <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4">
          {resolvedSlug && (
            <div className="rounded-lg border border-[#e6decb] bg-[#faf7f2] px-3 py-2 text-xs text-slate-600">
              Signing in to <span className="font-semibold text-slate-900">{brandName}</span>{" "}
              <span className="font-mono text-[11px] text-slate-500">({resolvedSlug})</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Email Address
            </label>
            <input
              type="email"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="mt-1 w-full rounded-lg border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Password
            </label>
            <input
              type="password"
              inputMode="text"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-lg border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{ backgroundColor: primaryColor }}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90 disabled:opacity-60"
          >
            <Lock className="h-3.5 w-3.5" />
            {loading ? "Signing In..." : `Sign In to ${brandName}`}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <div className="pt-1 text-center">
            <Link
              href={backHref}
              className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500 hover:text-slate-900"
            >
              ← Return to {brandName}
            </Link>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
}
