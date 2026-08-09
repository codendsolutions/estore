import { useState } from 'react';
import { Product, ProductVariant } from '../types';
import { X, ShoppingBag, Sparkles, Check, Search, ShieldCheck, Truck, RefreshCw } from 'lucide-react';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, variant?: ProductVariant, quantity?: number) => void;
}

export default function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(
    product?.variants?.[0]
  );
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'ingredients' | 'seo'>('details');

  if (!product) return null;

  const currentStock = selectedVariant ? selectedVariant.stock : product.stockQuantity;
  const isOutOfStock = currentStock <= 0;

  const discountPercent =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : null;

  const handleAdd = () => {
    if (isOutOfStock) return;
    onAddToCart(product, selectedVariant, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-2xl md:rounded-3xl max-w-5xl w-full max-h-[95vh] md:max-h-[90vh] shadow-2xl border border-stone-200 relative animate-scale-in my-auto flex flex-col overflow-hidden">

        {/* Top Header Bar with Close Button */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-stone-100 bg-stone-50/80 backdrop-blur-xs sticky top-0 z-20">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#150B3F] font-mono">
              Product Overview
            </span>
            <span className="text-stone-300">•</span>
            <span className="text-xs text-stone-500 font-mono">SKU: {product.sku}</span>
          </div>
          <button
            onClick={onClose}
            className="bg-white hover:bg-stone-200 text-stone-700 hover:text-stone-900 p-2 rounded-full border border-stone-200 shadow-xs transition-all cursor-pointer"
            aria-label="Close detail modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Content Body */}
        <div className="overflow-y-auto p-5 sm:p-6 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 flex-1">

          {/* Left Column: Image & Stock */}
          <div className="md:col-span-5 flex flex-col space-y-4">
            <div className="w-full aspect-square rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 relative shadow-sm group">
              <img
                src={product.image}
                alt={product.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
                {product.isBestSeller && (
                  <span className="bg-amber-400 text-stone-900 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase shadow-xs flex items-center space-x-1">
                    <Sparkles className="w-3 h-3 fill-current" />
                    <span>Best Seller</span>
                  </span>
                )}
                {discountPercent && (
                  <span className="bg-[#78C21E] text-[#150B3F] text-[10px] font-bold px-2.5 py-1 rounded-full uppercase shadow-xs">
                    {discountPercent}% OFF
                  </span>
                )}
              </div>
            </div>

            {/* Warehouse Inventory Status Pill */}
            <div className="w-full bg-[#FAF4F0] border border-[#E8DCD5] p-3 px-4 rounded-xl flex items-center justify-between text-xs shadow-2xs">
              <span className="text-stone-600 font-medium">Warehouse Status:</span>
              <span className={`font-bold ${isOutOfStock ? 'text-rose-600' : 'text-emerald-700'} flex items-center space-x-1.5`}>
                <span className={`w-2 h-2 rounded-full ${isOutOfStock ? 'bg-rose-500 animate-ping' : 'bg-emerald-500'}`} />
                <span>{isOutOfStock ? 'Out of Stock' : `${currentStock} Units Available`}</span>
              </span>
            </div>

            {/* Guarantees Badges */}
            <div className="grid grid-cols-2 gap-2 text-[11px] text-stone-600 pt-1">
              <div className="flex items-center space-x-2 bg-stone-50 p-2.5 rounded-lg border border-stone-100">
                <Truck className="w-4 h-4 text-[#78C21E] shrink-0" />
                <span>Fast Nationwide Delivery</span>
              </div>
              <div className="flex items-center space-x-2 bg-stone-50 p-2.5 rounded-lg border border-stone-100">
                <ShieldCheck className="w-4 h-4 text-[#150B3F] shrink-0" />
                <span>100% Authentic Product</span>
              </div>
            </div>
          </div>

          {/* Right Column: Title, Price, Description, Variants & Tabs */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-5">

            <div className="space-y-4">
              {/* Category */}
              <div>
                <span className="text-xs uppercase font-bold tracking-wider text-[#A86454] bg-[#FAF2EE] px-2.5 py-1 rounded-md border border-[#F3E5DE]">
                  {product.categoryName}
                </span>
              </div>

              {/* Title */}
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#2D2421] leading-tight">
                {product.title}
              </h2>

              {/* Price Row */}
              <div className="flex items-baseline space-x-3 bg-stone-50 p-3 rounded-xl border border-stone-100">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#150B3F]">
                  Rs. {product.price.toLocaleString()}
                </span>
                {product.compareAtPrice && product.compareAtPrice > product.price && (
                  <span className="text-base text-stone-400 line-through font-medium">
                    Rs. {product.compareAtPrice.toLocaleString()}
                  </span>
                )}
              </div>

              {/* Description */}
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                {product.description}
              </p>

              {/* Variants Selector */}
              {product.variants && product.variants.length > 0 && (
                <div className="pt-2 space-y-2">
                  <label className="block text-xs font-bold text-stone-800 uppercase tracking-wide">
                    Select {product.shadeOrVariantType || 'Shade / Option'}:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((variant) => {
                      const isSelected = selectedVariant?.id === variant.id;
                      return (
                        <button
                          key={variant.id}
                          onClick={() => setSelectedVariant(variant)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center space-x-2 border transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#150B3F] bg-[#150B3F] text-white shadow-sm'
                              : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                          }`}
                        >
                          {variant.hexColor && (
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0"
                              style={{ backgroundColor: variant.hexColor }}
                            />
                          )}
                          <span>{variant.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tabs Section */}
              <div className="pt-3 border-t border-stone-200">
                <div className="flex space-x-4 border-b border-stone-200 pb-2 text-xs font-bold">
                  <button
                    onClick={() => setActiveTab('details')}
                    className={`pb-1.5 transition-colors cursor-pointer ${activeTab === 'details' ? 'border-b-2 border-[#150B3F] text-[#150B3F]' : 'text-stone-400 hover:text-stone-600'}`}
                  >
                    Product Spec
                  </button>
                  <button
                    onClick={() => setActiveTab('ingredients')}
                    className={`pb-1.5 transition-colors cursor-pointer ${activeTab === 'ingredients' ? 'border-b-2 border-[#150B3F] text-[#150B3F]' : 'text-stone-400 hover:text-stone-600'}`}
                  >
                    Key Ingredients
                  </button>
                  <button
                    onClick={() => setActiveTab('seo')}
                    className={`pb-1.5 transition-colors cursor-pointer ${activeTab === 'seo' ? 'border-b-2 border-[#150B3F] text-[#150B3F]' : 'text-stone-400 hover:text-stone-600'}`}
                  >
                    Google SEO Snippet
                  </button>
                </div>

                <div className="mt-3 text-xs text-stone-600 min-h-[60px]">
                  {activeTab === 'details' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-stone-50 p-3 rounded-xl border border-stone-200/80">
                      {product.details?.volumeOrWeight && (
                        <p><span className="font-bold text-stone-800">Volume:</span> {product.details.volumeOrWeight}</p>
                      )}
                      {product.details?.finish && (
                        <p><span className="font-bold text-stone-800">Finish:</span> {product.details.finish}</p>
                      )}
                      {product.details?.skinType && (
                        <p><span className="font-bold text-stone-800">Skin Type:</span> {product.details.skinType}</p>
                      )}
                      {product.details?.howToUse && (
                        <p className="col-span-full pt-1"><span className="font-bold text-stone-800">How to Apply:</span> {product.details.howToUse}</p>
                      )}
                    </div>
                  )}

                  {activeTab === 'ingredients' && (
                    <p className="bg-amber-50/80 p-3 rounded-xl border border-amber-200/80 leading-relaxed text-stone-800 font-medium">
                      {product.details?.keyIngredients || 'Enriched with natural botanical extracts, vitamins, and deeply nourishing skin oils.'}
                    </p>
                  )}

                  {activeTab === 'seo' && (
                    <div className="bg-white border border-stone-200 p-3 rounded-xl space-y-1 font-sans shadow-2xs">
                      <div className="flex items-center space-x-1.5 text-[11px] text-emerald-800 font-medium">
                        <Search className="w-3 h-3 text-emerald-600" />
                        <span>https://medzar.com/product/{product.slug}</span>
                      </div>
                      <h4 className="text-xs font-bold text-blue-700 hover:underline">
                        {product.seoTitle || product.title}
                      </h4>
                      <p className="text-[11px] text-stone-600 line-clamp-2">
                        {product.seoDescription || product.description}
                      </p>
                      <div className="text-[10px] text-amber-700 font-semibold flex items-center space-x-2 pt-1">
                        <span>Rating: 4.9 ★★★★★ (142 reviews)</span>
                        <span>• In Stock: PKR {product.price}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Action Bar (Quantity & Add to Bag Button) */}
            <div className="pt-4 border-t border-stone-200 flex items-center space-x-3 bg-white sticky bottom-0 z-10">
              {/* Quantity Selector */}
              <div className="flex items-center border border-stone-300 rounded-full px-3 py-2 bg-stone-50 shrink-0">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="text-stone-600 font-bold px-2 hover:text-stone-900 cursor-pointer text-sm"
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span className="px-3 font-bold text-xs text-stone-900 font-mono">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(currentStock, quantity + 1))}
                  className="text-stone-600 font-bold px-2 hover:text-stone-900 cursor-pointer text-sm"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              {/* Add to Bag Button (Shortened without price) */}
              <button
                disabled={isOutOfStock}
                onClick={handleAdd}
                className={`flex-1 py-3.5 px-6 rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center space-x-2 shadow-md cursor-pointer ${
                  isOutOfStock
                    ? 'bg-stone-300 text-stone-500 cursor-not-allowed shadow-none'
                    : added
                    ? 'bg-emerald-700 text-white'
                    : 'bg-[#150B3F] hover:bg-[#25156a] text-white hover:scale-[1.01]'
                }`}
              >
                {added ? (
                  <>
                    <Check className="w-4.5 h-4.5 text-white" />
                    <span>Added to Bag!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4.5 h-4.5" />
                    <span>Add to Bag</span>
                  </>
                )}
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
