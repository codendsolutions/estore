import { useState } from 'react';
import { Product, ProductVariant } from '../types';
import { X, ShoppingBag, Sparkles, ShieldCheck, Check, Search } from 'lucide-react';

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

  const handleAdd = () => {
    if (isOutOfStock) return;
    onAddToCart(product, selectedVariant, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden border border-stone-200 relative animate-scale-in my-8">

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 bg-white/80 hover:bg-white text-stone-700 hover:text-stone-900 p-2 rounded-full shadow-md transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 md:p-8">

          {/* Left Column: Image */}
          <div className="md:col-span-5 flex flex-col items-center">
            <div className="w-full aspect-square rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 relative shadow-sm">
              <img
                src={product.image}
                alt={product.title}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              {product.isBestSeller && (
                <span className="absolute top-3 left-3 bg-amber-400 text-stone-900 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase shadow-xs flex items-center space-x-1">
                  <Sparkles className="w-3 h-3 fill-current" />
                  <span>Best Seller</span>
                </span>
              )}
            </div>

            {/* Live Inventory Status Pill */}
            <div className="w-full mt-3 bg-[#FAF4F0] border border-[#E8DCD5] p-3 rounded-xl flex items-center justify-between text-xs">
              <span className="text-stone-600 font-medium">Warehouse Inventory Status:</span>
              <span className={`font-bold ${isOutOfStock ? 'text-rose-600' : 'text-emerald-700'}`}>
                {isOutOfStock ? 'Out of Stock' : `${currentStock} Units Available`}
              </span>
            </div>
          </div>

          {/* Right Column: Information & Selection */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-4">

            <div>
              {/* Category & SKU */}
              <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
                <span className="uppercase font-semibold text-[#A86454] tracking-wider">
                  {product.categoryName}
                </span>
                <span className="font-mono text-stone-400">SKU: {product.sku}</span>
              </div>

              {/* Title */}
              <h2 className="text-xl md:text-2xl font-serif font-bold text-[#2D2421] leading-tight">
                {product.title}
              </h2>

              {/* Price */}
              <div className="mt-2 flex items-baseline space-x-3">
                <span className="text-2xl font-bold text-[#2D2421]">
                  Rs. {product.price.toLocaleString()}
                </span>
                {product.compareAtPrice && product.compareAtPrice > product.price && (
                  <span className="text-sm text-stone-400 line-through">
                    Rs. {product.compareAtPrice.toLocaleString()}
                  </span>
                )}
              </div>

              {/* Description */}
              <p className="mt-3 text-xs md:text-sm text-stone-600 leading-relaxed">
                {product.description}
              </p>

              {/* Variants Picker */}
              {product.variants && product.variants.length > 0 && (
                <div className="mt-4 pt-3 border-t border-stone-100 space-y-2">
                  <label className="block text-xs font-semibold text-stone-800">
                    Select {product.shadeOrVariantType || 'Shade / Option'}:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((variant) => {
                      const isSelected = selectedVariant?.id === variant.id;
                      return (
                        <button
                          key={variant.id}
                          onClick={() => setSelectedVariant(variant)}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center space-x-2 border transition-all ${
                            isSelected
                              ? 'border-[#A86454] bg-[#FAF2EE] text-[#A86454] shadow-xs'
                              : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                          }`}
                        >
                          {variant.hexColor && (
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-stone-300"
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

              {/* Details Tabs */}
              <div className="mt-5 border-t border-stone-200 pt-3">
                <div className="flex space-x-4 border-b border-stone-200 pb-2 text-xs font-semibold">
                  <button
                    onClick={() => setActiveTab('details')}
                    className={`pb-1 ${activeTab === 'details' ? 'border-b-2 border-[#A86454] text-[#A86454]' : 'text-stone-500'}`}
                  >
                    Product Spec
                  </button>
                  <button
                    onClick={() => setActiveTab('ingredients')}
                    className={`pb-1 ${activeTab === 'ingredients' ? 'border-b-2 border-[#A86454] text-[#A86454]' : 'text-stone-500'}`}
                  >
                    Key Ingredients
                  </button>
                  <button
                    onClick={() => setActiveTab('seo')}
                    className={`pb-1 ${activeTab === 'seo' ? 'border-b-2 border-[#A86454] text-[#A86454]' : 'text-stone-500'}`}
                  >
                    Google SEO Snippet
                  </button>
                </div>

                <div className="mt-2 text-xs text-stone-600">
                  {activeTab === 'details' && (
                    <div className="space-y-1">
                      {product.details?.volumeOrWeight && (
                        <p><span className="font-semibold text-stone-800">Volume:</span> {product.details.volumeOrWeight}</p>
                      )}
                      {product.details?.finish && (
                        <p><span className="font-semibold text-stone-800">Finish:</span> {product.details.finish}</p>
                      )}
                      {product.details?.skinType && (
                        <p><span className="font-semibold text-stone-800">Skin Type:</span> {product.details.skinType}</p>
                      )}
                      {product.details?.howToUse && (
                        <p className="mt-1 bg-stone-50 p-2 rounded-lg border border-stone-200"><span className="font-semibold text-stone-800">How to Apply:</span> {product.details.howToUse}</p>
                      )}
                    </div>
                  )}

                  {activeTab === 'ingredients' && (
                    <p className="bg-amber-50/60 p-2.5 rounded-lg border border-amber-200/60 leading-relaxed text-stone-700">
                      {product.details?.keyIngredients || 'Enriched with botanical extracts and nourishing oils.'}
                    </p>
                  )}

                  {activeTab === 'seo' && (
                    <div className="bg-white border border-stone-200 p-3 rounded-xl space-y-1 font-sans">
                      <div className="flex items-center space-x-1.5 text-[11px] text-emerald-800 font-medium">
                        <Search className="w-3 h-3 text-emerald-600" />
                        <span>https://velvetandvow.com/product/{product.slug}</span>
                      </div>
                      <h4 className="text-xs font-bold text-blue-700 hover:underline">
                        {product.seoTitle || product.title}
                      </h4>
                      <p className="text-[11px] text-stone-600">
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

            {/* Add to Cart Actions */}
            <div className="pt-4 border-t border-stone-200 flex items-center space-x-3">
              {/* Quantity Picker */}
              <div className="flex items-center border border-stone-300 rounded-full px-3 py-1.5 bg-stone-50">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="text-stone-600 font-bold px-1.5 hover:text-stone-900"
                >
                  -
                </button>
                <span className="px-3 font-semibold text-xs text-stone-800">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(currentStock, quantity + 1))}
                  className="text-stone-600 font-bold px-1.5 hover:text-stone-900"
                >
                  +
                </button>
              </div>

              {/* Add Button */}
              <button
                disabled={isOutOfStock}
                onClick={handleAdd}
                className={`flex-1 py-3 px-6 rounded-full text-xs font-semibold transition-all flex items-center justify-center space-x-2 shadow-md ${
                  isOutOfStock
                    ? 'bg-stone-300 text-stone-500 cursor-not-allowed'
                    : added
                    ? 'bg-emerald-700 text-white'
                    : 'bg-[#2D2421] hover:bg-[#A86454] text-white'
                }`}
              >
                {added ? (
                  <>
                    <Check className="w-4 h-4 text-white" />
                    <span>Added to Bag!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Bag - Rs. {(product.price * quantity).toLocaleString()}</span>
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
