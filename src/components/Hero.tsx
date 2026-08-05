import { Sparkles, PackageCheck, ArrowDown, ShieldCheck, RefreshCw } from 'lucide-react';
import heroImage from '../assets/images/cosmetic_hero_banner_1785350136596.jpg';

interface HeroProps {
  onScrollToProducts: () => void;
  onOpenTracker: () => void;
  onOpenInventoryPortal: () => void;
}

export default function Hero({ onScrollToProducts, onOpenTracker, onOpenInventoryPortal }: HeroProps) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-[#FFF9F5] via-[#FAF2ED] to-[#FFFDF9] py-10 md:py-16 border-b border-[#F0E4DC]">
      {/* Background Decorative Circles */}
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-rose-200/30 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-amber-100/40 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">

          {/* Left Text Column */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">

            {/* Sub-badge */}
            <div className="inline-flex items-center space-x-2 bg-[#78C21D]/15 border border-[#78C21D]/30 px-3.5 py-1.5 rounded-full text-xs text-[#211261] font-bold shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#78C21D] fill-[#78C21D]" />
              <span>Result-Oriented Quality Skincare &amp; Beauty</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-serif text-[#211261] leading-tight tracking-tight">
              MEDZAR COSMACEUTICS <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#78C21D] via-[#5da30e] to-[#211261]">
                Quality Skincare &amp; Beauty
              </span>
            </h1>

            {/* Description */}
            <p className="text-stone-700 text-base sm:text-lg max-w-2xl mx-auto lg:mx-0 leading-relaxed font-medium">
              We provide effective, result-oriented quality skincare, botanical serums, and beauty products. Synchronized live with our warehouse ERP inventory system for real-time tracking.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
              <button
                onClick={onScrollToProducts}
                className="w-full sm:w-auto bg-[#211261] hover:bg-[#180c4a] text-white px-7 py-3.5 rounded-full font-bold text-sm transition-all shadow-md flex items-center justify-center space-x-2 group"
              >
                <span>Shop Skincare Collection</span>
                <ArrowDown className="w-4 h-4 group-hover:translate-y-0.5 transition-transform text-[#78C21D]" />
              </button>

              <button
                onClick={onOpenTracker}
                className="w-full sm:w-auto bg-white border border-[#211261]/30 hover:border-[#78C21D] text-[#211261] hover:text-[#211261] px-6 py-3.5 rounded-full font-bold text-sm transition-all shadow-xs flex items-center justify-center space-x-2"
              >
                <PackageCheck className="w-4 h-4 text-[#78C21D]" />
                <span>Track Order Status</span>
              </button>
            </div>

            {/* Feature Highlights Pills */}
            <div className="pt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl mx-auto lg:mx-0 text-left">
              <div className="flex items-start space-x-2.5 bg-white/70 border border-[#F0E2D8] p-3 rounded-2xl shadow-xs">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-semibold text-stone-900">100% Authentic</h4>
                  <p className="text-[11px] text-stone-500">Dermatologist Tested</p>
                </div>
              </div>

              <div className="flex items-start space-x-2.5 bg-white/70 border border-[#F0E2D8] p-3 rounded-2xl shadow-xs">
                <RefreshCw className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-semibold text-stone-900">Live Inventory Sync</h4>
                  <p className="text-[11px] text-stone-500">Direct ERP Linkage</p>
                </div>
              </div>

              <div className="flex items-start space-x-2.5 bg-white/70 border border-[#F0E2D8] p-3 rounded-2xl shadow-xs">
                <PackageCheck className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-semibold text-stone-900">Instant Tracking</h4>
                  <p className="text-[11px] text-stone-500">Software Order Nbr</p>
                </div>
              </div>
            </div>

          </div>

          {/* Right Image Banner Column */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
              <img
                src={heroImage}
                alt="Velvet and Vow Cosmetics Line"
                className="w-full h-80 sm:h-96 lg:h-[450px] object-cover hover:scale-105 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950/60 via-transparent to-transparent flex items-end p-6">
                <div className="text-white space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                    Featured Collection
                  </span>
                  <h3 className="text-xl font-serif">Botanical Skincare &amp; Satin Lip Series</h3>
                  <p className="text-xs text-stone-200">
                    Hand-crafted with active botanicals &amp; intense pigment payoff
                  </p>
                </div>
              </div>
            </div>

            {/* Floating Badge */}
            <div className="absolute -bottom-4 -left-4 bg-white/90 backdrop-blur-md border border-[#E4D1C5] p-3.5 rounded-2xl shadow-lg flex items-center space-x-3 hidden sm:flex">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-700 font-bold text-sm">
                SEO
              </div>
              <div>
                <p className="text-xs font-bold text-stone-800">SEO Optimized Catalog</p>
                <p className="text-[11px] text-stone-500">JSON-LD Schema &amp; Meta Ready</p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
