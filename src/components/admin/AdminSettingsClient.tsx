"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Globe, Save } from "lucide-react";
import type { Tenant, TenantThemeSettings } from "@/types/store";

export function AdminSettingsClient({
  tenant,
  theme,
  locked,
}: {
  tenant: Tenant;
  theme: TenantThemeSettings | null;
  locked: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(tenant.name);
  const [tagline, setTagline] = useState(tenant.tagline);
  const [currency, setCurrency] = useState(tenant.currency);
  const [themeColor, setThemeColor] = useState(theme?.theme_color || tenant.theme_color);
  const [accentColor, setAccentColor] = useState(theme?.accent_color || tenant.accent_color);
  const [announcementBar, setAnnouncementBar] = useState(theme?.announcement_bar || "");
  const [supportEmail, setSupportEmail] = useState(tenant.support_email);
  const [supportPhone, setSupportPhone] = useState(tenant.support_phone);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (locked) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          tagline,
          currency,
          theme_color: themeColor,
          accent_color: accentColor,
          announcement_bar: announcementBar,
          support_email: supportEmail,
          support_phone: supportPhone,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Failed to update settings.");
        return;
      }
      setMessage("Store & theme settings updated.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Brand Store Name</label>
            <input
              value={name}
              disabled={locked}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Currency</label>
            <select
              value={currency}
              disabled={locked}
              onChange={(e) => setCurrency(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            >
              <option value="PKR">PKR</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="AED">AED</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Store Tagline</label>
          <input
            value={tagline}
            disabled={locked}
            onChange={(e) => setTagline(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Announcement Bar Text
          </label>
          <input
            value={announcementBar}
            disabled={locked}
            onChange={(e) => setAnnouncementBar(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Theme Color</label>
            <input
              type="color"
              value={themeColor}
              disabled={locked}
              onChange={(e) => setThemeColor(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 p-1"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Accent Color</label>
            <input
              type="color"
              value={accentColor}
              disabled={locked}
              onChange={(e) => setAccentColor(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 p-1"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Support Email</label>
            <input
              value={supportEmail}
              disabled={locked}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Support Phone</label>
            <input
              value={supportPhone}
              disabled={locked}
              onChange={(e) => setSupportPhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={locked || saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:bg-slate-300"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>

      <div className="h-fit space-y-3 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-blue-600" />
          <h2 className="text-sm font-bold text-slate-900">Domain &amp; Plan Status</h2>
        </div>
        <div className="space-y-2 text-xs text-slate-600">
          <p>
            Subdomain: <code>{tenant.subdomain || `${tenant.slug}.platform.local`}</code>
          </p>
          <p>
            Custom Domain:{" "}
            <code>{tenant.custom_domain || "Managed via Super Admin (/superadmin)"}</code>
          </p>
          <p>
            SSL Verified:{" "}
            <strong className="text-slate-900">
              {tenant.custom_domain_verified ? "Active" : "Pending / Not Configured"}
            </strong>
          </p>
          <p>
            Plan: <strong className="text-slate-900">{tenant.subscription_plan}</strong> (
            ${tenant.monthly_fee}/mo)
          </p>
        </div>
      </div>
    </div>
  );
}
