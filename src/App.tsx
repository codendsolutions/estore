import { useState, useEffect, useRef } from 'react';
import { Product, Category, CartItem, Order, ProductVariant, AppView, GenderTarget, CustomerUser } from './types';
import SEOHead from './components/SEOHead';
import Header from './components/Header';
import HomeView from './components/HomeView';
import AboutView from './components/AboutView';
import BlogsView from './components/BlogsView';
import ContactView from './components/ContactView';
import CategoryNav from './components/CategoryNav';
import ProductCatalog from './components/ProductCatalog';
import ProductDetailModal from './components/ProductDetailModal';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import OrderConfirmationModal from './components/OrderConfirmationModal';
import OrderTracker from './components/OrderTracker';
import InventoryPortal from './components/InventoryPortal';
import UserAuthModal from './components/UserAuthModal';
import WhatsAppIcon from './components/WhatsAppIcon';
import RedPhoneIcon from './components/RedPhoneIcon';
import { useToast } from './context/ToastContext';
import { ShieldCheck, PackageCheck, Mail, Phone, MapPin, Sparkles, Truck } from 'lucide-react';

export default function App() {
  const { showToast } = useToast();
  const [activeView, setActiveView] = useState<AppView>('home');

  const [selectedGender, setSelectedGender] = useState<GenderTarget>('all');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [logoUrl, setLogoUrl] = useState<string>('');

  // Customer Account User State
  const [currentUser, setCurrentUser] = useState<CustomerUser | null>(() => {
    try {
      const saved = localStorage.getItem('vv_customer_user');
      if (saved) return JSON.parse(saved);
      return null;
    } catch {
      return null;
    }
  });
  const [userAuthOpen, setUserAuthOpen] = useState(false);

  // Cart State
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('vv_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Modal States
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [autoCouponCode, setAutoCouponCode] = useState<string | null>(null);

  const handleApplyCouponAndOpenCart = (code: string) => {
    setAutoCouponCode(code);
    setCartOpen(true);
  };
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [trackOrderNumber, setTrackOrderNumber] = useState<string | undefined>(undefined);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);

  const catalogRef = useRef<HTMLDivElement>(null);

  // Load Products & Categories from Backend Server
  useEffect(() => {
    fetchProductsAndCategories();
  }, []);

  // Save Cart to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem('vv_cart', JSON.stringify(cartItems));
    } catch (err) {
      console.error(err);
    }
  }, [cartItems]);

  const fetchProductsAndCategories = async () => {
    try {
      const [prodRes, catRes, cfgRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/categories'),
        fetch('/api/inventory/config'),
      ]);
      if (prodRes.ok) {
        const prodData = await prodRes.json();
        setProducts(prodData);
      }
      if (catRes.ok) {
        const catData = await catRes.json();
        setCategories(catData);
      }
      if (cfgRes.ok) {
        const cfgData = await cfgRes.json();
        if (cfgData.logoUrl) setLogoUrl(cfgData.logoUrl);
      }
    } catch (err) {
      console.error('Failed to fetch store catalog:', err);
    }
  };

  // Switch View & Scroll To Top
  const handleNavigateView = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateToProducts = (categoryId: string = 'all', gender: GenderTarget = 'all') => {
    setSelectedCategory(categoryId);
    setSelectedGender(gender);
    setActiveView('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Add Item to Cart
  const handleAddToCart = (product: Product, variant?: ProductVariant, qty: number = 1) => {
    const variantId = variant ? variant.id : 'default';
    const cartItemId = `${product.id}-${variantId}`;

    setCartItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.id === cartItemId);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex].quantity += qty;
        return updated;
      }
      return [
        ...prev,
        {
          id: cartItemId,
          product,
          quantity: qty,
          selectedVariant: variant,
        },
      ];
    });

    setAddedProductId(product.id);
    setTimeout(() => setAddedProductId(null), 1800);

    const variantText = variant ? ` (${variant.name})` : '';
    showToast({
      type: 'cart',
      title: 'Added to Bag',
      message: `${product.title}${variantText} has been added to your shopping bag.`,
    });
  };

  // Cart Quantity Controls
  const handleUpdateQuantity = (cartItemId: string, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveItem(cartItemId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) => (item.id === cartItemId ? { ...item, quantity: newQty } : item))
    );
  };

  const handleRemoveItem = (cartItemId: string) => {
    const removedItem = cartItems.find((i) => i.id === cartItemId);
    setCartItems((prev) => prev.filter((item) => item.id !== cartItemId));
    if (removedItem) {
      showToast({
        type: 'warning',
        title: 'Item Removed',
        message: `${removedItem.product.title} removed from bag.`,
      });
    }
  };

  // Add Dynamic Category
  const handleAddCategory = async (newCatData: { name: string; description?: string }) => {
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCatData),
      });

      if (res.ok) {
        const createdCat: Category = await res.json();
        setCategories((prev) => [...prev, createdCat]);
        setSelectedCategory(createdCat.id);
        showToast({
          type: 'success',
          title: 'Category Created',
          message: `Category "${newCatData.name}" has been added.`,
        });
      }
    } catch (err) {
      console.error('Failed to create category:', err);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to create category.',
      });
    }
  };

  const handleOrderSuccess = (order: Order) => {
    setCheckoutOpen(false);
    setCartItems([]);
    setConfirmedOrder(order);
    fetchProductsAndCategories(); // refresh catalog stock counts
    showToast({
      type: 'success',
      title: 'Order Confirmed! 🎉',
      message: `Your order #${order.orderNumber} has been placed successfully.`,
      duration: 4000,
    });
  };

  // Save currentUser to localStorage
  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('vv_customer_user', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('vv_customer_user');
      }
    } catch (err) {
      console.error(err);
    }
  }, [currentUser]);

  const handleLoginSuccess = (user: CustomerUser, source?: 'login' | 'register') => {
    setCurrentUser(user);
    if (source === 'register') {
      setUserAuthOpen(false);
      setActiveView('products');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast({
        type: 'success',
        title: 'Account Created',
        message: `Welcome to Medzar, ${user.fullName}!`,
      });
    } else {
      setUserAuthOpen(true);
      showToast({
        type: 'success',
        title: 'Welcome Back',
        message: `Signed in as ${user.fullName}`,
      });
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setUserAuthOpen(false);
    showToast({
      type: 'info',
      title: 'Signed Out',
      message: 'You have been logged out successfully.',
    });
  };


  const cartTotalCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-stone-900 font-sans flex flex-col selection:bg-rose-200">
      {/* SEO Head Manager */}
      <SEOHead activeProduct={selectedProduct} />

      {/* Primary Navigation Header */}
      <Header
        cartCount={cartTotalCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenTracker={() => {
          setTrackOrderNumber(undefined);
          handleNavigateView('tracker');
        }}
        onOpenInventoryPortal={() => handleNavigateView('inventory')}
        searchQuery={searchQuery}
        setSearchQuery={(q) => {
          setSearchQuery(q);
          if (q && activeView !== 'products' && activeView !== 'blogs') {
            setActiveView('products');
          }
        }}
        activeView={activeView}
        setActiveView={handleNavigateView}
        categories={categories}
        onSelectCategory={(catId) => handleNavigateToProducts(catId)}
        logoUrl={logoUrl}
        currentUser={currentUser}
        onOpenAuth={() => setUserAuthOpen(true)}
        onLogout={handleLogout}
        isCartOpen={cartOpen}
        isAuthOpen={userAuthOpen}
      />

      {/* Main Content Router */}
      <main className="flex-1">
        {activeView === 'home' && (
          <HomeView
            categories={categories}
            products={products}
            onNavigateToProducts={handleNavigateToProducts}
            onAddToCart={handleAddToCart}
            onSelectProduct={(p) => setSelectedProduct(p)}
            addedProductId={addedProductId}
            onNavigateView={handleNavigateView}
            onApplyCouponAndOpenCart={handleApplyCouponAndOpenCart}
          />
        )}

        {activeView === 'products' && (
          <div className="space-y-6">
            {/* Category Short Selector */}
            <CategoryNav
              categories={categories}
              selectedCategory={selectedCategory}
              onSelectCategory={(id) => setSelectedCategory(id)}
              selectedGender={selectedGender}
              onSelectGender={(g) => setSelectedGender(g)}
              totalProductsCount={products.length}
            />

            {/* Main Product Catalog Grid */}
            <ProductCatalog
              catalogRef={catalogRef}
              products={products}
              selectedCategory={selectedCategory}
              searchQuery={searchQuery}
              selectedGender={selectedGender}
              onSelectGender={(g) => setSelectedGender(g)}
              onAddToCart={handleAddToCart}
              onSelectProduct={(p) => setSelectedProduct(p)}
              addedProductId={addedProductId}
            />
          </div>
        )}

        {activeView === 'about' && (
          <AboutView onNavigateView={handleNavigateView} />
        )}

        {activeView === 'blogs' && (
          <BlogsView searchQuery={searchQuery} onNavigateToProducts={handleNavigateToProducts} />
        )}

        {activeView === 'contact' && <ContactView />}

        {activeView === 'tracker' && (
          <OrderTracker
            initialOrderNumber={trackOrderNumber}
            onBackToStore={() => handleNavigateView('home')}
          />
        )}

        {activeView === 'inventory' && (
          <InventoryPortal onBackToStore={() => handleNavigateView('home')} />
        )}
      </main>

      {/* Footer styled according to multi-column layout with original #211261 color theme */}
      {activeView !== 'inventory' && (
        <footer className="bg-[#211261] text-stone-200 border-t border-[#211261] pt-12 pb-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-8 pb-10 border-b border-white/10">
              {/* Brand & Info Column (4 cols) */}
              <div className="md:col-span-4 space-y-4">
                <button
                  onClick={() => handleNavigateView('home')}
                  className="cursor-pointer transition-transform hover:scale-105 focus:outline-none block text-left"
                  title="Go to Home"
                >
                  <img
                    src={logoUrl || "/medzar-logo.svg"}
                    alt="Medzar Logo"
                    className="h-12 sm:h-14 w-auto object-contain"
                  />
                </button>
                <p className="text-xs text-stone-200 max-w-sm leading-relaxed font-normal">
                  We Provides Effective Result Oriented Quality Skincare &amp; Beauty Products.
                </p>
              </div>

              {/* Quick Links / Navigation (2 cols) */}
              <div className="md:col-span-2 space-y-3">
                <h4 className="text-xs font-bold tracking-widest text-white uppercase font-mono">
                  NAVIGATION
                </h4>
                <ul className="space-y-2 text-xs text-stone-200">
                  <li>
                    <button onClick={() => handleNavigateView('home')} className="hover:text-[#78C21E] transition-colors cursor-pointer">
                      Home
                    </button>
                  </li>
                  <li>
                    <button onClick={() => handleNavigateView('products')} className="hover:text-[#78C21E] transition-colors cursor-pointer">
                      Products
                    </button>
                  </li>
                  <li>
                    <button onClick={() => handleNavigateView('about')} className="hover:text-[#78C21E] transition-colors cursor-pointer">
                      About Us
                    </button>
                  </li>
                  <li>
                    <button onClick={() => handleNavigateView('blogs')} className="hover:text-[#78C21E] transition-colors cursor-pointer">
                      Blogs
                    </button>
                  </li>
                  <li>
                    <button onClick={() => handleNavigateView('contact')} className="hover:text-[#78C21E] transition-colors cursor-pointer">
                      Contact Us
                    </button>
                  </li>
                </ul>
              </div>

              {/* Customer Care with Track, Helpline & WhatsApp Icons Only (3 cols) */}
              <div className="md:col-span-3 space-y-3">
                <h4 className="text-xs font-bold tracking-widest text-white uppercase font-mono">
                  CUSTOMER CARE
                </h4>
                <div className="pt-1">
                  <div className="flex items-center space-x-3 flex-wrap gap-y-2">
                    {/* Track Order Icon Only */}
                    <button
                      onClick={() => {
                        setTrackOrderNumber(undefined);
                        handleNavigateView('tracker');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-9 h-9 rounded-full bg-[#78C21E] text-[#150B3F] flex items-center justify-center shrink-0 transition-transform hover:scale-110 shadow-sm cursor-pointer"
                      title="Track Your Order"
                      aria-label="Track Your Order"
                    >
                      <Truck className="w-5 h-5 text-[#150B3F]" />
                    </button>

                    {/* Helpline Icon Only */}
                    <a
                      href="tel:03160047363"
                      className="w-9 h-9 rounded-full bg-white flex items-center justify-center shrink-0 transition-transform hover:scale-110 shadow-sm"
                      title="Helpline: 03160047363"
                      aria-label="Call Helpline"
                    >
                      <RedPhoneIcon className="w-5 h-5" />
                    </a>

                    {/* WhatsApp Icon Only */}
                    <a
                      href="https://wa.me/923160047363"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-9 h-9 rounded-full bg-[#25D366] flex items-center justify-center shrink-0 transition-transform hover:scale-110 shadow-sm"
                      title="WhatsApp: 03160047363"
                      aria-label="WhatsApp Chat"
                    >
                      <WhatsAppIcon className="w-5 h-5 text-white" />
                    </a>
                  </div>
                </div>
              </div>

              {/* Follow Us with Original Brand Icon Colors (3 cols) */}
              <div className="md:col-span-3 space-y-3">
                <h4 className="text-xs font-bold tracking-widest text-white uppercase font-mono">
                  FOLLOW US
                </h4>
                <div className="flex items-center space-x-2.5 flex-wrap gap-2 pt-1">
                  {/* Facebook */}
                  <a
                    href="https://facebook.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    title="Facebook"
                    className="w-9 h-9 bg-[#1877F2] text-white rounded-full flex items-center justify-center transition-transform hover:scale-110 shadow-sm"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                  </a>
                  {/* Instagram */}
                  <a
                    href="https://instagram.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    title="Instagram"
                    className="w-9 h-9 bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] text-white rounded-full flex items-center justify-center transition-transform hover:scale-110 shadow-sm"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                  </a>
                  {/* YouTube */}
                  <a
                    href="https://youtube.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    title="YouTube"
                    className="w-9 h-9 bg-[#FF0000] text-white rounded-full flex items-center justify-center transition-transform hover:scale-110 shadow-sm"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                  </a>
                  {/* TikTok */}
                  <a
                    href="https://tiktok.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="TikTok"
                    title="TikTok"
                    className="w-9 h-9 bg-black text-white rounded-full flex items-center justify-center transition-transform hover:scale-110 shadow-sm border border-white/20"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .56.04.83.1v-3.5a6.34 6.34 0 0 0-.83-.05A6.33 6.33 0 0 0 3 15.65 6.34 6.34 0 0 0 9.34 22a6.33 6.33 0 0 0 6.33-6.33V9.05a8.16 8.16 0 0 0 4.92 1.62V7.22a4.84 4.84 0 0 1-1-.53z"/>
                    </svg>
                  </a>
                </div>
              </div>
            </div>

            {/* Bottom Copyright bar */}
            <div className="pt-6 text-center text-xs text-stone-300 font-normal">
              Design &amp; Developed by: <a href="https://ybsgroup.org" target="_blank" rel="noopener noreferrer" className="text-stone-200 hover:text-white hover:underline transition-colors font-medium">CodEnd's</a> | &copy; | Medzar Cosmeceutics. All rights reserved.
            </div>
          </div>
        </footer>
      )}

      {/* Floating Sticky WhatsApp Button - Icon Only with Up-Down Float Animation */}
      <a
        href="https://wa.me/923160047363"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 bg-[#25D366] hover:bg-[#20ba5a] text-white w-13 h-13 rounded-full shadow-2xl flex items-center justify-center border-2 border-white transition-all hover:scale-110 animate-float"
        title="Chat on WhatsApp"
        aria-label="Chat on WhatsApp"
      >
        <WhatsAppIcon className="w-7 h-7 text-white" />
      </a>

      {/* Modals & Slide-Overs */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(p, v, q) => {
          handleAddToCart(p, v, q);
          setSelectedProduct(null);
          setCartOpen(true);
        }}
      />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        autoCouponCode={autoCouponCode}
        onProceedToCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cartItems={cartItems}
        onOrderSuccess={handleOrderSuccess}
        currentUser={currentUser}
      />

      <UserAuthModal
        isOpen={userAuthOpen}
        onClose={() => setUserAuthOpen(false)}
        currentUser={currentUser}
        onLoginSuccess={handleLoginSuccess}
        onLogout={handleLogout}
        onViewOrders={() => {
          setUserAuthOpen(false);
          handleNavigateView('tracker');
        }}
        logoUrl={logoUrl}
      />

      <OrderConfirmationModal
        order={confirmedOrder}
        onClose={() => setConfirmedOrder(null)}
        onTrackOrderNow={(ordNum) => {
          setTrackOrderNumber(ordNum);
          handleNavigateView('tracker');
        }}
      />
    </div>
  );
}
