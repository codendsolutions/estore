import { useState, FormEvent } from 'react';
import { Order, OrderStatus } from '../../types';

interface OrdersTabProps {
  orders: Order[];
  onRefresh: () => void;
}

export default function OrdersTab({ orders, onRefresh }: OrdersTabProps) {
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updateStatus, setUpdateStatus] = useState<OrderStatus>('Processing & Packing');
  const [updateCourier, setUpdateCourier] = useState('TCS Express Courier');
  const [updateTrackingCode, setUpdateTrackingCode] = useState('');
  const [updateNote, setUpdateNote] = useState('');

  const handleOrderStatusUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    const res = await fetch(`/api/orders/${selectedOrder.id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: updateStatus,
        courierName: updateCourier,
        trackingCode: updateTrackingCode,
        note: updateNote,
      }),
    });

    if (res.ok) {
      setSelectedOrder(null);
      onRefresh();
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-bold text-stone-200 uppercase tracking-wider">Web Orders &amp; Tracking</h3>

      <div className="bg-stone-900/90 border border-stone-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-300">
            <thead className="bg-stone-950 text-stone-400 uppercase font-mono text-[10px]">
              <tr>
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Customer &amp; Email</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800">
              {orders.map((ord) => (
                <tr key={ord.id} className="hover:bg-stone-800/50 transition-colors">
                  <td className="py-3 px-4 font-mono text-amber-400 font-bold">{ord.orderNumber}</td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-white">{ord.customerName}</p>
                    <p className="text-[10px] text-stone-400">{ord.customerEmail}</p>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-stone-300 font-semibold">{ord.items.length} Product(s)</span>
                  </td>
                  <td className="py-3 px-4 font-bold text-white">Rs. {ord.totalAmount.toLocaleString()}</td>
                  <td className="py-3 px-4">
                    <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold px-2.5 py-1 rounded-full">
                      {ord.orderStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => {
                        setSelectedOrder(ord);
                        setUpdateStatus(ord.orderStatus);
                        setUpdateCourier(ord.courierName || 'TCS Express Courier');
                        setUpdateTrackingCode(ord.trackingCode || '');
                      }}
                      className="bg-stone-800 hover:bg-stone-700 text-amber-400 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors"
                    >
                      Update Status
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-stone-900 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-stone-800 space-y-4 text-left animate-scale-in">
            <div className="flex justify-between items-center border-b border-stone-800 pb-3">
              <h3 className="text-sm font-bold text-white">Update Status for #{selectedOrder.orderNumber}</h3>
              <button onClick={() => setSelectedOrder(null)} className="text-stone-500 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleOrderStatusUpdate} className="space-y-3 text-xs">
              <div>
                <label className="block text-stone-400 mb-1">Select Order Status</label>
                <select
                  value={updateStatus}
                  onChange={(e: any) => setUpdateStatus(e.target.value)}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-amber-300 font-bold"
                >
                  <option value="Order Received">Order Received</option>
                  <option value="Stock Reserved">Stock Reserved</option>
                  <option value="Processing & Packing">Processing &amp; Packing</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="Out for Delivery">Out for Delivery</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Courier Service Name</label>
                <input
                  value={updateCourier}
                  onChange={(e) => setUpdateCourier(e.target.value)}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-stone-200"
                />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Courier Tracking Code / Waybill</label>
                <input
                  value={updateTrackingCode}
                  onChange={(e) => setUpdateTrackingCode(e.target.value)}
                  placeholder="e.g. TCS-9941208"
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-amber-300 font-mono"
                />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Status Note (Shown to Customer)</label>
                <textarea
                  rows={2}
                  value={updateNote}
                  onChange={(e) => setUpdateNote(e.target.value)}
                  placeholder="e.g., Handed over to courier express rider."
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-stone-300"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setSelectedOrder(null)} className="px-4 py-2 text-stone-400 hover:text-white">Cancel</button>
                <button type="submit" className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-5 py-2 rounded-xl">Save &amp; Notify Customer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
