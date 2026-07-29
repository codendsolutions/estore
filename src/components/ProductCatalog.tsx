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
      list = list.filter((p) => p.categoryId === selectedCategory || p.categoryName.toLowerCase() === selectedCategory.toLowerCase());
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q)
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
    <section ref={catalogRef} className="py-10 bg-[#FFFDF9] min-h-[600px]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

        {/* Gender Filter Tabs (For Women / For Men / Unisex / All) */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-[#FAF4F0] p-3 rounded-2xl border border-[#E8DCD5]">
          <div className="flex items-center space-x-2 text-xs font-bold text-stone-700">
            <Filter className="w-4 h-4 text-[#A86454]" />
            <span>Target Audience:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'All Items' },
              { id: 'women', label: "Women's Beauty & Makeup" },
              { id: 'men', label: "Men's Grooming" },
              { id: 'unisex', label: 'Unisex Essentials' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleGenderChange(tab.id as GenderTarget)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  activeGender === tab.id
                    ? 'bg-[#1F1917] text-white shadow-xs'
                    : 'bg-white text-stone-700 hover:bg-stone-200/80 border border-stone-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Toolbar Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#F0E4DC]">
          <div>
            <h3 className="text-lg font-serif text-[#2D2421] font-semibold flex items-center gap-2">
              <span>Collection Catalog</span>
              <span className="text-xs bg-[#F3E5DC] text-[#7A4D40] px-2.5 py-0.5 rounded-full font-mono">
                {filteredProducts.length} Items
              </span>
            </h3>
            {searchQuery && (
              <p className="text-xs text-stone-500 mt-0.5">
                Showing search results for &quot;<span className="font-semibold">{searchQuery}</span>&quot;
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Stock Filter Toggle */}
            <label className="flex items-center space-x-2 text-xs text-stone-700 bg-white border border-[#E8DCD5] px-3 py-1.5 rounded-full cursor-pointer hover:border-[#C88A78]">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
                className="rounded text-[#A86454] focus:ring-[#A86454]"
              />
              <span>In Stock Only</span>
            </label>

            {/* Sort Dropdown */}
            <div className="flex items-center space-x-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500" />
              <select
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="bg-white border border-[#E8DCD5] rounded-full px-3 py-1.5 text-xs text-stone-800 font-medium focus:outline-none focus:ring-1 focus:ring-[#A86454]"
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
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
          <div className="text-center py-16 bg-[#FAF4F0] rounded-3xl border border-dashed border-[#E4D1C5] max-w-xl mx-auto p-8 space-y-4">
            <PackageX className="w-12 h-12 text-stone-400 mx-auto" />
            <h4 className="text-lg font-serif text-stone-800 font-semibold">No Items Found</h4>
            <p className="text-xs text-stone-500 max-w-md mx-auto">
              We couldn&apos;t find any items matching your selected gender/category filters or search query. Try clearing filters or adding items via the Inventory Module.
            </p>
          </div>
        )}

      </div>
    </section>
  );
}
