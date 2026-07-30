import { useState, FormEvent } from 'react';
import { Category } from '../types';
import { Sparkles, Plus, Check, Layers } from 'lucide-react';

interface CategoryNavProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  onAddCategory: (newCategory: { name: string; description?: string }) => void;
  totalProductsCount: number;
}

export default function CategoryNav({
  categories,
  selectedCategory,
  onSelectCategory,
  onAddCategory,
  totalProductsCount,
}: CategoryNavProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    onAddCategory({ name: catName.trim(), description: catDesc.trim() });
    setCatName('');
    setCatDesc('');
    setShowAddModal(false);
  };

  return (
    <div className="py-6 border-b border-[#F0E4DC] bg-[#FFFDF9]">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 lg:px-6">

        {/* Header & Category Title */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl sm:text-2xl font-serif text-[#2D2421]">Explore Product Categories</h2>
              <span className="bg-rose-100 text-rose-800 text-xs px-2.5 py-0.5 rounded-full font-medium">
                {categories.length} Categories
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-1">
              Flexible category architecture. Add new item categories anytime for future expansion.
            </p>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-1.5 bg-[#F5EAE2] hover:bg-[#EBDCD2] text-[#4A3831] border border-[#E0D0C5] text-xs font-semibold px-3.5 py-2 rounded-full transition-all shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 text-amber-700" />
            <span>Add New Category</span>
          </button>
        </div>

        {/* Category Pills Bar */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none">
          {/* All Items Pill */}
          <button
            onClick={() => onSelectCategory('all')}
            className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all flex items-center space-x-2 border ${
              selectedCategory === 'all'
                ? 'bg-[#2D2421] text-white border-[#2D2421] shadow-sm'
                : 'bg-white text-stone-700 border-[#E8DCD5] hover:border-[#C88A78]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>All Products ({totalProductsCount})</span>
          </button>

          {/* Individual Category Pills */}
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all flex items-center space-x-1.5 border ${
                  isSelected
                    ? 'bg-[#A86454] text-white border-[#A86454] shadow-sm'
                    : 'bg-white text-stone-700 border-[#E8DCD5] hover:border-[#C88A78]'
                }`}
              >
                <span>{cat.name}</span>
                {cat.itemCount > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'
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

      {/* Modal: Add New Category Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-stone-100 space-y-4 animate-scale-in">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-amber-600" />
                <h3 className="text-lg font-serif text-stone-900 font-semibold">Add New Category</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-stone-400 hover:text-stone-600 p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-stone-500">
              Expand your store beyond cosmetics! Add categories like Bags, Jewelry, Clothing, Accessories, or Health Items.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g., Organic Oils, Fragrances, Leather Bags"
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#A86454]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Description (Optional)</label>
                <textarea
                  rows={2}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Brief summary of items in this category..."
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#A86454]"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-stone-600 hover:text-stone-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#2D2421] hover:bg-[#A86454] text-white px-5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center space-x-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Create Category</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
