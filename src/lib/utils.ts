import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { AdSpend, Order, RoiSummary } from "@/types/store";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "PKR"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const prefixMap: Record<string, string> = {
    PKR: "Rs ",
    USD: "$",
    EUR: "€",
    GBP: "£",
    AED: "AED ",
    SAR: "SAR ",
  };
  const prefix = prefixMap[currency] ?? `${currency} `;
  return `${prefix}${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.round(safe))}`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Computes real-time Revenue, Net Profit (Revenue - COGS), Ad Spend, and ROI %:
 *   ROI % = ((Net Profit - Ad Spend) / Ad Spend) * 100
 * Excludes Cancelled orders from revenue/profit.
 */
export function computeRoiSummary(
  orders: Pick<Order, "status" | "total_amount" | "total_cost" | "created_at">[],
  adSpends: Pick<AdSpend, "spend_date" | "amount">[]
): RoiSummary {
  const activeOrders = orders.filter((o) => o.status !== "Cancelled");
  const totalRevenue = activeOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const totalCogs = activeOrders.reduce((sum, o) => sum + Number(o.total_cost || 0), 0);
  const netProfit = totalRevenue - totalCogs;
  const totalAdSpend = adSpends.reduce((sum, a) => sum + Number(a.amount || 0), 0);
  const roiPercent =
    totalAdSpend > 0 ? ((netProfit - totalAdSpend) / totalAdSpend) * 100 : 0;

  const byDate = new Map<string, { revenue: number; netProfit: number; adSpend: number }>();

  for (const order of activeOrders) {
    const day = (order.created_at || "").slice(0, 10);
    if (!day) continue;
    const prev = byDate.get(day) ?? { revenue: 0, netProfit: 0, adSpend: 0 };
    const rev = Number(order.total_amount || 0);
    const cogs = Number(order.total_cost || 0);
    prev.revenue += rev;
    prev.netProfit += rev - cogs;
    byDate.set(day, prev);
  }

  for (const spend of adSpends) {
    const day = (spend.spend_date || "").slice(0, 10);
    if (!day) continue;
    const prev = byDate.get(day) ?? { revenue: 0, netProfit: 0, adSpend: 0 };
    prev.adSpend += Number(spend.amount || 0);
    byDate.set(day, prev);
  }

  const dailySeries = Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => ({
      date,
      revenue: val.revenue,
      netProfit: val.netProfit,
      adSpend: val.adSpend,
      roiPercent:
        val.adSpend > 0 ? ((val.netProfit - val.adSpend) / val.adSpend) * 100 : 0,
    }));

  return {
    totalRevenue,
    totalCogs,
    netProfit,
    totalAdSpend,
    roiPercent,
    orderCount: activeOrders.length,
    dailySeries,
  };
}
