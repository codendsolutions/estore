import { useState, useMemo, RefObject } from 'react';
import { GenderTarget, Product } from '../types';
import ProductCard from './ProductCard';
import { SlidersHorizontal, PackageX, Filter } from 'lucide-react';

interface ProductCatalogProps {
  products: Product[];
  selectedCategory: string;
  searchQuery: string;
  selectedGender?: GenderTarget;
  onSelectGender?: (gender: GenderTarget) => void;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  addedProductId: string | null;
  catalogRef?: RefObject<HTMLDivElement | null>;
}

export default function ProductCatalog({
  products,
  selectedCategory,
  searchQuery,
  selectedGender = 'all',
  onSelectGender,
  onAddToCart,
  onSelectProduct,
  addedProductId,
  catalogRef,
}: ProductCatalogProps) {
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'best-selling'>('featured');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [localGender, setLocalGender] = useState<GenderTarget>(selectedGender);

  const activeGender = onSelectGender ? selectedGender : localGender;

  const filteredProducts = useMemo(() => {
    let list = [...products];

    // Gender filter
    if (activeGender !== 'all') {
      list = list.filter((p) => p.targetGender === activeGender || p.targetGender === 'unisex');
    }

    // Category filter
    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.categoryId === selectedCategory || (p.categoryName || '').toLowerCase() === (selectedCategory || '').toLowerCase());
    }

    // Search query
    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          (p.title || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.categoryName || '').toLowerCase().includes(q)
      );
    }

    // In Stock filter
    if (onlyInStock) {
      list = list.filter((p) => p.stockQuantity > 0);
    }

    // Sorting
    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'best-selling') {
      list.sort((a, b) => (b.isBestSeller ? 1 : 0) - (a.isBestSeller ? 1 : 0));
    }

    return list;
  }, [products, selectedCategory, searchQuery, activeGender, onlyInStock, sortBy]);

  const handleGenderChange = (g: GenderTarget) => {
    if (onSelectGender) {
      onSelectGender(g);
    } else {
      setLocalGender(g);
    }
  };

  return (
    <section ref={catalogRef} className="py-10 bg-[#F8F6F2] min-h-[600px]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

        {/* Toolbar Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#E8DFD8]">
          <div>
            <h3 className="text-lg font-display text-[#211261] font-semibold flex items-center gap-2">
              <span>Collection Catalog</span>
              <span className="text-xs bg-[#EAF6D8] text-[#5B9915] border border-[#78C21E]/30 px-2.5 py-0.5 rounded-full font-label font-bold">
                {filteredProducts.length} Items
              </span>
            </h3>
            {searchQuery && (
              <p className="text-xs text-stone-600 mt-0.5">
                Showing search results for &quot;<span className="font-semibold text-[#211261]">{searchQuery}</span>&quot;
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Stock Filter Toggle */}
            <label className="flex items-center space-x-2 text-xs font-label font-semibold text-[#211261] bg-white border border-[#E8DFD8] px-3.5 py-1.5 rounded-full cursor-pointer hover:border-[#78C21E] shadow-xs">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
                className="rounded text-[#78C21E] focus:ring-[#78C21E] accent-[#78C21E]"
              />
              <span>In Stock Only</span>
            </label>

            {/* Sort Dropdown */}
            <div className="flex items-center space-x-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#5B9915]" />
              <select
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="bg-white border border-[#E8DFD8] rounded-full px-3.5 py-1.5 text-xs text-[#211261] font-label font-bold focus:outline-none focus:border-[#78C21E] shadow-xs"
              >
                <option value="featured">Sort by Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="best-selling">Best Sellers</option>
              </select>
            </div>
          </div>
        </div>

        {/* Grid Display */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6 lg:gap-8">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
                onSelectProduct={onSelectProduct}
                isAdded={addedProductId === product.id}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-3xl border border-[#E8DFD8] swatch-shadow max-w-xl mx-auto p-8 space-y-4">
            <PackageX className="w-12 h-12 text-[#78C21E] mx-auto" />
            <h4 className="text-xl font-display text-[#211261] font-semibold">No Items Found</h4>
            <p className="text-xs text-stone-600 max-w-md mx-auto">
              We couldn&apos;t find any items matching your selected gender/category filters or search query. Try clearing filters or adding items via the Inventory Module.
            </p>
          </div>
        )}

      </div>
    </section>
  );
}
