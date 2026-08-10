import { useState, FormEvent, useEffect } from 'react';
import { CartItem, Order, CustomerUser } from '../types';
import { useToast } from '../context/ToastContext';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Truck,
  CreditCard,
  PhoneCall,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  Building2,
  Check,
} from 'lucide-react';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onOrderSuccess: (order: Order) => void;
  currentUser?: CustomerUser | null;
}

export default function CheckoutModal({
  isOpen,
  onClose,
  cartItems,
  onOrderSuccess,
  currentUser,
}: CheckoutModalProps) {
  const { showToast } = useToast();
  // Step state: 1 = Shipping Address, 2 = Payment Page
  const [step, setStep] = useState<1 | 2>(1);


  // Step 1: Shipping Address Fields
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [contactNumber, setContactNumber] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [deliveryAddress, setDeliveryAddress] = useState(currentUser?.address || '');
  const [city, setCity] = useState(currentUser?.city || 'Lahore');

  useEffect(() => {
    if (currentUser) {
      if (currentUser.fullName) setFullName(currentUser.fullName);
      if (currentUser.email) setEmail(currentUser.email);
      if (currentUser.phone) setContactNumber(currentUser.phone);
      if (currentUser.address) setDeliveryAddress(currentUser.address);
      if (currentUser.city) setCity(currentUser.city);
    }
  }, [currentUser, isOpen]);

  // Step 2: Payment Page Method State ('cod' | 'jazzcash' | 'easypaisa' | 'online')
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'jazzcash' | 'easypaisa' | 'online'>('cod');

  // JazzCash / EasyPaisa OTP Flow States
  const [mobileWalletNumber, setMobileWalletNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  // Online Card Flow States
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const subtotal = cartItems.reduce((acc, it) => acc + it.product.price * it.quantity, 0);
  const shippingFee = subtotal >= 3500 || cartItems.length === 0 ? 0 : 250;
  const estimatedTotal = subtotal + shippingFee;

  // Handle Step 1 Validation & Proceed to Step 2
  const handleProceedToPayment = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !contactNumber.trim() || !email.trim() || !deliveryAddress.trim()) {
      const errMsg = 'Please fill in all required shipping address fields.';
      setError(errMsg);
      showToast({
        type: 'error',
        title: 'Missing Information',
        message: errMsg,
      });
      return;
    }
    setError(null);
    setStep(2);
  };

  // Request OTP for Mobile Wallet
  const handleRequestOtp = () => {
    if (!mobileWalletNumber.trim() || mobileWalletNumber.length < 10) {
      const errMsg = 'Please enter a valid mobile number (e.g. 03001234567)';
      setError(errMsg);
      showToast({
        type: 'error',
        title: 'Invalid Mobile Number',
        message: errMsg,
      });
      return;
    }
    setError(null);
    setSendingOtp(true);

    setTimeout(() => {
      setSendingOtp(false);
      setOtpSent(true);
      setOtpCode('8842'); // Simulated OTP auto-generated
      showToast({
        type: 'info',
        title: 'OTP Sent',
        message: `OTP Code sent to ${mobileWalletNumber}. (Auto-filled: 8842)`,
      });
    }, 800);
  };

  // Handle Order Booking Submission
  const handleBookOrder = async () => {
    setError(null);

    // Validation per payment method
    if (paymentMethod === 'jazzcash' || paymentMethod === 'easypaisa') {
      if (!otpSent) {
        const errMsg = `Please request and verify the OTP for ${paymentMethod === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'}.`;
        setError(errMsg);
        showToast({
          type: 'error',
          title: 'OTP Required',
          message: errMsg,
        });
        return;
      }
      if (!otpCode.trim()) {
        const errMsg = 'Please enter the OTP sent to your mobile number.';
        setError(errMsg);
        showToast({
          type: 'error',
          title: 'Missing OTP',
          message: errMsg,
        });
        return;
      }
      setOtpVerified(true);
    }

    if (paymentMethod === 'online') {
      if (!cardHolder.trim() || !cardNumber.trim() || !cardExpiry.trim() || !cardCvv.trim()) {
        const errMsg = 'Please enter complete Credit / Debit Card details.';
        setError(errMsg);
        showToast({
          type: 'error',
          title: 'Incomplete Payment Details',
          message: errMsg,
        });
        return;
      }
    }

    setLoading(true);

    try {
      const payload = {
        customerName: fullName,
        customerEmail: email,
        customerPhone: contactNumber,
        shippingAddress: `${deliveryAddress}, ${city}`,
        city,
        paymentMethod,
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
      const errMsg = err.message || 'An error occurred while placing your order.';
      setError(errMsg);
      showToast({
        type: 'error',
        title: 'Order Failed',
        message: errMsg,
      });
    }
  };


  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-stone-200 overflow-hidden relative my-6 animate-scale-in">

        {/* Modal Top Header */}
        <div className="bg-[#1F1917] text-white p-5 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <Lock className="w-4 h-4 text-amber-400" />
            <div>
              <h2 className="text-base sm:text-lg font-serif font-bold">
                Checkout Portal
              </h2>
              <p className="text-[11px] text-stone-400">
                Step {step} of 2 - {step === 1 ? 'Shipping Address' : 'Payment Method Selection'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-white p-1.5 rounded-full hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator Bar */}
        <div className="bg-[#FAF4F0] border-b border-[#E8DCD5] px-6 py-2.5 flex items-center justify-between text-xs font-semibold">
          <div className={`flex items-center space-x-2 ${step === 1 ? 'text-[#A86454] font-bold' : 'text-stone-500'}`}>
            <span className="w-5 h-5 rounded-full bg-[#A86454] text-white text-[11px] flex items-center justify-center font-bold">1</span>
            <span>Shipping Address</span>
          </div>
          <div className="h-0.5 w-12 bg-stone-300"></div>
          <div className={`flex items-center space-x-2 ${step === 2 ? 'text-[#A86454] font-bold' : 'text-stone-500'}`}>
            <span className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center font-bold ${step === 2 ? 'bg-[#A86454] text-white' : 'bg-stone-300 text-stone-700'}`}>2</span>
            <span>Payment Page</span>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border-b border-rose-200 text-rose-800 text-xs p-3 text-center font-semibold">
            {error}
          </div>
        )}

        <div className="p-6 max-h-[80vh] overflow-y-auto">

          {/* STEP 1: SHIPPING ADDRESS FORM */}
          {step === 1 && (
            <form onSubmit={handleProceedToPayment} className="space-y-5">
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#A86454]">
                  Shipping Address
                </h3>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ayesha Khan"
                    className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-800 focus:ring-2 focus:ring-[#A86454] focus:outline-none bg-stone-50/50"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Contact # *
                    </label>
                    <input
                      type="tel"
                      required
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="+92 300 1234567"
                      className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-800 focus:ring-2 focus:ring-[#A86454] focus:outline-none bg-stone-50/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Email Address (For Confirmation &amp; Tracking) *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ayesha.khan@example.com"
                      className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-800 focus:ring-2 focus:ring-[#A86454] focus:outline-none bg-stone-50/50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    City *
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-800 focus:ring-2 focus:ring-[#A86454] focus:outline-none bg-stone-50/50 font-medium"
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
                    <option value="Other">Other City in Pakistan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Delivery Address *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House / Apartment #, Street, Sector / Area"
                    className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-800 focus:ring-2 focus:ring-[#A86454] focus:outline-none bg-stone-50/50"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-[#1F1917] hover:bg-[#A86454] text-white py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center space-x-2"
              >
                <span>Proceed to Payment Page</span>
                <ArrowRight className="w-4 h-4 text-amber-300" />
              </button>
            </form>
          )}

          {/* STEP 2: PAYMENT PAGE WITH 4 BUTTONS */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#A86454]">
                    Select Payment Method
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    Choose one of the 4 payment options to complete your order
                  </p>
                </div>
                <button
                  onClick={() => setStep(1)}
                  className="text-xs text-stone-600 hover:text-stone-900 font-semibold flex items-center space-x-1 bg-stone-100 px-3 py-1.5 rounded-xl border border-stone-200"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Edit Address</span>
                </button>
              </div>

              {/* 4 Payment Option Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 1. Cash on Delivery (COD) */}
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('cod');
                    setError(null);
                  }}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-start space-x-3 ${
                    paymentMethod === 'cod'
                      ? 'border-[#A86454] bg-amber-50/80 ring-2 ring-[#A86454]/30 shadow-xs'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl ${paymentMethod === 'cod' ? 'bg-[#A86454] text-white' : 'bg-stone-100 text-stone-600'}`}>
                    <Truck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-xs text-stone-900 flex items-center justify-between">
                      <span>Cash on Delivery (COD)</span>
                      {paymentMethod === 'cod' && <Check className="w-4 h-4 text-[#A86454]" />}
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Pay cash upon receiving parcel at your door
                    </p>
                  </div>
                </button>

                {/* 2. JazzCash */}
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('jazzcash');
                    setError(null);
                  }}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-start space-x-3 ${
                    paymentMethod === 'jazzcash'
                      ? 'border-rose-600 bg-rose-50/80 ring-2 ring-rose-500/30 shadow-xs'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl ${paymentMethod === 'jazzcash' ? 'bg-rose-600 text-white' : 'bg-stone-100 text-stone-600'}`}>
                    <PhoneCall className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-xs text-stone-900 flex items-center justify-between">
                      <span>JazzCash Mobile Account</span>
                      {paymentMethod === 'jazzcash' && <Check className="w-4 h-4 text-rose-600" />}
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Mobile number OTP deduction sync
                    </p>
                  </div>
                </button>

                {/* 3. EasyPaisa */}
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('easypaisa');
                    setError(null);
                  }}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-start space-x-3 ${
                    paymentMethod === 'easypaisa'
                      ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-500/30 shadow-xs'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl ${paymentMethod === 'easypaisa' ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-600'}`}>
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-xs text-stone-900 flex items-center justify-between">
                      <span>EasyPaisa Mobile Account</span>
                      {paymentMethod === 'easypaisa' && <Check className="w-4 h-4 text-emerald-600" />}
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Mobile number OTP deduction sync
                    </p>
                  </div>
                </button>

                {/* 4. Online (Card) */}
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('online');
                    setError(null);
                  }}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-start space-x-3 ${
                    paymentMethod === 'online'
                      ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/30 shadow-xs'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl ${paymentMethod === 'online' ? 'bg-blue-600 text-white' : 'bg-stone-100 text-stone-600'}`}>
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-xs text-stone-900 flex items-center justify-between">
                      <span>Online Card Payment</span>
                      {paymentMethod === 'online' && <Check className="w-4 h-4 text-blue-600" />}
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Debit / Credit Card (Visa, Mastercard)
                    </p>
                  </div>
                </button>
              </div>

              {/* PAYMENT METHOD DETAILED INPUT SUB-FORMS */}

              {/* 1. Cash on Delivery Note */}
              {paymentMethod === 'cod' && (
                <div className="bg-amber-50/80 border border-amber-200 p-4 rounded-2xl text-xs text-amber-900 space-y-2">
                  <div className="font-bold flex items-center space-x-2 text-stone-900">
                    <Truck className="w-4 h-4 text-amber-600" />
                    <span>Cash on Delivery (COD) Selected</span>
                  </div>
                  <p className="text-stone-600 leading-relaxed">
                    You will pay the total amount of <span className="font-bold font-mono text-stone-900">Rs. {estimatedTotal.toLocaleString()}</span> in cash directly to the courier agent upon parcel delivery at <span className="font-semibold text-stone-800">{deliveryAddress}</span>.
                  </p>
                </div>
              )}

              {/* 2 & 3. JazzCash & EasyPaisa Mobile OTP Form */}
              {(paymentMethod === 'jazzcash' || paymentMethod === 'easypaisa') && (
                <div className="bg-stone-50 border border-stone-200 p-4 rounded-2xl space-y-4 text-xs">
                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="font-bold text-stone-900 uppercase">
                      {paymentMethod === 'jazzcash' ? 'JazzCash Direct Payment' : 'EasyPaisa Direct Payment'}
                    </span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                      Linked Store Merchant Account
                    </span>
                  </div>

                  {/* Store Linked Receiver Account Banner */}
                  <div className="bg-stone-900 text-white p-3 rounded-xl font-mono text-xs flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-amber-400 uppercase tracking-wider font-bold">
                        Website Linked Merchant Account
                      </div>
                      <div className="font-bold text-sm">
                        {paymentMethod === 'jazzcash' ? '0300-1234567 (JazzCash)' : '0321-9876543 (EasyPaisa)'}
                      </div>
                    </div>
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-1 rounded">
                      Velvet &amp; Vow
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        Enter Your {paymentMethod === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'} Mobile Number *
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="tel"
                          value={mobileWalletNumber}
                          onChange={(e) => setMobileWalletNumber(e.target.value)}
                          placeholder="03001234567"
                          className="flex-1 border border-stone-300 rounded-xl px-3.5 py-2 text-xs font-mono focus:ring-2 focus:ring-[#A86454] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleRequestOtp}
                          disabled={sendingOtp || otpSent}
                          className="bg-stone-900 hover:bg-[#A86454] text-white px-4 py-2 rounded-xl font-bold text-xs transition-colors shrink-0 disabled:opacity-50"
                        >
                          {sendingOtp ? 'Sending...' : otpSent ? 'OTP Sent ✓' : 'Send OTP'}
                        </button>
                      </div>
                    </div>

                    {otpSent && (
                      <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl space-y-2 animate-scale-in">
                        <div className="flex items-center space-x-1.5 text-emerald-800 font-bold">
                          <KeyRound className="w-4 h-4 text-emerald-600" />
                          <span>OTP Sent to {mobileWalletNumber}!</span>
                        </div>
                        <p className="text-[11px] text-stone-600">
                          Enter the 4-digit deduction authorization code below:
                        </p>
                        <input
                          type="text"
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          placeholder="Enter OTP (e.g. 8842)"
                          className="w-full bg-white border border-emerald-300 rounded-xl px-3.5 py-2 text-xs font-mono font-bold tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 4. Online Card Form */}
              {paymentMethod === 'online' && (
                <div className="bg-blue-50/50 border border-blue-200 p-4 rounded-2xl space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-blue-200 pb-2">
                    <span className="font-bold text-stone-900 uppercase">Credit / Debit Card Form</span>
                    <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-bold">
                      256-Bit SSL Encrypted
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Cardholder Name *
                    </label>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="Name printed on card"
                      className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Card Number *
                    </label>
                    <input
                      type="text"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="4000 1234 5678 9010"
                      className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        Expiry Date *
                      </label>
                      <input
                        type="text"
                        placeholder="MM/YY"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        CVV / CVC *
                      </label>
                      <input
                        type="password"
                        placeholder="123"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Order Total & Confirmation Button */}
              <div className="bg-[#FAF4F0] p-4 rounded-2xl border border-[#E8DCD5] space-y-2 text-xs">
                <div className="flex justify-between font-bold text-stone-900 text-sm">
                  <span>Estimated Total Amount:</span>
                  <span className="text-[#A86454] font-mono text-base">Rs. {estimatedTotal.toLocaleString()}</span>
                </div>
                <div className="text-[11px] text-stone-500 flex items-center space-x-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Confirmation email &amp; website store notification will be sent automatically.</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleBookOrder}
                disabled={loading}
                className="w-full bg-[#1F1917] hover:bg-[#A86454] text-white py-4 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <span>Processing &amp; Assigning Software Order #...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Confirm &amp; Book Order</span>
                  </>
                )}
              </button>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
