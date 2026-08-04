import { useState, useRef, useEffect } from 'react';
import { AppView, Category } from '../types';
import {
  ShoppingBag,
  Search,
  PackageCheck,
  Sparkles,
  Truck,
  Menu,
  X,
  ChevronDown,
  Layers,
  Store,
  Grid,
} from 'lucide-react';

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
  onOpenTracker: () => void;
  onOpenInventoryPortal: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  categories?: Category[];
  onSelectCategory?: (catId: string) => void;
  logoUrl?: string;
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
  categories = [],
  onSelectCategory,
  logoUrl,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [productsDropdownOpen, setProductsDropdownOpen] = useState(false);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProductsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCategoryClick = (catId: string) => {
    if (onSelectCategory) {
      onSelectCategory(catId);
    }
    setActiveView('products');
    setProductsDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  const defaultLogoUrl = 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=300';
  const displayLogoUrl = logoUrl || defaultLogoUrl;

  return (
    <header className="sticky top-0 z-50 bg-[#FFFDF9]/98 backdrop-blur-md border-b border-[#F0E6DF] shadow-xs transition-all">
      {/* Top Announcement Bar - Centered Marquee Notice */}
      <div className="bg-[#1F1917] text-white text-xs py-2 px-4 border-b border-stone-800 overflow-hidden">
        <div className="max-w-7xl mx-auto flex items-center justify-center text-center">
          <div className="animate-marquee flex items-center space-x-4 text-white font-medium tracking-wide whitespace-nowrap">
            <Truck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="text-white">
              Free Express Delivery on orders over Rs. 3,500
            </span>
            <Sparkles className="w-3 h-3 text-amber-400 shrink-0 mx-4" />
            <span className="text-white">
              Free Express Delivery on orders over Rs. 3,500
            </span>
          </div>
        </div>
      </div>

      {/* Main Branding & Navigation Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
        {/* Brand Logo & Mobile Menu Toggle */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-stone-700 hover:text-stone-900 rounded-lg focus:outline-none"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          {/* Real-Time ERP Store Logo Image (Replaces VELVET & VOW text & subtitle) */}
          <button
            onClick={() => setActiveView('home')}
            className="flex items-center space-x-2.5 group focus:outline-none py-1"
            title="Real-time Inventory Store Logo"
          >
            {!imgError ? (
              <div className="relative flex items-center">
                <img
                  src={displayLogoUrl}
                  alt="Realtime Inventory Logo"
                  className="h-10 sm:h-12 w-auto max-w-[180px] sm:max-w-[220px] object-contain rounded-lg group-hover:scale-105 transition-transform duration-200"
                  onError={() => setImgError(true)}
                />
                <span className="absolute -bottom-1 -right-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
              </div>
            ) : (
              <div className="flex items-center space-x-2.5 bg-gradient-to-r from-stone-900 to-amber-950 text-white px-3.5 py-1.5 rounded-xl border border-amber-800/60 shadow-xs group-hover:border-amber-400 transition-all">
                <Store className="w-5 h-5 text-amber-300 shrink-0 animate-pulse" />
                <div className="flex flex-col text-left">
                  <span className="font-serif text-sm font-bold tracking-widest text-white uppercase">
                    STORE LOGO
                  </span>
                  <span className="text-[9px] text-amber-300 font-mono tracking-wider -mt-0.5">
                    ERP Live Synced
                  </span>
                </div>
              </div>
            )}
          </button>
        </div>

        {/* Desktop Main Navigation Links (Clean text links - Backgrounds removed) */}
        <nav className="hidden lg:flex items-center space-x-8">
          {/* Home Link */}
          <button
            onClick={() => setActiveView('home')}
            className={`text-xs uppercase font-bold tracking-wider transition-colors py-1 relative ${
              activeView === 'home'
                ? 'text-[#2D2421] font-bold border-b-2 border-[#A86454]'
                : 'text-stone-600 hover:text-[#A86454]'
            }`}
          >
            Home
          </button>

          {/* Products Direct Link */}
          <button
            onClick={() => {
              if (onSelectCategory) onSelectCategory('all');
              setActiveView('products');
            }}
            className={`text-xs uppercase font-bold tracking-wider transition-colors py-1 cursor-pointer ${
              activeView === 'products'
                ? 'text-[#2D2421] font-bold border-b-2 border-[#A86454]'
                : 'text-stone-600 hover:text-[#A86454]'
            }`}
          >
            <span>Products</span>
          </button>

          {/* Blogs */}
          <button
            onClick={() => setActiveView('blogs')}
            className={`text-xs uppercase font-bold tracking-wider transition-colors py-1 ${
              activeView === 'blogs'
                ? 'text-[#2D2421] font-bold border-b-2 border-[#A86454]'
                : 'text-stone-600 hover:text-[#A86454]'
            }`}
          >
            Blogs
          </button>

          {/* About */}
          <button
            onClick={() => setActiveView('about')}
            className={`text-xs uppercase font-bold tracking-wider transition-colors py-1 ${
              activeView === 'about'
                ? 'text-[#2D2421] font-bold border-b-2 border-[#A86454]'
                : 'text-stone-600 hover:text-[#A86454]'
            }`}
          >
            About
          </button>

          {/* Contact */}
          <button
            onClick={() => setActiveView('contact')}
            className={`text-xs uppercase font-bold tracking-wider transition-colors py-1 ${
              activeView === 'contact'
                ? 'text-[#2D2421] font-bold border-b-2 border-[#A86454]'
                : 'text-stone-600 hover:text-[#A86454]'
            }`}
          >
            Contact
          </button>
        </nav>

        {/* Right Action Controls: Search, Trace Order & Cart */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Desktop Search Field - Placeholder strictly "Search..." */}
          <div className="hidden sm:flex items-center relative w-44 md:w-56">
            <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value && activeView !== 'products' && activeView !== 'blogs') {
                  setActiveView('products');
                }
              }}
              placeholder="Search..."
              className="w-full bg-[#F7F2EE] border border-[#E8DCD5] rounded-full py-1.5 pl-9 pr-7 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#A86454]/40 transition-all"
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

          {/* Mobile Search Trigger */}
          <button
            onClick={() => setShowSearchModal(!showSearchModal)}
            className="sm:hidden p-2 text-stone-600 hover:text-stone-900"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Trace Order Button with High Quality UI */}
          <button
            onClick={onOpenTracker}
            className={`hidden sm:flex items-center justify-center space-x-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all border shadow-2xs hover:shadow-xs min-w-[110px] ${
              activeView === 'tracker'
                ? 'bg-amber-100 border-amber-400 text-amber-950 font-bold'
                : 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-300/80 text-amber-900 hover:border-amber-500 hover:from-amber-100 hover:to-orange-100'
            }`}
          >
            <PackageCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>Tracking...</span>
          </button>

          {/* Shopping Cart Button */}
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
                if (e.target.value && activeView !== 'products' && activeView !== 'blogs') {
                  setActiveView('products');
                }
              }}
              placeholder="Search..."
              className="w-full bg-white border border-[#E8DCD5] rounded-full py-2 pl-10 pr-4 text-xs text-stone-800 placeholder-stone-400 focus:outline-none"
              autoFocus
            />
          </div>
        </div>
      )}

      {/* Mobile Drawer Navigation Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E8DCD5] bg-[#FFFDF9] px-4 py-4 space-y-3 shadow-xl">
          <div className="space-y-1">
            {/* Home */}
            <button
              onClick={() => {
                setActiveView('home');
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left p-3 rounded-xl font-bold text-sm transition-all flex items-center justify-between ${
                activeView === 'home'
                  ? 'bg-[#1F1917] text-white'
                  : 'text-stone-800 hover:bg-[#F3E8E0]'
              }`}
            >
              <span>Home</span>
            </button>

            {/* Products Direct Link */}
            <button
              onClick={() => {
                if (onSelectCategory) onSelectCategory('all');
                setActiveView('products');
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left p-3 rounded-xl font-bold text-sm transition-all flex items-center justify-between ${
                activeView === 'products'
                  ? 'bg-[#1F1917] text-white'
                  : 'text-stone-800 hover:bg-[#F3E8E0]'
              }`}
            >
              <span>Products</span>
            </button>

            {/* Blogs */}
            <button
              onClick={() => {
                setActiveView('blogs');
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left p-3 rounded-xl font-bold text-sm transition-all flex items-center justify-between ${
                activeView === 'blogs'
                  ? 'bg-[#1F1917] text-white'
                  : 'text-stone-800 hover:bg-[#F3E8E0]'
              }`}
            >
              <span>Blogs</span>
            </button>

            {/* About */}
            <button
              onClick={() => {
                setActiveView('about');
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left p-3 rounded-xl font-bold text-sm transition-all flex items-center justify-between ${
                activeView === 'about'
                  ? 'bg-[#1F1917] text-white'
                  : 'text-stone-800 hover:bg-[#F3E8E0]'
              }`}
            >
              <span>About</span>
            </button>

            {/* Contact */}
            <button
              onClick={() => {
                setActiveView('contact');
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left p-3 rounded-xl font-bold text-sm transition-all flex items-center justify-between ${
                activeView === 'contact'
                  ? 'bg-[#1F1917] text-white'
                  : 'text-stone-800 hover:bg-[#F3E8E0]'
              }`}
            >
              <span>Contact</span>
            </button>
          </div>

          {/* Quick Action Buttons for Mobile */}
          <div className="pt-2 border-t border-stone-200 grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                onOpenTracker();
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-center space-x-1.5 p-2.5 bg-amber-100 text-amber-950 font-bold text-xs rounded-xl border border-amber-300"
            >
              <PackageCheck className="w-4 h-4 text-amber-600" />
              <span>Tracking...</span>
            </button>
            <button
              onClick={() => {
                onOpenInventoryPortal();
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-center space-x-1.5 p-2.5 bg-stone-900 text-amber-300 rounded-xl font-semibold text-xs border border-stone-800"
            >
              <span>ERP Portal</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
