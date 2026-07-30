import { useState, useMemo } from 'react';
import { Order, Product, Category, InventorySyncLog } from '../../types';
import { TrendingUp, TrendingDown } from 'lucide-react';
import RevenueChart from './RevenueChart';
import OrderStatusChart from './OrderStatusChart';

interface DashboardTabProps {
  orders: Order[];
  products: Product[];
  categories: Category[];
  logs: InventorySyncLog[];
}

type RangeKey = 'today' | '7d' | '30d' | '90d' | 'all';

const RANGES: { key: RangeKey; label: string; days: number | null }[] = [
  { key: 'today', label: 'Today', days: 1 },
  { key: '7d', label: 'Last 7 Days', days: 7 },
  { key: '30d', label: 'Last 30 Days', days: 30 },
  { key: '90d', label: 'Last 90 Days', days: 90 },
  { key: 'all', label: 'All Time', days: null },
];

function startOfRange(days: number | null): Date {
  if (days === null) return new Date(0);
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (days - 1));
  return d;
}

export default function DashboardTab({ orders, products, categories, logs }: DashboardTabProps) {
  const [range, setRange] = useState<RangeKey>('30d');
  const activeRange = RANGES.find((r) => r.key === range)!;

  const { filteredOrders, prevPeriodOrders } = useMemo(() => {
    const rangeStart = startOfRange(activeRange.days);
    const filtered = orders.filter((o) => new Date(o.createdAt) >= rangeStart);

    let prev: Order[] = [];
    if (activeRange.days !== null) {
      const prevStart = new Date(rangeStart);
      prevStart.setDate(prevStart.getDate() - activeRange.days);
      prev = orders.filter((o) => new Date(o.createdAt) >= prevStart && new Date(o.createdAt) < rangeStart);
    }
    return { filteredOrders: filtered, prevPeriodOrders: prev };
  }, [orders, activeRange]);

  const revenue = filteredOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const prevRevenue = prevPeriodOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const revenueDelta = prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : null;
  const avgOrderValue = filteredOrders.length > 0 ? revenue / filteredOrders.length : 0;

  const pendingOrders = orders.filter((o) => o.orderStatus !== 'Delivered' && o.orderStatus !== 'Cancelled');
  const lowStockCount = products.filter((p) => p.stockQuantity <= p.lowStockThreshold).length;

  // Revenue-over-time series.
  // ponytail: daily buckets for every preset except "today" (hourly); switch to
  // weekly/monthly buckets if "All Time" ever needs to span a multi-year dataset.
  const revenueSeries = useMemo(() => {
    if (range === 'today') {
      const buckets = Array.from({ length: 24 }, (_, h) => ({ label: `${h}:00`, revenue: 0 }));
      filteredOrders.forEach((o) => {
        buckets[new Date(o.createdAt).getHours()].revenue += o.totalAmount;
      });
      return buckets;
    }

    const start = activeRange.days !== null
      ? startOfRange(activeRange.days)
      : filteredOrders.length > 0
        ? new Date(Math.min(...filteredOrders.map((o) => new Date(o.createdAt).getTime())))
        : new Date();
    start.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days: { key: string; label: string; revenue: number }[] = [];
    const cursor = new Date(start);
    while (cursor <= today) {
      days.push({
        key: cursor.toISOString().slice(0, 10),
        label: cursor.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        revenue: 0,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    const byKey = new Map(days.map((d) => [d.key, d]));
    filteredOrders.forEach((o) => {
      const bucket = byKey.get(new Date(o.createdAt).toISOString().slice(0, 10));
      if (bucket) bucket.revenue += o.totalAmount;
    });
    return days;
  }, [filteredOrders, range, activeRange]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredOrders.forEach((o) => {
      counts[o.orderStatus] = (counts[o.orderStatus] || 0) + 1;
    });
    return counts;
  }, [filteredOrders]);

  const recentOrders = orders.slice(0, 5);
  const recentActivity = logs.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Catalog/operations stats — always current-state, not date-scoped */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-stone-900/80 border border-stone-800 p-5 rounded-2xl space-y-1">
          <p className="text-xs font-semibold text-stone-400">Total Products</p>
          <p className="text-2xl font-serif font-bold text-white">{products.length} Items</p>
          <p className="text-[11px] text-stone-500">{categories.length} Categories</p>
        </div>
        <div className="bg-stone-900/80 border border-stone-800 p-5 rounded-2xl space-y-1">
          <p className="text-xs font-semibold text-stone-400">Pending Orders</p>
          <p className="text-2xl font-serif font-bold text-amber-400">{pendingOrders.length} Pending</p>
          <p className="text-[11px] text-stone-500">Total Orders Placed: {orders.length}</p>
        </div>
        <div className="bg-stone-900/80 border border-stone-800 p-5 rounded-2xl space-y-1">
          <p className="text-xs font-semibold text-stone-400">Low Stock Warnings</p>
          <p className={`text-2xl font-serif font-bold ${lowStockCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>{lowStockCount} Items</p>
          <p className="text-[11px] text-stone-500">At or below threshold</p>
        </div>
      </div>

      {/* Revenue & Orders — date-filtered section; the filter scopes everything below it */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">Revenue &amp; Orders</h3>
          <div className="flex items-center gap-1 bg-stone-900 border border-stone-800 rounded-xl p-1 overflow-x-auto">
            {RANGES.map((r) => (
              <button
                key={r.key}
                onClick={() => setRange(r.key)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all ${
                  range === r.key ? 'bg-amber-500 text-stone-950' : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-stone-900/80 border border-stone-800 p-5 rounded-2xl space-y-1">
            <p className="text-xs font-semibold text-stone-400">Revenue</p>
            <p className="text-2xl font-serif font-bold text-emerald-400">Rs. {revenue.toLocaleString()}</p>
            {revenueDelta !== null ? (
              <p className={`text-[11px] font-semibold flex items-center gap-1 ${revenueDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {revenueDelta >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                <span>{Math.abs(revenueDelta).toFixed(1)}% vs previous period</span>
              </p>
            ) : (
              <p className="text-[11px] text-stone-500">{activeRange.label}</p>
            )}
          </div>
          <div className="bg-stone-900/80 border border-stone-800 p-5 rounded-2xl space-y-1">
            <p className="text-xs font-semibold text-stone-400">Orders Placed</p>
            <p className="text-2xl font-serif font-bold text-white">{filteredOrders.length}</p>
            <p className="text-[11px] text-stone-500">{activeRange.label}</p>
          </div>
          <div className="bg-stone-900/80 border border-stone-800 p-5 rounded-2xl space-y-1">
            <p className="text-xs font-semibold text-stone-400">Avg. Order Value</p>
            <p className="text-2xl font-serif font-bold text-white">Rs. {Math.round(avgOrderValue).toLocaleString()}</p>
            <p className="text-[11px] text-stone-500">{activeRange.label}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-stone-900/90 border border-stone-800 rounded-2xl p-5">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Revenue Trend</h4>
            <RevenueChart data={revenueSeries.map(({ label, revenue }) => ({ label, revenue }))} />
          </div>
          <div className="bg-stone-900/90 border border-stone-800 rounded-2xl p-5">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Orders by Status</h4>
            <OrderStatusChart counts={statusCounts} />
          </div>
        </div>
      </div>

      {/* Latest activity — always the most recent N, independent of the date filter above */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-stone-900/90 border border-stone-800 rounded-2xl p-5 space-y-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">Recent Orders</h3>
          <div className="space-y-2">
            {recentOrders.map((o) => (
              <div key={o.id} className="flex items-center justify-between text-xs bg-stone-950 border border-stone-800 rounded-xl px-3 py-2.5">
                <div>
                  <p className="font-mono text-amber-400 font-bold">{o.orderNumber}</p>
                  <p className="text-stone-400">{o.customerName}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-white">Rs. {o.totalAmount.toLocaleString()}</p>
                  <p className="text-[10px] text-stone-500">{o.orderStatus}</p>
                </div>
              </div>
            ))}
            {recentOrders.length === 0 && <p className="text-stone-500 text-xs">No orders yet.</p>}
          </div>
        </div>

        <div className="bg-stone-900/90 border border-stone-800 rounded-2xl p-5 space-y-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">Recent Activity</h3>
          <div className="space-y-2">
            {recentActivity.map((log) => (
              <div key={log.id} className="bg-stone-950 p-3 rounded-xl border border-stone-800 text-xs space-y-0.5">
                <div className="flex justify-between items-center text-[10px] text-stone-500">
                  <span className="font-mono text-amber-400 font-bold">{log.source}</span>
                  <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
                <p className="text-stone-300">{log.description}</p>
              </div>
            ))}
            {recentActivity.length === 0 && <p className="text-stone-500 text-xs">No activity yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
