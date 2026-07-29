import { CartItem } from '../types';
import { X, ShoppingBag, Trash2, ArrowRight, ShieldCheck, Truck } from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (cartItemId: string, newQty: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onProceedToCheckout: () => void;
}

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}: CartDrawerProps) {
  if (!isOpen) return null;

  const subtotal = cartItems.reduce(
    (acc, item) => acc + item.product.price * item.quantity,
    0
  );
  const freeShippingThreshold = 3500;
  const progressPercent = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));
  const remainingForFreeShipping = freeShippingThreshold - subtotal;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-stone-900/60 backdrop-blur-xs">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-[#FFFDF9] shadow-2xl border-l border-[#F0E4DC] flex flex-col justify-between animate-slide-left">

          {/* Header */}
          <div className="p-6 border-b border-[#F0E4DC] bg-white flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ShoppingBag className="w-5 h-5 text-[#A86454]" />
              <h2 className="text-lg font-serif font-semibold text-[#2D2421]">
                Your Shopping Bag ({cartItems.reduce((a, b) => a + b.quantity, 0)})
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-stone-700 rounded-full hover:bg-stone-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress Indicator */}
          <div className="bg-[#FAF4F0] px-6 py-3 border-b border-[#E8DCD5]">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-800 mb-1.5">
              <span className="flex items-center space-x-1">
                <Truck className="w-4 h-4 text-amber-600" />
                <span>
                  {remainingForFreeShipping <= 0
                    ? '🎉 You unlocked Free Express Shipping!'
                    : `Add Rs. ${remainingForFreeShipping.toLocaleString()} more for Free Shipping`}
                </span>
              </span>
              <span>{progressPercent}%</span>
            </div>
            <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Cart Items Scroll List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 divide-y divide-stone-100">
            {cartItems.length > 0 ? (
              cartItems.map((item) => (
                <div key={item.id} className="pt-4 first:pt-0 flex items-center space-x-4">
                  <img
                    src={item.product.image}
                    alt={item.product.title}
                    className="w-16 h-16 rounded-xl object-cover border border-stone-200 shrink-0"
                    referrerPolicy="no-referrer"
                  />

                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-semibold text-stone-900 line-clamp-1 font-serif">
                      {item.product.title}
                    </h4>
                    {item.selectedVariant && (
                      <span className="inline-block text-[10px] text-[#A86454] font-medium bg-rose-50 px-2 py-0.5 rounded-full mt-0.5">
                        {item.selectedVariant.name}
                      </span>
                    )}
                    <div className="mt-1 font-bold text-xs text-[#2D2421]">
                      Rs. {item.product.price.toLocaleString()}
                    </div>

                    {/* Quantity Selector */}
                    <div className="mt-2 flex items-center space-x-2">
                      <div className="flex items-center border border-stone-300 rounded-full px-2 py-0.5 bg-white text-xs">
                        <button
                          onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                          className="px-1 text-stone-600 hover:text-black font-bold"
                        >
                          -
                        </button>
                        <span className="px-2 font-semibold text-stone-800">{item.quantity}</span>
                        <button
                          onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                          className="px-1 text-stone-600 hover:text-black font-bold"
                        >
                          +
                        </button>
                      </div>

                      <button
                        onClick={() => onRemoveItem(item.id)}
                        className="text-stone-400 hover:text-rose-600 p-1 transition-colors"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="text-right font-bold text-xs text-stone-900 shrink-0">
                    Rs. {(item.product.price * item.quantity).toLocaleString()}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-16 space-y-3">
                <ShoppingBag className="w-12 h-12 text-stone-300 mx-auto" />
                <p className="text-sm font-semibold text-stone-700">Your bag is empty</p>
                <p className="text-xs text-stone-500">
                  Explore our cosmetics collection to add products to your bag.
                </p>
              </div>
            )}
          </div>

          {/* Footer Summary & Checkout Button */}
          {cartItems.length > 0 && (
            <div className="p-6 bg-white border-t border-[#F0E4DC] space-y-3">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-stone-900">
                    Rs. {subtotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Shipping Fee</span>
                  <span className="font-semibold text-stone-900">
                    {subtotal >= freeShippingThreshold ? 'FREE' : 'Rs. 250'}
                  </span>
                </div>
                <div className="flex justify-between text-stone-900 font-bold text-sm pt-2 border-t">
                  <span>Estimated Total</span>
                  <span className="text-[#A86454]">
                    Rs. {(subtotal + (subtotal >= freeShippingThreshold ? 0 : 250)).toLocaleString()}
                  </span>
                </div>
              </div>

              <button
                onClick={onProceedToCheckout}
                className="w-full bg-[#2D2421] hover:bg-[#A86454] text-white py-3.5 rounded-full font-semibold text-xs tracking-wider uppercase transition-all flex items-center justify-center space-x-2 shadow-md"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-[10px] text-center text-stone-400 flex items-center justify-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Instant Order Sync with Inventory ERP Software</span>
              </p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
