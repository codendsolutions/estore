import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// Single validated hue (OKLCH h=68 C=0.15, mid-lightness step) — one series,
// no legend needed per dataviz rules (the card title already names the metric).
const REVENUE_COLOR = '#e49324';

function formatCompact(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1000).toFixed(1)}K`;
  return `${v}`;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-stone-950 border border-stone-700 rounded-xl px-3 py-2 shadow-xl text-xs">
      <p className="text-stone-400 mb-0.5">{label}</p>
      <p className="text-white font-bold">Rs. {payload[0].value.toLocaleString()}</p>
    </div>
  );
}

export default function RevenueChart({ data }: { data: { label: string; revenue: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#292524" strokeWidth={1} />
        <XAxis dataKey="label" tick={{ fill: '#78716c', fontSize: 11 }} axisLine={{ stroke: '#292524' }} tickLine={false} />
        <YAxis tick={{ fill: '#78716c', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={formatCompact} width={40} />
        <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#57534e', strokeWidth: 1 }} />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke={REVENUE_COLOR}
          strokeWidth={2}
          fill={REVENUE_COLOR}
          fillOpacity={0.1}
          dot={{ r: 3, fill: REVENUE_COLOR, strokeWidth: 0 }}
          activeDot={{ r: 5, fill: REVENUE_COLOR, stroke: '#1c1917', strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
