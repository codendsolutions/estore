import { useState } from 'react';
import { Product } from '../types';
import { ShoppingBag, Eye, Sparkles, Check, Heart, Star } from 'lucide-react';

interface ProductCardProps {
  key?: string | number;
  product: Product;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  isAdded: boolean;
}

export default function ProductCard({
  product,
  onAddToCart,
  onSelectProduct,
  isAdded,
}: ProductCardProps) {
  const [isWishlisted, setIsWishlisted] = useState(false);

  const discountPercent =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : null;

  const isLowStock = product.stockQuantity > 0 && product.stockQuantity <= product.lowStockThreshold;
  const isOutOfStock = product.stockQuantity <= 0;

  return (
    <div className="group bg-white rounded-2xl border border-[#EBE3DC] hover:border-amber-400/80 overflow-hidden shadow-xs hover:shadow-2xl hover:shadow-amber-950/10 transition-all duration-300 flex flex-col h-full relative">
      {/* Top Image Container (4:5 Ratio) */}
      <div className="relative aspect-4/5 overflow-hidden bg-[#FAF6F0] cursor-pointer" onClick={() => onSelectProduct(product)}>
        <img
          src={product.image}
          alt={product.title}
          className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
          referrerPolicy="no-referrer"
        />

        {/* Top Floating Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start z-10">
          {product.isBestSeller && (
            <span className="bg-[#78C21D] text-stone-950 font-extrabold text-[10px] uppercase px-2.5 py-0.5 rounded-full shadow-md flex items-center space-x-1 tracking-wider">
              <Sparkles className="w-3 h-3 fill-stone-950 text-stone-950" />
              <span>Best Seller</span>
            </span>
          )}
          {product.targetGender && (
            <span
              className={`font-bold text-[10px] uppercase px-2.5 py-0.5 rounded-full shadow-xs tracking-wider ${
                product.targetGender === 'women'
                  ? 'bg-rose-950/90 text-rose-200 border border-rose-800/60'
                  : product.targetGender === 'men'
                  ? 'bg-stone-900/90 text-amber-300 border border-amber-800/60'
                  : 'bg-stone-900/90 text-stone-200 border border-stone-700'
              }`}
            >
              {product.targetGender === 'women'
                ? 'For Her'
                : product.targetGender === 'men'
                ? 'For Him'
                : 'Unisex'}
            </span>
          )}
          {discountPercent && (
            <span className="bg-[#A86454] text-white font-extrabold text-[10px] uppercase px-2.5 py-0.5 rounded-full shadow-xs tracking-wider">
              {discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Top Right Wishlist & Stock Indicators */}
        <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5 z-10">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsWishlisted(!isWishlisted);
            }}
            className={`p-2 rounded-full backdrop-blur-md transition-all ${
              isWishlisted
                ? 'bg-rose-500 text-white shadow-md'
                : 'bg-white/80 hover:bg-white text-stone-700 hover:text-rose-600 shadow-xs'
            }`}
            aria-label="Wishlist item"
          >
            <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>

          {isOutOfStock ? (
            <span className="bg-stone-950/90 backdrop-blur-md text-stone-300 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-stone-800">
              Sold Out
            </span>
          ) : isLowStock ? (
            <span className="bg-amber-500/95 backdrop-blur-md text-stone-950 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shadow-xs animate-pulse">
              {product.stockQuantity} Left
            </span>
          ) : null}
        </div>

        {/* Quick View Hover Overlay */}
        <div className="absolute inset-0 bg-stone-950/25 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center p-4">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelectProduct(product);
            }}
            className="bg-white/95 hover:bg-white text-stone-950 text-xs font-bold px-4 py-2.5 rounded-full shadow-xl flex items-center space-x-2 transition-all transform translate-y-3 group-hover:translate-y-0 border border-amber-200"
          >
            <Eye className="w-3.5 h-3.5 text-amber-700" />
            <span>Quick View</span>
          </button>
        </div>
      </div>

      {/* Product Content Details */}
      <div className="p-4 flex flex-col flex-1 justify-between bg-white">
        <div>
          {/* Category & Rating Row */}
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="uppercase font-bold tracking-widest text-[#A86454] text-[10px]">
              {product.categoryName}
            </span>
            <div className="flex items-center space-x-1 text-amber-500 text-[11px] font-semibold">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span>{product.rating || 4.9}</span>
              <span className="text-stone-400 text-[10px]">({product.reviewCount || 42})</span>
            </div>
          </div>

          {/* Title */}
          <h3
            onClick={() => onSelectProduct(product)}
            className="font-serif text-[#1A1615] text-base md:text-lg font-bold line-clamp-2 hover:text-amber-700 cursor-pointer transition-colors leading-snug tracking-tight"
          >
            {product.title}
          </h3>

          {/* Variants summary */}
          {product.variants && product.variants.length > 0 && (
            <div className="mt-2 flex items-center space-x-1.5">
              <span className="text-[10px] text-stone-500 font-medium">
                {product.variants.length} {product.shadeOrVariantType || 'Options'}
              </span>
              <div className="flex -space-x-1">
                {product.variants.slice(0, 3).map((v) => (
                  <span
                    key={v.id}
                    className="w-2.5 h-2.5 rounded-full border border-white shadow-xs"
                    style={{ backgroundColor: v.hexColor || '#E8DCD5' }}
                    title={v.name}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Price & Add to Cart Footer */}
        <div className="mt-4 pt-3 border-t border-[#F3EFEA] flex items-center justify-between">
          <div>
            <div className="flex items-baseline space-x-2">
              <span className="font-serif text-lg font-bold text-[#1A1615]">
                Rs. {product.price.toLocaleString()}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="text-xs text-stone-400 line-through font-normal">
                  Rs. {product.compareAtPrice.toLocaleString()}
                </span>
              )}
            </div>
            <p className="text-[10px] text-emerald-700 font-semibold">In Stock &amp; Taxes Included</p>
          </div>

          <button
            disabled={isOutOfStock}
            onClick={() => onAddToCart(product)}
            className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all flex items-center space-x-1.5 shadow-sm ${
              isOutOfStock
                ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                : isAdded
                ? 'bg-[#78C21D] text-stone-950 font-extrabold'
                : 'bg-[#211261] hover:bg-[#180c4a] text-[#78C21D] hover:text-white border border-[#211261]'
            }`}
            aria-label="Add to cart"
            title={isOutOfStock ? 'Product out of stock' : 'Add to Shopping Cart'}
          >
            {isAdded ? (
              <>
                <Check className="w-3.5 h-3.5 text-stone-950 animate-scale-in" />
                <span>Added!</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5 text-[#78C21D]" />
                <span>Add</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

