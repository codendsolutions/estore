import { useState, useEffect } from 'react';
import { Order, OrderStatus } from '../types';
import { Search, PackageCheck, Truck, CheckCircle2, Clock, AlertCircle, Copy, Check, ArrowLeft, Mail, MapPin } from 'lucide-react';
import { useToast } from '../context/ToastContext';

interface OrderTrackerProps {
  initialOrderNumber?: string;
  onBackToStore?: () => void;
}

export default function OrderTracker({ initialOrderNumber, onBackToStore }: OrderTrackerProps) {
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState(initialOrderNumber || '');
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Auto-search if initialOrderNumber is passed
  useEffect(() => {
    if (initialOrderNumber) {
      handleSearch(initialOrderNumber);
    }
  }, [initialOrderNumber]);

  const handleSearch = async (queryToUse?: string) => {
    const query = (queryToUse || searchQuery).trim();
    if (!query) {
      const errMsg = 'Please enter your Order # (e.g. INV-2026-8942).';
      setError(errMsg);
      showToast({
        type: 'error',
        title: 'Missing Order Number',
        message: errMsg,
      });
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(query)}`);
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'No matching order found');
      }

      const data: Order[] = await res.json();
      setOrders(data);
      setLoading(false);
      showToast({
        type: 'success',
        title: 'Order Found 📦',
        message: `Found ${data.length} order(s) matching "${query}".`,
      });
    } catch (err: any) {
      setOrders(null);
      setLoading(false);
      const errMsg = err.message || 'Order not found. Please enter your Order # (e.g. INV-2026-8942).';
      setError(errMsg);
      showToast({
        type: 'error',
        title: 'Order Not Found',
        message: errMsg,
      });
    }
  };


  const statusSteps: OrderStatus[] = [
    'Order Received',
    'Stock Reserved',
    'Processing & Packing',
    'Dispatched',
    'Out for Delivery',
    'Delivered',
  ];

  const getStepIndex = (status: OrderStatus) => {
    if (status === 'Cancelled') return -1;
    return statusSteps.indexOf(status);
  };

  return (
    <div className="space-y-10 pb-16 min-h-[75vh]">
      {/* Order Tracking Header Hero */}
      <section className="bg-[#211261] interlock-bg text-white py-12 md:py-16 text-center relative overflow-hidden border-b border-[#150B3F]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 relative z-10">
          <h1 className="font-display font-light text-[#F8F6F2] text-3xl sm:text-5xl tracking-tight">
            Track Your <span className="font-semibold text-white">Order</span>
          </h1>
          <p className="text-[#F8F6F2]/75 text-xs sm:text-base max-w-xl mx-auto leading-relaxed">
            Enter your Order Number to trace live courier shipping status and warehouse dispatch.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {onBackToStore && (
          <div>
            <button
              onClick={onBackToStore}
              className="inline-flex items-center space-x-1.5 text-xs font-label font-bold uppercase tracking-wider text-[#5B9915] hover:text-[#211261] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Storefront</span>
            </button>
          </div>
        )}

        {/* Search Input Box */}
        <div className="bg-white p-6 rounded-3xl border border-[#E8DFD8] swatch-shadow">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter Order # (e.g. INV-2026-8942)"
                className="w-full bg-[#F8F6F2] border border-[#E8DFD8] rounded-2xl py-3 pl-11 pr-4 text-sm font-mono text-[#211261] placeholder-stone-400 focus:outline-none focus:border-[#78C21E] focus:ring-1 focus:ring-[#78C21E]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] px-8 py-3 rounded-2xl text-xs font-label font-bold tracking-wider uppercase transition-all shadow-md shrink-0 flex items-center justify-center space-x-2 cursor-pointer"
            >
              {loading ? <span>Searching...</span> : <span>Find</span>}
            </button>
          </form>
        </div>

        {/* Error State */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl flex items-start space-x-3 text-rose-800 text-xs">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Order Tracking Notice</p>
              <p className="mt-0.5 text-stone-600">{error}</p>
            </div>
          </div>
        )}

        {/* Orders Results */}
        {orders && orders.length > 0 && (
          <div className="space-y-8">
            {orders.map((order) => {
              const currentStepIndex = getStepIndex(order.orderStatus);

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-3xl border border-[#E8DFD8] swatch-shadow overflow-hidden space-y-6"
                >
                  {/* Order Top Banner */}
                  <div className="bg-[#211261] interlock-bg text-white p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xl font-bold text-[#78C21E]">
                          #{order.orderNumber}
                        </span>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(order.orderNumber);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          }}
                          className="p-1 text-stone-300 hover:text-white cursor-pointer"
                          title="Copy Order Number"
                        >
                          {copied ? <Check className="w-3.5 h-3.5 text-[#78C21E]" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <p className="text-xs text-[#F8F6F2]/75 mt-1 font-sans">
                        Placed on {new Date(order.createdAt).toLocaleString()} | Customer: {order.customerName}
                      </p>
                    </div>

                    <div className="bg-[#78C21E] text-[#150B3F] font-label font-extrabold text-xs px-4 py-1.5 rounded-full uppercase tracking-wider shadow-xs">
                      Status: {order.orderStatus}
                    </div>
                  </div>

                  {/* Courier / Shipping Alert Box if shipped */}
                  {order.trackingCode && (
                    <div className="mx-6 bg-[#EAF6D8] border border-[#78C21E]/30 p-4 rounded-2xl flex items-center justify-between text-xs text-[#211261]">
                      <div className="flex items-center space-x-3">
                        <Truck className="w-5 h-5 text-[#5B9915]" />
                        <div>
                          <p className="font-bold">Shipment Dispatched via {order.courierName || 'Courier Express'}</p>
                          <p className="text-stone-600 text-[11px]">Courier Waybill / Tracking Code: <span className="font-mono font-bold text-[#5B9915]">{order.trackingCode}</span></p>
                        </div>
                      </div>
                      <span className="bg-[#5B9915] text-white text-[10px] font-label font-bold px-2.5 py-1 rounded-full uppercase">
                        In Transit
                      </span>
                    </div>
                  )}

                  {/* Step-by-Step Status Timeline */}
                  <div className="px-6 space-y-3">
                    <h3 className="text-xs font-label font-bold uppercase tracking-wider text-[#5B9915]">
                      Live Shipping Status Timeline
                    </h3>

                    <div className="relative py-4">
                      {/* Connecting Line */}
                      <div className="hidden md:block absolute top-1/2 left-0 right-0 h-1 bg-[#E8DFD8] -translate-y-1/2 z-0" />

                      <div className="grid grid-cols-1 md:grid-cols-6 gap-4 relative z-10">
                        {statusSteps.map((step, idx) => {
                          const isPassed = idx <= currentStepIndex;
                          const isCurrent = idx === currentStepIndex;

                          return (
                            <div
                              key={step}
                              className={`p-3 rounded-2xl border flex flex-col items-center text-center transition-all ${
                                isCurrent
                                  ? 'bg-[#EAF6D8] border-[#78C21E] shadow-md ring-2 ring-[#78C21E]/30'
                                  : isPassed
                                  ? 'bg-[#EAF6D8]/60 border-[#78C21E]/40 text-[#211261]'
                                  : 'bg-stone-50 border-stone-200 text-stone-400'
                              }`}
                            >
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs mb-2 ${
                                  isPassed
                                    ? 'bg-[#78C21E] text-[#150B3F]'
                                    : 'bg-stone-200 text-stone-500'
                                }`}
                              >
                                {isPassed ? <CheckCircle2 className="w-5 h-5 text-[#150B3F]" /> : idx + 1}
                              </div>
                              <span className={`text-[11px] font-label font-bold ${isPassed ? 'text-[#211261]' : 'text-stone-400'}`}>
                                {step}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Status History Log Details */}
                  <div className="px-6 space-y-2">
                    <h4 className="text-xs font-label font-bold uppercase text-[#211261]">Status Update Logs:</h4>
                    <div className="bg-[#F8F6F2] rounded-2xl border border-[#E8DFD8] p-4 space-y-2.5 text-xs max-h-48 overflow-y-auto">
                      {order.statusHistory.map((sh, index) => (
                        <div key={index} className="flex items-start space-x-3 pb-2 border-b border-[#E8DFD8] last:border-0 last:pb-0">
                          <Clock className="w-4 h-4 text-[#5B9915] shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <div className="flex justify-between items-center text-[11px]">
                              <span className="font-bold text-[#211261]">{sh.status}</span>
                              <span className="text-stone-400 font-mono">{new Date(sh.timestamp).toLocaleString()}</span>
                            </div>
                            {sh.note && <p className="text-stone-600 text-[11px] mt-0.5">{sh.note}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Customer Info & Purchased Items Breakdown */}
                  <div className="p-6 bg-[#F8F6F2] border-t border-[#E8DFD8] grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                    {/* Customer & Address */}
                    <div className="space-y-2">
                      <h4 className="font-display font-semibold text-[#211261] flex items-center gap-1.5 text-sm">
                        <MapPin className="w-4 h-4 text-[#5B9915]" />
                        <span>Delivery Destination</span>
                      </h4>
                      <p className="text-stone-800 font-semibold">{order.customerName}</p>
                      <p className="text-stone-600">{order.shippingAddress}, {order.city}</p>
                      <p className="text-stone-500 flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-[#5B9915]" />
                        <span>{order.customerEmail} | {order.customerPhone}</span>
                      </p>
                    </div>

                    {/* Order Items */}
                    <div className="space-y-2">
                      <h4 className="font-display font-semibold text-[#211261] text-sm">Purchased Items ({order.items.length})</h4>
                      <div className="space-y-2">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex items-center space-x-3 bg-white p-2.5 rounded-xl border border-[#E8DFD8]">
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-10 h-10 rounded-lg object-cover border border-[#E8DFD8]"
                              referrerPolicy="no-referrer"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-[#211261] truncate">{item.title}</p>
                              <p className="text-[10px] text-stone-400 font-mono">SKU: {item.sku}</p>
                            </div>
                            <div className="text-right font-bold text-[#211261]">
                              {item.quantity}x Rs. {item.price}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="pt-2 text-right font-display font-bold text-[#211261] text-base">
                        Total Amount: Rs. {order.totalAmount.toLocaleString()} ({order.paymentMethod.toUpperCase()})
                      </div>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
