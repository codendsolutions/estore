"use client";

import { useState } from "react";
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
  const [tenantIdentifier, setTenantIdentifier] = useState(initialTenant?.slug || "demo");
  const [email, setEmail] = useState(
    initialTenant?.slug === "demo"
      ? "demo@codendecommerce.local"
      : initialTenant?.support_email || "demo@codendecommerce.local"
  );
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const primaryColor = theme?.theme_color || initialTenant?.theme_color || "#1d4332";
  const accentColor = theme?.accent_color || initialTenant?.accent_color || "#c5a869";
  const pageBg = theme?.background_color || "#f6f2ea";
  const brandName = initialTenant?.name || "CodEnd E-Commerce";
  const tagline =
    initialTenant?.tagline || "Clinical Skincare, Velvet Cosmetics & Modern Grooming";
  const logoUrl = theme?.logo_url || initialTenant?.logo_url;
  const backHref = isCustomDomain ? "/" : `/store/${initialTenant?.slug || "demo"}`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantIdentifier, email, password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Sign in failed.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center px-4 py-12"
      style={{ backgroundColor: pageBg }}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-sm border bg-white shadow-lg"
        style={{ borderColor: accentColor }}
      >
        <div
          className="px-6 py-6 text-center text-[#faf7f2]"
          style={{ backgroundColor: primaryColor }}
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-white p-2 shadow-xs">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={brandName}
                className="h-full w-full object-contain"
              />
            ) : (
              <svg viewBox="0 0 40 22" className="h-5 w-9" aria-hidden="true">
                <path d="M20 19C16 11 9 6 2 7c3 7 10 12 18 12Z" fill={primaryColor} />
                <path d="M20 19C24 11 31 6 38 7c-3 7-10 12-18 12Z" fill={accentColor} />
              </svg>
            )}
          </div>
          <h1 className="font-editorial mt-3 text-2xl font-normal tracking-wide">
            {brandName}
          </h1>
          <p className="mt-1 text-[11px] tracking-[0.12em] uppercase opacity-80">
            Store Admin Sign In
          </p>
          <p className="mt-1 text-xs opacity-75">{tagline}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6 sm:p-7">
          {!isCustomDomain && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                Store Identifier
              </label>
              <input
                value={tenantIdentifier}
                onChange={(e) => setTenantIdentifier(e.target.value)}
                placeholder="demo"
                className="mt-1 w-full rounded-sm border border-[#e6decb] bg-[#faf7f2] px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-sm border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-sm border border-[#e6decb] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-700"
            />
          </div>

          {error && (
            <div className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{ backgroundColor: primaryColor }}
            className="flex w-full items-center justify-center gap-2 rounded-sm px-4 py-3 text-[11px] font-semibold tracking-[0.15em] uppercase text-white transition hover:opacity-90 disabled:opacity-60"
          >
            <Lock className="h-3.5 w-3.5" />
            {loading ? "Signing In..." : `Sign In to ${brandName}`}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <div className="rounded-sm border border-[#e6decb] bg-[#faf7f2] p-3 text-[11px] text-slate-600">
            <p className="font-semibold text-slate-800">Demo Store Access</p>
            <p className="mt-0.5">
              Slug: <code>demo</code> · Email: <code>demo@codendecommerce.local</code> · Pass:{" "}
              <code>password123</code>
            </p>
          </div>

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
  );
}
