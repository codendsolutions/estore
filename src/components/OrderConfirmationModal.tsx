import { useState } from 'react';
import { Order } from '../types';
import { CheckCircle, PackageCheck, Mail, Copy, Check, ArrowRight, ExternalLink } from 'lucide-react';

interface OrderConfirmationModalProps {
  order: Order | null;
  onClose: () => void;
  onTrackOrderNow: (orderNumber: string) => void;
}

export default function OrderConfirmationModal({
  order,
  onClose,
  onTrackOrderNow,
}: OrderConfirmationModalProps) {
  const [copied, setCopied] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);

  if (!order) return null;

  const copyOrderNumber = () => {
    navigator.clipboard.writeText(order.orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-stone-200 overflow-hidden relative my-6 animate-scale-in text-center p-6 md:p-8 space-y-5">

        {/* Success Icon */}
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
          <CheckCircle className="w-10 h-10" />
        </div>

        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#A86454]">
            Order Successfully Placed &amp; Synced
          </span>
          <h2 className="text-2xl font-serif text-[#2D2421] font-bold mt-1">
            Thank You, {order.customerName}!
          </h2>
          <p className="text-xs text-stone-500 max-w-md mx-auto mt-1">
            Your order has been recorded in our inventory software system and stock has been reserved.
          </p>
        </div>

        {/* Software Order Number Highlight Card */}
        <div className="bg-[#FAF4F0] border-2 border-dashed border-[#D4AF37] p-4 rounded-2xl max-w-md mx-auto space-y-2">
          <div className="text-[11px] uppercase font-bold text-stone-600 tracking-wider">
            Your Software Order Tracking Number
          </div>
          <div className="flex items-center justify-center space-x-3">
            <span className="font-mono text-2xl font-bold text-[#2D2421] tracking-wider">
              {order.orderNumber}
            </span>
            <button
              onClick={copyOrderNumber}
              className="p-2 bg-white hover:bg-stone-100 border border-stone-300 rounded-xl text-stone-700 transition-colors shadow-xs"
              title="Copy Order Number"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-stone-500">
            Keep this number to trace real-time order status anytime on our website.
          </p>
        </div>

        {/* Email Sent Notification Box */}
        <div className="bg-stone-50 border border-stone-200 p-3.5 rounded-2xl text-left flex items-start space-x-3 max-w-md mx-auto">
          <Mail className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-semibold text-stone-800">Confirmation Email Dispatched</p>
            <p className="text-stone-500 text-[11px]">
              An email containing your Software Order Number <span className="font-mono font-bold text-stone-700">{order.orderNumber}</span> and item details was sent to <span className="font-semibold text-stone-800">{order.customerEmail}</span>.
            </p>
            <button
              onClick={() => setShowEmailModal(true)}
              className="text-[#A86454] font-bold text-[11px] hover:underline inline-flex items-center gap-1 pt-0.5"
            >
              <span>View Dispatched Email Preview</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Order Details Preview */}
        <div className="bg-white border border-stone-200 rounded-2xl p-4 text-left text-xs max-w-md mx-auto space-y-2">
          <div className="flex justify-between font-semibold text-stone-800 border-b pb-2">
            <span>Items ({order.items.length})</span>
            <span>Total: Rs. {order.totalAmount.toLocaleString()}</span>
          </div>
          <div className="space-y-1.5 max-h-32 overflow-y-auto">
            {order.items.map((it, idx) => (
              <div key={idx} className="flex justify-between text-stone-600 text-[11px]">
                <span className="truncate pr-2">{it.quantity}x {it.title}</span>
                <span className="font-medium text-stone-800 shrink-0">Rs. {(it.price * it.quantity).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Primary Buttons */}
        <div className="flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto pt-2">
          <button
            onClick={() => {
              onClose();
              onTrackOrderNow(order.orderNumber);
            }}
            className="flex-1 bg-[#2D2421] hover:bg-[#A86454] text-white py-3 rounded-full font-semibold text-xs tracking-wider transition-all shadow-md flex items-center justify-center space-x-2"
          >
            <PackageCheck className="w-4 h-4 text-amber-300" />
            <span>Track Order Now</span>
          </button>

          <button
            onClick={onClose}
            className="bg-stone-100 hover:bg-stone-200 text-stone-700 py-3 px-6 rounded-full font-semibold text-xs transition-colors"
          >
            Continue Shopping
          </button>
        </div>

      </div>

      {/* Nested Email Preview Modal */}
      {showEmailModal && (
        <div className="fixed inset-0 z-60 bg-stone-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 space-y-4 text-left animate-scale-in">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center space-x-2">
                <Mail className="w-5 h-5 text-amber-600" />
                <h3 className="text-sm font-bold text-stone-900">Email Confirmation Log</h3>
              </div>
              <button onClick={() => setShowEmailModal(false)} className="text-stone-400 hover:text-stone-700">✕</button>
            </div>

            <div className="bg-stone-900 text-stone-100 font-mono text-[11px] p-4 rounded-xl space-y-1">
              <p><span className="text-amber-400">TO:</span> {order.customerEmail}</p>
              <p><span className="text-amber-400">SUBJECT:</span> {order.emailDetails?.subject}</p>
              <p><span className="text-amber-400">DATE:</span> {new Date(order.createdAt).toLocaleString()}</p>
            </div>

            <div className="bg-[#FFFDF9] border border-[#E8DCD5] p-5 rounded-2xl font-sans text-xs text-stone-800 space-y-3">
              <div className="border-b border-[#E8DCD5] pb-2 font-serif text-lg font-bold text-[#2D2421]">
                VELVET &amp; VOW COSMETICS
              </div>

              <p className="font-semibold">Dear {order.customerName},</p>

              <p className="text-stone-600">
                Thank you for your order! Your purchase has been confirmed and successfully registered in our inventory software database.
              </p>

              <div className="bg-[#FAF4F0] p-3 rounded-xl border border-[#E4D1C5]">
                <p className="font-bold text-stone-900">Software Order Number: <span className="font-mono text-[#A86454]">{order.orderNumber}</span></p>
                <p className="text-[11px] text-stone-500 mt-0.5">Payment Method: {order.paymentMethod.toUpperCase()} | Status: {order.orderStatus}</p>
              </div>

              <div className="space-y-1 text-stone-700">
                <p className="font-bold border-b pb-1">Items Summary:</p>
                {order.items.map((it, i) => (
                  <div key={i} className="flex justify-between text-[11px]">
                    <span>{it.quantity}x {it.title} ({it.sku})</span>
                    <span>Rs. {(it.price * it.quantity).toLocaleString()}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t text-right font-bold text-stone-900">
                Total Paid/Due: Rs. {order.totalAmount.toLocaleString()}
              </div>

              <div className="pt-2 text-stone-500 text-[11px] italic">
                You can trace real-time status updates anytime by entering your Software Order Number on our website tracking portal.
              </div>
            </div>

            <div className="text-right">
              <button
                onClick={() => setShowEmailModal(false)}
                className="bg-stone-900 text-white text-xs px-4 py-2 rounded-xl"
              >
                Close Email Preview
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
