import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Globe,
  Layers,
  Lock,
  ShieldCheck,
  Store,
} from "lucide-react";

export default function PlatformLandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
              SC
            </div>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              StoreCloud Multi-Tenant SaaS
            </span>
          </div>
          <nav className="flex items-center gap-2 text-xs font-medium sm:gap-3 sm:text-sm">
            <Link
              href="/store/demo"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-700 transition hover:bg-slate-100"
            >
              Demo Store
            </Link>
            <Link
              href="/admin"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-700 transition hover:bg-slate-100"
            >
              Store Admin
            </Link>
            <Link
              href="/superadmin"
              className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-white transition hover:bg-slate-800"
            >
              Super Admin
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Single Supabase RLS + Automated Vercel Custom Domains
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Launch &amp; Operate Multi-Brand E-Commerce Stores at Scale
          </h1>
          <p className="mt-4 text-base text-slate-600">
            Centralized Super Admin onboarding, automated Vercel custom domain SSL provisioning,
            strict tenant data isolation, subscription expiry locking, and SEO-friendly server-side
            pagination.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/superadmin"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
            >
              Open Super Admin Panel
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/store/demo/shop"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-100"
            >
              Explore Demo Storefront
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-100"
            >
              Tenant Admin Portal
            </Link>
          </div>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Building2,
              title: "Super Admin Control (/superadmin)",
              desc: "Onboard new brand accounts, set Starter/Growth/Pro plans, monitor MRR, renew expiry dates, or suspend stores.",
            },
            {
              icon: Globe,
              title: "Vercel Custom Domain API",
              desc: "Register and verify tenant custom domains automatically via Vercel REST API with live DNS & SSL status.",
            },
            {
              icon: Lock,
              title: "Strict Tenant Isolation & Auto-Lock",
              desc: "Every table isolated by tenant_id + RLS. Expired or suspended tenants automatically lock checkout and /admin writes.",
            },
            {
              icon: Layers,
              title: "SEO Server-Side Pagination",
              desc: "URL-driven pagination (?page=1&limit=12) using Supabase exact counts, canonical URLs, and rel=prev/next metadata.",
            },
            {
              icon: Store,
              title: "Edge Host Middleware",
              desc: "Edge-cached custom domain and subdomain resolution rewrites traffic cleanly while keeping the brand domain in the URL.",
            },
            {
              icon: ShieldCheck,
              title: "Full Storefront + Admin Suite",
              desc: "No-code page builder, paginated product & order tables (10/25/50), COD/Card checkout, and real-time ROI analytics.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h2 className="mt-3 text-sm font-semibold text-slate-900">{item.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
