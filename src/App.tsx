import { useState, useEffect, useRef, lazy, Suspense } from 'react';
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
import { ShieldCheck, PackageCheck, Mail, Phone, MapPin, Sparkles, Truck } from 'lucide-react';
import { useSiteSettings } from './hooks/useSiteSettings';

// Code-split: pulls in recharts + the whole admin UI, which storefront
// customers never see — keep it out of their initial bundle.
const InventoryPortal = lazy(() => import('./components/InventoryPortal'));

export default function App() {
  const settings = useSiteSettings();
  const [activeView, setActiveView] = useState<AppView>('home');
  const [selectedGender, setSelectedGender] = useState<GenderTarget>('all');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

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
      const [prodRes, catRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/categories'),
      ]);
      if (prodRes.ok) {
        const prodData = await prodRes.json();
        setProducts(prodData);
      }
      if (catRes.ok) {
        const catData = await catRes.json();
        setCategories(catData);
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

      {/* Primary Navigation Header — hidden on the admin panel, which is its own full-screen view */}
      {activeView !== 'inventory' && (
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
            if (q && activeView !== 'products') {
              setActiveView('products');
            }
          }}
          activeView={activeView}
          setActiveView={handleNavigateView}
        />
      )}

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
              onAddCategory={handleAddCategory}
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
          <BlogsView onNavigateToProducts={handleNavigateToProducts} />
        )}

        {activeView === 'contact' && <ContactView />}

        {activeView === 'tracker' && (
          <OrderTracker
            initialOrderNumber={trackOrderNumber}
            onBackToStore={() => handleNavigateView('home')}
          />
        )}

        {activeView === 'inventory' && (
          <Suspense fallback={<div className="min-h-screen bg-[#181413]" />}>
            <InventoryPortal onBackToStore={() => handleNavigateView('home')} />
          </Suspense>
        )}
      </main>

      {/* Footer */}
      {activeView !== 'inventory' && (
        <footer className="bg-[#1F1917] text-stone-300 border-t border-stone-800 py-12">
          <div className="max-w-6xl mx-auto px-3 sm:px-4 lg:px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="space-y-3">
              <h4 className="font-serif text-xl font-bold text-white tracking-wider uppercase">{settings.brandName}</h4>
              <p className="text-xs text-stone-400 leading-relaxed">
                Luxury e-commerce destination for cosmetics, skincare, and male grooming products, with secure checkout and real-time order tracking.
              </p>
              <div className="pt-2 flex items-center space-x-3 text-xs text-stone-400">
                <span className="px-2.5 py-1 bg-stone-800 text-rose-300 rounded-md font-medium text-[10px] uppercase">Women Care</span>
                <span className="px-2.5 py-1 bg-stone-800 text-amber-300 rounded-md font-medium text-[10px] uppercase">Men Care</span>
                <span className="px-2.5 py-1 bg-stone-800 text-stone-300 rounded-md font-medium text-[10px] uppercase">Unisex</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <h5 className="font-bold text-white uppercase tracking-wider text-[11px] text-amber-400">
                Navigation &amp; Pages
              </h5>
              <ul className="space-y-1.5 text-stone-400">
                <li>
                  <button onClick={() => handleNavigateView('home')} className="hover:text-amber-300 transition-colors">
                    Home Page
                  </button>
                </li>
                <li>
                  <button onClick={() => handleNavigateToProducts('all')} className="hover:text-amber-300 transition-colors">
                    Products &amp; Category Short Page
                  </button>
                </li>
                <li>
                  <button onClick={() => handleNavigateView('about')} className="hover:text-amber-300 transition-colors">
                    About Us &amp; Formulation Promise
                  </button>
                </li>
                <li>
                  <button onClick={() => handleNavigateView('blogs')} className="hover:text-amber-300 transition-colors">
                    Beauty &amp; Male Grooming Journal
                  </button>
                </li>
                <li>
                  <button onClick={() => handleNavigateView('contact')} className="hover:text-amber-300 transition-colors">
                    Contact &amp; Concierge Support
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2 text-xs">
              <h5 className="font-bold text-white uppercase tracking-wider text-[11px] text-amber-400">
                Order Tracking
              </h5>
              <ul className="space-y-1.5 text-stone-400">
                <li>
                  <button
                    onClick={() => {
                      setTrackOrderNumber(undefined);
                      handleNavigateView('tracker');
                    }}
                    className="hover:text-amber-300 transition-colors flex items-center space-x-1"
                  >
                    <PackageCheck className="w-3.5 h-3.5" />
                    <span>Trace Order Status</span>
                  </button>
                </li>
                <li><span>Software Order Code (INV-XXXX-XXXX)</span></li>
                <li>
                  <button
                    onClick={() => handleNavigateView('inventory')}
                    className="hover:text-amber-300 transition-colors"
                  >
                    Admin Panel
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3 text-xs">
              <h5 className="font-bold text-white uppercase tracking-wider text-[11px] text-amber-400">
                Contact &amp; Assistance
              </h5>
              <p className="text-stone-400">
                Customer Support: <br />
                <span className="text-white font-mono">{settings.supportEmail}</span>
              </p>
              <div className="flex items-center space-x-2 text-[11px] text-emerald-400 bg-emerald-950/60 p-2.5 rounded-xl border border-emerald-800">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Secure Checkout &amp; Order Emails</span>
              </div>
            </div>
          </div>

          <div className="max-w-6xl mx-auto px-3 sm:px-4 lg:px-6 mt-10 pt-6 border-t border-stone-800 text-center text-xs text-stone-500">
            &copy; 2026 {settings.brandName} Cosmetics. All rights reserved. Designed for Men &amp; Women with a React + Express full-stack architecture &amp; Tailwind CSS.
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
