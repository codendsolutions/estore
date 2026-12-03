"use client";

import { useState } from "react";
import { X, Plus } from "lucide-react";
import type { SubscriptionPlan, Tenant, VercelDomainStatusResponse } from "@/types/store";

interface CreateBrandModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (tenant: Tenant, domainStatus: VercelDomainStatusResponse | null) => void;
}

const PLAN_FEES: Record<SubscriptionPlan, number> = {
  Starter: 29,
  Growth: 79,
  Pro: 199,
};

export function CreateBrandModal({ open, onClose, onCreated }: CreateBrandModalProps) {
  const defaultExpiry = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("password123");
  const [plan, setPlan] = useState<SubscriptionPlan>("Growth");
  const [monthlyFee, setMonthlyFee] = useState<string>("79");
  const [expiresAt, setExpiresAt] = useState(defaultExpiry);
  const [subdomain, setSubdomain] = useState("");
  const [customDomain, setCustomDomain] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  function handlePlanChange(nextPlan: SubscriptionPlan) {
    setPlan(nextPlan);
    setMonthlyFee(String(PLAN_FEES[nextPlan]));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/superadmin/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slug || undefined,
          ownerEmail,
          ownerPassword,
          subscriptionPlan: plan,
          monthlyFee: Number(monthlyFee) || 0,
          expiresAt: new Date(`${expiresAt}T23:59:59Z`).toISOString(),
          subdomain: subdomain || undefined,
          customDomain: customDomain || undefined,
          currency,
        }),
      });
      const json = (await res.json()) as {
        tenant?: Tenant;
        domainStatus?: VercelDomainStatusResponse | null;
        error?: string;
      };
      if (!res.ok || !json.tenant) {
        setError(json.error || "Failed to onboard brand.");
        return;
      }

      onCreated(json.tenant, json.domainStatus ?? null);
      setName("");
      setSlug("");
      setOwnerEmail("");
      setSubdomain("");
      setCustomDomain("");
      onClose();
    } catch {
      setError("Network error while creating tenant.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Onboard New Brand Tenant</h2>
            <p className="text-xs text-slate-500">
              Creates tenant store, Supabase owner credentials, subscription, and optional custom domain.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Store Name *</label>
              <input
                type="text"
                inputMode="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Lumina Skincare"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Store Slug (optional)</label>
              <input
                type="text"
                inputMode="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="lumina-skincare"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Owner Email *</label>
              <input
                type="email"
                inputMode="email"
                required
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="founder@luminaskincare.com"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Owner Password *</label>
              <input
                type="password"
                inputMode="text"
                required
                minLength={6}
                value={ownerPassword}
                onChange={(e) => setOwnerPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">Plan</label>
              <select
                value={plan}
                onChange={(e) => handlePlanChange(e.target.value as SubscriptionPlan)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-slate-900"
              >
                <option value="Starter">Starter</option>
                <option value="Growth">Growth</option>
                <option value="Pro">Pro</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Monthly Fee ($)</label>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                required
                value={monthlyFee}
                onChange={(e) => setMonthlyFee(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-slate-900"
              >
                <option value="USD">USD</option>
                <option value="PKR">PKR</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="AED">AED</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Expiry Date *</label>
              <input
                type="date"
                required
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Subdomain (e.g. brand.platform.com)
              </label>
              <input
                value={subdomain}
                onChange={(e) => setSubdomain(e.target.value)}
                placeholder="lumina.platform.com"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Custom Domain (Vercel API)
              </label>
              <input
                type="text"
                inputMode="url"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                placeholder="www.abc.com or abc.com"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
              <p className="mt-1 text-[10px] text-slate-500">
                Registers both root (<code>abc.com</code>) &amp; <code>www.abc.com</code> on Vercel.
              </p>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              {loading ? "Provisioning..." : "Create Brand Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
