import { AppView } from '../types';
import { Sparkles, ShieldCheck, Heart, Users, Award, Leaf, Truck, ArrowRight } from 'lucide-react';

interface AboutViewProps {
  onNavigateView: (view: AppView) => void;
}

export default function AboutView({ onNavigateView }: AboutViewProps) {
  return (
    <div className="space-y-16 pb-16">
      {/* About Header Hero */}
      <section className="bg-[#1F1917] text-white py-16 md:py-24 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="inline-block px-4 py-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full text-xs font-bold uppercase tracking-widest">
            Our Story &amp; Philosophy
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white">
            Redefining Beauty &amp; Grooming <br />
            <span className="italic font-normal text-amber-200">Without Gender Boundaries</span>
          </h1>
          <p className="text-stone-300 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Velvet &amp; Vow was founded on a simple promise: to craft clean, high-performance skincare, cosmetics, and male grooming formulas backed by real-time inventory software technology.
          </p>
        </div>
      </section>

      {/* Narrative Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <span className="text-xs font-bold uppercase tracking-widest text-[#A86454]">Clean Beauty &amp; Grooming Standard</span>
          <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-[#2D2421]">
            Formulated in Labs, Delivered with Precision
          </h2>
          <p className="text-stone-700 text-sm sm:text-base leading-relaxed">
            Every product in our collection—from our Rosehip-infused Velvet Lipstick for women to our Charcoal &amp; Caffeine Facial Wash for men—undergoes 12 months of rigorous dermatologist testing.
          </p>
          <p className="text-stone-600 text-sm leading-relaxed">
            We believe that cosmetic products should be accessible, transparently tracked from warehouse shelves to your doorstep, and formulated without harsh sulfates, artificial fillers, or parabens.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="bg-[#FAF4F0] p-4 rounded-xl border border-[#E8DCD5]">
              <div className="text-2xl font-serif font-bold text-[#A86454]">50,000+</div>
              <div className="text-xs text-stone-600 font-medium">Delivered Orders</div>
            </div>
            <div className="bg-[#FAF4F0] p-4 rounded-xl border border-[#E8DCD5]">
              <div className="text-2xl font-serif font-bold text-[#A86454]">100%</div>
              <div className="text-xs text-stone-600 font-medium">Cruelty Free &amp; Clean</div>
            </div>
          </div>
        </div>

        <div className="relative">
          <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-stone-200">
            <img
              src="https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=1200"
              alt="Formulation Process"
              className="w-full h-[400px] object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent p-6 flex flex-col justify-end">
              <span className="text-xs text-amber-300 font-bold uppercase tracking-wider">Our Scientific Standard</span>
              <p className="text-white text-sm font-serif">Botanical Actives &amp; Clinical Safety Testing</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Pillars Grid */}
      <section className="bg-[#FAF4F0] py-16 border-y border-[#E8DCD5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#A86454]">The Velvet Commitment</span>
            <h2 className="font-serif text-3xl font-extrabold text-[#2D2421]">Why Customers Trust Us</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-[#E8DCD5] space-y-3">
              <div className="p-3 bg-rose-100 text-[#A86454] rounded-xl w-fit">
                <Leaf className="w-6 h-6" />
              </div>
              <h3 className="font-serif font-bold text-lg text-stone-900">Botanical Actives</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Cold-pressed Argan, Niacinamide, Rosehip oil, and Bakery Bakuchiol sourced from certified ethical farms.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#E8DCD5] space-y-3">
              <div className="p-3 bg-amber-100 text-amber-800 rounded-xl w-fit">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="font-serif font-bold text-lg text-stone-900">Men &amp; Women Focused</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Tailored skincare solutions specifically calibrated for male beard care and oil control as well as female makeup and silk foundations.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#E8DCD5] space-y-3">
              <div className="p-3 bg-stone-100 text-stone-800 rounded-xl w-fit">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="font-serif font-bold text-lg text-stone-900">Live Inventory ERP</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Direct API integration with our warehouse software ensuring real-time stock updates and instant order tracking.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#E8DCD5] space-y-3">
              <div className="p-3 bg-emerald-100 text-emerald-800 rounded-xl w-fit">
                <Truck className="w-6 h-6" />
              </div>
              <h3 className="font-serif font-bold text-lg text-stone-900">Fast Courier Dispatch</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Orders assigned software tracking codes (e.g., INV-2026-8942) for transparent real-time courier updates.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-[#2D2421]">Ready to Experience Velvet &amp; Vow?</h2>
        <div className="flex flex-wrap justify-center gap-4">
          <button
            onClick={() => onNavigateView('products')}
            className="bg-[#A86454] hover:bg-[#8F5244] text-white px-8 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all shadow-md flex items-center space-x-2"
          >
            <span>Browse Products Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigateView('contact')}
            className="bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 px-8 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all"
          >
            <span>Contact Customer Support</span>
          </button>
        </div>
      </section>
    </div>
  );
}
