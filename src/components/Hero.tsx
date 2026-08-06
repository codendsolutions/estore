import { Sparkles, PackageCheck, ShieldCheck, RefreshCw, ArrowRight } from 'lucide-react';

interface HeroProps {
  onScrollToProducts: (categoryFilter?: string) => void;
  onOpenTracker: () => void;
  onOpenInventoryPortal: () => void;
}

export default function Hero({ onScrollToProducts, onOpenTracker, onOpenInventoryPortal }: HeroProps) {
  return (
    <section className="relative bg-[#211261] interlock-bg overflow-hidden py-16 sm:py-20 lg:py-28 border-b border-[#150B3F]">
      {/* Background Decorative SVG Mark */}
      <svg
        className="absolute -right-20 -top-20 opacity-10 pointer-events-none w-[420px] h-[420px] lg:w-[520px] lg:h-[520px]"
        viewBox="0 0 34 34"
        fill="none"
      >
        <path
          d="M4 26L15 6L20 15L26 6"
          stroke="#78C21E"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="25" cy="21" r="6.5" stroke="#78C21E" strokeWidth="1.4" />
      </svg>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Hero Text Content */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            {/* High-Performance Pill */}
            <div className="inline-flex items-center space-x-2 font-label tracked uppercase text-[11px] text-[#78C21E] bg-[#78C21E]/10 border border-[#78C21E]/30 rounded-full px-4 py-1.5 shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#78C21E] animate-pulse"></span>
              <span>High-Performance Botanical Formulations</span>
            </div>

            {/* Main Headline */}
            <h1 className="font-display font-light text-[#F8F6F2] text-3xl sm:text-5xl lg:text-6xl leading-[1.1] tracking-tight">
              Redefining High-Performance<br className="hidden sm:block" />
              <span className="font-semibold text-white"> Beauty &amp; Grooming.</span><br />
              <span className="italic text-[#78C21E] font-medium">Crafted for Women &amp; Men.</span>
            </h1>

            {/* Subtitle */}
            <p className="text-[#F8F6F2]/70 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto lg:mx-0 font-normal">
              Pure botanical formulations, velvet cosmetics, and high-performance male grooming essentials — synced live with our warehouse inventory.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-2">
              <button
                onClick={() => onScrollToProducts('women')}
                className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] font-label tracked uppercase text-[12px] font-bold px-7 py-3.5 rounded-full transition-all shadow-md flex items-center space-x-2 group cursor-pointer"
              >
                <span>Women's Collection</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={() => onScrollToProducts('men')}
                className="border border-[#F8F6F2]/25 hover:border-[#78C21E] text-[#F8F6F2] hover:text-[#78C21E] font-label tracked uppercase text-[12px] font-semibold px-7 py-3.5 rounded-full transition-all cursor-pointer"
              >
                <span>Men's Grooming</span>
              </button>

              <button
                onClick={onOpenTracker}
                className="text-[#F8F6F2]/75 hover:text-white font-label tracked uppercase text-[12px] font-semibold px-4 py-3.5 transition-colors cursor-pointer flex items-center space-x-1.5"
              >
                <PackageCheck className="w-4 h-4 text-[#78C21E]" />
                <span>Track Order</span>
              </button>
            </div>

            {/* Feature Highlights Bar */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-8 gap-y-3 pt-6 border-t border-[#F8F6F2]/10 text-[12.5px] text-[#F8F6F2]/60">
              <span className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#78C21E]" />
                <span>Real-Time Warehouse Sync</span>
              </span>
              <span className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#78C21E]" />
                <span>100% Dermatologist Approved</span>
              </span>
              <span className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#78C21E]" />
                <span>Express Courier COD</span>
              </span>
            </div>
          </div>

          {/* Right Cards Showcase */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            {/* Women Card */}
            <div
              onClick={() => onScrollToProducts('women')}
              className="rounded-2xl overflow-hidden swatch-shadow relative h-72 sm:h-80 mt-6 lg:mt-8 cursor-pointer group border border-white/10"
            >
              <img
                src="https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=500&q=80"
                alt="Women's Velvet Cosmetics"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#150B3F]/90 via-[#150B3F]/20 to-transparent p-4 flex flex-col justify-end">
                <div className="font-label tracked uppercase text-[#78C21E] text-[10px] font-bold">For Her</div>
                <div className="font-display text-[#F8F6F2] text-[15px] font-medium leading-snug">Velvet Satin Lips &amp; Glow</div>
              </div>
            </div>

            {/* Men Card */}
            <div
              onClick={() => onScrollToProducts('men')}
              className="rounded-2xl overflow-hidden swatch-shadow relative h-72 sm:h-80 cursor-pointer group border border-white/10"
            >
              <img
                src="https://images.unsplash.com/photo-1621607512214-68297480165e?w=500&q=80"
                alt="Men's Active Grooming"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#150B3F]/90 via-[#150B3F]/20 to-transparent p-4 flex flex-col justify-end">
                <div className="font-label tracked uppercase text-[#78C21E] text-[10px] font-bold">For Him</div>
                <div className="font-display text-[#F8F6F2] text-[15px] font-medium leading-snug">Beard Care &amp; Active Cleansing</div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
