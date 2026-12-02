"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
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

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Revenue</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {formatCurrency(initialSummary.totalRevenue, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Net Profit (Rev - COGS)</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {formatCurrency(initialSummary.netProfit, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Marketing Spend</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {formatCurrency(initialSummary.totalAdSpend, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Net ROI %</p>
          <p className="mt-1 text-xl font-bold text-emerald-700">
            {initialSummary.roiPercent.toFixed(1)}%
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAddExpense}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-5 sm:items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-700">Date</label>
          <input
            type="date"
            value={spendDate}
            disabled={locked}
            onChange={(e) => setSpendDate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">Channel</label>
          <select
            value={channel}
            disabled={locked}
            onChange={(e) => setChannel(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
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
            className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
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
            className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
          />
        </div>
        <button
          type="submit"
          disabled={locked || saving}
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:bg-slate-300"
        >
          <Plus className="h-3.5 w-3.5" />
          Log Spend
        </button>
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
            {expenses.map((exp) => (
              <tr key={exp.id}>
                <td className="px-4 py-2.5 text-slate-600">{formatShortDate(exp.spend_date)}</td>
                <td className="px-4 py-2.5 font-medium text-slate-900">{exp.channel}</td>
                <td className="px-4 py-2.5 text-slate-700">{exp.campaign_name}</td>
                <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                  {formatCurrency(exp.amount, currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
