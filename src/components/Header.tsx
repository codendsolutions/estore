import { useState, useRef, useEffect } from 'react';
import { AppView, Category } from '../types';
import WhatsAppIcon from './WhatsAppIcon';
import RedPhoneIcon from './RedPhoneIcon';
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
  User,
  UserCheck,
  Phone,
} from 'lucide-react';
import { CustomerUser } from '../types';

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
  currentUser?: CustomerUser | null;
  onOpenAuth?: () => void;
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
  currentUser,
  onOpenAuth,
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

  const defaultLogoUrl = '/medzar-logo.svg';
  const displayLogoUrl = logoUrl || defaultLogoUrl;

  return (
    <header className="sticky top-0 z-50 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E8DFD8] shadow-xs transition-all">
      {/* Top Announcement Bar - Yellow Marquee Notice with White Text & Slow Blink */}
      <div className="bg-[#FFC72C] text-white text-xs py-2 px-4 border-b border-[#E0AC1B] overflow-hidden animate-slow-blink">
        <div className="max-w-7xl mx-auto flex items-center justify-center text-center">
          <div className="animate-marquee flex items-center space-x-6 font-extrabold tracking-wider uppercase text-white whitespace-nowrap text-[11px]">
            <span className="flex items-center space-x-1.5 text-white font-bold">
              <Sparkles className="w-3.5 h-3.5 text-white fill-white shrink-0" />
              <span>MEDZAR COSMACEUTICS • QUALITY SKINCARE</span>
            </span>
            <span className="text-white/60">•</span>
            <span className="flex items-center space-x-1.5 text-white font-bold">
              <Truck className="w-3.5 h-3.5 text-white shrink-0" />
              <span>FREE EXPRESS DELIVERY OVER RS. 3,500</span>
            </span>
            <span className="text-white/60">•</span>
            <span className="flex items-center space-x-1.5 text-white font-bold">
              <Sparkles className="w-3.5 h-3.5 text-white fill-white shrink-0" />
              <span>100% DERMATOLOGIST TESTED &amp; CRUELTY FREE</span>
            </span>
            <span className="text-white/60">•</span>
            <span className="flex items-center space-x-1.5 text-white font-bold">
              <Sparkles className="w-3.5 h-3.5 text-white fill-white shrink-0" />
              <span>MEDZAR COSMACEUTICS • QUALITY SKINCARE</span>
            </span>
            <span className="text-white/60">•</span>
            <span className="flex items-center space-x-1.5 text-white font-bold">
              <Truck className="w-3.5 h-3.5 text-white shrink-0" />
              <span>FREE EXPRESS DELIVERY OVER RS. 3,500</span>
            </span>
            <span className="text-white/60">•</span>
            <span className="flex items-center space-x-1.5 text-white font-bold">
              <Sparkles className="w-3.5 h-3.5 text-white fill-white shrink-0" />
              <span>100% DERMATOLOGIST TESTED &amp; CRUELTY FREE</span>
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
            className="lg:hidden p-2 text-stone-700 hover:text-amber-700 rounded-lg focus:outline-none"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          {/* Real-Time ERP Store Logo Image / Brand Identifier */}
          <button
            onClick={() => setActiveView('home')}
            className="flex items-center space-x-2.5 group focus:outline-none py-1"
            title="Medzar Cosmaceutics Store"
          >
            {!imgError ? (
              <div className="relative flex items-center">
                <img
                  src={displayLogoUrl}
                  alt="Medzar Cosmaceutics Logo"
                  className="h-10 sm:h-12 w-auto max-w-[180px] sm:max-w-[220px] object-contain rounded-lg group-hover:scale-105 transition-transform duration-200"
                  onError={() => setImgError(true)}
                />
              </div>
            ) : (
              <div className="flex items-center space-x-2.5 bg-gradient-to-r from-stone-900 via-stone-950 to-amber-950 text-white px-4 py-2 rounded-xl border border-amber-500/40 shadow-md group-hover:border-amber-400 transition-all">
                <Store className="w-5 h-5 text-amber-400 shrink-0" />
                <div className="flex flex-col text-left">
                  <span className="font-serif text-base font-bold tracking-widest text-amber-200 uppercase">
                    MEDZAR COSMACEUTICS
                  </span>
                  <span className="text-[9px] text-stone-400 font-sans tracking-widest uppercase -mt-0.5">
                    QUALITY SKINCARE &amp; BEAUTY
                  </span>
                </div>
              </div>
            )}
          </button>
        </div>

        {/* Desktop Main Navigation Links */}
        <nav className="hidden lg:flex items-center space-x-8">
          {/* Home Link */}
          <button
            onClick={() => setActiveView('home')}
            className={`text-xs uppercase font-bold tracking-[0.15em] transition-all py-1.5 relative ${
              activeView === 'home'
                ? 'text-[#211261] font-extrabold border-b-2 border-[#78C21D]'
                : 'text-stone-600 hover:text-[#211261]'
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
            className={`text-xs uppercase font-bold tracking-[0.15em] transition-all py-1.5 cursor-pointer ${
              activeView === 'products'
                ? 'text-[#211261] font-extrabold border-b-2 border-[#78C21D]'
                : 'text-stone-600 hover:text-[#211261]'
            }`}
          >
            Products
          </button>

          {/* Blogs */}
          <button
            onClick={() => setActiveView('blogs')}
            className={`text-xs uppercase font-bold tracking-[0.15em] transition-all py-1.5 ${
              activeView === 'blogs'
                ? 'text-[#211261] font-extrabold border-b-2 border-[#78C21D]'
                : 'text-stone-600 hover:text-[#211261]'
            }`}
          >
            Blogs
          </button>

          {/* About */}
          <button
            onClick={() => setActiveView('about')}
            className={`text-xs uppercase font-bold tracking-[0.15em] transition-all py-1.5 ${
              activeView === 'about'
                ? 'text-[#211261] font-extrabold border-b-2 border-[#78C21D]'
                : 'text-stone-600 hover:text-[#211261]'
            }`}
          >
            About
          </button>

          {/* Contact */}
          <button
            onClick={() => setActiveView('contact')}
            className={`text-xs uppercase font-bold tracking-[0.15em] transition-all py-1.5 ${
              activeView === 'contact'
                ? 'text-[#211261] font-extrabold border-b-2 border-[#78C21D]'
                : 'text-stone-600 hover:text-[#211261]'
            }`}
          >
            Contact
          </button>
        </nav>

        {/* Right Action Controls: Search, Trace Order, Login & Cart */}
        <div className="flex items-center space-x-2.5 sm:space-x-3.5">
          {/* Desktop Search Field */}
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
              className="w-full bg-[#F3EFEA] border border-[#E2D8CF] rounded-full py-1.5 pl-9 pr-7 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#78C21D]/40 focus:border-[#78C21D] transition-all"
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

          {/* Trace Order Button */}
          <button
            onClick={onOpenTracker}
            className={`hidden sm:flex items-center justify-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border shadow-xs min-w-[110px] ${
              activeView === 'tracker'
                ? 'bg-[#211261] border-[#211261] text-[#78C21D] font-bold'
                : 'bg-white border-[#DCD3CB] text-stone-800 hover:bg-white hover:border-[#211261] hover:text-[#211261]'
            }`}
          >
            <PackageCheck className="w-3.5 h-3.5 text-[#78C21D] shrink-0" />
            <span>Tracking...</span>
          </button>

          {/* Customer Account / Login Icon Button (Placed before Cart, Round Shape) */}
          <button
            onClick={onOpenAuth}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all shadow-xs focus:outline-none group border ${
              currentUser
                ? 'bg-white border-[#78C21D] text-[#211261] hover:border-[#211261]'
                : 'bg-white border-[#DCD3CB] hover:border-[#211261] text-stone-800'
            }`}
            aria-label="Customer Account / Login"
            title={currentUser ? `Account: ${currentUser.fullName}` : 'Login / Sign In'}
          >
            {currentUser ? (
              <span className="w-5 h-5 rounded-full bg-[#211261] text-[#78C21D] font-extrabold text-[10px] flex items-center justify-center shrink-0">
                {currentUser.fullName.charAt(0).toUpperCase()}
              </span>
            ) : (
              <User className="w-4 h-4 text-[#211261] group-hover:scale-110 transition-transform shrink-0" />
            )}
          </button>

          {/* Shopping Cart Icon Button (Placed after Login, Round Shape) */}
          <button
            onClick={onOpenCart}
            className="relative w-9 h-9 rounded-full bg-white border border-[#DCD3CB] hover:border-[#211261] text-stone-800 flex items-center justify-center transition-all shadow-xs group focus:outline-none"
            aria-label="Shopping Cart"
            title="View Shopping Cart"
          >
            <ShoppingBag className="w-4 h-4 text-[#78C21D] group-hover:scale-110 transition-transform shrink-0" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-[#78C21D] text-white font-extrabold text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#FAF8F5] shadow-md animate-scale-in">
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
