"use client";

import { useState } from "react";
import { BarChart2, Megaphone, Percent, Radio } from "lucide-react";

const TABS = [
  { id: "campaigns", label: "Campaigns", icon: Megaphone },
  { id: "channels", label: "Ad Channels", icon: BarChart2 },
  { id: "promos", label: "Promo Codes", icon: Percent },
  { id: "pixels", label: "Pixels & Tracking", icon: Radio },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function AdminMarketingClient({ currency }: { currency: string }) {
  const [activeTab, setActiveTab] = useState<TabId>("campaigns");

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Marketing</h1>
        <p className="text-xs text-slate-500">
          Manage ad campaigns, channels, promo codes, and tracking pixels in one place.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "campaigns" && (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">Active Campaigns</h2>
          <p className="mt-1 text-xs text-slate-500">
            Track your Meta, TikTok, and Google Ads campaigns ({currency}).
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-medium text-slate-500">Meta Summer Glow</p>
              <p className="mt-1 text-base font-bold text-slate-900">Active • ROAS 3.4x</p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-medium text-slate-500">TikTok Serum Launch</p>
              <p className="mt-1 text-base font-bold text-slate-900">Active • ROAS 4.1x</p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-medium text-slate-500">Google Brand Search</p>
              <p className="mt-1 text-base font-bold text-slate-900">Paused • ROAS 2.8x</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === "channels" && (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">Ad Channels</h2>
          <p className="mt-1 text-xs text-slate-500">
            Connect and monitor your acquisition channels.
          </p>
          <div className="mt-4 space-y-2 text-xs">
            {["Meta Ads (Facebook & Instagram)", "TikTok Ads Manager", "Google Ads"].map((ch) => (
              <div
                key={ch}
                className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2.5"
              >
                <span className="font-medium text-slate-800">{ch}</span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Connected
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "promos" && (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">Promo Codes</h2>
          <p className="mt-1 text-xs text-slate-500">
            Configure storefront discount codes in Settings → Promo Codes.
          </p>
        </div>
      )}

      {activeTab === "pixels" && (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">Pixels & Tracking</h2>
          <p className="mt-1 text-xs text-slate-500">
            Add your Meta Pixel ID, TikTok Pixel ID, or Google Analytics GA4 Measurement ID.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Meta Pixel ID"
              className="h-8 rounded-md border border-slate-200 px-2.5 text-xs"
            />
            <input
              type="text"
              placeholder="TikTok Pixel ID"
              className="h-8 rounded-md border border-slate-200 px-2.5 text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
}
