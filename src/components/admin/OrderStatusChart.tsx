import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ResponsiveContainer } from 'recharts';
import { OrderStatus } from '../../types';

// Validated ordinal ramp (one hue, h=68 C=0.15, monotone L; passes
// --ordinal --mode dark against surface #1c1917 — see dataviz skill).
// Order progress reads light -> dark as it advances toward fulfillment.
const STAGE_COLORS: Record<string, string> = {
  'Order Received': '#fca942',
  'Stock Reserved': '#e49324',
  'Processing & Packing': '#cd7d00',
  Dispatched: '#b66800',
  'Out for Delivery': '#9f5300',
  Delivered: '#893e00',
  // Fixed status token (critical) — a terminal state, not part of the ordinal
  // progression, so it never borrows an adjacent ramp step.
  Cancelled: '#d03b3b',
};

const STAGE_ORDER: OrderStatus[] = [
  'Order Received',
  'Stock Reserved',
  'Processing & Packing',
  'Dispatched',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const { status, count } = payload[0].payload;
  return (
    <div className="bg-stone-950 border border-stone-700 rounded-xl px-3 py-2 shadow-xl text-xs">
      <p className="text-stone-400 mb-0.5">{status}</p>
      <p className="text-white font-bold">{count} order{count === 1 ? '' : 's'}</p>
    </div>
  );
}

export default function OrderStatusChart({ counts }: { counts: Record<string, number> }) {
  const data = STAGE_ORDER.map((status) => ({ status, count: counts[status] || 0 }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#292524" strokeWidth={1} />
        <XAxis
          dataKey="status"
          tick={{ fill: '#78716c', fontSize: 10 }}
          axisLine={{ stroke: '#292524' }}
          tickLine={false}
          interval={0}
          tickFormatter={(v: string) => (v === 'Processing & Packing' ? 'Processing' : v === 'Out for Delivery' ? 'Out for Del.' : v)}
        />
        <YAxis tick={{ fill: '#78716c', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} width={28} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: '#ffffff', fillOpacity: 0.04 }} />
        <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={32}>
          {data.map((d) => (
            <Cell key={d.status} fill={STAGE_COLORS[d.status]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
