"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Globe,
  Palette,
  Phone,
  Plus,
  Save,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  Upload,
  X,
} from "lucide-react";
import { PhoneNumberInput } from "@/components/ui/PhoneNumberInput";
import {
  resolveThemeSocialLinks,
  SOCIAL_PLATFORM_OPTIONS,
  SocialPlatformIcon,
} from "@/components/storefront/SocialIcon";
import { compressAndUploadImage } from "@/lib/media-upload";
import type {
  CourierShippingRule,
  PromoCodeRule,
  SocialLinkItem,
  SocialPlatform,
  Tenant,
  TenantThemeSettings,
} from "@/types/store";

type SettingsTab = "brand" | "contact" | "shipping" | "promos" | "domain";

const TABS: { key: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
  [
    { key: "brand", label: "Brand & Theme", icon: Palette },
    { key: "contact", label: "Contact & Socials", icon: Phone },
    { key: "shipping", label: "Shipping Couriers", icon: Truck },
    { key: "promos", label: "Promo Codes", icon: Tag },
    { key: "domain", label: "Domain & Plan", icon: Globe },
  ];

export function AdminSettingsClient({
  tenant,
  theme,
  locked,
  initialTab = "brand",
}: {
  tenant: Tenant;
  theme: TenantThemeSettings | null;
  locked: boolean;
  initialTab?: SettingsTab;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);

  function selectTab(nextTab: SettingsTab) {
    setActiveTab(nextTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nextTab === "brand") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", nextTab);
      }
      window.history.replaceState(
        window.history.state,
        "",
        `${url.pathname}${url.search}${url.hash}`
      );
    }
  }

  const [name, setName] = useState(tenant.name);
  const [tagline, setTagline] = useState(tenant.tagline);
  const [currency, setCurrency] = useState(tenant.currency);
  const [themeColor, setThemeColor] = useState(theme?.theme_color || tenant.theme_color || "#1d4332");
  const [accentColor, setAccentColor] = useState(theme?.accent_color || tenant.accent_color || "#c5a869");
  const [backgroundColor, setBackgroundColor] = useState(theme?.background_color || "#f6f2ea");
  const [headerStyle, setHeaderStyle] = useState<"clean" | "centered" | "minimal">(
    theme?.header_style || "centered"
  );
  const [productCardStyle, setProductCardStyle] = useState<
    "classic" | "rounded" | "minimal" | "elevated"
  >(theme?.product_card_style || "classic");
  const [announcementBar, setAnnouncementBar] = useState(theme?.announcement_bar || "");
  const [logoUrl, setLogoUrl] = useState(theme?.logo_url || tenant.logo_url || "");
  const [iconUrl, setIconUrl] = useState(theme?.logo_url || tenant.logo_url || "");
  const [logoShowHeader, setLogoShowHeader] = useState(true);
  const [logoShowSidebar, setLogoShowSidebar] = useState(true);
  const [logoShowLogin, setLogoShowLogin] = useState(true);
  const [footerText, setFooterText] = useState(theme?.footer_text || tenant.name);
  const [supportEmail, setSupportEmail] = useState(tenant.support_email);
  const [supportPhone, setSupportPhone] = useState(tenant.support_phone);
  const [whatsappNumber, setWhatsappNumber] = useState(theme?.whatsapp_number || "");
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(() =>
    resolveThemeSocialLinks(theme)
  );
  const [shippingRules, setShippingRules] = useState<CourierShippingRule[]>(
    theme?.shipping_rules ?? []
  );
  const [promoCodes, setPromoCodes] = useState<PromoCodeRule[]>(theme?.promo_codes ?? []);
  const [saving, setSaving] = useState(false);
  const [migratingMedia, setMigratingMedia] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 3500);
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

  async function handleMigrateBase64() {
    if (locked || migratingMedia) return;
    setMigratingMedia(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/admin/migrate-base64", { method: "POST" });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        migratedCount?: number;
        logoUrl?: string;
      };
      if (!res.ok) {
        setError(json.error || "Failed to migrate Base64 images.");
        return;
      }
      if (json.logoUrl) {
        setLogoUrl(json.logoUrl);
        setIconUrl(json.logoUrl);
      }
      setMessage(
        json.message ||
          `Migrated ${json.migratedCount ?? 0} Base64 image(s) to fast CDN storage.`
      );
      router.refresh();
    } catch {
      setError("Failed to migrate Base64 images.");
    } finally {
      setMigratingMedia(false);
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
          product_card_style: productCardStyle,
          announcement_bar: announcementBar,
          logo_url: logoUrl || null,
          footer_text: footerText,
          support_email: supportEmail,
          support_phone: supportPhone,
          whatsapp_number: whatsappNumber.trim() || null,
          social_links: socialLinks
            .filter((s) => s.url.trim())
            .map((s) => ({ ...s, url: s.url.trim() })),
          shipping_rules: shippingRules,
          promo_codes: promoCodes,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Failed to update settings.");
        return;
      }
      setMessage("Store & theme settings saved successfully.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <form
        onSubmit={handleSave}
        className="overflow-hidden rounded-lg border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-2"
      >
        <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => selectTab(tab.key)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? "bg-blue-600 text-white shadow-2xs"
                      : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-5 p-5">
          {activeTab === "brand" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  <span>Quick Storefront Theme Presets</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => applyPreset("botanical")}
                    className="h-7 cursor-pointer rounded-md border border-[#c5a869] bg-[#1d4332] px-2.5 text-[11px] font-medium text-white hover:opacity-90"
                  >
                    Botanical Editorial (Forest &amp; Gold)
                  </button>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => applyPreset("minimal")}
                    className="h-7 cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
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
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Currency</label>
                  <select
                    value={currency}
                    disabled={locked}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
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
                  className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                  <label className="block text-xs font-semibold text-slate-800">
                    Icon (Browser Tab & Shortcut Install)
                  </label>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    {iconUrl ? (
                      <div className="relative h-12 w-12 overflow-hidden rounded-lg border border-slate-200 bg-white p-1">
                        <img src={iconUrl} alt="Browser icon" className="h-full w-full object-contain" />
                        <button
                          type="button"
                          onClick={() => setIconUrl("")}
                          title="Remove icon"
                          className="absolute -right-1 -top-1 rounded-full bg-rose-600 p-0.5 text-white hover:bg-rose-700"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white text-[10px] text-slate-400">
                        No icon
                      </div>
                    )}
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <Upload className="h-3.5 w-3.5 text-blue-600" />
                      <span>Upload Icon</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        const url = await compressAndUploadImage(file, "branding").catch(() => "");
                        if (url) {
                          setIconUrl(url);
                          if (!logoUrl) setLogoUrl(url);
                        }
                      }}
                      />
                    </label>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                  <label className="block text-xs font-semibold text-slate-800">
                    Logo (Header, Sidebar & Login Page)
                  </label>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    {logoUrl ? (
                      <div className="relative h-12 w-12 overflow-hidden rounded-lg border border-slate-200 bg-white p-1">
                        <img src={logoUrl} alt="Brand logo" className="h-full w-full object-contain" />
                        <button
                          type="button"
                          onClick={() => setLogoUrl("")}
                          title="Remove logo"
                          className="absolute -right-1 -top-1 rounded-full bg-rose-600 p-0.5 text-white hover:bg-rose-700"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white text-[10px] text-slate-400">
                        No logo
                      </div>
                    )}
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <Upload className="h-3.5 w-3.5 text-blue-600" />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        try {
                          const url = await compressAndUploadImage(file, "branding", "logo");
                          if (url) setLogoUrl(url);
                        } catch (err) {
                          setError(err instanceof Error ? err.message : "Invalid logo size.");
                        }
                      }}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={locked || migratingMedia}
                      onClick={handleMigrateBase64}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium disabled:opacity-50 ${
                        logoUrl.startsWith("data:image/")
                          ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                      <span>
                        {migratingMedia
                          ? "Migrating..."
                          : logoUrl.startsWith("data:image/")
                            ? "Optimize Base64 Logo to Storage"
                            : "Migrate Base64 Images to Storage"}
                      </span>
                    </button>
                  </div>
                  {logoUrl.startsWith("data:image/") && (
                    <p className="mt-2 text-[11px] font-medium text-amber-700">
                      Inline Base64 logo detected (~{Math.round(logoUrl.length / 1024)} KB). Click
                      &ldquo;Optimize Base64 Logo to Storage&rdquo; to cut page payload size.
                    </p>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] text-slate-700">
                    <label className="inline-flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={logoShowHeader}
                        onChange={(e) => setLogoShowHeader(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                      />
                      <span>Website Header</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={logoShowSidebar}
                        onChange={(e) => setLogoShowSidebar(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                      />
                      <span>Admin & User Sidebar</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={logoShowLogin}
                        onChange={(e) => setLogoShowLogin(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                      />
                      <span>Login Page</span>
                    </label>
                  </div>
                </div>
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
                    placeholder="Free delivery on orders above 3000"
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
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
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                  >
                    <option value="centered">Centered Editorial (Split Nav)</option>
                    <option value="clean">Clean Left-Aligned</option>
                    <option value="minimal">Minimal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Product Card Style</label>
                  <select
                    value={productCardStyle}
                    disabled={locked}
                    onChange={(e) =>
                      setProductCardStyle(
                        e.target.value as "classic" | "rounded" | "minimal" | "elevated"
                      )
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                  >
                    <option value="classic">Classic (Current)</option>
                    <option value="rounded">Rounded Soft</option>
                    <option value="minimal">Minimal Flat</option>
                    <option value="elevated">Elevated Shadow</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-700">Primary Color</label>
                    <code className="text-[10px] text-slate-400">{themeColor}</code>
                  </div>
                  <input
                    type="color"
                    value={themeColor}
                    disabled={locked}
                    onChange={(e) => setThemeColor(e.target.value)}
                    className="mt-1 h-10 w-full cursor-pointer rounded-md border border-slate-200 p-1"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-700">Accent Border</label>
                    <code className="text-[10px] text-slate-400">{accentColor}</code>
                  </div>
                  <input
                    type="color"
                    value={accentColor}
                    disabled={locked}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="mt-1 h-10 w-full cursor-pointer rounded-md border border-slate-200 p-1"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-700">Page Background</label>
                    <code className="text-[10px] text-slate-400">{backgroundColor}</code>
                  </div>
                  <input
                    type="color"
                    value={backgroundColor}
                    disabled={locked}
                    onChange={(e) => setBackgroundColor(e.target.value)}
                    className="mt-1 h-10 w-full cursor-pointer rounded-md border border-slate-200 p-1"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === "contact" && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Support Email</label>
                  <input
                    type="email"
                    inputMode="email"
                    value={supportEmail}
                    disabled={locked}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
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
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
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
                    selectClassName="h-9 shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 disabled:bg-slate-100"
                    inputClassName="h-9 min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 disabled:bg-slate-100"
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
                    selectClassName="h-9 shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 disabled:bg-slate-100"
                    inputClassName="h-9 min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">Social Media Links</p>
                    <p className="text-[11px] text-slate-500">
                      Add your preferred social platforms; icons appear on Contact page &amp; Footer.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() =>
                      setSocialLinks((prev) => [
                        ...prev,
                        {
                          id: `social-${Date.now()}-${prev.length}`,
                          platform: "instagram",
                          url: "",
                        },
                      ])
                    }
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-blue-600 bg-blue-600 px-2.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add More Social
                  </button>
                </div>

                {socialLinks.length === 0 ? (
                  <p className="rounded-md border border-dashed border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
                    No social links added yet. Click &ldquo;+ Add More Social&rdquo; to add Instagram,
                    Facebook, YouTube, TikTok, or any custom platform.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {socialLinks.map((item, idx) => {
                      const opt = SOCIAL_PLATFORM_OPTIONS.find((o) => o.key === item.platform);
                      return (
                        <div
                          key={item.id || idx}
                          className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white p-2 sm:flex-nowrap"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-700">
                            <SocialPlatformIcon platform={item.platform} className="h-4 w-4" />
                          </div>
                          <select
                            value={item.platform}
                            disabled={locked}
                            onChange={(e) =>
                              setSocialLinks((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? { ...row, platform: e.target.value as SocialPlatform }
                                    : row
                                )
                              )
                            }
                            className="h-8 w-40 shrink-0 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none disabled:bg-slate-50"
                          >
                            {SOCIAL_PLATFORM_OPTIONS.map((platformOpt) => (
                              <option key={platformOpt.key} value={platformOpt.key}>
                                {platformOpt.label}
                              </option>
                            ))}
                          </select>
                          <input
                            type="url"
                            inputMode="url"
                            value={item.url}
                            disabled={locked}
                            onChange={(e) =>
                              setSocialLinks((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, url: e.target.value } : row
                                )
                              )
                            }
                            placeholder={opt?.placeholder || "https://..."}
                            className="h-8 min-w-[180px] flex-1 rounded-md border border-slate-200 px-2.5 text-xs focus:border-blue-500 focus:outline-none disabled:bg-slate-50"
                          />
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() =>
                              setSocialLinks((prev) => prev.filter((_, i) => i !== idx))
                            }
                            title="Remove social link"
                            className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === "shipping" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <Truck className="h-4 w-4 text-blue-600" />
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
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-blue-600 bg-blue-600 px-2.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add City Rule
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Use exact city names (e.g. Lahore, Karachi) or <code>*</code> for default nationwide rate.
              </p>
              <div className="space-y-2">
                {shippingRules.length === 0 ? (
                  <p className="rounded-md border border-dashed border-slate-200 bg-slate-50 py-6 text-center text-xs text-slate-500">
                    No shipping rules configured yet.
                  </p>
                ) : (
                  shippingRules.map((rule, idx) => (
                    <div
                      key={rule.id}
                      className="grid gap-2 rounded-md border border-slate-200 bg-slate-50 p-2.5 sm:grid-cols-12 sm:items-center"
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
                        className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs sm:col-span-3"
                      />
                      <input
                        type="text"
                        inputMode="text"
                        value={rule.courier_name}
                        disabled={locked}
                        placeholder="Courier Company"
                        onChange={(e) =>
                          setShippingRules((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, courier_name: e.target.value } : r
                            )
                          )
                        }
                        className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs sm:col-span-3"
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
                        className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs sm:col-span-2"
                      />
                      <input
                        type="text"
                        inputMode="text"
                        value={rule.estimated_days || ""}
                        disabled={locked}
                        placeholder="1-2 Days"
                        onChange={(e) =>
                          setShippingRules((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, estimated_days: e.target.value } : r
                            )
                          )
                        }
                        className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs sm:col-span-3"
                      />
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() =>
                          setShippingRules((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="flex cursor-pointer justify-center rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 sm:col-span-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === "promos" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <Tag className="h-4 w-4 text-blue-600" />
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
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-blue-600 bg-blue-600 px-2.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Promo Code
                </button>
              </div>
              <div className="space-y-2">
                {promoCodes.length === 0 ? (
                  <p className="rounded-md border border-dashed border-slate-200 bg-slate-50 py-6 text-center text-xs text-slate-500">
                    No promo codes created yet.
                  </p>
                ) : (
                  promoCodes.map((promo, idx) => (
                    <div
                      key={promo.id}
                      className="grid gap-2 rounded-md border border-slate-200 bg-slate-50 p-2.5 sm:grid-cols-12 sm:items-center"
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
                        className="h-8 rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs uppercase sm:col-span-3"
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
                        className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs sm:col-span-3"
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
                        className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs sm:col-span-2"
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
                        className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs sm:col-span-3"
                      />
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() =>
                          setPromoCodes((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="flex cursor-pointer justify-center rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 sm:col-span-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === "domain" && (
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Tenant Domain &amp; Subscription Info
                </h3>
                <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-md border border-slate-200 bg-white p-3">
                    <dt className="text-slate-500">Store Slug / Path</dt>
                    <dd className="mt-1 font-mono font-semibold text-slate-900">/{tenant.slug}</dd>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-white p-3">
                    <dt className="text-slate-500">Custom Domain</dt>
                    <dd className="mt-1 font-mono font-semibold text-slate-900">
                      {tenant.custom_domain || "Not assigned (managed by Super Admin)"}
                    </dd>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-white p-3">
                    <dt className="text-slate-500">SSL &amp; DNS Status</dt>
                    <dd className="mt-1 font-semibold text-slate-900">
                      {tenant.custom_domain_verified ? "Verified & Active" : "Pending / Platform URL"}
                    </dd>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-white p-3">
                    <dt className="text-slate-500">Current Plan</dt>
                    <dd className="mt-1 font-semibold text-slate-900 tabular-nums">
                      {tenant.subscription_plan} (${tenant.monthly_fee}/mo)
                    </dd>
                  </div>
                </dl>
              </div>
              <p className="text-xs text-slate-500">
                Custom domains and billing plans are provisioned and renewed directly via the Super Admin
                Control Panel.
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}
          {message && (
            <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{message}</span>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <p className="text-[11px] text-slate-500">
              Changes across all tabs save together to your storefront.
            </p>
            <button
              type="submit"
              disabled={locked || saving}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-emerald-600 bg-emerald-600 px-4 text-xs font-medium text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      </form>

      <div className="space-y-3.5">
        <div className="overflow-hidden rounded-lg border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="border-b border-slate-100 px-4 py-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Live Theme Preview
            </h2>
          </div>
          <div style={{ backgroundColor }} className="p-4">
            {announcementBar && (
              <div
                style={{ backgroundColor: themeColor }}
                className="mb-2 rounded px-2 py-1 text-center text-[10px] font-medium text-white"
              >
                {announcementBar}
              </div>
            )}
            <div
              style={{ borderColor: accentColor }}
              className={`rounded-md border bg-white/95 px-3 py-2.5 shadow-xs ${
                headerStyle === "centered" ? "text-center" : "text-left"
              }`}
            >
              <p style={{ color: themeColor }} className="text-xs font-bold">
                {name || tenant.name}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {tagline || "Your store tagline preview"}
              </p>
              <div
                style={{ backgroundColor: themeColor }}
                className="mt-2 inline-block rounded px-2.5 py-1 text-[10px] font-semibold text-white"
              >
                Shop Collection
              </div>
            </div>
            <p className="mt-2.5 text-center text-[10px] text-slate-500">
              {footerText || name} · {currency}
            </p>
          </div>
        </div>

        <div className="h-fit space-y-3 rounded-lg border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-blue-50 p-1.5 text-blue-600">
              <Globe className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-semibold text-slate-900">Domain &amp; Plan Status</h2>
          </div>
          <div className="space-y-2 text-xs text-slate-600">
            <p>
              Subdomain:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">
                {tenant.subdomain || `${tenant.slug}.platform.local`}
              </code>
            </p>
            <p>
              Custom Domain:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">
                {tenant.custom_domain || "Managed via Super Admin (/superadmin)"}
              </code>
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
    </div>
  );
}
