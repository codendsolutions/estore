"use client";

import { useState } from "react";
import { Award, CheckCircle2, Plus, Save, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import type { RewardsConfig, RewardsPolicyItem, RewardsTierRule } from "@/types/store";

export function AdminRewardsClient({
  initialConfig,
  currency,
  locked,
}: {
  initialConfig: RewardsConfig;
  currency: string;
  locked: boolean;
}) {
  const [config, setConfig] = useState<RewardsConfig>(initialConfig);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSave() {
    if (locked) return;
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/rewards", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save rewards settings.");
      } else {
        setConfig(data.config);
        setStatusMsg("Rewards & member streak configuration saved.");
      }
    } catch {
      setErrorMsg("Network error while saving rewards settings.");
    } finally {
      setSaving(false);
    }
  }

  function updatePolicy(index: number, patch: Partial<RewardsPolicyItem>) {
    setConfig((prev) => ({
      ...prev,
      policies: prev.policies.map((p, i) => (i === index ? { ...p, ...patch } : p)),
    }));
  }

  function addPolicy() {
    setConfig((prev) => ({
      ...prev,
      policies: [
        ...prev.policies,
        {
          id: `pol-${Date.now()}`,
          title: "New Reward Policy",
          description: "Describe how customers earn or redeem this reward.",
          is_active: true,
        },
      ],
    }));
  }

  function removePolicy(index: number) {
    setConfig((prev) => ({
      ...prev,
      policies: prev.policies.filter((_, i) => i !== index),
    }));
  }

  function updateTier(index: number, patch: Partial<RewardsTierRule>) {
    setConfig((prev) => ({
      ...prev,
      tiers: prev.tiers.map((t, i) => (i === index ? { ...t, ...patch } : t)),
    }));
  }

  return (
    <div className="space-y-5">
      {/* Program Status & Core Earning Rules */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Rewards Program Status</h2>
              <p className="text-xs text-slate-500">
                Only active policies and points rules are visible and credited to customers.
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={config.is_active}
              onChange={(e) => setConfig((p) => ({ ...p, is_active: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            <span>{config.is_active ? "Rewards Active" : "Rewards Disabled"}</span>
          </label>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Points Earned per {currency} 100
            </label>
            <input
              type="number"
              min={0}
              value={config.points_per_100}
              onChange={(e) =>
                setConfig((p) => ({ ...p, points_per_100: Math.max(0, Number(e.target.value) || 0) }))
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Welcome Bonus Points
            </label>
            <input
              type="number"
              min={0}
              value={config.welcome_bonus}
              onChange={(e) =>
                setConfig((p) => ({ ...p, welcome_bonus: Math.max(0, Number(e.target.value) || 0) }))
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Point Value ({currency} per 1 pt)
            </label>
            <input
              type="number"
              min={0.1}
              step={0.5}
              value={config.point_value}
              onChange={(e) =>
                setConfig((p) => ({ ...p, point_value: Math.max(0.1, Number(e.target.value) || 1) }))
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Member Streak Tiers (Silver, Gold, Platinum) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2.5">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Member Streak Tiers (By Orders)</h2>
            <p className="text-xs text-slate-500">
              Customers automatically unlock Silver, Gold, and Platinum tiers as their order count grows.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {config.tiers.map((tier, idx) => {
            const badgeStyle =
              tier.tier === "Platinum"
                ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                : tier.tier === "Gold"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-slate-100 text-slate-700 border-slate-200";
            return (
              <div key={tier.tier} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${badgeStyle}`}>
                    <Award className="h-3.5 w-3.5" />
                    {tier.tier}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    {tier.min_orders}+ orders
                  </span>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Required Orders Count
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={tier.min_orders}
                    onChange={(e) =>
                      updateTier(idx, { min_orders: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Points Multiplier (e.g. 1.5x)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={0.25}
                    value={tier.points_multiplier}
                    onChange={(e) =>
                      updateTier(idx, {
                        points_multiplier: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Tier Perk Description
                  </label>
                  <input
                    type="text"
                    value={tier.perk}
                    onChange={(e) => updateTier(idx, { perk: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reward Policies */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Active Reward Policies</h2>
              <p className="text-xs text-slate-500">
                Toggle which reward rules are active and displayed to customers.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={addPolicy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Policy
          </button>
        </div>

        <div className="space-y-3">
          {config.policies.map((pol, idx) => (
            <div
              key={pol.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 sm:flex-row sm:items-center"
            >
              <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={pol.is_active}
                  onChange={(e) => updatePolicy(idx, { is_active: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>{pol.is_active ? "Active" : "Off"}</span>
              </label>

              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={pol.title}
                  onChange={(e) => updatePolicy(idx, { title: e.target.value })}
                  placeholder="Policy title"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  value={pol.description}
                  onChange={(e) => updatePolicy(idx, { description: e.target.value })}
                  placeholder="Policy description"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="button"
                onClick={() => removePolicy(idx)}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50"
                title="Remove policy"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Save Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {statusMsg && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
              {statusMsg}
            </span>
          )}
          {errorMsg && <span className="text-xs font-semibold text-rose-600">{errorMsg}</span>}
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving || locked}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Rewards Policy"}
        </button>
      </div>
    </div>
  );
}
