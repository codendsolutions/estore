import { useState, useEffect } from 'react';
import { CartItem } from '../types';
import { X, ShoppingBag, Trash2, ArrowRight, Truck, Plus, Minus, Tag, Ticket } from 'lucide-react';
import { useToast } from '../context/ToastContext';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (cartItemId: string, newQty: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onProceedToCheckout: () => void;
  autoCouponCode?: string | null;
}

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  autoCouponCode,
}: CartDrawerProps) {
  const { showToast } = useToast();
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; label: string } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  useEffect(() => {
    if (autoCouponCode) {
      const cleanCode = autoCouponCode.trim().toUpperCase();
      if (['WELCOME10', 'VELVET10', 'MEDZAR10', 'CLUB10', 'DISCOUNT10'].includes(cleanCode)) {
        setAppliedCoupon({ code: cleanCode, label: '10% Off' });
      } else if (['SAVE500', 'DISCOUNT500'].includes(cleanCode)) {
        setAppliedCoupon({ code: cleanCode, label: 'Rs. 500 Off' });
      }
    }
  }, [autoCouponCode]);

  if (!isOpen) return null;

  const totalItemCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const totalAmount = cartItems.reduce(
    (acc, item) => acc + item.product.price * item.quantity,
    0
  );

  const handleApplyCoupon = () => {
    setCouponError(null);
    const cleanCode = couponCode.trim().toUpperCase();
    if (!cleanCode) {
      setCouponError('Please enter a coupon code.');
      showToast({
        type: 'error',
        title: 'Coupon Error',
        message: 'Please enter a coupon code first.',
      });
      return;
    }

    if (['WELCOME10', 'VELVET10', 'MEDZAR10', 'CLUB10', 'DISCOUNT10'].includes(cleanCode)) {
      setAppliedCoupon({ code: cleanCode, label: '10% Off' });
      setCouponCode('');
      showToast({
        type: 'success',
        title: 'Coupon Applied!',
        message: `Code ${cleanCode} applied successfully for 10% discount.`,
      });
    } else if (cleanCode === 'SAVE500' || cleanCode === 'DISCOUNT500') {
      setAppliedCoupon({ code: cleanCode, label: 'Rs. 500 Off' });
      setCouponCode('');
      showToast({
        type: 'success',
        title: 'Coupon Applied!',
        message: `Code ${cleanCode} applied for Rs. 500 off.`,
      });
    } else if (cleanCode === 'SALE20' || cleanCode === 'FLAT20') {
      setAppliedCoupon({ code: cleanCode, label: '20% Off' });
      setCouponCode('');
      showToast({
        type: 'success',
        title: 'Coupon Applied!',
        message: `Code ${cleanCode} applied for 20% discount.`,
      });
    } else {
      const errMsg = 'Invalid coupon code. Try WELCOME10 or SAVE500.';
      setCouponError(errMsg);
      showToast({
        type: 'error',
        title: 'Invalid Coupon',
        message: errMsg,
      });
    }
  };

  const handleRemoveCoupon = () => {
    if (appliedCoupon) {
      showToast({
        type: 'info',
        title: 'Coupon Removed',
        message: `Coupon ${appliedCoupon.code} has been removed.`,
      });
    }
    setAppliedCoupon(null);
    setCouponError(null);
  };


  // Calculate discount based on applied coupon & total amount
  let discountValue = 0;
  if (appliedCoupon) {
    if (appliedCoupon.label.includes('10%')) {
      discountValue = Math.round(totalAmount * 0.10);
    } else if (appliedCoupon.label.includes('20%')) {
      discountValue = Math.round(totalAmount * 0.20);
    } else if (appliedCoupon.label.includes('500')) {
      discountValue = Math.min(totalAmount, 500);
    }
  }

  const subTotalAmount = Math.max(0, totalAmount - discountValue);
  const freeShippingThreshold = 3500;
  const shippingFee = subTotalAmount >= freeShippingThreshold || cartItems.length === 0 ? 0 : 250;
  const estimatedTotalAmount = subTotalAmount + shippingFee;

  const progressPercent = Math.min(100, Math.round((subTotalAmount / freeShippingThreshold) * 100));
  const remainingForFreeShipping = freeShippingThreshold - subTotalAmount;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-stone-900/60 backdrop-blur-xs">
      <div className="absolute inset-y-0 right-0 w-full sm:w-[480px] md:w-[520px] max-w-full flex">
        <div className="w-full h-full bg-[#FFFDF9] shadow-2xl border-l border-[#F0E4DC] flex flex-col justify-between animate-slide-left overflow-hidden">

          {/* Header - Shopping Bag */}
          <div className="p-3.5 sm:p-5 border-b border-[#F0E4DC] bg-white flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2.5 sm:space-x-3">
              <div className="p-2 bg-amber-100 rounded-xl text-[#A86454] shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-xl font-serif font-bold text-[#2D2421] truncate">
                  Shopping Bag
                </h2>
                <p className="text-[11px] sm:text-xs text-stone-500 font-medium truncate">
                  Review items before checkout
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-stone-400 hover:text-stone-800 rounded-full hover:bg-stone-100 transition-colors shrink-0 cursor-pointer"
              aria-label="Close Shopping Bag"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Unlock Notification Bar */}
          <div className="bg-[#FAF4F0] px-3.5 sm:px-5 py-2 border-b border-[#E8DCD5] shrink-0">
            <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-stone-800 mb-1">
              <span className="flex items-center space-x-1.5 truncate">
                <Truck className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="truncate">
                  {remainingForFreeShipping <= 0
                    ? '🎉 Free Express Delivery Unlocked!'
                    : `Add Rs. ${remainingForFreeShipping.toLocaleString()} for Free Delivery`}
                </span>
              </span>
              <span className="font-mono text-amber-900 font-bold ml-2 shrink-0">{progressPercent}%</span>
            </div>
            <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 via-amber-600 to-rose-600 transition-all duration-500 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Cart Table / Items Area */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
            {cartItems.length > 0 ? (
              <div className="border border-stone-200 rounded-2xl bg-white shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[320px]">
                    <thead className="bg-[#1F1917] text-white uppercase text-[10px] font-bold tracking-wider">
                      <tr>
                        <th scope="col" className="px-2 py-2.5 text-center w-8 sm:w-10">#</th>
                        <th scope="col" className="px-2.5 py-2.5">Item</th>
                        <th scope="col" className="px-2 py-2.5 text-center">Qty</th>
                        <th scope="col" className="px-2.5 py-2.5 text-right">Price</th>
                        <th scope="col" className="px-2 py-2.5 text-center w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-stone-800">
                      {cartItems.map((item, index) => (
                        <tr key={item.id} className="hover:bg-amber-50/30 transition-colors">
                          {/* Sr # */}
                          <td className="px-2 py-2.5 text-center font-mono font-bold text-stone-400 text-[11px]">
                            {index + 1}
                          </td>

                          {/* Items */}
                          <td className="px-2.5 py-2.5">
                            <div className="flex items-center space-x-2">
                              <img
                                src={item.product.image}
                                alt={item.product.title}
                                className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg object-cover border border-stone-200 shrink-0"
                                referrerPolicy="no-referrer"
                              />
                              <div className="min-w-0 flex-1">
                                <h4 className="font-semibold text-stone-900 text-[11px] sm:text-xs line-clamp-1">
                                  {item.product.title}
                                </h4>
                                {item.selectedVariant && (
                                  <span className="inline-block text-[9px] text-[#A86454] font-medium bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded mt-0.5">
                                    {item.selectedVariant.name}
                                  </span>
                                )}
                                <div className="text-[9px] text-stone-400 font-mono">
                                  {item.product.sku}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Qty */}
                          <td className="px-2 py-2.5 text-center">
                            <div className="inline-flex items-center border border-stone-300 rounded-md bg-white overflow-hidden shadow-2xs">
                              <button
                                onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                                className="p-1 text-stone-600 hover:bg-stone-100 transition-colors cursor-pointer"
                                title="Decrease"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                              <span className="px-1.5 py-0.5 font-bold font-mono text-[11px] text-stone-900 bg-stone-50 border-x border-stone-200 min-w-[20px] text-center">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                                className="p-1 text-stone-600 hover:bg-stone-100 transition-colors cursor-pointer"
                                title="Increase"
                              >
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          </td>

                          {/* Price */}
                          <td className="px-2.5 py-2.5 text-right font-bold font-mono text-stone-900 text-[11px] sm:text-xs whitespace-nowrap">
                            Rs. {(item.product.price * item.quantity).toLocaleString()}
                          </td>

                          {/* Action */}
                          <td className="px-2 py-2.5 text-center">
                            <button
                              onClick={() => onRemoveItem(item.id)}
                              className="p-1 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Remove Item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 space-y-3 bg-white border border-stone-200 rounded-3xl p-6">
                <ShoppingBag className="w-10 h-10 text-stone-300 mx-auto" />
                <p className="text-sm font-bold text-stone-800">Your Shopping Bag is empty</p>
                <p className="text-xs text-stone-500 max-w-xs mx-auto">
                  Explore our skincare &amp; cosmetics collection to add products to your bag.
                </p>
              </div>
            )}
          </div>

          {/* Footer Summary Breakdown */}
          {cartItems.length > 0 && (
            <div className="p-3 sm:p-4 bg-white border-t border-[#F0E4DC] space-y-2.5 shrink-0">
              <div className="bg-[#FAF4F0] border border-[#E8DCD5] rounded-xl p-2.5 sm:p-3 space-y-1.5 text-[11px] sm:text-xs text-stone-700">
                <div className="flex justify-between items-center pb-1 border-b border-stone-200/80 font-semibold text-stone-900">
                  <span>Summary Details</span>
                  <span className="text-[9px] bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-full font-bold uppercase">
                    Order Preview
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>No. of Items:</span>
                  <span className="font-bold font-mono text-stone-900">({totalItemCount})</span>
                </div>

                <div className="flex justify-between">
                  <span>Order Value:</span>
                  <span className="font-bold font-mono text-stone-900">Rs. {totalAmount.toLocaleString()}</span>
                </div>

                {/* Discount Row */}
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span className="flex items-center space-x-1">
                    <Tag className="w-3 h-3" />
                    <span>Discount:</span>
                  </span>
                  <span className="font-bold font-mono">
                    {discountValue > 0 ? `- Rs. ${discountValue.toLocaleString()}` : 'Rs. 0'}
                  </span>
                </div>

                {/* Coupon Code Input Box */}
                <div className="pt-1 border-t border-stone-200/80 space-y-1">
                  {!appliedCoupon ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => {
                          setCouponCode(e.target.value);
                          if (couponError) setCouponError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleApplyCoupon();
                        }}
                        placeholder="ENTER COUPON CODE"
                        className="flex-1 min-w-0 bg-white border border-stone-300 rounded-lg px-2.5 py-1 text-[11px] font-mono uppercase focus:ring-1 focus:ring-[#150B3F] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="bg-[#150B3F] hover:bg-[#25156a] text-white px-3 py-1 rounded-lg text-[11px] font-bold transition-colors shrink-0 cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 text-[11px]">
                      <div className="flex items-center space-x-1.5 text-emerald-800 font-bold font-mono">
                        <Ticket className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{appliedCoupon.code}</span>
                        <span className="text-[10px] bg-emerald-200 text-emerald-900 px-1.5 py-0.2 rounded font-sans">
                          {appliedCoupon.label}
                        </span>
                      </div>
                      <button
                        onClick={handleRemoveCoupon}
                        className="text-stone-400 hover:text-rose-600 font-bold ml-2 text-xs cursor-pointer"
                        title="Remove Coupon"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                  {couponError && (
                    <p className="text-[10px] text-rose-600 font-medium">{couponError}</p>
                  )}
                </div>

                <div className="flex justify-between pt-1 border-t border-stone-200/60">
                  <span>Sub Total Amount:</span>
                  <span className="font-bold font-mono text-stone-900">Rs. {subTotalAmount.toLocaleString()}</span>
                </div>

                <div className="flex justify-between">
                  <span>Shipping Fee:</span>
                  <span className="font-bold font-mono text-stone-900">
                    {shippingFee === 0 ? (
                      <span className="text-emerald-600 uppercase font-bold">FREE</span>
                    ) : (
                      `Rs. ${shippingFee}`
                    )}
                  </span>
                </div>

                <div className="flex justify-between items-center font-bold text-stone-900 text-xs sm:text-sm pt-1.5 border-t border-stone-300">
                  <span>Estimated Total Amount:</span>
                  <span className="text-[#150B3F] font-mono text-sm sm:text-base font-extrabold">
                    Rs. {estimatedTotalAmount.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Proceed to checkout button */}
              <button
                onClick={onProceedToCheckout}
                className="w-full bg-[#150B3F] hover:bg-[#25156a] text-white py-2.5 sm:py-3 rounded-xl font-bold text-xs tracking-wider uppercase transition-all shadow-md flex items-center justify-center space-x-2 cursor-pointer"
              >
                <span>Proceed to checkout</span>
                <ArrowRight className="w-4 h-4 text-[#78C21E]" />
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
