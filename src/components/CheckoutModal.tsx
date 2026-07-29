import { useState, FormEvent } from 'react';
import { CartItem, Order } from '../types';
import { X, ShieldCheck, CheckCircle2, Lock, Truck, CreditCard } from 'lucide-react';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onOrderSuccess: (order: Order) => void;
}

export default function CheckoutModal({
  isOpen,
  onClose,
  cartItems,
  onOrderSuccess,
}: CheckoutModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Lahore');
  const [postalCode, setPostalCode] = useState('54000');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'card' | 'bank'>('cod');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const subtotal = cartItems.reduce((acc, it) => acc + it.product.price * it.quantity, 0);
  const shippingFee = subtotal >= 3500 ? 0 : 250;
  const totalAmount = subtotal + shippingFee;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name || !email || !phone || !address) {
      setError('Please fill in all required customer details.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = {
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        shippingAddress: address,
        city,
        postalCode,
        paymentMethod,
        notes,
        items: cartItems.map((ci) => ({
          productId: ci.product.id,
          title: ci.product.title,
          sku: ci.product.sku,
          quantity: ci.quantity,
          price: ci.product.price,
          selectedVariantName: ci.selectedVariant?.name,
          image: ci.product.image,
        })),
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to place order');
      }

      const placedOrder: Order = await res.json();
      setLoading(false);
      onOrderSuccess(placedOrder);
    } catch (err: any) {
      setLoading(false);
      setError(err.message || 'An error occurred while placing your order.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-stone-200 overflow-hidden relative my-6 animate-scale-in">

        {/* Modal Header */}
        <div className="bg-[#2D2421] text-white p-5 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Lock className="w-4 h-4 text-amber-400" />
            <h2 className="text-base sm:text-lg font-serif font-semibold">
              Secure Checkout - Velvet &amp; Vow
            </h2>
          </div>
          <button onClick={onClose} className="text-stone-300 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="bg-rose-50 border-b border-rose-200 text-rose-800 text-xs p-3 text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">

          {/* Customer Details */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#A86454] flex items-center gap-1.5">
              <span>1. Customer &amp; Shipping Address</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ayesha Khan"
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-800 focus:ring-2 focus:ring-[#A86454] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Email (For Software Tracking Code) *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ayesha@example.com"
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-800 focus:ring-2 focus:ring-[#A86454] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-800 focus:ring-2 focus:ring-[#A86454] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">City *</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-800 focus:ring-2 focus:ring-[#A86454] focus:outline-none bg-white"
                >
                  <option value="Lahore">Lahore</option>
                  <option value="Karachi">Karachi</option>
                  <option value="Islamabad">Islamabad</option>
                  <option value="Rawalpindi">Rawalpindi</option>
                  <option value="Faisalabad">Faisalabad</option>
                  <option value="Peshawar">Peshawar</option>
                  <option value="Multan">Multan</option>
                  <option value="Quetta">Quetta</option>
                  <option value="Sialkot">Sialkot</option>
                  <option value="Other">Other City</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Complete Delivery Address *</label>
              <textarea
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House / Apartment #, Street, Sector / Area"
                className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-800 focus:ring-2 focus:ring-[#A86454] focus:outline-none"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-2 pt-3 border-t border-stone-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#A86454]">
              2. Payment Options
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label
                onClick={() => setPaymentMethod('cod')}
                className={`p-3 rounded-2xl border cursor-pointer flex items-center space-x-2.5 transition-all ${
                  paymentMethod === 'cod'
                    ? 'border-[#A86454] bg-[#FAF2EE] text-[#2D2421] font-semibold shadow-xs'
                    : 'border-stone-200 bg-white text-stone-600'
                }`}
              >
                <Truck className="w-4 h-4 text-amber-700" />
                <div className="text-xs">
                  <div>Cash on Delivery</div>
                  <div className="text-[10px] text-stone-500 font-normal">Pay upon package arrival</div>
                </div>
              </label>

              <label
                onClick={() => setPaymentMethod('card')}
                className={`p-3 rounded-2xl border cursor-pointer flex items-center space-x-2.5 transition-all ${
                  paymentMethod === 'card'
                    ? 'border-[#A86454] bg-[#FAF2EE] text-[#2D2421] font-semibold shadow-xs'
                    : 'border-stone-200 bg-white text-stone-600'
                }`}
              >
                <CreditCard className="w-4 h-4 text-emerald-700" />
                <div className="text-xs">
                  <div>Credit / Debit Card</div>
                  <div className="text-[10px] text-stone-500 font-normal">Visa &amp; Mastercard</div>
                </div>
              </label>

              <label
                onClick={() => setPaymentMethod('bank')}
                className={`p-3 rounded-2xl border cursor-pointer flex items-center space-x-2.5 transition-all ${
                  paymentMethod === 'bank'
                    ? 'border-[#A86454] bg-[#FAF2EE] text-[#2D2421] font-semibold shadow-xs'
                    : 'border-stone-200 bg-white text-stone-600'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-blue-700" />
                <div className="text-xs">
                  <div>Direct Bank Transfer</div>
                  <div className="text-[10px] text-stone-500 font-normal">Online Banking</div>
                </div>
              </label>
            </div>
          </div>

          {/* Order Items & Totals Summary */}
          <div className="bg-[#FAF4F0] p-4 rounded-2xl border border-[#E8DCD5] space-y-2 text-xs">
            <div className="font-semibold text-stone-900 flex justify-between">
              <span>Order Summary ({cartItems.length} Products)</span>
              <span className="font-mono text-amber-800">Software Order Sync Active</span>
            </div>
            <div className="space-y-1 text-stone-600">
              <div className="flex justify-between">
                <span>Items Subtotal:</span>
                <span>Rs. {subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Courier Express Shipping:</span>
                <span>{shippingFee === 0 ? 'FREE' : `Rs. ${shippingFee}`}</span>
              </div>
            </div>
            <div className="flex justify-between font-bold text-stone-900 text-sm pt-2 border-t border-[#E8DCD5]">
              <span>Grand Total:</span>
              <span className="text-[#A86454] text-base">Rs. {totalAmount.toLocaleString()}</span>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#2D2421] hover:bg-[#A86454] text-white py-3.5 rounded-full font-semibold text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            {loading ? (
              <span>Assigning Software Order Number...</span>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Confirm &amp; Generate Order #</span>
              </>
            )}
          </button>
        </form>

      </div>
    </div>
  );
}
