import { useState, useEffect, FormEvent } from 'react';
import { AppView, Category, GenderTarget, Product, CustomerReview } from '../types';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Truck,
  Star,
  CheckCircle,
  UserCheck,
  Award,
  Plus,
  MessageSquare,
  Quote,
  X,
  Layers,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import ProductCard from './ProductCard';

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
          productTitle: newProductTitle || 'Velvet & Vow Cosmetics',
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
      {/* Editorial Luxury Hero Section */}
      <section className="relative bg-[#12100E] text-white overflow-hidden border-b border-amber-900/30">
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-10 w-[400px] h-[400px] bg-rose-900/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          <div className="lg:col-span-7 space-y-7 text-center lg:text-left">
            <div className="inline-flex items-center space-x-2 bg-stone-900/90 border border-amber-500/30 px-4 py-1.5 rounded-full text-xs font-bold tracking-[0.15em] uppercase text-amber-300 shadow-md">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span>HIGH-PERFORMANCE BOTANICAL FORMULATIONS</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.12] text-white">
              Redefining High-Performance Beauty &amp; Grooming. <br />
              <span className="italic font-normal text-gold-gradient">Crafted for Women &amp; Men.</span>
            </h1>

            <p className="text-stone-300 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto lg:mx-0 font-sans">
              Explore pure botanical formulations, velvet cosmetics, and high-performance male grooming essentials. Seamlessly synced live with our inventory warehouse system.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3.5">
              <button
                onClick={() => onNavigateToProducts('all', 'women')}
                className="bg-[#A86454] hover:bg-[#915243] text-white px-7 py-3.5 rounded-full text-xs font-bold tracking-widest uppercase transition-all shadow-xl hover:shadow-rose-950/40 flex items-center space-x-2 border border-rose-400/30"
              >
                <span>Women's Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => onNavigateToProducts('all', 'men')}
                className="bg-stone-900 hover:bg-stone-800 text-amber-200 border border-amber-500/40 px-7 py-3.5 rounded-full text-xs font-bold tracking-widest uppercase transition-all shadow-lg flex items-center space-x-2"
              >
                <span>Men's Grooming</span>
                <UserCheck className="w-4 h-4 text-amber-400" />
              </button>

              <button
                onClick={() => onNavigateToProducts('all', 'all')}
                className="bg-stone-950 hover:bg-stone-900 text-stone-300 border border-stone-800 px-6 py-3.5 rounded-full text-xs font-bold tracking-widest uppercase transition-all"
              >
                Explore All Items
              </button>
            </div>

            <div className="pt-6 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-stone-400 border-t border-stone-800/80">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-stone-300 font-medium">Real-Time Warehouse Sync</span>
              </div>
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-stone-300 font-medium">100% Dermatologist Approved</span>
              </div>
              <div className="flex items-center space-x-2">
                <Truck className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-stone-300 font-medium">Express Courier COD</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <div className="relative group overflow-hidden rounded-2xl shadow-2xl border border-amber-900/30 aspect-3/4">
                  <img
                    src="https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=800"
                    alt="Women Beauty"
                    className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent p-4 flex flex-col justify-end">
                    <span className="text-[10px] uppercase font-bold text-rose-300 tracking-widest">For Her</span>
                    <h3 className="text-sm font-serif font-bold text-white">Velvet Satin Lips &amp; Glow</h3>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-6">
                <div className="relative group overflow-hidden rounded-2xl shadow-2xl border border-amber-900/30 aspect-3/4">
                  <img
                    src="https://images.unsplash.com/photo-1621607512214-68297480165e?auto=format&fit=crop&q=80&w=800"
                    alt="Men Grooming"
                    className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent p-4 flex flex-col justify-end">
                    <span className="text-[10px] uppercase font-bold text-amber-300 tracking-widest">For Him</span>
                    <h3 className="text-sm font-serif font-bold text-white">Beard Care &amp; Active Cleansing</h3>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: TOP RATED PRODUCTS (Top 4 Spotlight Products) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-[#1A1615] via-[#26201D] to-[#1A1615] text-white rounded-3xl p-6 sm:p-10 border border-amber-500/30 shadow-2xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row items-start md:items-end justify-between mb-8 gap-4 border-b border-amber-900/40 pb-6">
            <div>
              <div className="inline-flex items-center space-x-2 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-full text-[11px] font-extrabold uppercase tracking-widest mb-2">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>TOP 4 TOP RATED SPOTLIGHT</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-white">
                Top Rated Customer Favorites
              </h2>
              <p className="text-xs sm:text-sm text-amber-200/80 mt-1 max-w-xl">
                Our highest customer-rated 5-star formulations, dermatologically certified and verified by thousands of customers.
              </p>
            </div>

            <button
              onClick={() => onNavigateToProducts('all')}
              className="bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs px-5 py-2.5 rounded-full uppercase tracking-wider transition-all shadow-lg flex items-center space-x-1.5 shrink-0"
            >
              <span>View All Products</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Top Rated 4 Products Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {topRatedProducts.map((prod, idx) => (
              <div key={prod.id} className="relative group">
                <div className="absolute -top-3 left-4 z-20 bg-gradient-to-r from-amber-400 to-amber-500 text-stone-950 font-black text-[10px] uppercase px-3 py-1 rounded-full shadow-lg flex items-center space-x-1 border border-white">
                  <Star className="w-3 h-3 fill-stone-950 text-stone-950" />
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
            <div className="mt-12 pt-8 border-t border-amber-900/40">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-serif text-xl font-bold text-amber-100 flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>More Top Filtered &amp; Best-Selling Items</span>
                </h3>
                <span className="text-xs text-stone-400 font-medium">Verified Inventory Live</span>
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
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-extrabold tracking-[0.2em] text-[#A86454] uppercase">
            CATEGORIES WISE CATALOG
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-[#1A1615]">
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
            <div key={cat.id} className="bg-white rounded-3xl border border-[#E8DFD8] p-6 sm:p-8 shadow-xs hover:shadow-md transition-shadow">
              {/* Category Header Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F0E8E2] pb-5 mb-6">
                <div className="flex items-center space-x-4">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden border border-amber-300 shadow-sm shrink-0">
                    <img
                      src={cat.image || 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=400'}
                      alt={cat.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="font-serif text-2xl font-bold text-[#1A1615]">{cat.name}</h3>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                        {categoryProducts.length} Items
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5 max-w-xl">{cat.description}</p>
                  </div>
                </div>

                <button
                  onClick={() => onNavigateToProducts(cat.id)}
                  className="inline-flex items-center space-x-1.5 text-xs font-bold text-[#A86454] hover:text-[#884a3b] transition-colors py-2 px-4 rounded-full border border-[#A86454]/30 hover:bg-rose-50/50 shrink-0 self-start sm:self-auto"
                >
                  <span>Explore {cat.name}</span>
                  <ChevronRight className="w-4 h-4" />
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

      {/* SECTION 3: VERIFIED CUSTOMER WORDS (AUTO LEFT-TO-RIGHT SCROLLING WHEN >= 4 REVIEWS) */}
      <section className="bg-[#FAF6F0] py-16 border-y border-[#E8DFD8] overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center space-x-2 text-xs font-extrabold uppercase text-[#A86454] tracking-widest mb-1">
                <Quote className="w-4 h-4 text-[#A86454]" />
                <span>VERIFIED CUSTOMER WORDS</span>
              </div>
              <h2 className="font-serif text-3xl font-extrabold text-[#1A1615]">
                Real Feedback from Verified Buyers
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Only admin-verified &amp; confirmed purchaser feedback is displayed below.
              </p>
            </div>

            <button
              onClick={() => setShowAddReviewModal(true)}
              className="bg-[#141110] hover:bg-stone-800 text-amber-200 border border-amber-900/40 text-xs font-bold px-4 py-2.5 rounded-full shadow-md flex items-center space-x-2 transition-all"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              <span>Add Verified Review (Admin)</span>
            </button>
          </div>
        </div>

        {/* Auto Left-to-Right Scrolling Marquee Loop */}
        {reviews.length >= 4 ? (
          <div className="relative w-full overflow-hidden group py-4">
            <div className="animate-marquee-right flex gap-6 px-4">
              {/* Duplicate reviews array twice for continuous seamless loop */}
              {[...reviews, ...reviews].map((rev, i) => (
                <div
                  key={`${rev.id}-${i}`}
                  className="w-[320px] sm:w-[380px] shrink-0 bg-white p-6 rounded-2xl border border-[#E2D8CF] shadow-xs space-y-4 hover:border-amber-400 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1 text-amber-500">
                      {[...Array(rev.rating || 5)].map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    {rev.isVerified && (
                      <span className="text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        ✓ Verified Purchase
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-stone-800 leading-relaxed italic font-serif">
                    "{rev.comment}"
                  </p>

                  <div className="flex items-center space-x-3 pt-3 border-t border-stone-100">
                    <div className={`w-9 h-9 rounded-full ${rev.avatarBgColor || 'bg-[#A86454] text-white'} font-bold text-xs flex items-center justify-center shrink-0`}>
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
              <div key={rev.id} className="bg-white p-6 rounded-2xl border border-[#E2D8CF] shadow-xs space-y-4">
                <div className="flex items-center space-x-1 text-amber-500">
                  {[...Array(rev.rating || 5)].map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-xs sm:text-sm text-stone-800 leading-relaxed italic font-serif">"{rev.comment}"</p>
                <div className="flex items-center space-x-3 pt-3 border-t border-stone-100">
                  <div className={`w-9 h-9 rounded-full ${rev.avatarBgColor || 'bg-[#A86454] text-white'} font-bold text-xs flex items-center justify-center`}>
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
            <div className="bg-[#141110] text-white p-6 relative">
              <button
                onClick={() => setShowAddReviewModal(false)}
                className="absolute top-5 right-5 text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="font-serif text-xl font-bold text-amber-200">
                Add Verified Customer Review
              </h3>
              <p className="text-xs text-stone-400">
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
                className="w-full bg-[#A86454] hover:bg-[#8F5244] text-white py-3 rounded-full text-xs font-bold uppercase tracking-wider transition-all"
              >
                {submittingReview ? 'Publishing...' : 'Publish Verified Review'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SECTION 4: NEWSLETTER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-[#2D2421] to-[#1F1917] text-white rounded-3xl p-8 sm:p-12 text-center space-y-6 relative overflow-hidden shadow-xl">
          <div className="max-w-2xl mx-auto space-y-3 relative z-10">
            <span className="text-xs font-bold tracking-[0.2em] text-amber-300 uppercase">Join The Velvet Club</span>
            <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-white">Enjoy 10% Off Your First Order</h2>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Subscribe to receive private sales alerts, new product launches for men &amp; women, and dermatologist skincare tips.
            </p>

            <form onSubmit={(e) => e.preventDefault()} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto pt-2">
              <input
                type="email"
                placeholder="Enter your email address..."
                className="flex-1 bg-stone-800/90 border border-stone-700 rounded-full px-5 py-3 text-xs text-white placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                required
              />
              <button
                type="submit"
                className="bg-[#A86454] hover:bg-[#8F5244] text-white px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider transition-all"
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
