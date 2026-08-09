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
  LogOut,
  LayoutDashboard,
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
  onLogout?: () => void;
  isCartOpen?: boolean;
  isAuthOpen?: boolean;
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
  onLogout,
  isCartOpen = false,
  isAuthOpen = false,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [productsDropdownOpen, setProductsDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProductsDropdownOpen(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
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
      {/* Top Announcement Bar - Brand Indigo Marquee Notice with Leaf Green Highlights */}
      <div className="bg-[#211261] text-white text-xs py-2 px-4 border-b border-[#150B3F] overflow-hidden">
        <div className="max-w-7xl mx-auto flex items-center justify-center text-center">
          <div className="animate-marquee flex items-center space-x-8 font-normal tracking-widest uppercase text-white whitespace-nowrap text-[11px]">
            <span className="flex items-center space-x-1.5 text-white font-normal">
              <Sparkles className="w-3.5 h-3.5 text-[#78C21E] fill-[#78C21E] shrink-0" />
              <span>MEDZAR COSMECEUTICS • QUALITY SKINCARE</span>
            </span>
            <span className="text-white font-normal flex items-center space-x-1.5">
              <Truck className="w-3.5 h-3.5 text-[#78C21E] shrink-0" />
              <span>FREE EXPRESS DELIVERY OVER RS. 3,500</span>
            </span>
            <span className="flex items-center space-x-1.5 text-white font-normal">
              <Sparkles className="w-3.5 h-3.5 text-[#78C21E] fill-[#78C21E] shrink-0" />
              <span>100% DERMATOLOGIST TESTED &amp; CRUELTY FREE</span>
            </span>
            <span className="flex items-center space-x-1.5 text-white font-normal">
              <Sparkles className="w-3.5 h-3.5 text-[#78C21E] fill-[#78C21E] shrink-0" />
              <span>MEDZAR COSMECEUTICS • QUALITY SKINCARE</span>
            </span>
            <span className="text-white font-normal flex items-center space-x-1.5">
              <Truck className="w-3.5 h-3.5 text-[#78C21E] shrink-0" />
              <span>FREE EXPRESS DELIVERY OVER RS. 3,500</span>
            </span>
            <span className="flex items-center space-x-1.5 text-white font-normal">
              <Sparkles className="w-3.5 h-3.5 text-[#78C21E] fill-[#78C21E] shrink-0" />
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
            title="Medzar Cosmeceutics Store"
          >
            {!imgError ? (
              <div className="relative flex items-center">
                <img
                  src={displayLogoUrl}
                  alt="Medzar Cosmeceutics Logo"
                  className="h-10 sm:h-12 w-auto max-w-[180px] sm:max-w-[220px] object-contain rounded-lg group-hover:scale-105 transition-transform duration-200"
                  onError={() => setImgError(true)}
                />
              </div>
            ) : (
              <div className="flex items-center space-x-2.5 bg-gradient-to-r from-stone-900 via-stone-950 to-amber-950 text-white px-4 py-2 rounded-xl border border-amber-500/40 shadow-md group-hover:border-amber-400 transition-all">
                <Store className="w-5 h-5 text-amber-400 shrink-0" />
                <div className="flex flex-col text-left">
                  <span className="font-serif text-base font-bold tracking-widest text-amber-200 uppercase">
                    MEDZAR COSMECEUTICS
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
            className={`text-xs uppercase tracking-[0.15em] transition-all py-1.5 relative cursor-pointer ${
              activeView === 'home'
                ? 'text-[#211261] font-bold border-b-2 border-[#78C21E]'
                : 'text-stone-600 hover:text-[#211261] font-normal'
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
            className={`text-xs uppercase tracking-[0.15em] transition-all py-1.5 cursor-pointer ${
              activeView === 'products'
                ? 'text-[#211261] font-bold border-b-2 border-[#78C21E]'
                : 'text-stone-600 hover:text-[#211261] font-normal'
            }`}
          >
            Products
          </button>

          {/* Blogs */}
          <button
            onClick={() => setActiveView('blogs')}
            className={`text-xs uppercase tracking-[0.15em] transition-all py-1.5 cursor-pointer ${
              activeView === 'blogs'
                ? 'text-[#211261] font-bold border-b-2 border-[#78C21E]'
                : 'text-stone-600 hover:text-[#211261] font-normal'
            }`}
          >
            Blogs
          </button>

          {/* About */}
          <button
            onClick={() => setActiveView('about')}
            className={`text-xs uppercase tracking-[0.15em] transition-all py-1.5 cursor-pointer ${
              activeView === 'about'
                ? 'text-[#211261] font-bold border-b-2 border-[#78C21E]'
                : 'text-stone-600 hover:text-[#211261] font-normal'
            }`}
          >
            About
          </button>

          {/* Contact */}
          <button
            onClick={() => setActiveView('contact')}
            className={`text-xs uppercase tracking-[0.15em] transition-all py-1.5 cursor-pointer ${
              activeView === 'contact'
                ? 'text-[#211261] font-bold border-b-2 border-[#78C21E]'
                : 'text-stone-600 hover:text-[#211261] font-normal'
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
                const val = e.target.value;
                setSearchQuery(val);
                if (val) {
                  if (activeView !== 'products' && activeView !== 'blogs') {
                    setActiveView('products');
                  }
                } else {
                  setActiveView('home');
                }
              }}
              placeholder="Search..."
              className={`w-full bg-white border rounded-full py-1.5 pl-9 pr-7 text-xs text-stone-800 placeholder-stone-400 transition-all focus:outline-none ${
                searchQuery
                  ? 'border-[#211261] ring-1 ring-[#211261]/20 font-medium'
                  : 'border-[#DCD3CB] hover:border-[#211261] focus:border-[#211261] focus:ring-1 focus:ring-[#211261]/20'
              }`}
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setActiveView('home');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-stone-400 hover:text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-full w-4 h-4 flex items-center justify-center cursor-pointer transition-colors"
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {/* Mobile Search Trigger */}
          <button
            onClick={() => setShowSearchModal(!showSearchModal)}
            className={`sm:hidden relative w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-xs group focus:outline-none cursor-pointer border ${
              showSearchModal || searchQuery
                ? 'bg-white border-[#211261] text-[#211261] ring-1 ring-[#211261]/20'
                : 'bg-white border-[#DCD3CB] text-stone-700 hover:bg-white hover:border-[#211261] hover:text-[#211261]'
            }`}
            aria-label="Search"
            title="Search Products"
          >
            <Search className="w-4.5 h-4.5 text-[#211261] group-hover:scale-110 transition-transform shrink-0" />
          </button>

          {/* Trace Order Button */}
          <button
            onClick={onOpenTracker}
            className={`hidden sm:flex items-center justify-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-normal transition-all border shadow-xs min-w-[110px] cursor-pointer ${
              activeView === 'tracker'
                ? 'bg-white border-[#211261] text-[#211261] ring-1 ring-[#211261]/20'
                : 'bg-white border-[#DCD3CB] text-stone-700 hover:bg-white hover:border-[#211261] hover:text-[#211261]'
            }`}
          >
            <PackageCheck className="w-3.5 h-3.5 text-[#78C21E] shrink-0" />
            <span className="font-normal">Tracking...</span>
          </button>

          {/* Customer Account / Login Icon Button */}
          <div className="relative" ref={profileDropdownRef}>
            <button
              onClick={() => {
                if (currentUser) {
                  setProfileDropdownOpen(!profileDropdownOpen);
                } else {
                  if (onOpenAuth) onOpenAuth();
                }
              }}
              className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-xs group focus:outline-none cursor-pointer border ${
                isAuthOpen || profileDropdownOpen
                  ? 'bg-white border-[#211261] text-[#211261] ring-1 ring-[#211261]/20'
                  : 'bg-white border-[#DCD3CB] text-stone-700 hover:bg-white hover:border-[#211261] hover:text-[#211261]'
              }`}
              aria-label="Customer Account / Login"
              title={currentUser ? `Account: ${currentUser.fullName}` : 'Login / Sign In'}
            >
              {currentUser ? (
                currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    className="w-6 h-6 rounded-full object-cover border border-[#211261]"
                  />
                ) : (
                  <span className="w-5 h-5 rounded-full bg-[#211261] text-[#78C21E] font-bold text-xs flex items-center justify-center shrink-0">
                    {currentUser.fullName.charAt(0).toUpperCase()}
                  </span>
                )
              ) : (
                <User className="w-4.5 h-4.5 text-[#211261] group-hover:scale-110 transition-transform shrink-0" />
              )}
              {currentUser && (
                <span className="absolute -top-1 -right-1 bg-[#78C21E] text-[#150B3F] font-extrabold text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center border-2 border-white shadow-md animate-scale-in">
                  ✓
                </span>
              )}
            </button>

            {/* Profile Dropdown Menu for Logged In User */}
            {currentUser && profileDropdownOpen && (
              <div className="absolute right-0 top-12 w-64 bg-white rounded-2xl shadow-2xl border border-stone-200 py-2 z-50 animate-scale-in">
                <div className="px-4 py-3 border-b border-stone-100 bg-[#FAF8F5] rounded-t-2xl">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-9 h-9 rounded-full bg-[#211261] text-[#78C21E] font-extrabold text-xs flex items-center justify-center shrink-0">
                      {currentUser.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div className="truncate min-w-0">
                      <p className="text-xs font-bold text-stone-900 truncate">{currentUser.fullName}</p>
                      <p className="text-[10px] text-stone-500 truncate">{currentUser.email}</p>
                    </div>
                  </div>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      if (onOpenAuth) onOpenAuth();
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 hover:text-[#211261] flex items-center space-x-2.5 cursor-pointer transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#78C21E] shrink-0" />
                    <span>My Account / Dashboard</span>
                  </button>

                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      onOpenTracker();
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 hover:text-[#211261] flex items-center space-x-2.5 cursor-pointer transition-colors"
                  >
                    <PackageCheck className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Order Tracking</span>
                  </button>
                </div>

                <div className="border-t border-stone-100 pt-1">
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      if (onLogout) onLogout();
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center space-x-2.5 cursor-pointer transition-colors"
                  >
                    <LogOut className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Exit</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Shopping Cart Icon Button */}
          <button
            onClick={onOpenCart}
            className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-xs group focus:outline-none cursor-pointer border ${
              isCartOpen
                ? 'bg-white border-[#211261] text-[#211261] ring-1 ring-[#211261]/20'
                : 'bg-white border-[#DCD3CB] text-stone-700 hover:bg-white hover:border-[#211261] hover:text-[#211261]'
            }`}
            aria-label="Shopping Cart"
            title="View Shopping Cart"
          >
            <ShoppingBag className="w-4.5 h-4.5 text-[#211261] group-hover:scale-110 transition-transform shrink-0" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#78C21E] text-[#150B3F] font-extrabold text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-md animate-scale-in">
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
                const val = e.target.value;
                setSearchQuery(val);
                if (val) {
                  if (activeView !== 'products' && activeView !== 'blogs') {
                    setActiveView('products');
                  }
                } else {
                  setActiveView('home');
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
              className={`w-full text-left p-3 rounded-xl text-sm transition-all flex items-center justify-between cursor-pointer ${
                activeView === 'home'
                  ? 'bg-[#211261] text-white font-bold'
                  : 'text-stone-800 hover:bg-[#F3E8E0] font-normal'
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
              className={`w-full text-left p-3 rounded-xl text-sm transition-all flex items-center justify-between cursor-pointer ${
                activeView === 'products'
                  ? 'bg-[#211261] text-white font-bold'
                  : 'text-stone-800 hover:bg-[#F3E8E0] font-normal'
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
              className={`w-full text-left p-3 rounded-xl text-sm transition-all flex items-center justify-between cursor-pointer ${
                activeView === 'blogs'
                  ? 'bg-[#211261] text-white font-bold'
                  : 'text-stone-800 hover:bg-[#F3E8E0] font-normal'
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
              className={`w-full text-left p-3 rounded-xl text-sm transition-all flex items-center justify-between cursor-pointer ${
                activeView === 'about'
                  ? 'bg-[#211261] text-white font-bold'
                  : 'text-stone-800 hover:bg-[#F3E8E0] font-normal'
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
              className={`w-full text-left p-3 rounded-xl text-sm transition-all flex items-center justify-between cursor-pointer ${
                activeView === 'contact'
                  ? 'bg-[#211261] text-white font-bold'
                  : 'text-stone-800 hover:bg-[#F3E8E0] font-normal'
              }`}
            >
              <span>Contact</span>
            </button>
          </div>

          {/* Customer Profile / Login Section for Mobile Drawer */}
          <div className="pt-2 border-t border-stone-200">
            {currentUser ? (
              <div className="p-3 bg-stone-100 rounded-xl space-y-2.5 border border-stone-200">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#211261] text-[#78C21E] font-extrabold text-xs flex items-center justify-center shrink-0">
                    {currentUser.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="truncate min-w-0">
                    <p className="text-xs font-bold text-stone-900 truncate">{currentUser.fullName}</p>
                    <p className="text-[10px] text-stone-500 truncate">{currentUser.email}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      if (onOpenAuth) onOpenAuth();
                    }}
                    className="p-2 bg-[#211261] hover:bg-[#150B3F] text-white font-bold text-xs rounded-lg text-center cursor-pointer"
                  >
                    My Account
                  </button>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      if (onLogout) onLogout();
                    }}
                    className="p-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg text-center cursor-pointer"
                  >
                    Exit
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (onOpenAuth) onOpenAuth();
                }}
                className="w-full p-2.5 bg-[#211261] hover:bg-[#150B3F] text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-2 cursor-pointer shadow-xs"
              >
                <User className="w-4 h-4 text-[#78C21E]" />
                <span>Login / Register Account</span>
              </button>
            )}
          </div>

          {/* Quick Action Buttons for Mobile */}
          <div className="pt-2 grid grid-cols-2 gap-2">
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
