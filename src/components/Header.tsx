import { useState } from 'react';
import { AppView } from '../types';
import { ShoppingBag, Search, PackageCheck, SlidersHorizontal, Sparkles, Menu, X, ArrowRight } from 'lucide-react';
import AnnouncementBar from './AnnouncementBar';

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

  const navLinks: { id: AppView; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'products', label: 'Product' },
    { id: 'about', label: 'About Us' },
    { id: 'blogs', label: 'Blog' },
    { id: 'contact', label: 'Contact Us' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#F0E6DF] transition-all">
      {/* Top Announcement & Quick Actions Bar */}
      <div className="bg-[#1F1917] text-[#F3E5DC] text-xs border-b border-stone-800/80">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 lg:px-6 py-1.5 flex items-center justify-between gap-4">
          <AnnouncementBar />
          <div className="hidden md:flex items-center gap-4 text-stone-300 text-xs shrink-0">
            <button
              onClick={() => setActiveView('tracker')}
              className={`hover:text-amber-300 transition-colors flex items-center gap-1.5 underline decoration-amber-400/40 underline-offset-4 ${activeView === 'tracker' ? 'text-amber-300 font-bold' : ''
                }`}
            >
              <PackageCheck className="w-3.5 h-3.5" />
              <span>Trace Order Status</span>
            </button>
            <span className="text-stone-700" aria-hidden="true">|</span>
            <button
              onClick={() => setActiveView(activeView === 'inventory' ? 'home' : 'inventory')}
              className="text-amber-300 hover:text-white font-medium flex items-center gap-1.5 bg-amber-950/40 border border-amber-800/60 px-2.5 py-1 rounded-md transition-all"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{activeView === 'inventory' ? 'Return to Website' : 'Admin Panel'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Branding & Navigation Row */}
      <div className="max-w-6xl mx-auto px-4 lg:px-6 py-3 flex items-center justify-between gap-6">
        {/* Brand Identity & Mobile Menu Button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 -ml-2 text-stone-700 hover:text-stone-900 rounded-lg focus:outline-none"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <button
            onClick={() => setActiveView('home')}
            className="flex flex-col items-start text-left group focus:outline-none leading-none"
          >
            <span className="font-serif text-xl sm:text-2xl tracking-widest text-[#2D2421] group-hover:text-[#A86454] transition-colors font-bold">
              VELVET &amp; VOW
            </span>
            <span className="text-[9px] tracking-[0.25em] text-[#9E786B] font-medium uppercase mt-1 flex items-center gap-1">
              Cosmetics &amp; Grooming <Sparkles className="w-2.5 h-2.5 text-amber-500 fill-amber-500 inline" />
            </span>
          </button>
        </div>

        {/* Desktop Main Navigation Links */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-5 flex-1 justify-center">
          {navLinks.map((link) => {
            const isActive = activeView === link.id;
            return (
              <button
                key={link.id}
                onClick={() => setActiveView(link.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`text-sm font-medium tracking-wide transition-colors ${isActive ? 'text-[#A86454] font-semibold' : 'text-stone-600 hover:text-stone-900'
                  }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right Action Icons: Search & Cart */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Search bar on desktop */}
          <div className="hidden sm:flex items-center relative w-36 md:w-48 lg:w-56">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value && activeView !== 'products') {
                  setActiveView('products');
                }
              }}
              placeholder="Search..."
              aria-label="Search products"
              className="h-9 w-full bg-[#F7F2EE] border border-[#E8DCD5] rounded-full pl-8 pr-6 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#A86454]/40"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-stone-400 hover:text-stone-600 bg-stone-200 rounded-full w-4 h-4 flex items-center justify-center"
              >
                ✕
              </button>
            )}
          </div>

          {/* Search trigger on mobile */}
          <button
            onClick={() => setShowSearchModal(!showSearchModal)}
            className="sm:hidden h-9 w-9 flex items-center justify-center text-stone-600 hover:text-stone-900"
            aria-label="Search"
          >
            <Search className="w-[18px] h-[18px]" />
          </button>

          {/* Order Tracker Quick Button */}
          <button
            onClick={() => setActiveView('tracker')}
            className={`hidden lg:flex items-center h-9 px-4 rounded-full text-xs font-medium border transition-all ${activeView === 'tracker'
                ? 'bg-amber-100 border-amber-300 text-amber-900'
                : 'bg-white border-stone-200 text-stone-700 hover:border-stone-400'
              }`}
          >
            Track Order
          </button>

          {/* Shopping Cart Trigger */}
          <button
            onClick={onOpenCart}
            className="relative h-9 w-9 flex items-center justify-center bg-[#1F1917] hover:bg-[#3D3330] text-white rounded-full transition-all shadow-sm focus:outline-none group"
            aria-label={`Shopping cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`}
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
          <nav aria-label="Mobile" className="grid grid-cols-1 gap-1.5">
            {navLinks.map((link) => {
              const isActive = activeView === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => {
                    setActiveView(link.id);
                    setMobileMenuOpen(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center justify-between p-3 rounded-xl font-medium text-sm transition-all ${isActive
                      ? 'bg-[#1F1917] text-white font-semibold'
                      : 'bg-[#FAF4F0] text-stone-800 hover:bg-[#F3E8E0]'
                    }`}
                >
                  <span>{link.label}</span>
                  <ArrowRight className="w-4 h-4 text-stone-400" />
                </button>
              );
            })}
          </nav>

          <div className="pt-2 border-t border-stone-200 grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                setActiveView('tracker');
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-center p-2.5 bg-stone-100 rounded-xl text-stone-800 font-semibold text-xs border border-stone-200"
            >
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
              <span>Admin Panel</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
