"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, Megaphone, Plus, TrendingUp } from "lucide-react";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import type { AdSpend, RoiSummary } from "@/types/store";

export function AdminAnalyticsClient({
  initialSummary,
  initialExpenses,
  currency,
  locked,
}: {
  initialSummary: RoiSummary;
  initialExpenses: AdSpend[];
  currency: string;
  locked: boolean;
}) {
  const router = useRouter();
  const [expenses, setExpenses] = useState<AdSpend[]>(initialExpenses);
  const [channel, setChannel] = useState("Meta Ads");
  const [campaignName, setCampaignName] = useState("");
  const [amount, setAmount] = useState("1500");
  const [spendDate, setSpendDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    if (locked) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/marketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spend_date: spendDate,
          channel,
          campaign_name: campaignName,
          amount: Number(amount) || 0,
        }),
      });
      const json = (await res.json()) as { expense?: AdSpend; error?: string };
      if (!res.ok || !json.expense) {
        setError(json.error || "Failed to log expense.");
        return;
      }
      setExpenses((prev) => [json.expense!, ...prev]);
      setCampaignName("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const daily = initialSummary.dailySeries ?? [];
  const maxDailyValue = Math.max(
    1,
    ...daily.flatMap((d) => [d.revenue, Math.max(0, d.netProfit), d.adSpend])
  );

  const channelMap = expenses.reduce<Record<string, { spend: number; count: number }>>(
    (acc, exp) => {
      const key = exp.channel || "Other";
      if (!acc[key]) acc[key] = { spend: 0, count: 0 };
      acc[key].spend += exp.amount;
      acc[key].count += 1;
      return acc;
    },
    {}
  );
  const channelBreakdown = Object.entries(channelMap).sort((a, b) => b[1].spend - a[1].spend);
  const totalLoggedSpend = Math.max(
    1,
    channelBreakdown.reduce((sum, [, val]) => sum + val.spend, 0)
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Revenue</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {formatCurrency(initialSummary.totalRevenue, currency)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Across {initialSummary.orderCount} paid / active orders
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Net Profit (Rev - COGS)</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {formatCurrency(initialSummary.netProfit, currency)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            COGS: {formatCurrency(initialSummary.totalCogs, currency)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Marketing Spend</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {formatCurrency(initialSummary.totalAdSpend, currency)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {expenses.length} logged campaign entries
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Net Return on Investment</p>
          <p
            className={`mt-1.5 text-2xl font-bold ${
              initialSummary.roiPercent >= 0 ? "text-emerald-700" : "text-red-600"
            }`}
          >
            {initialSummary.roiPercent.toFixed(1)}%
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Profitability after COGS &amp; Ad Spend
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-slate-700" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">Daily Revenue vs. Profit &amp; Spend</h2>
                <p className="text-[11px] text-slate-500">
                  Visualizing recent daily performance trend
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-slate-900" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                Net Profit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
                Ad Spend
              </span>
            </div>
          </div>

          {daily.length === 0 ? (
            <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
              No daily revenue or marketing activity recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto pb-2">
              <div className="flex h-52 min-w-[420px] items-end gap-3 border-b border-slate-200 px-2 pt-4">
                {daily.slice(-14).map((point) => {
                  const revH = Math.max(4, Math.round((point.revenue / maxDailyValue) * 150));
                  const profitH = Math.max(
                    4,
                    Math.round((Math.max(0, point.netProfit) / maxDailyValue) * 150)
                  );
                  const spendH = Math.max(4, Math.round((point.adSpend / maxDailyValue) * 150));
                  return (
                    <div
                      key={point.date}
                      title={`${point.date} | Rev: ${formatCurrency(point.revenue, currency)} | Profit: ${formatCurrency(point.netProfit, currency)} | Spend: ${formatCurrency(point.adSpend, currency)}`}
                      className="group flex flex-1 flex-col items-center gap-2"
                    >
                      <div className="flex items-end gap-1">
                        <div
                          style={{ height: `${revH}px` }}
                          className="w-2.5 rounded-t-xs bg-slate-900 transition-opacity group-hover:opacity-80"
                        />
                        <div
                          style={{ height: `${profitH}px` }}
                          className="w-2.5 rounded-t-xs bg-emerald-600 transition-opacity group-hover:opacity-80"
                        />
                        <div
                          style={{ height: `${spendH}px` }}
                          className="w-2.5 rounded-t-xs bg-amber-500 transition-opacity group-hover:opacity-80"
                        />
                      </div>
                      <span className="text-[10px] font-medium text-slate-500">
                        {formatShortDate(point.date)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Channel Spend Mix</h2>
              <p className="text-[11px] text-slate-500">Ad spend distribution by platform</p>
            </div>
          </div>

          {channelBreakdown.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              Log an expense below to track channel breakdown.
            </p>
          ) : (
            <div className="space-y-3.5">
              {channelBreakdown.map(([ch, stats]) => {
                const pct = Math.round((stats.spend / totalLoggedSpend) * 100);
                return (
                  <div key={ch} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{ch}</span>
                      <span className="text-slate-600">
                        {formatCurrency(stats.spend, currency)}{" "}
                        <span className="text-[11px] text-slate-400">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-slate-900"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <form
        onSubmit={handleAddExpense}
        className="rounded-xl border border-slate-200 bg-white p-4"
      >
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-800">
          <Megaphone className="h-4 w-4 text-slate-700" />
          <span>Log Marketing / Ad Spend</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-5 sm:items-end">
          <div>
            <label className="block text-xs font-medium text-slate-700">Date</label>
            <input
              type="date"
              value={spendDate}
              disabled={locked}
              onChange={(e) => setSpendDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Channel</label>
            <select
              value={channel}
              disabled={locked}
              onChange={(e) => setChannel(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
            >
              <option>Meta Ads</option>
              <option>TikTok Ads</option>
              <option>Google Search</option>
              <option>Influencer</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Campaign *</label>
            <input
              type="text"
              inputMode="text"
              required
              value={campaignName}
              disabled={locked}
              onChange={(e) => setCampaignName(e.target.value)}
              placeholder="Spring Serum Launch"
              className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Spend ({currency})</label>
            <input
              type="number"
              inputMode="decimal"
              required
              value={amount}
              disabled={locked}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
            />
          </div>
          <button
            type="submit"
            disabled={locked || saving}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:bg-slate-300"
          >
            <Plus className="h-3.5 w-3.5" />
            {saving ? "Logging..." : "Log Spend"}
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
            <tr>
              <th className="px-4 py-2.5">Date</th>
              <th className="px-4 py-2.5">Channel</th>
              <th className="px-4 py-2.5">Campaign</th>
              <th className="px-4 py-2.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {expenses.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  No marketing expenses logged yet.
                </td>
              </tr>
            ) : (
              expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 text-slate-600">{formatShortDate(exp.spend_date)}</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-800">
                      {exp.channel}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-medium text-slate-800">{exp.campaign_name}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                    {formatCurrency(exp.amount, currency)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
