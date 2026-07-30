import { useState, useEffect } from 'react';
import { Order, OrderStatus } from '../types';
import { Search, PackageCheck, Truck, CheckCircle2, Clock, AlertCircle, RefreshCw, Copy, Check, ArrowLeft, Mail, MapPin } from 'lucide-react';

interface OrderTrackerProps {
  initialOrderNumber?: string;
  onBackToStore?: () => void;
}

export default function OrderTracker({ initialOrderNumber, onBackToStore }: OrderTrackerProps) {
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
      setError('Please enter your Software Order Number (e.g. INV-2026-8942) or email.');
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
    } catch (err: any) {
      setOrders(null);
      setLoading(false);
      setError(err.message || 'Order not found. Please verify your Software Order Number.');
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
    <div className="py-10 bg-[#FFFDF9] min-h-[75vh]">
      <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 space-y-8">

        {/* Top Header & Back Link */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#F0E4DC] pb-5">
          <div>
            {onBackToStore && (
              <button
                onClick={onBackToStore}
                className="inline-flex items-center space-x-1.5 text-xs font-semibold text-[#A86454] hover:underline mb-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Storefront</span>
              </button>
            )}
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#2D2421] flex items-center gap-2">
              <PackageCheck className="w-7 h-7 text-amber-600 inline" />
              <span>Real-Time Order Tracking</span>
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 mt-1">
              Enter your Software Order Number (e.g., <span className="font-mono font-bold text-stone-700">INV-2026-8942</span>) to trace live warehouse inventory &amp; shipping status.
            </p>
          </div>

          <button
            onClick={() => handleSearch()}
            disabled={loading}
            className="flex items-center space-x-1.5 bg-[#F5EAE2] hover:bg-[#EBDCD2] text-[#4A3831] px-4 py-2 rounded-full text-xs font-semibold transition-all shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-700 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Status</span>
          </button>
        </div>

        {/* Search Input Box */}
        <div className="bg-white p-6 rounded-3xl border border-[#F0E4DC] shadow-sm space-y-3">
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
                placeholder="Enter Software Order Number (e.g., INV-2026-8942) or Email..."
                className="w-full bg-[#FAF4F0] border border-[#E8DCD5] rounded-2xl py-3 pl-11 pr-4 text-sm font-mono text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#A86454]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-[#2D2421] hover:bg-[#A86454] text-white px-7 py-3 rounded-2xl text-xs font-semibold tracking-wider uppercase transition-all shadow-md shrink-0 flex items-center justify-center space-x-2"
            >
              {loading ? <span>Tracking...</span> : <span>Trace Order</span>}
            </button>
          </form>

          {/* Quick Demo Search Chips */}
          <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
            <span className="text-stone-400 font-medium text-[11px]">Quick Demo Order Numbers:</span>
            <button
              onClick={() => {
                setSearchQuery('INV-2026-8942');
                handleSearch('INV-2026-8942');
              }}
              className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 rounded-full text-[11px] font-mono font-semibold"
            >
              INV-2026-8942 (Dispatched)
            </button>
            <button
              onClick={() => {
                setSearchQuery('INV-2026-8943');
                handleSearch('INV-2026-8943');
              }}
              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-900 rounded-full text-[11px] font-mono font-semibold"
            >
              INV-2026-8943 (Packing)
            </button>
          </div>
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
                  className="bg-white rounded-3xl border border-[#F0E4DC] shadow-lg overflow-hidden space-y-6"
                >
                  {/* Order Top Banner */}
                  <div className="bg-[#2D2421] text-white p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xl font-bold text-amber-300">
                          #{order.orderNumber}
                        </span>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(order.orderNumber);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          }}
                          className="p-1 text-stone-300 hover:text-white"
                          title="Copy Order Number"
                        >
                          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <p className="text-xs text-stone-300 mt-1">
                        Placed on {new Date(order.createdAt).toLocaleString()} | Customer: {order.customerName}
                      </p>
                    </div>

                    <div className="bg-amber-400 text-stone-900 font-bold text-xs px-3.5 py-1.5 rounded-full uppercase tracking-wider shadow-xs">
                      Status: {order.orderStatus}
                    </div>
                  </div>

                  {/* Courier / Shipping Alert Box if shipped */}
                  {order.trackingCode && (
                    <div className="mx-6 bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex items-center justify-between text-xs text-emerald-900">
                      <div className="flex items-center space-x-3">
                        <Truck className="w-5 h-5 text-emerald-700" />
                        <div>
                          <p className="font-bold">Shipment Dispatched via {order.courierName || 'Courier Express'}</p>
                          <p className="text-stone-600 text-[11px]">Courier Waybill / Tracking Code: <span className="font-mono font-bold text-emerald-800">{order.trackingCode}</span></p>
                        </div>
                      </div>
                      <span className="bg-emerald-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">
                        In Transit
                      </span>
                    </div>
                  )}

                  {/* Step-by-Step Status Timeline */}
                  <div className="px-6 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#A86454]">
                      Live Warehouse &amp; Shipping Status Timeline
                    </h3>

                    <div className="relative py-4">
                      {/* Connecting Line */}
                      <div className="hidden md:block absolute top-1/2 left-0 right-0 h-1 bg-stone-200 -translate-y-1/2 z-0" />

                      <div className="grid grid-cols-1 md:grid-cols-6 gap-4 relative z-10">
                        {statusSteps.map((step, idx) => {
                          const isPassed = idx <= currentStepIndex;
                          const isCurrent = idx === currentStepIndex;

                          return (
                            <div
                              key={step}
                              className={`p-3 rounded-2xl border flex flex-col items-center text-center transition-all ${
                                isCurrent
                                  ? 'bg-amber-50 border-amber-400 shadow-md ring-2 ring-amber-300/50'
                                  : isPassed
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                  : 'bg-stone-50 border-stone-200 text-stone-400'
                              }`}
                            >
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs mb-2 ${
                                  isPassed
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-stone-200 text-stone-500'
                                }`}
                              >
                                {isPassed ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                              </div>
                              <span className={`text-[11px] font-bold ${isPassed ? 'text-stone-900' : 'text-stone-400'}`}>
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
                    <h4 className="text-xs font-semibold text-stone-800">Status Update Logs:</h4>
                    <div className="bg-stone-50 rounded-2xl border border-stone-200 p-4 space-y-2.5 text-xs max-h-48 overflow-y-auto">
                      {order.statusHistory.map((sh, index) => (
                        <div key={index} className="flex items-start space-x-3 pb-2 border-b border-stone-200 last:border-0 last:pb-0">
                          <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <div className="flex justify-between items-center text-[11px]">
                              <span className="font-bold text-stone-900">{sh.status}</span>
                              <span className="text-stone-400 font-mono">{new Date(sh.timestamp).toLocaleString()}</span>
                            </div>
                            {sh.note && <p className="text-stone-600 text-[11px] mt-0.5">{sh.note}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Customer Info & Purchased Items Breakdown */}
                  <div className="p-6 bg-[#FAF4F0] border-t border-[#E8DCD5] grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                    {/* Customer & Address */}
                    <div className="space-y-2">
                      <h4 className="font-bold text-stone-900 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#A86454]" />
                        <span>Delivery Destination</span>
                      </h4>
                      <p className="text-stone-700 font-medium">{order.customerName}</p>
                      <p className="text-stone-600">{order.shippingAddress}, {order.city}</p>
                      <p className="text-stone-500 flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5" />
                        <span>{order.customerEmail} | {order.customerPhone}</span>
                      </p>
                    </div>

                    {/* Order Items */}
                    <div className="space-y-2">
                      <h4 className="font-bold text-stone-900">Purchased Items ({order.items.length})</h4>
                      <div className="space-y-2">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex items-center space-x-3 bg-white p-2 rounded-xl border border-stone-200">
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-10 h-10 rounded-lg object-cover border border-stone-200"
                              referrerPolicy="no-referrer"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-stone-900 truncate">{item.title}</p>
                              <p className="text-[10px] text-stone-400 font-mono">SKU: {item.sku}</p>
                            </div>
                            <div className="text-right font-bold text-stone-800">
                              {item.quantity}x Rs. {item.price}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="pt-2 text-right font-bold text-stone-900 text-sm">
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
