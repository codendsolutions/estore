import { useState, useEffect, FormEvent } from 'react';
import { AppView, Category, GenderTarget, Product, CustomerReview } from '../types';
import {
  Sparkles,
  ArrowRight,
  Star,
  Quote,
  X,
  Plus,
  Award,
  ChevronRight,
} from 'lucide-react';
import ProductCard from './ProductCard';
import Hero from './Hero';

interface HomeViewProps {
  categories: Category[];
  products: Product[];
  onNavigateToProducts: (categoryId?: string, gender?: GenderTarget) => void;
  onAddToCart: (product: Product, variant?: any, qty?: number) => void;
  onSelectProduct: (product: Product) => void;
  addedProductId: string | null;
  onNavigateView: (view: AppView) => void;
}

export default function HomeView({
  categories,
  products,
  onNavigateToProducts,
  onAddToCart,
  onSelectProduct,
  addedProductId,
  onNavigateView,
}: HomeViewProps) {
  // Verified Customer Reviews state
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [showAddReviewModal, setShowAddReviewModal] = useState(false);

  // New review form fields
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [newProductTitle, setNewProductTitle] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Fetch verified customer reviews from backend
  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    try {
      const res = await fetch('/api/reviews');
      if (res.ok) {
        const data = await res.json();
        setReviews(data);
      }
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
    }
  };

  const handleAddReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCustomerName || !newComment) return;
    setSubmittingReview(true);

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: newCustomerName,
          location: newLocation || 'Verified Buyer',
          rating: newRating,
          comment: newComment,
          productTitle: newProductTitle || 'Medzar Cosmaceutics',
          isVerified: true,
        }),
      });

      if (res.ok) {
        const addedReview = await res.json();
        setReviews((prev) => [addedReview, ...prev]);
        setShowAddReviewModal(false);
        // Reset form
        setNewCustomerName('');
        setNewLocation('');
        setNewComment('');
        setNewProductTitle('');
      }
    } catch (err) {
      console.error('Failed to submit review:', err);
    } finally {
      setSubmittingReview(false);
    }
  };

  // 1. TOP RATED PRODUCTS (Select Top 4 Highest Rated / Best Rated Products)
  const topRatedProducts = [...products]
    .sort((a, b) => (b.rating || 5) - (a.rating || 5) || (b.reviewCount || 0) - (a.reviewCount || 0))
    .slice(0, 4);

  // 2. OTHER TOP SELLING / FILTERED PRODUCTS (Remaining Best Sellers)
  const topSellingProducts = products
    .filter((p) => !topRatedProducts.some((tr) => tr.id === p.id) && (p.isBestSeller || p.isFeatured))
    .slice(0, 4);

  return (
    <div className="space-y-16 pb-16">
      {/* Brand Revamp Hero Section */}
      <Hero
        onScrollToProducts={(genderFilter) =>
          onNavigateToProducts('all', (genderFilter as GenderTarget) || 'all')
        }
        onOpenTracker={() => onNavigateView('tracker')}
        onOpenInventoryPortal={() => onNavigateView('inventory')}
      />

      {/* Brand Palette & Typography System Card */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl p-8 lg:p-12 border border-[#E8DFD8] swatch-shadow space-y-8">
          <div className="text-center max-w-lg mx-auto">
            <span className="font-label tracked uppercase text-[11px] text-[#5B9915] font-bold">
              Brand System
            </span>
            <h2 className="font-display text-[#211261] text-3xl sm:text-4xl mt-1 font-semibold">
              Palette &amp; Typography
            </h2>
            <p className="text-stone-600 text-xs sm:text-sm mt-2">
              Inspired by the Medzar mark — indigo, leaf-green, and warm quiet neutrals.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
            <div className="rounded-2xl overflow-hidden border border-stone-200 shadow-xs">
              <div className="h-20 bg-[#211261]"></div>
              <div className="p-3 bg-stone-50">
                <div className="text-xs font-bold text-[#211261]">Indigo</div>
                <div className="text-[10px] text-stone-500 font-mono">#211261</div>
              </div>
            </div>
            <div className="rounded-2xl overflow-hidden border border-stone-200 shadow-xs">
              <div className="h-20 bg-[#150B3F]"></div>
              <div className="p-3 bg-stone-50">
                <div className="text-xs font-bold text-[#150B3F]">Indigo Dark</div>
                <div className="text-[10px] text-stone-500 font-mono">#150B3F</div>
              </div>
            </div>
            <div className="rounded-2xl overflow-hidden border border-stone-200 shadow-xs">
              <div className="h-20 bg-[#78C21E]"></div>
              <div className="p-3 bg-stone-50">
                <div className="text-xs font-bold text-[#5B9915]">Leaf Green</div>
                <div className="text-[10px] text-stone-500 font-mono">#78C21E</div>
              </div>
            </div>
            <div className="rounded-2xl overflow-hidden border border-stone-200 shadow-xs">
              <div className="h-20 bg-[#B8923F]"></div>
              <div className="p-3 bg-stone-50">
                <div className="text-xs font-bold text-[#B8923F]">Muted Gold</div>
                <div className="text-[10px] text-stone-500 font-mono">#B8923F</div>
              </div>
            </div>
            <div className="rounded-2xl overflow-hidden border border-stone-200 shadow-xs">
              <div className="h-20 bg-[#F8F6F2]"></div>
              <div className="p-3 bg-stone-50">
                <div className="text-xs font-bold text-stone-800">Cream Neutral</div>
                <div className="text-[10px] text-stone-500 font-mono">#F8F6F2</div>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8 items-center bg-[#FAF8F5] rounded-2xl p-6 sm:p-8 border border-[#E8DFD8]">
            <div>
              <div className="font-label tracked uppercase text-[11px] text-[#5B9915] font-bold mb-1">
                Display Font — Fraunces
              </div>
              <div className="font-display text-4xl sm:text-5xl text-[#211261] leading-tight">
                Aa Bb Cc
              </div>
              <p className="font-display italic text-xl text-[#211261]/70 mt-1">
                Crafted for Women &amp; Men
              </p>
            </div>
            <div>
              <div className="font-label tracked uppercase text-[11px] text-[#5B9915] font-bold mb-1">
                Body &amp; UI — Inter + Jost
              </div>
              <p className="text-stone-700 text-xs sm:text-sm leading-relaxed">
                Pure botanical formulations, velvet cosmetics, and high-performance grooming — set in Inter for readability and Jost for uppercase section labels.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: TOP RATED PRODUCTS (Top 4 Spotlight Products) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#150B3F] interlock-bg text-white rounded-3xl p-6 sm:p-10 border border-[#211261] swatch-shadow relative overflow-hidden">
          <div className="flex flex-col md:flex-row items-start md:items-end justify-between mb-8 gap-4 border-b border-white/10 pb-6">
            <div>
              <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 bg-[#78C21E]/15 text-[#78C21E] border border-[#78C21E]/30 rounded-full font-label text-[11px] font-bold tracking-widest uppercase mb-2">
                <Award className="w-3.5 h-3.5 text-[#78C21E]" />
                <span>TOP 4 TOP RATED SPOTLIGHT</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#F8F6F2]">
                Top Rated Customer Favorites
              </h2>
              <p className="text-xs sm:text-sm text-[#F8F6F2]/70 mt-1 max-w-xl">
                Our highest customer-rated 5-star formulations, dermatologically certified and verified by thousands of customers.
              </p>
            </div>

            <button
              onClick={() => onNavigateToProducts('all')}
              className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] font-label tracked uppercase text-[12px] font-bold px-6 py-3 rounded-full transition-all shadow-md flex items-center space-x-2 shrink-0 cursor-pointer"
            >
              <span>View All Products</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Top Rated 4 Products Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {topRatedProducts.map((prod, idx) => (
              <div key={prod.id} className="relative group">
                <div className="absolute -top-3 left-4 z-20 bg-[#78C21E] text-[#150B3F] font-label font-extrabold text-[10px] uppercase px-3 py-1 rounded-full shadow-lg flex items-center space-x-1 border border-white">
                  <Star className="w-3 h-3 fill-[#150B3F] text-[#150B3F]" />
                  <span>#{idx + 1} TOP RATED</span>
                </div>
                <ProductCard
                  product={prod}
                  onAddToCart={onAddToCart}
                  onSelectProduct={onSelectProduct}
                  isAdded={addedProductId === prod.id}
                />
              </div>
            ))}
          </div>

          {/* Additional Top Selling / Filtered Products Row */}
          {topSellingProducts.length > 0 && (
            <div className="mt-12 pt-8 border-t border-white/10">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-display text-xl font-normal text-[#F8F6F2] flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-[#78C21E]" />
                  <span>More Top Filtered &amp; Best-Selling Items</span>
                </h3>
                <span className="text-xs text-[#F8F6F2]/60 font-medium">Verified Inventory Live</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {topSellingProducts.map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    onAddToCart={onAddToCart}
                    onSelectProduct={onSelectProduct}
                    isAdded={addedProductId === prod.id}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 2: CATEGORIES WISE PRODUCTS SHOWCASE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="font-label tracked uppercase text-[11px] text-[#5B9915] font-bold">
            CATEGORIES WISE CATALOG
          </span>
          <h2 className="font-display text-3xl sm:text-4xl text-[#211261] font-semibold">
            Explore By Category
          </h2>
          <p className="text-xs sm:text-sm text-stone-600">
            Every category is formulated to deliver visible skincare and beauty results.
          </p>
        </div>

        {categories.map((cat) => {
          const categoryProducts = products.filter((p) => p.categoryId === cat.id);
          if (categoryProducts.length === 0) return null;

          return (
            <div key={cat.id} className="bg-white rounded-3xl border border-[#E8DFD8] p-6 sm:p-8 swatch-shadow hover:border-[#78C21E]/50 transition-all">
              {/* Category Header Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F0E8E2] pb-5 mb-6">
                <div className="flex items-center space-x-4">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden border border-[#78C21E]/30 shadow-xs shrink-0">
                    <img
                      src={cat.image || 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=400'}
                      alt={cat.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="font-display text-2xl text-[#211261] font-semibold">{cat.name}</h3>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EAF6D8] text-[#5B9915] border border-[#78C21E]/30">
                        {categoryProducts.length} Items
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5 max-w-xl">{cat.description}</p>
                  </div>
                </div>

                <button
                  onClick={() => onNavigateToProducts(cat.id)}
                  className="inline-flex items-center space-x-1.5 font-label tracked uppercase text-[11px] font-bold text-[#211261] hover:text-[#78C21E] transition-colors py-2 px-4 rounded-full border border-[#211261]/20 hover:border-[#78C21E] shrink-0 self-start sm:self-auto cursor-pointer"
                >
                  <span>Explore {cat.name}</span>
                  <ChevronRight className="w-4 h-4 text-[#78C21E]" />
                </button>
              </div>

              {/* Category Product Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {categoryProducts.slice(0, 4).map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    onAddToCart={onAddToCart}
                    onSelectProduct={onSelectProduct}
                    isAdded={addedProductId === prod.id}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* SECTION 3: VERIFIED CUSTOMER WORDS */}
      <section className="bg-white py-16 border-y border-[#E8DFD8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center space-x-2 font-label tracked uppercase text-[11px] font-bold text-[#5B9915] mb-1">
                <Quote className="w-4 h-4 text-[#78C21E]" />
                <span>VERIFIED CUSTOMER WORDS</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl text-[#211261] font-semibold">
                Real Feedback from Verified Buyers
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Only admin-verified &amp; confirmed purchaser feedback is displayed below.
              </p>
            </div>

            <button
              onClick={() => setShowAddReviewModal(true)}
              className="bg-[#211261] hover:bg-[#150B3F] text-white font-label tracked uppercase text-[11px] font-semibold px-5 py-3 rounded-full shadow-md flex items-center space-x-2 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#78C21E]" />
              <span>Add Verified Review</span>
            </button>
          </div>
        </div>

        {/* Auto Left-to-Right Scrolling Marquee Loop */}
        {reviews.length >= 4 ? (
          <div className="relative w-full overflow-hidden group py-4">
            <div className="animate-marquee-right flex gap-6 px-4">
              {[...reviews, ...reviews].map((rev, i) => (
                <div
                  key={`${rev.id}-${i}`}
                  className="w-[320px] sm:w-[380px] shrink-0 bg-[#F8F6F2] p-6 rounded-2xl border border-[#E8DFD8] swatch-shadow space-y-4 hover:border-[#78C21E] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1 text-[#78C21E]">
                      {[...Array(rev.rating || 5)].map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-[#78C21E] text-[#78C21E]" />
                      ))}
                    </div>
                    {rev.isVerified && (
                      <span className="text-[10px] font-bold uppercase text-[#5B9915] bg-[#EAF6D8] px-2 py-0.5 rounded-full border border-[#78C21E]/30">
                        ✓ Verified Purchase
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-stone-800 leading-relaxed italic font-display">
                    "{rev.comment}"
                  </p>

                  <div className="flex items-center space-x-3 pt-3 border-t border-stone-200">
                    <div className={`w-9 h-9 rounded-full ${rev.avatarBgColor || 'bg-[#211261] text-[#78C21E]'} font-bold text-xs flex items-center justify-center shrink-0`}>
                      {rev.avatarInitials}
                    </div>
                    <div>
                      <h5 className="font-bold text-xs text-stone-900">{rev.customerName}</h5>
                      <span className="text-[10px] text-stone-500 block">{rev.location} • {rev.productTitle}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Grid fallback if fewer than 4 reviews */
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {reviews.map((rev) => (
              <div key={rev.id} className="bg-[#F8F6F2] p-6 rounded-2xl border border-[#E8DFD8] swatch-shadow space-y-4">
                <div className="flex items-center space-x-1 text-[#78C21E]">
                  {[...Array(rev.rating || 5)].map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-[#78C21E] text-[#78C21E]" />
                  ))}
                </div>
                <p className="text-xs sm:text-sm text-stone-800 leading-relaxed italic font-display">"{rev.comment}"</p>
                <div className="flex items-center space-x-3 pt-3 border-t border-stone-200">
                  <div className={`w-9 h-9 rounded-full ${rev.avatarBgColor || 'bg-[#211261] text-[#78C21E]'} font-bold text-xs flex items-center justify-center`}>
                    {rev.avatarInitials}
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-stone-900">{rev.customerName}</h5>
                    <span className="text-[10px] text-stone-500">{rev.location}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ADMIN ADD REVIEW MODAL */}
      {showAddReviewModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden animate-scale-in">
            <div className="bg-[#211261] text-white p-6 relative">
              <button
                onClick={() => setShowAddReviewModal(false)}
                className="absolute top-5 right-5 text-stone-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="font-display text-xl font-bold text-[#F8F6F2]">
                Add Verified Customer Review
              </h3>
              <p className="text-xs text-[#F8F6F2]/70">
                Admin tool: add curated customer feedback to display on storefront.
              </p>
            </div>

            <form onSubmit={handleAddReviewSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Customer Name *</label>
                <input
                  type="text"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  placeholder="e.g. Ayesha Khan"
                  className="w-full bg-[#FAF8F5] border border-[#E2D8CF] rounded-xl py-2 px-3 text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Location</label>
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="e.g. Islamabad"
                    className="w-full bg-[#FAF8F5] border border-[#E2D8CF] rounded-xl py-2 px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Star Rating</label>
                  <select
                    value={newRating}
                    onChange={(e) => setNewRating(Number(e.target.value))}
                    className="w-full bg-[#FAF8F5] border border-[#E2D8CF] rounded-xl py-2 px-3 text-xs"
                  >
                    <option value={5}>5 Stars ⭐⭐⭐⭐⭐</option>
                    <option value={4}>4 Stars ⭐⭐⭐⭐</option>
                    <option value={3}>3 Stars ⭐⭐⭐</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Product Title</label>
                <input
                  type="text"
                  value={newProductTitle}
                  onChange={(e) => setNewProductTitle(e.target.value)}
                  placeholder="e.g. Velvet Rose Satin Lipstick"
                  className="w-full bg-[#FAF8F5] border border-[#E2D8CF] rounded-xl py-2 px-3 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">Review Comment *</label>
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows={3}
                  placeholder="Enter verified words from customer..."
                  className="w-full bg-[#FAF8F5] border border-[#E2D8CF] rounded-xl p-3 text-xs"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] py-3 rounded-full text-xs font-bold uppercase tracking-wider transition-all"
              >
                {submittingReview ? 'Publishing...' : 'Publish Verified Review'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SECTION 4: NEWSLETTER - JOIN THE VELVET CLUB */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#211261] interlock-bg text-white rounded-3xl p-8 sm:p-14 text-center space-y-6 relative overflow-hidden swatch-shadow">
          <div className="max-w-2xl mx-auto space-y-3 relative z-10">
            <span className="font-label tracked uppercase text-[11px] text-[#78C21E] font-bold">
              Join The Velvet Club
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#F8F6F2]">
              Enjoy 10% Off Your First Order
            </h2>
            <p className="text-xs sm:text-sm text-[#F8F6F2]/70 leading-relaxed">
              Subscribe to receive private sales alerts, new product launches for men &amp; women, and dermatologist skincare tips.
            </p>

            <form onSubmit={(e) => e.preventDefault()} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto pt-4">
              <input
                type="email"
                placeholder="Enter your email address..."
                className="flex-1 bg-white/10 border border-[#F8F6F2]/20 rounded-full px-5 py-3 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#78C21E]"
                required
              />
              <button
                type="submit"
                className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] font-label tracked uppercase text-[12px] font-bold px-7 py-3.5 rounded-full transition-all cursor-pointer shrink-0"
              >
                Claim Discount
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
