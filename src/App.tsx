import { useState, useEffect, useRef } from 'react';
import { Product, Category, CartItem, Order, ProductVariant, AppView, GenderTarget } from './types';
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
import { ShieldCheck, PackageCheck, Mail, Phone, MapPin, Sparkles, Truck } from 'lucide-react';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [selectedGender, setSelectedGender] = useState<GenderTarget>('all');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [logoUrl, setLogoUrl] = useState<string>('');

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
    setCartItems((prev) => prev.filter((item) => item.id !== cartItemId));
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
      }
    } catch (err) {
      console.error('Failed to create category:', err);
    }
  };

  const handleOrderSuccess = (order: Order) => {
    setCheckoutOpen(false);
    setCartItems([]);
    setConfirmedOrder(order);
    fetchProductsAndCategories(); // refresh catalog stock counts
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

      {/* Footer */}
      {activeView !== 'inventory' && (
        <footer className="bg-[#1F1917] text-stone-300 border-t border-stone-800 py-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <h4 className="font-serif text-xl font-bold text-white tracking-wider">VELVET &amp; VOW</h4>
              <p className="text-xs text-stone-400 max-w-md leading-relaxed">
                Luxury destination for cosmetics, skincare, and grooming products.
              </p>
            </div>

            {/* CONNECT Section with White Rounded Icon Buttons */}
            <div className="flex flex-col items-center md:items-end space-y-2.5">
              <span className="text-xs font-bold tracking-widest text-stone-300 uppercase">
                CONNECT
              </span>
              <div className="flex items-center space-x-3">
                {/* Facebook */}
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
                >
                  <svg className="w-5 h-5 text-[#1877F2]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </a>

                {/* Instagram */}
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
                >
                  <svg className="w-5 h-5 text-[#E4405F]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </a>

                {/* YouTube */}
                <a
                  href="https://youtube.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
                >
                  <svg className="w-5 h-5 text-[#FF0000]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </a>

                {/* TikTok */}
                <a
                  href="https://tiktok.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
                >
                  <svg className="w-5 h-5 text-black" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.85.12V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.86 4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.52z"/>
                  </svg>
                </a>
              </div>
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-stone-800 text-center text-xs text-stone-400 font-normal">
            Design &amp; Developed by: CodEnd Solutions | &copy; 2026 All rights reserved.
          </div>
        </footer>
      )}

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
