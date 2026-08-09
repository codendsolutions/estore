import { AppView } from '../types';
import { Sparkles, ShieldCheck, Heart, Users, Award, Leaf, Truck, ArrowRight } from 'lucide-react';

interface AboutViewProps {
  onNavigateView: (view: AppView) => void;
}

export default function AboutView({ onNavigateView }: AboutViewProps) {
  return (
    <div className="space-y-12 pb-16">
      {/* About Header Hero */}
      <section className="bg-[#211261] interlock-bg text-white py-12 md:py-16 text-center relative overflow-hidden border-b border-[#150B3F]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 relative z-10">
          <div className="inline-flex items-center space-x-2 font-label tracked uppercase text-[11px] text-[#78C21E] bg-[#78C21E]/10 border border-[#78C21E]/30 rounded-full px-4 py-1.5 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#78C21E]" />
            <span>Medzar Cosmaceutics Heritage</span>
          </div>
          <h1 className="font-display font-light text-[#F8F6F2] text-3xl sm:text-5xl tracking-tight">
            Our Story &amp; <span className="font-semibold text-white">Philosophy</span>
          </h1>
          <p className="text-[#F8F6F2]/75 text-xs sm:text-base max-w-xl mx-auto leading-relaxed">
            Redefining beauty and grooming without gender boundaries. Clean, high-performance skincare and cosmetics formulated with precision.
          </p>
        </div>
      </section>

      {/* Narrative Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <span className="font-label tracked uppercase text-[11px] font-bold text-[#5B9915]">
            Clean Beauty &amp; Grooming Standard
          </span>
          <h2 className="font-display text-3xl sm:text-4xl text-[#211261] font-semibold leading-tight">
            Formulated in Labs, Delivered with Precision
          </h2>
          <p className="text-stone-700 text-sm sm:text-base leading-relaxed">
            Every product in our collection-from our Rosehip-infused Velvet Lipstick for women to our Charcoal &amp; Caffeine Facial Wash for men-undergoes 12 months of rigorous dermatologist testing.
          </p>
          <p className="text-stone-600 text-sm leading-relaxed">
            We believe that cosmetic products should be accessible, transparently tracked from warehouse shelves to your doorstep, and formulated without harsh sulfates, artificial fillers, or parabens.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="bg-white p-5 rounded-2xl border border-[#E8DFD8] swatch-shadow">
              <div className="text-2xl font-display font-bold text-[#211261]">50,000+</div>
              <div className="text-xs text-stone-600 font-medium mt-0.5">Delivered Orders</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-[#E8DFD8] swatch-shadow">
              <div className="text-2xl font-display font-bold text-[#5B9915]">100%</div>
              <div className="text-xs text-stone-600 font-medium mt-0.5">Cruelty Free &amp; Clean</div>
            </div>
          </div>
        </div>

        <div className="relative">
          <div className="relative rounded-3xl overflow-hidden swatch-shadow border border-[#E8DFD8]">
            <img
              src="https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=1200"
              alt="Formulation Process"
              className="w-full h-[400px] object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#150B3F]/90 via-transparent to-transparent p-6 flex flex-col justify-end">
              <span className="font-label tracked uppercase text-[#78C21E] text-[10px] font-bold">Our Scientific Standard</span>
              <p className="text-[#F8F6F2] text-base font-display font-medium">Botanical Actives &amp; Clinical Safety Testing</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Pillars Grid */}
      <section className="bg-[#F8F6F2] py-16 border-y border-[#E8DFD8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="font-label tracked uppercase text-[11px] font-bold text-[#5B9915]">
              The Medzar Commitment
            </span>
            <h2 className="font-display text-3xl text-[#211261] font-semibold">Why Customers Trust Us</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-[#E8DFD8] swatch-shadow space-y-3">
              <div className="p-3 bg-[#EAF6D8] text-[#5B9915] rounded-xl w-fit">
                <Leaf className="w-6 h-6" />
              </div>
              <h3 className="font-display font-semibold text-lg text-[#211261]">Botanical Actives</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Cold-pressed Argan, Niacinamide, Rosehip oil, and Bakuchiol sourced from certified ethical farms.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#E8DFD8] swatch-shadow space-y-3">
              <div className="p-3 bg-[#211261]/10 text-[#211261] rounded-xl w-fit">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="font-display font-semibold text-lg text-[#211261]">Men &amp; Women Focused</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Tailored skincare solutions specifically calibrated for male beard care and oil control as well as female cosmetics.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#E8DFD8] swatch-shadow space-y-3">
              <div className="p-3 bg-amber-50 text-amber-800 rounded-xl w-fit">
                <Award className="w-6 h-6 text-[#B8923F]" />
              </div>
              <h3 className="font-display font-semibold text-lg text-[#211261]">Live Inventory ERP</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Direct API integration with our warehouse software ensuring real-time stock updates and instant order tracking.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#E8DFD8] swatch-shadow space-y-3">
              <div className="p-3 bg-[#EAF6D8] text-[#5B9915] rounded-xl w-fit">
                <Truck className="w-6 h-6" />
              </div>
              <h3 className="font-display font-semibold text-lg text-[#211261]">Fast Courier Dispatch</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Orders assigned software tracking codes (e.g., INV-2026-8942) for transparent real-time courier updates.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <h2 className="font-display text-3xl sm:text-4xl text-[#211261] font-semibold">
          Ready to Experience Medzar Cosmaceutics?
        </h2>
        <div className="flex flex-wrap justify-center gap-4">
          <button
            onClick={() => onNavigateView('products')}
            className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] font-label tracked uppercase text-[12px] font-bold px-8 py-3.5 rounded-full transition-all shadow-md flex items-center space-x-2 cursor-pointer"
          >
            <span>Browse Products Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigateView('contact')}
            className="border border-[#211261]/20 hover:border-[#78C21E] text-[#211261] hover:text-[#5B9915] font-label tracked uppercase text-[12px] font-semibold px-8 py-3.5 rounded-full transition-all cursor-pointer"
          >
            <span>Contact Customer Support</span>
          </button>
        </div>
      </section>
    </div>
  );
}
