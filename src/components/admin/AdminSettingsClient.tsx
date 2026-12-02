"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Globe, Palette, Plus, Save, Tag, Trash2, Truck } from "lucide-react";
import { PhoneNumberInput } from "@/components/ui/PhoneNumberInput";
import type {
  CourierShippingRule,
  PromoCodeRule,
  Tenant,
  TenantThemeSettings,
} from "@/types/store";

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
  const [backgroundColor, setBackgroundColor] = useState(theme?.background_color || "#f6f2ea");
  const [headerStyle, setHeaderStyle] = useState<"clean" | "centered" | "minimal">(
    theme?.header_style || "centered"
  );
  const [announcementBar, setAnnouncementBar] = useState(theme?.announcement_bar || "");
  const [footerText, setFooterText] = useState(theme?.footer_text || tenant.name);
  const [supportEmail, setSupportEmail] = useState(tenant.support_email);
  const [supportPhone, setSupportPhone] = useState(tenant.support_phone);
  const [whatsappNumber, setWhatsappNumber] = useState(theme?.whatsapp_number || "");
  const [twitterUrl, setTwitterUrl] = useState(theme?.twitter_url || "");
  const [instagramUrl, setInstagramUrl] = useState(theme?.instagram_url || "");
  const [facebookUrl, setFacebookUrl] = useState(theme?.facebook_url || "");
  const [shippingRules, setShippingRules] = useState<CourierShippingRule[]>(
    theme?.shipping_rules ?? []
  );
  const [promoCodes, setPromoCodes] = useState<PromoCodeRule[]>(theme?.promo_codes ?? []);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  function applyPreset(preset: "botanical" | "minimal") {
    if (preset === "botanical") {
      setThemeColor("#1d4332");
      setAccentColor("#c5a869");
      setBackgroundColor("#f6f2ea");
      setHeaderStyle("centered");
    } else {
      setThemeColor("#0f172a");
      setAccentColor("#2563eb");
      setBackgroundColor("#f8fafc");
      setHeaderStyle("clean");
    }
  }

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
          background_color: backgroundColor,
          header_style: headerStyle,
          announcement_bar: announcementBar,
          footer_text: footerText,
          support_email: supportEmail,
          support_phone: supportPhone,
          whatsapp_number: whatsappNumber.trim() || null,
          twitter_url: twitterUrl.trim() || null,
          instagram_url: instagramUrl.trim() || null,
          facebook_url: facebookUrl.trim() || null,
          shipping_rules: shippingRules,
          promo_codes: promoCodes,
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
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Palette className="h-4 w-4 text-emerald-700" />
            <span>Quick Storefront Theme Presets</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={locked}
              onClick={() => applyPreset("botanical")}
              className="rounded-md border border-[#c5a869] bg-[#1d4332] px-2.5 py-1 text-[11px] font-medium text-white hover:opacity-90"
            >
              Botanical Editorial (Forest &amp; Gold)
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={() => applyPreset("minimal")}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
            >
              Modern Slate
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Brand Store Name</label>
            <input
              type="text"
              inputMode="text"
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
            type="text"
            inputMode="text"
            value={tagline}
            disabled={locked}
            onChange={(e) => setTagline(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Announcement Bar Text
            </label>
            <input
              type="text"
              inputMode="text"
              value={announcementBar}
              disabled={locked}
              onChange={(e) => setAnnouncementBar(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Header Layout</label>
            <select
              value={headerStyle}
              disabled={locked}
              onChange={(e) =>
                setHeaderStyle(e.target.value as "clean" | "centered" | "minimal")
              }
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            >
              <option value="centered">Centered Editorial (Split Nav)</option>
              <option value="clean">Clean Left-Aligned</option>
              <option value="minimal">Minimal</option>
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">Primary Theme Color</label>
            <input
              type="color"
              value={themeColor}
              disabled={locked}
              onChange={(e) => setThemeColor(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 p-1"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Gold / Accent Border
            </label>
            <input
              type="color"
              value={accentColor}
              disabled={locked}
              onChange={(e) => setAccentColor(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 p-1"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Page Background</label>
            <input
              type="color"
              value={backgroundColor}
              disabled={locked}
              onChange={(e) => setBackgroundColor(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 p-1"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Support Email</label>
            <input
              type="email"
              inputMode="email"
              value={supportEmail}
              disabled={locked}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Footer Note</label>
            <input
              type="text"
              inputMode="text"
              value={footerText}
              disabled={locked}
              onChange={(e) => setFooterText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Support Phone</label>
            <PhoneNumberInput
              value={supportPhone}
              disabled={locked}
              onChange={setSupportPhone}
              className="mt-1"
              selectClassName="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-slate-900 disabled:bg-slate-100"
              inputClassName="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              WhatsApp Help Number (Floating Chat Icon)
            </label>
            <PhoneNumberInput
              value={whatsappNumber}
              disabled={locked}
              onChange={setWhatsappNumber}
              className="mt-1"
              selectClassName="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-slate-900 disabled:bg-slate-100"
              inputClassName="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 disabled:bg-slate-100"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">Twitter / X URL</label>
            <input
              type="url"
              inputMode="url"
              value={twitterUrl}
              disabled={locked}
              onChange={(e) => setTwitterUrl(e.target.value)}
              placeholder="https://x.com/yourbrand"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Instagram URL</label>
            <input
              type="url"
              inputMode="url"
              value={instagramUrl}
              disabled={locked}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/yourbrand"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Facebook URL</label>
            <input
              type="url"
              inputMode="url"
              value={facebookUrl}
              disabled={locked}
              onChange={(e) => setFacebookUrl(e.target.value)}
              placeholder="https://facebook.com/yourbrand"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>

        {/* City-Wise Courier Delivery Rules */}
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <Truck className="h-4 w-4 text-emerald-700" />
              <span>City-Wise Courier Delivery Charges</span>
            </div>
            <button
              type="button"
              disabled={locked}
              onClick={() =>
                setShippingRules((prev) => [
                  ...prev,
                  {
                    id: `sr-${Date.now()}`,
                    city: "",
                    courier_name: "TCS Express",
                    fee: 250,
                    estimated_days: "2-3 Days",
                    is_active: true,
                  },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Add City Rule
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Use exact city names (e.g. Lahore, Karachi) or <code>*</code> for default nationwide rate.
          </p>
          <div className="space-y-2">
            {shippingRules.map((rule, idx) => (
              <div
                key={rule.id}
                className="grid gap-2 rounded-lg border border-slate-200 bg-white p-2.5 sm:grid-cols-12 sm:items-center"
              >
                <input
                  type="text"
                  inputMode="text"
                  value={rule.city}
                  disabled={locked}
                  placeholder="City or *"
                  onChange={(e) =>
                    setShippingRules((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, city: e.target.value } : r))
                    )
                  }
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs sm:col-span-3"
                />
                <input
                  type="text"
                  inputMode="text"
                  value={rule.courier_name}
                  disabled={locked}
                  placeholder="Courier Company"
                  onChange={(e) =>
                    setShippingRules((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, courier_name: e.target.value } : r))
                    )
                  }
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs sm:col-span-3"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={rule.fee}
                  disabled={locked}
                  placeholder="Fee"
                  onChange={(e) =>
                    setShippingRules((prev) =>
                      prev.map((r, i) =>
                        i === idx ? { ...r, fee: Number(e.target.value) || 0 } : r
                      )
                    )
                  }
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  inputMode="text"
                  value={rule.estimated_days || ""}
                  disabled={locked}
                  placeholder="1-2 Days"
                  onChange={(e) =>
                    setShippingRules((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, estimated_days: e.target.value } : r))
                    )
                  }
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs sm:col-span-3"
                />
                <button
                  type="button"
                  disabled={locked}
                  onClick={() =>
                    setShippingRules((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="flex justify-center rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 sm:col-span-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Promo & Discount Codes */}
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <Tag className="h-4 w-4 text-emerald-700" />
              <span>Promo &amp; Discount Codes</span>
            </div>
            <button
              type="button"
              disabled={locked}
              onClick={() =>
                setPromoCodes((prev) => [
                  ...prev,
                  {
                    id: `pr-${Date.now()}`,
                    code: "SAVE10",
                    discount_type: "percent",
                    discount_value: 10,
                    min_subtotal: 0,
                    is_active: true,
                  },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Promo Code
            </button>
          </div>
          <div className="space-y-2">
            {promoCodes.map((promo, idx) => (
              <div
                key={promo.id}
                className="grid gap-2 rounded-lg border border-slate-200 bg-white p-2.5 sm:grid-cols-12 sm:items-center"
              >
                <input
                  type="text"
                  inputMode="text"
                  value={promo.code}
                  disabled={locked}
                  placeholder="CODE"
                  onChange={(e) =>
                    setPromoCodes((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, code: e.target.value.toUpperCase() } : p
                      )
                    )
                  }
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs uppercase sm:col-span-3"
                />
                <select
                  value={promo.discount_type}
                  disabled={locked}
                  onChange={(e) =>
                    setPromoCodes((prev) =>
                      prev.map((p, i) =>
                        i === idx
                          ? { ...p, discount_type: e.target.value as "percent" | "fixed" }
                          : p
                      )
                    )
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs sm:col-span-3"
                >
                  <option value="percent">% Percent</option>
                  <option value="fixed">Fixed Amount</option>
                </select>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={promo.discount_value}
                  disabled={locked}
                  placeholder="Value"
                  onChange={(e) =>
                    setPromoCodes((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, discount_value: Number(e.target.value) || 0 } : p
                      )
                    )
                  }
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs sm:col-span-2"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={promo.min_subtotal ?? 0}
                  disabled={locked}
                  placeholder="Min Subtotal"
                  onChange={(e) =>
                    setPromoCodes((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, min_subtotal: Number(e.target.value) || 0 } : p
                      )
                    )
                  }
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs sm:col-span-3"
                />
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => setPromoCodes((prev) => prev.filter((_, i) => i !== idx))}
                  className="flex justify-center rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 sm:col-span-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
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
