import { Category, GenderTarget } from '../types';
import { Layers } from 'lucide-react';

interface CategoryNavProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  selectedGender?: GenderTarget;
  onSelectGender?: (gender: GenderTarget) => void;
  totalProductsCount: number;
}

export default function CategoryNav({
  categories,
  selectedCategory,
  onSelectCategory,
  selectedGender = 'all',
  onSelectGender,
  totalProductsCount,
}: CategoryNavProps) {
  return (
    <div className="py-6 border-b border-[#E8DFD8] bg-[#F8F6F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header & Category Title */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl sm:text-2xl font-display text-[#211261] font-semibold">Explore Product Categories</h2>
              <span className="bg-[#EAF6D8] text-[#5B9915] text-xs px-2.5 py-0.5 rounded-full font-label font-bold border border-[#78C21E]/30">
                {categories.length} Categories
              </span>
            </div>
            <p className="text-xs text-stone-600 mt-1 font-sans">
              Browse top luxury collections and gender-inclusive formulations.
            </p>
          </div>
        </div>

        {/* Category Pills Bar */}
        <div className="flex items-center space-x-2.5 overflow-x-auto pb-2 scrollbar-none">
          {/* All Items Pill */}
          <button
            onClick={() => onSelectCategory('all')}
            className={`px-4 py-2 rounded-full text-xs font-label font-bold uppercase tracking-wider whitespace-nowrap transition-all flex items-center space-x-2 border cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#211261] text-[#78C21E] border-[#211261] shadow-sm'
                : 'bg-white text-[#211261] border-[#E8DFD8] hover:border-[#78C21E] hover:text-[#5B9915]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-[#78C21E]" />
            <span>All Products ({totalProductsCount})</span>
          </button>

          {/* Individual Category Pills */}
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs font-label font-bold uppercase tracking-wider whitespace-nowrap transition-all flex items-center space-x-1.5 border cursor-pointer ${
                  isSelected
                    ? 'bg-[#211261] text-white border-[#211261] shadow-sm'
                    : 'bg-white text-[#211261] border-[#E8DFD8] hover:border-[#78C21E] hover:text-[#5B9915]'
                }`}
              >
                <span>{cat.name}</span>
                {cat.itemCount > 0 && (
                  <span
                    className={`text-[10px] px-2 py-0.2 rounded-full font-bold ${
                      isSelected ? 'bg-[#78C21E] text-[#150B3F]' : 'bg-[#EAF6D8] text-[#5B9915]'
                    }`}
                  >
                    {cat.itemCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

      </div>
    </div>
  );
}
