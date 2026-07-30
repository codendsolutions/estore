import { Product } from '../types';
import { ShoppingBag, Eye, Sparkles, Check } from 'lucide-react';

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
  const discountPercent =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : null;

  const isLowStock = product.stockQuantity > 0 && product.stockQuantity <= product.lowStockThreshold;
  const isOutOfStock = product.stockQuantity <= 0;

  return (
    <div className="group bg-white rounded-2xl border border-[#F0E4DC] hover:border-[#D4B5A5] overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col h-full relative">
      {/* Top Image Container */}
      <div className="relative aspect-square overflow-hidden bg-stone-100 cursor-pointer" onClick={() => onSelectProduct(product)}>
        <img
          src={product.image}
          alt={product.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          referrerPolicy="no-referrer"
        />

        {/* Badges Overlay */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
          {product.targetGender && (
            <span
              className={`font-bold text-[10px] uppercase px-2 py-0.5 rounded-full shadow-xs ${
                product.targetGender === 'women'
                  ? 'bg-rose-500 text-white'
                  : product.targetGender === 'men'
                  ? 'bg-amber-600 text-white'
                  : 'bg-stone-800 text-stone-100'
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
            <span className="bg-rose-600 text-white font-bold text-[10px] uppercase px-2 py-0.5 rounded-full shadow-xs">
              {discountPercent}% OFF
            </span>
          )}
          {product.isBestSeller && (
            <span className="bg-amber-400 text-stone-900 font-bold text-[10px] uppercase px-2 py-0.5 rounded-full shadow-xs flex items-center space-x-1">
              <Sparkles className="w-2.5 h-2.5 fill-current" />
              <span>Best Seller</span>
            </span>
          )}
        </div>

        {/* Stock Badge */}
        <div className="absolute top-3 right-3">
          {isOutOfStock ? (
            <span className="bg-stone-900/80 backdrop-blur-xs text-stone-200 text-[10px] font-semibold px-2 py-0.5 rounded-full">
              Out of Stock
            </span>
          ) : isLowStock ? (
            <span className="bg-amber-500/90 backdrop-blur-xs text-stone-900 text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">
              Only {product.stockQuantity} Left!
            </span>
          ) : (
            <span className="bg-emerald-950/70 backdrop-blur-xs text-emerald-300 text-[10px] font-medium px-2 py-0.5 rounded-full">
              Stock: {product.stockQuantity}
            </span>
          )}
        </div>

        {/* Quick View Button Hover Overlay */}
        <div className="absolute inset-0 bg-stone-900/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-4">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelectProduct(product);
            }}
            className="bg-white/90 hover:bg-white text-stone-900 text-xs font-semibold px-4 py-2 rounded-full shadow-md flex items-center space-x-1.5 transition-transform transform translate-y-2 group-hover:translate-y-0"
          >
            <Eye className="w-3.5 h-3.5 text-stone-700" />
            <span>Quick View</span>
          </button>
        </div>
      </div>

      {/* Content Details */}
      <div className="p-4 flex flex-col flex-1 justify-between bg-white">
        <div>
          {/* Category & SKU */}
          <div className="flex items-center justify-between text-[11px] text-stone-500 mb-1">
            <span className="uppercase font-semibold tracking-wider text-[#A86454]">
              {product.categoryName}
            </span>
            <span className="font-mono text-stone-400 text-[10px]">{product.sku}</span>
          </div>

          {/* Title */}
          <h3
            onClick={() => onSelectProduct(product)}
            className="font-serif text-stone-900 text-sm md:text-base font-semibold line-clamp-2 hover:text-[#A86454] cursor-pointer transition-colors leading-snug"
          >
            {product.title}
          </h3>

          {/* Variants pill if available */}
          {product.variants && product.variants.length > 0 && (
            <div className="mt-2 flex items-center space-x-1">
              <span className="text-[10px] text-stone-500 font-medium">
                {product.variants.length} {product.shadeOrVariantType || 'Variants'} Available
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

        {/* Price & Action */}
        <div className="mt-4 pt-3 border-t border-stone-100 space-y-2.5">
          <div>
            <div className="flex items-baseline space-x-2">
              <span className="text-base font-bold text-[#2D2421]">
                Rs. {product.price.toLocaleString()}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="text-xs text-stone-400 line-through font-normal">
                  Rs. {product.compareAtPrice.toLocaleString()}
                </span>
              )}
            </div>
            <p className="text-[10px] text-emerald-700 font-medium">Taxes included</p>
          </div>

          <button
            disabled={isOutOfStock}
            onClick={() => onAddToCart(product)}
            className={`w-full py-2.5 rounded-full text-xs font-semibold transition-all flex items-center justify-center space-x-1.5 ${
              isOutOfStock
                ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                : isAdded
                ? 'bg-emerald-600 text-white'
                : 'bg-[#2D2421] hover:bg-[#A86454] text-white shadow-xs'
            }`}
            title={isOutOfStock ? 'Product out of stock' : 'Add to Shopping Cart'}
          >
            {isOutOfStock ? (
              <span>Out of Stock</span>
            ) : isAdded ? (
              <>
                <Check className="w-4 h-4 animate-scale-in" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
