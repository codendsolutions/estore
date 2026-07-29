import { AppView, Category, GenderTarget, Product } from '../types';
import { Sparkles, ArrowRight, ShieldCheck, Truck, Star, Heart, Flame, Smile, CheckCircle, PackageCheck, UserCheck } from 'lucide-react';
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
  const featuredProducts = products.filter((p) => p.isFeatured || p.isBestSeller).slice(0, 6);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative bg-[#1A1513] text-white overflow-hidden">
        {/* Background Decorative Lighting */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          {/* Hero Left Content */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center space-x-2 bg-stone-800/80 border border-stone-700/80 px-4 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase text-amber-300">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span>Gender-Inclusive Luxury Beauty &amp; Grooming</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.15] text-white">
              Elevate Your Skin. <br />
              <span className="italic font-normal text-amber-200">Crafted for Women &amp; Men.</span>
            </h1>

            <p className="text-stone-300 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto lg:mx-0">
              Explore pure botanical formulations, high-pigment velvet cosmetics, and high-performance male grooming essentials. Seamlessly synced live with our inventory warehouse system.
            </p>

            {/* CTA Buttons */}
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <button
                onClick={() => onNavigateToProducts('all', 'women')}
                className="bg-[#A86454] hover:bg-[#915243] text-white px-6 py-3.5 rounded-full text-xs font-bold tracking-wider uppercase transition-all shadow-lg hover:shadow-rose-950/30 flex items-center space-x-2"
              >
                <span>Women's Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => onNavigateToProducts('all', 'men')}
                className="bg-stone-800 hover:bg-stone-700 text-stone-100 border border-stone-600 px-6 py-3.5 rounded-full text-xs font-bold tracking-wider uppercase transition-all shadow-md flex items-center space-x-2"
              >
                <span>Men's Grooming</span>
                <UserCheck className="w-4 h-4 text-amber-400" />
              </button>

              <button
                onClick={() => onNavigateToProducts('all', 'all')}
                className="bg-stone-900/90 hover:bg-stone-900 text-stone-300 border border-stone-700 px-5 py-3.5 rounded-full text-xs font-bold tracking-wider uppercase transition-all"
              >
                Explore All Items
              </button>
            </div>

            {/* Live ERP Trust Badge */}
            <div className="pt-4 flex items-center justify-center lg:justify-start space-x-6 text-xs text-stone-400 border-t border-stone-800/80">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Real-Time Warehouse Sync</span>
              </div>
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>100% Dermatologist Approved</span>
              </div>
            </div>
          </div>

          {/* Hero Right Visuals */}
          <div className="lg:col-span-5 relative">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <div className="relative group overflow-hidden rounded-2xl shadow-2xl border border-stone-800 aspect-3/4">
                  <img
                    src="https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=800"
                    alt="Women Beauty"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent p-4 flex flex-col justify-end">
                    <span className="text-[10px] uppercase font-bold text-rose-300 tracking-widest">For Her</span>
                    <h3 className="text-sm font-serif font-bold text-white">Velvet Satin Lips &amp; Glow</h3>
                  </div>
                </div>

                <div className="bg-stone-900/90 border border-stone-800 p-4 rounded-2xl text-stone-300 text-xs flex items-center space-x-3">
                  <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl">
                    <Flame className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-white text-sm">Best-Seller Certified</div>
                    <div className="text-[11px] text-stone-400">Over 15,000+ units delivered</div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-6">
                <div className="relative group overflow-hidden rounded-2xl shadow-2xl border border-stone-800 aspect-3/4">
                  <img
                    src="https://images.unsplash.com/photo-1621607512214-68297480165e?auto=format&fit=crop&q=80&w=800"
                    alt="Men Grooming"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent p-4 flex flex-col justify-end">
                    <span className="text-[10px] uppercase font-bold text-amber-300 tracking-widest">For Him</span>
                    <h3 className="text-sm font-serif font-bold text-white">Beard Care &amp; Active Cleansing</h3>
                  </div>
                </div>

                <div className="bg-amber-950/40 border border-amber-900/60 p-4 rounded-2xl text-amber-200 text-xs flex items-center space-x-2">
                  <Truck className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Tracked Delivery via TCS &amp; Express Courier</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Collection Highlights (His & Hers) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <span className="text-xs font-bold tracking-[0.2em] text-[#A86454] uppercase">Targeted Collections</span>
          <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-[#2D2421]">Curated For Every Identity</h2>
          <p className="text-xs sm:text-sm text-stone-500">
            Formulated with clean botanicals, non-comedogenic active peptides, and pure essential oils.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: For Women */}
          <div
            onClick={() => onNavigateToProducts('all', 'women')}
            className="group relative h-80 rounded-2xl overflow-hidden shadow-md cursor-pointer border border-stone-200 flex flex-col justify-end p-6 transition-all hover:-translate-y-1 hover:shadow-xl"
          >
            <img
              src="https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&q=80&w=800"
              alt="Women Collection"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/30 to-transparent" />
            <div className="relative z-10 text-white space-y-1">
              <span className="inline-block px-3 py-1 bg-rose-500/80 text-white rounded-full text-[10px] font-bold uppercase tracking-wider">
                For Women
              </span>
              <h3 className="font-serif text-2xl font-bold">Silk Makeup &amp; Radiant Tint</h3>
              <p className="text-xs text-stone-300">Satin Lipsticks, Glow Serums &amp; Complexion</p>
              <div className="pt-2 flex items-center text-xs font-bold text-rose-300 group-hover:translate-x-1 transition-transform">
                <span>Explore Women's Range</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </div>
          </div>

          {/* Card 2: For Men */}
          <div
            onClick={() => onNavigateToProducts('all', 'men')}
            className="group relative h-80 rounded-2xl overflow-hidden shadow-md cursor-pointer border border-stone-200 flex flex-col justify-end p-6 transition-all hover:-translate-y-1 hover:shadow-xl"
          >
            <img
              src="https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&q=80&w=800"
              alt="Men Grooming"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/30 to-transparent" />
            <div className="relative z-10 text-white space-y-1">
              <span className="inline-block px-3 py-1 bg-amber-500/80 text-white rounded-full text-[10px] font-bold uppercase tracking-wider">
                For Men
              </span>
              <h3 className="font-serif text-2xl font-bold">Men's Grooming &amp; Beard</h3>
              <p className="text-xs text-stone-300">Charcoal Cleansers, Beard Oils &amp; Clay</p>
              <div className="pt-2 flex items-center text-xs font-bold text-amber-300 group-hover:translate-x-1 transition-transform">
                <span>Explore Men's Range</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </div>
          </div>

          {/* Card 3: Unisex */}
          <div
            onClick={() => onNavigateToProducts('all', 'unisex')}
            className="group relative h-80 rounded-2xl overflow-hidden shadow-md cursor-pointer border border-stone-200 flex flex-col justify-end p-6 transition-all hover:-translate-y-1 hover:shadow-xl"
          >
            <img
              src="https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=80&w=800"
              alt="Unisex Essentials"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/30 to-transparent" />
            <div className="relative z-10 text-white space-y-1">
              <span className="inline-block px-3 py-1 bg-stone-700 text-white rounded-full text-[10px] font-bold uppercase tracking-wider">
                Unisex Essentials
              </span>
              <h3 className="font-serif text-2xl font-bold">Luxury Fragrance &amp; Serums</h3>
              <p className="text-xs text-stone-300">Amber Oud EDP, Niacinamide &amp; Hair Oils</p>
              <div className="pt-2 flex items-center text-xs font-bold text-stone-200 group-hover:translate-x-1 transition-transform">
                <span>Explore Unisex Line</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Shortcut Grid Section */}
      <section className="bg-[#FAF4F0] py-12 border-y border-[#E8DCD5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-start md:items-end justify-between mb-8 gap-4">
            <div>
              <span className="text-xs font-bold uppercase text-[#A86454] tracking-widest">Category Short Navigation</span>
              <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-[#2D2421]">Browse by Category</h2>
            </div>
            <button
              onClick={() => onNavigateToProducts('all')}
              className="text-xs font-bold text-[#A86454] hover:text-[#7D4537] flex items-center space-x-1 underline decoration-[#A86454]/40"
            >
              <span>View All Categories</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => onNavigateToProducts(cat.id)}
                className="group bg-white p-4 rounded-2xl border border-[#E8DCD5] hover:border-[#A86454] shadow-xs hover:shadow-md transition-all text-center flex flex-col items-center justify-between"
              >
                <div className="w-16 h-16 rounded-full overflow-hidden mb-3 border border-stone-200 group-hover:scale-105 transition-transform">
                  <img
                    src={cat.image || 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=400'}
                    alt={cat.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <h4 className="font-serif text-sm font-bold text-stone-800 group-hover:text-[#A86454] transition-colors leading-tight">
                  {cat.name}
                </h4>
                <span className="text-[11px] text-stone-400 mt-1 font-medium">{cat.itemCount || 3} items</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Best Sellers Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between mb-8 gap-4">
          <div>
            <span className="text-xs font-bold tracking-[0.2em] text-[#A86454] uppercase">Customer Favorites</span>
            <h2 className="font-serif text-3xl font-extrabold text-[#2D2421]">Best-Selling Formulations</h2>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => onNavigateToProducts('all', 'women')}
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100"
            >
              Women's Best Sellers
            </button>
            <button
              onClick={() => onNavigateToProducts('all', 'men')}
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-stone-100 text-stone-800 border border-stone-200 hover:bg-stone-200"
            >
              Men's Best Sellers
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {featuredProducts.map((prod) => (
            <ProductCard
              key={prod.id}
              product={prod}
              onAddToCart={onAddToCart}
              onSelectProduct={onSelectProduct}
              isAdded={addedProductId === prod.id}
            />
          ))}
        </div>
      </section>

      {/* Brand Values Banner */}
      <section className="bg-[#1F1917] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="flex items-start space-x-4">
            <div className="p-3 bg-stone-800 text-amber-300 rounded-2xl border border-stone-700">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-white">100% Dermatologist Tested</h4>
              <p className="text-xs text-stone-400 leading-relaxed mt-1">
                Formulated without parabens, phthalates, or synthetic fillers. Cruelty-free guarantee.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-4">
            <div className="p-3 bg-stone-800 text-amber-300 rounded-2xl border border-stone-700">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-white">Express Courier Tracking</h4>
              <p className="text-xs text-stone-400 leading-relaxed mt-1">
                Real-time software order tracking with TCS &amp; courier software code directly on our site.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-4">
            <div className="p-3 bg-stone-800 text-amber-300 rounded-2xl border border-stone-700">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-white">Live Inventory ERP Link</h4>
              <p className="text-xs text-stone-400 leading-relaxed mt-1">
                Zero out-of-stock backorders. Our website syncs directly with warehouse inventory software.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-4">
            <div className="p-3 bg-stone-800 text-amber-300 rounded-2xl border border-stone-700">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-white">Luxury Gift Wrapping</h4>
              <p className="text-xs text-stone-400 leading-relaxed mt-1">
                Every order is hand-packed in velvet-lined recyclable packaging with complimentary samples.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews & Testimonials Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-10 space-y-2">
          <span className="text-xs font-bold uppercase text-[#A86454] tracking-widest">Verified Customer Words</span>
          <h2 className="font-serif text-3xl font-extrabold text-[#2D2421]">Loved by Women &amp; Men</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#FAF4F0] p-6 rounded-2xl border border-[#E8DCD5] space-y-4">
            <div className="flex items-center space-x-1 text-amber-500">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
              ))}
            </div>
            <p className="text-xs sm:text-sm text-stone-700 leading-relaxed italic">
              "The Velvet Rose Lipstick has the creamy texture of a lip balm but stays on for 10 hours. Plus, tracking my order with the INV software code was super fast!"
            </p>
            <div className="flex items-center space-x-3 pt-2 border-t border-stone-200">
              <div className="w-9 h-9 rounded-full bg-rose-200 text-rose-900 font-bold text-xs flex items-center justify-center">
                AK
              </div>
              <div>
                <h5 className="font-bold text-xs text-stone-900">Ayesha Khan</h5>
                <span className="text-[10px] text-stone-500">Verified Buyer • Islamabad</span>
              </div>
            </div>
          </div>

          <div className="bg-[#FAF4F0] p-6 rounded-2xl border border-[#E8DCD5] space-y-4">
            <div className="flex items-center space-x-1 text-amber-500">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
              ))}
            </div>
            <p className="text-xs sm:text-sm text-stone-700 leading-relaxed italic">
              "Finally a grooming brand that takes men's skincare seriously. The Charcoal face wash and Rosemary beard oil cleared my shave bumps within a week!"
            </p>
            <div className="flex items-center space-x-3 pt-2 border-t border-stone-200">
              <div className="w-9 h-9 rounded-full bg-stone-300 text-stone-900 font-bold text-xs flex items-center justify-center">
                HR
              </div>
              <div>
                <h5 className="font-bold text-xs text-stone-900">Hassan Raza</h5>
                <span className="text-[10px] text-stone-500">Verified Buyer • Lahore</span>
              </div>
            </div>
          </div>

          <div className="bg-[#FAF4F0] p-6 rounded-2xl border border-[#E8DCD5] space-y-4">
            <div className="flex items-center space-x-1 text-amber-500">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
              ))}
            </div>
            <p className="text-xs sm:text-sm text-stone-700 leading-relaxed italic">
              "Amber Oud Eau de Parfum is breathtaking. My husband and I both use it daily. The smell lasts overnight!"
            </p>
            <div className="flex items-center space-x-3 pt-2 border-t border-stone-200">
              <div className="w-9 h-9 rounded-full bg-amber-200 text-amber-900 font-bold text-xs flex items-center justify-center">
                FM
              </div>
              <div>
                <h5 className="font-bold text-xs text-stone-900">Fatima Malik</h5>
                <span className="text-[10px] text-stone-500">Verified Buyer • Karachi</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Newsletter Section */}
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
