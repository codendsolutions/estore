import { useState } from 'react';
import { AppView } from '../types';
import { ShoppingBag, Search, PackageCheck, SlidersHorizontal, Sparkles, Truck, Menu, X, ArrowRight, Home, Grid, Info, BookOpen, PhoneCall } from 'lucide-react';

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
  onOpenTracker: () => void;
  onOpenInventoryPortal: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
}

export default function Header({
  cartCount,
  onOpenCart,
  onOpenTracker,
  onOpenInventoryPortal,
  searchQuery,
  setSearchQuery,
  activeView,
  setActiveView,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);

  const navLinks: { id: AppView; label: string; icon: any }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'products', label: 'Products & Categories', icon: Grid },
    { id: 'about', label: 'About Us', icon: Info },
    { id: 'blogs', label: 'Beauty & Grooming Journal', icon: BookOpen },
    { id: 'contact', label: 'Contact', icon: PhoneCall },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#F0E6DF] transition-all">
      {/* Top Announcement & Quick Actions Bar */}
      <div className="bg-[#1F1917] text-[#F3E5DC] text-xs py-2 px-4 border-b border-stone-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2 text-amber-200">
            <Truck className="w-3.5 h-3.5 animate-bounce shrink-0" />
            <span className="font-medium tracking-wide truncate">
              Free Express Delivery on orders over Rs. 3,500 | Men &amp; Women Beauty Collections
            </span>
          </div>
          <div className="hidden md:flex items-center space-x-5 text-stone-300 text-xs">
            <button
              onClick={() => setActiveView('tracker')}
              className={`hover:text-amber-300 transition-colors flex items-center space-x-1 underline decoration-amber-400/40 underline-offset-4 ${
                activeView === 'tracker' ? 'text-amber-300 font-bold' : ''
              }`}
            >
              <PackageCheck className="w-3.5 h-3.5" />
              <span>Trace Order Status</span>
            </button>
            <span className="text-stone-700">|</span>
            <button
              onClick={() => setActiveView(activeView === 'inventory' ? 'home' : 'inventory')}
              className="text-amber-300 hover:text-white font-medium flex items-center space-x-1.5 bg-amber-950/40 border border-amber-800/60 px-2.5 py-0.5 rounded-md transition-all"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{activeView === 'inventory' ? 'Return to Website' : 'ERP Inventory Module'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Branding & Navigation Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
        {/* Brand Identity & Mobile Menu Button */}
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-stone-700 hover:text-stone-900 rounded-lg focus:outline-none"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          <button
            onClick={() => setActiveView('home')}
            className="flex flex-col text-left group focus:outline-none"
          >
            <span className="font-serif text-2xl sm:text-3xl tracking-widest text-[#2D2421] group-hover:text-[#A86454] transition-colors font-bold">
              VELVET &amp; VOW
            </span>
            <span className="text-[10px] tracking-[0.25em] text-[#9E786B] font-medium uppercase -mt-1 flex items-center gap-1">
              Cosmetics &amp; Grooming <Sparkles className="w-2.5 h-2.5 text-amber-500 fill-amber-500 inline" />
            </span>
          </button>
        </div>

        {/* Desktop Main Navigation Links */}
        <nav className="hidden lg:flex items-center space-x-1 bg-[#F9F4F0] p-1 rounded-full border border-[#EADBCE]/70">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = activeView === link.id;
            return (
              <button
                key={link.id}
                onClick={() => setActiveView(link.id)}
                className={`flex items-center space-x-1.5 px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
                  isActive
                    ? 'bg-[#1F1917] text-white shadow-sm'
                    : 'text-stone-700 hover:text-stone-900 hover:bg-stone-200/50'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-amber-300' : 'text-stone-500'}`} />
                <span>{link.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Action Icons: Search & Cart */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Search bar on desktop */}
          <div className="hidden sm:flex items-center relative w-48 md:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value && activeView !== 'products') {
                  setActiveView('products');
                }
              }}
              placeholder="Search cosmetics..."
              className="w-full bg-[#F5EEA7]/10 bg-[#F7F2EE] border border-[#E8DCD5] rounded-full py-1.5 pl-9 pr-7 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#A86454]/40"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-stone-400 hover:text-stone-600 bg-stone-200 rounded-full w-4 h-4 flex items-center justify-center"
              >
                ✕
              </button>
            )}
          </div>

          {/* Search trigger on mobile */}
          <button
            onClick={() => setShowSearchModal(!showSearchModal)}
            className="sm:hidden p-2 text-stone-600 hover:text-stone-900"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Order Tracker Quick Button */}
          <button
            onClick={() => setActiveView('tracker')}
            className={`hidden xl:flex items-center space-x-1.5 border px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              activeView === 'tracker'
                ? 'bg-amber-100 border-amber-300 text-amber-900'
                : 'bg-white border-stone-200 text-stone-700 hover:border-stone-400'
            }`}
          >
            <PackageCheck className="w-3.5 h-3.5 text-amber-600" />
            <span>Track Order</span>
          </button>

          {/* Shopping Cart Trigger */}
          <button
            onClick={onOpenCart}
            className="relative p-2.5 bg-[#1F1917] hover:bg-[#3D3330] text-white rounded-full transition-all shadow-sm focus:outline-none flex items-center justify-center group"
            aria-label="Shopping Cart"
          >
            <ShoppingBag className="w-4 h-4 group-hover:scale-110 transition-transform" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#A86454] text-white font-bold text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#FFFDF9] shadow-xs animate-scale-in">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Search Expandable Bar */}
      {showSearchModal && (
        <div className="sm:hidden px-4 py-2.5 bg-[#F7F2EE] border-t border-[#E8DCD5]">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value && activeView !== 'products') setActiveView('products');
              }}
              placeholder="Search lipstick, serum, men's wash..."
              className="w-full bg-white border border-[#E8DCD5] rounded-full py-2 pl-10 pr-4 text-xs text-stone-800 placeholder-stone-400 focus:outline-none"
              autoFocus
            />
          </div>
        </div>
      )}

      {/* Mobile Drawer Navigation Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E8DCD5] bg-[#FFFDF9] px-4 py-4 space-y-2.5 shadow-xl">
          <div className="grid grid-cols-1 gap-1.5">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = activeView === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => {
                    setActiveView(link.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center justify-between p-3 rounded-xl font-medium text-sm transition-all ${
                    isActive
                      ? 'bg-[#1F1917] text-white font-semibold'
                      : 'bg-[#FAF4F0] text-stone-800 hover:bg-[#F3E8E0]'
                  }`}
                >
                  <span className="flex items-center space-x-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-amber-300' : 'text-stone-500'}`} />
                    <span>{link.label}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-stone-400" />
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-stone-200 grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                setActiveView('tracker');
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-center space-x-1.5 p-2.5 bg-stone-100 rounded-xl text-stone-800 font-semibold text-xs border border-stone-200"
            >
              <PackageCheck className="w-4 h-4 text-amber-600" />
              <span>Track Order</span>
            </button>
            <button
              onClick={() => {
                setActiveView('inventory');
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-center space-x-1.5 p-2.5 bg-amber-900 text-amber-100 rounded-xl font-semibold text-xs border border-amber-800"
            >
              <SlidersHorizontal className="w-4 h-4 text-amber-300" />
              <span>ERP Portal</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
