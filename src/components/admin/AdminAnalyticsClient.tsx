"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, Megaphone, Plus, TrendingUp, Wallet } from "lucide-react";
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
    <div className="space-y-3.5">
      {/* DMS KPI Summary Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Revenue</span>
            <span className="rounded-md bg-blue-50 p-1.5 text-blue-600">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(initialSummary.totalRevenue, currency)}
          </p>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
            <span>{initialSummary.orderCount} active orders</span>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
              Sales
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Net Profit (Rev - COGS)</span>
            <span className="rounded-md bg-emerald-50 p-1.5 text-emerald-600">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(initialSummary.netProfit, currency)}
          </p>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
            <span>COGS {formatCurrency(initialSummary.totalCogs, currency)}</span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
              Gross Margin
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Marketing Spend</span>
            <span className="rounded-md bg-amber-50 p-1.5 text-amber-600">
              <Megaphone className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(initialSummary.totalAdSpend, currency)}
          </p>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
            <span>{expenses.length} campaigns</span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
              Ad Spend
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Net Return on Investment</span>
            <span className="rounded-md bg-violet-50 p-1.5 text-violet-600">
              <BarChart3 className="h-4 w-4" />
            </span>
          </div>
          <p
            className={`mt-1.5 text-xl font-bold tracking-tight tabular-nums ${
              initialSummary.roiPercent >= 0 ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            {initialSummary.roiPercent.toFixed(1)}%
          </p>
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
            <span>After COGS &amp; Ads</span>
            <span
              className={`rounded-full border px-2 py-0.5 font-medium ${
                initialSummary.roiPercent >= 0
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              {initialSummary.roiPercent >= 0 ? "Profitable" : "Loss"}
            </span>
          </div>
        </div>
      </div>

      {/* DMS Balanced Analytics Row */}
      <div className="grid gap-3.5 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-slate-900">
                Daily Revenue vs. Net Profit &amp; Ad Spend
              </h2>
              <p className="text-[11px] text-slate-500">
                Real-time grouped breakdown across daily dates
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
                Net Profit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
                Ad Spend
              </span>
            </div>
          </div>

          {daily.length === 0 ? (
            <div className="flex h-48 items-center justify-center rounded-md border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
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
                          className="w-2.5 rounded-t-xs bg-blue-600 transition-opacity group-hover:opacity-80"
                        />
                        <div
                          style={{ height: `${profitH}px` }}
                          className="w-2.5 rounded-t-xs bg-emerald-500 transition-opacity group-hover:opacity-80"
                        />
                        <div
                          style={{ height: `${spendH}px` }}
                          className="w-2.5 rounded-t-xs bg-amber-500 transition-opacity group-hover:opacity-80"
                        />
                      </div>
                      <span className="text-[10px] font-medium text-slate-500 tabular-nums">
                        {formatShortDate(point.date)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-4">
          <div className="mb-3">
            <h2 className="text-sm font-semibold tracking-tight text-slate-900">
              Channel Spend Mix
            </h2>
            <p className="text-[11px] text-slate-500">Ad spend share by marketing platform</p>
          </div>

          {channelBreakdown.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              Log an expense below to track channel breakdown.
            </p>
          ) : (
            <div className="space-y-3">
              {channelBreakdown.map(([ch, stats]) => {
                const pct = Math.round((stats.spend / totalLoggedSpend) * 100);
                return (
                  <div key={ch} className="space-y-1">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="font-semibold text-slate-800">{ch}</span>
                      <span className="text-slate-600">
                        {formatCurrency(stats.spend, currency)}{" "}
                        <span className="text-[11px] text-slate-400">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-blue-600"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Log Expense Form */}
      <form
        onSubmit={handleAddExpense}
        className="rounded-lg border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-900">
          <Megaphone className="h-4 w-4 text-blue-600" />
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
              className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Channel</label>
            <select
              value={channel}
              disabled={locked}
              onChange={(e) => setChannel(e.target.value)}
              className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
              className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
              className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={locked || saving}
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-md border border-blue-600 bg-blue-600 px-3 text-xs font-medium text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            {saving ? "Logging..." : "Log Spend"}
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Campaigns DataTable */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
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
                  <tr key={exp.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-2.5 text-slate-600 tabular-nums">
                      {formatShortDate(exp.spend_date)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-800">
                        {exp.channel}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{exp.campaign_name}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(exp.amount, currency)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
