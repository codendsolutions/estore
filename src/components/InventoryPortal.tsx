import { useState, useEffect, FormEvent } from 'react';
import { Product, Order, InventorySyncLog, InventoryConfig, Category, OrderStatus, CustomerReview, CustomerUser } from '../types';
import { useToast } from '../context/ToastContext';
import {
  Boxes,
  PackageCheck,
  Plus,
  RefreshCw,
  Key,
  Code2,
  Sparkles,
  Search,
  CheckCircle,
  Truck,
  Edit,
  Trash2,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Bot,
  MessageSquare,
  Star,
  X,
  Quote,
  Users,
  Tag,
  Globe,
  LayoutDashboard,
  DollarSign,
  TrendingUp,
  AlertCircle,
  Check,
  Building2,
  Sliders,
  ExternalLink,
} from 'lucide-react';

interface InventoryPortalProps {
  onBackToStore: () => void;
}

export default function InventoryPortal({ onBackToStore }: InventoryPortalProps) {
  const { showToast } = useToast();

  // Selected Domain View Mode in Header Banner
  const [activeDomain, setActiveDomain] = useState<'admin' | 'store'>('admin');

  // Active Admin Navigation Tab
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'products' | 'categories' | 'orders' | 'customers' | 'coupons' | 'reviews' | 'api' | 'ai'
  >('dashboard');

  // Backend Data Collections
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [logs, setLogs] = useState<InventorySyncLog[]>([]);
  const [config, setConfig] = useState<InventoryConfig | null>(null);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [users, setUsers] = useState<CustomerUser[]>([]);

  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Product Create & Edit Modals
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // New Product Form State
  const [prodTitle, setProdTitle] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodComparePrice, setProdComparePrice] = useState('');
  const [prodCost, setProdCost] = useState('');
  const [prodStock, setProdStock] = useState('20');
  const [prodSku, setProdSku] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImage, setProdImage] = useState('');
  const [prodStatus, setProdStatus] = useState<'active' | 'draft'>('active');

  // Category Create & Edit Modals
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catIcon, setCatIcon] = useState('Package');

  // Order Update State
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updateStatus, setUpdateStatus] = useState<OrderStatus>('Processing & Packing');
  const [updateCourier, setUpdateCourier] = useState('TCS Express Courier');
  const [updateTrackingCode, setUpdateTrackingCode] = useState('');
  const [updateNote, setUpdateNote] = useState('');

  // Coupon Codes State
  const [coupons, setCoupons] = useState([
    { id: 'c1', code: 'WELCOME10', discountType: 'percentage', value: 10, minSpend: 1000, active: true },
    { id: 'c2', code: 'SAVE500', discountType: 'fixed', value: 500, minSpend: 3000, active: true },
    { id: 'c3', code: 'SALE20', discountType: 'percentage', value: 20, minSpend: 4000, active: true },
    { id: 'c4', code: 'FLAT20', discountType: 'percentage', value: 20, minSpend: 0, active: true },
  ]);
  const [showAddCouponModal, setShowAddCouponModal] = useState(false);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponValue, setNewCouponValue] = useState('15');
  const [newCouponType, setNewCouponType] = useState<'percentage' | 'fixed'>('percentage');

  // Review State
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [revCustomerName, setRevCustomerName] = useState('');
  const [revLocation, setRevLocation] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revProductTitle, setRevProductTitle] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // AI Generator state
  const [aiTitle, setAiTitle] = useState('');
  const [aiCat, setAiCat] = useState('Lips & Tint');
  const [aiIngr, setAiIngr] = useState('Rosehip Oil, Vitamin E');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{ description: string; seoTitle: string; seoDescription: string } | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [prodRes, ordRes, catRes, logsRes, cfgRes, revRes, usersRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/orders'),
        fetch('/api/categories'),
        fetch('/api/inventory/logs'),
        fetch('/api/inventory/config'),
        fetch('/api/reviews/all'),
        fetch('/api/auth/users'),
      ]);

      if (prodRes.ok) setProducts(await prodRes.json());
      if (ordRes.ok) setOrders(await ordRes.json());
      if (catRes.ok) setCategories(await catRes.json());
      if (logsRes.ok) setLogs(await logsRes.json());
      if (cfgRes.ok) setConfig(await cfgRes.json());
      if (revRes.ok) setReviews(await revRes.json());
      if (usersRes.ok) setUsers(await usersRes.json());
    } catch (err) {
      console.error('Failed to load inventory data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Open Product Edit Form
  const handleOpenEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProdTitle(p.title);
    setProdCategoryId(p.categoryId);
    setProdPrice(p.price.toString());
    setProdComparePrice(p.compareAtPrice ? p.compareAtPrice.toString() : '');
    setProdCost(p.costPrice ? p.costPrice.toString() : '');
    setProdStock(p.stockQuantity.toString());
    setProdSku(p.sku);
    setProdDesc(p.description || '');
    setProdImage(p.image || '');
    setProdStatus(p.status || 'active');
  };

  // Save (Create or Update) Product
  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!prodTitle || !prodPrice) return;

    try {
      const selectedCatObj = categories.find((c) => c.id === prodCategoryId);
      const payload = {
        title: prodTitle,
        categoryId: prodCategoryId || 'lips',
        categoryName: selectedCatObj ? selectedCatObj.name : 'General',
        price: Number(prodPrice),
        compareAtPrice: prodComparePrice ? Number(prodComparePrice) : undefined,
        costPrice: prodCost ? Number(prodCost) : undefined,
        stockQuantity: Number(prodStock),
        sku: prodSku || `INV-SKU-${Math.floor(100 + Math.random() * 900)}`,
        description: prodDesc,
        image: prodImage || undefined,
        status: prodStatus,
      };

      let res;
      if (editingProduct) {
        res = await fetch(`/api/products/${editingProduct.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      if (res.ok) {
        showToast({
          type: 'success',
          title: editingProduct ? 'Product Updated 🛍️' : 'Product Added 🛍️',
          message: `${prodTitle} successfully saved in catalog.`,
        });
        setShowAddProductModal(false);
        setEditingProduct(null);
        resetProductForm();
        fetchData();
      } else {
        showToast({
          type: 'error',
          title: 'Save Failed',
          message: 'Error saving product details.',
        });
      }
    } catch (err) {
      console.error(err);
      showToast({ type: 'error', title: 'Network Error', message: 'Connection error while saving product.' });
    }
  };

  const resetProductForm = () => {
    setProdTitle('');
    setProdCategoryId('');
    setProdPrice('');
    setProdComparePrice('');
    setProdCost('');
    setProdStock('20');
    setProdSku('');
    setProdDesc('');
    setProdImage('');
    setProdStatus('active');
  };

  // Delete Product
  const handleDeleteProduct = async (p: Product) => {
    if (!confirm(`Are you sure you want to delete "${p.title}" (SKU: ${p.sku})?`)) return;
    try {
      const res = await fetch(`/api/products/${p.id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast({ type: 'success', title: 'Product Deleted', message: `"${p.title}" removed from catalog.` });
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Save (Create or Edit) Category
  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!catName) return;

    try {
      let res;
      if (editingCategory) {
        res = await fetch(`/api/categories/${editingCategory.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: catName, description: catDesc, iconName: catIcon }),
        });
      } else {
        res = await fetch('/api/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: catName, description: catDesc, iconName: catIcon }),
        });
      }

      if (res.ok) {
        showToast({
          type: 'success',
          title: editingCategory ? 'Category Updated' : 'Category Added',
          message: `Category "${catName}" saved successfully.`,
        });
        setShowCatModal(false);
        setEditingCategory(null);
        setCatName('');
        setCatDesc('');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    try {
      const res = await fetch(`/api/categories/${cat.id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast({ type: 'info', title: 'Category Removed', message: `Category "${cat.name}" removed.` });
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Update Stock Inline
  const handleUpdateStock = async (productId: string, newStockVal: number) => {
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stockQuantity: newStockVal }),
      });
      if (res.ok) {
        showToast({
          type: 'info',
          title: 'Stock Updated',
          message: `Stock count changed to ${newStockVal} units.`,
        });
        fetchData();
      }
    } catch (err) {
      console.error('Failed to update stock:', err);
    }
  };

  // Update Order Status
  const handleOrderStatusUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    try {
      const res = await fetch(`/api/orders/${selectedOrder.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: updateStatus,
          courierName: updateCourier,
          trackingCode: updateTrackingCode,
          note: updateNote,
        }),
      });

      if (res.ok) {
        showToast({
          type: 'success',
          title: 'Order Status Updated 🚚',
          message: `Order #${selectedOrder.orderNumber} status changed to "${updateStatus}".`,
        });
        setSelectedOrder(null);
        fetchData();
      }
    } catch (err) {
      console.error(err);
      showToast({ type: 'error', title: 'Update Error', message: 'Could not update order status.' });
    }
  };

  // Delete Order
  const handleDeleteOrder = async (orderId: string, orderNumber: string) => {
    if (!confirm(`Are you sure you want to delete Order #${orderNumber}?`)) return;
    try {
      const res = await fetch(`/api/orders/${orderId}`, { method: 'DELETE' });
      if (res.ok) {
        showToast({ type: 'success', title: 'Order Deleted', message: `Order #${orderNumber} removed.` });
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // AI Generator Call
  const handleGenerateAI = async () => {
    if (!aiTitle) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/describe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: aiTitle, categoryName: aiCat, keyIngredients: aiIngr }),
      });
      if (res.ok) {
        setAiResult(await res.json());
        showToast({
          type: 'success',
          title: 'AI Description Generated ✨',
          message: 'Product description and SEO copy generated successfully.',
        });
      }
    } catch (err) {
      console.error(err);
      showToast({ type: 'error', title: 'AI Error', message: 'Failed to generate product copy.' });
    } finally {
      setAiLoading(false);
    }
  };

  // Filters
  const term = (searchTerm || '').toLowerCase();
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      (p.title || '').toLowerCase().includes(term) ||
      (p.sku || '').toLowerCase().includes(term) ||
      (p.categoryName || '').toLowerCase().includes(term);
    const matchesCat = categoryFilter === 'all' || p.categoryId === categoryFilter;
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchesSearch && matchesCat && matchesStatus;
  });

  const pendingOrders = orders.filter((o) => o.orderStatus !== 'Delivered' && o.orderStatus !== 'Cancelled');
  const deliveredOrders = orders.filter((o) => o.orderStatus === 'Delivered');
  const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const lowStockCount = products.filter((p) => p.stockQuantity <= p.lowStockThreshold).length;

  return (
    <div className="bg-[#0D0B18] text-stone-100 min-h-screen font-sans pb-16">
      
      {/* 1. SEPARATE DOMAIN CONTROLLER HEADER BAR */}
      <div className="bg-[#150B3F] border-b border-[#211261] px-4 py-2.5 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2">
          
          <div className="flex items-center space-x-3 text-stone-300">
            <span className="bg-[#008060] text-white font-bold text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span>SHOPIFY ADMIN SYSTEM</span>
            </span>

            <div className="hidden sm:flex items-center space-x-2 text-[11px] font-mono">
              <span className="text-stone-400">Website:</span>
              <span className="text-emerald-400 font-bold bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                https://livpharm.pk
              </span>
              <span className="text-stone-500">|</span>
              <span className="text-stone-400">Admin Domain:</span>
              <span className="text-amber-300 font-bold bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/60">
                https://admin.livpharm.pk
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                setActiveDomain('store');
                onBackToStore();
              }}
              className="bg-stone-800 hover:bg-stone-700 text-stone-200 px-3 py-1 rounded-lg text-[11px] font-bold flex items-center space-x-1 transition-all cursor-pointer border border-stone-700"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              <span>View Live Website (livpharm.pk)</span>
              <ExternalLink className="w-3 h-3 text-stone-400" />
            </button>

            <button
              onClick={fetchData}
              className="p-1.5 bg-[#211261] hover:bg-[#2A1878] text-stone-200 rounded-lg transition-colors cursor-pointer border border-[#211261]"
              title="Refresh Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#78C21E]' : ''}`} />
            </button>
          </div>

        </div>
      </div>

      {/* 2. MAIN ADMIN DASHBOARD HEADER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#211261] pb-6">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-[#78C21E] to-[#008060] rounded-2xl flex items-center justify-center shadow-lg shadow-[#78C21E]/20">
              <Boxes className="w-6 h-6 text-[#150B3F]" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-2xl font-serif font-bold text-white tracking-wide">
                  Store Admin Control Center
                </h1>
                <span className="bg-[#78C21E]/20 text-[#78C21E] text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#78C21E]/40 uppercase">
                  v2.5 Full Control
                </span>
              </div>
              <p className="text-xs text-stone-400 mt-0.5">
                Full CRUD control system for products, inventory stock, order fulfillment, categories, discounts &amp; users.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => {
                setEditingProduct(null);
                resetProductForm();
                setShowAddProductModal(true);
              }}
              className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] font-bold px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all shadow-md flex items-center space-x-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Product</span>
            </button>

            <button
              onClick={onBackToStore}
              className="bg-[#211261] hover:bg-[#2D1B7E] text-stone-200 font-bold px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all border border-[#211261] flex items-center space-x-1.5 cursor-pointer"
            >
              <span>Back to Storefront</span>
              <ArrowUpRight className="w-4 h-4 text-[#78C21E]" />
            </button>
          </div>
        </div>

        {/* 3. SHOPIFY-STYLE NAVIGATION TABS */}
        <div className="flex border-b border-[#211261] space-x-2 sm:space-x-6 overflow-x-auto text-xs font-bold uppercase tracking-wider pb-1 scrollbar-none">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'dashboard' ? 'border-[#78C21E] text-[#78C21E]' : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Overview</span>
          </button>

          <button
            onClick={() => setActiveTab('products')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'products' ? 'border-[#78C21E] text-[#78C21E]' : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Boxes className="w-4 h-4" />
            <span>Products ({products.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('categories')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'categories' ? 'border-[#78C21E] text-[#78C21E]' : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Categories ({categories.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'orders' ? 'border-[#78C21E] text-[#78C21E]' : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <PackageCheck className="w-4 h-4" />
            <span>Orders ({orders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('customers')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'customers' ? 'border-[#78C21E] text-[#78C21E]' : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Customers ({users.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('coupons')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'coupons' ? 'border-[#78C21E] text-[#78C21E]' : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Discounts ({coupons.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('reviews')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'reviews' ? 'border-[#78C21E] text-[#78C21E]' : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Reviews ({reviews.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('api')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'api' ? 'border-[#78C21E] text-[#78C21E]' : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Code2 className="w-4 h-4" />
            <span>ERP &amp; API Keys</span>
          </button>

          <button
            onClick={() => setActiveTab('ai')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'ai' ? 'border-[#78C21E] text-[#78C21E]' : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Bot className="w-4 h-4 text-[#78C21E]" />
            <span>AI Copywriter</span>
          </button>
        </div>

        {/* ==================== TAB 0: OVERVIEW DASHBOARD ==================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#150B3F] border border-[#211261] p-5 rounded-2xl space-y-2 shadow-lg">
                <div className="flex justify-between items-center text-stone-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Total Sales</span>
                  <DollarSign className="w-5 h-5 text-[#78C21E]" />
                </div>
                <p className="text-3xl font-serif font-bold text-white">Rs. {totalRevenue.toLocaleString()}</p>
                <p className="text-[11px] text-emerald-400 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  <span>{orders.length} Total Orders Placed</span>
                </p>
              </div>

              <div className="bg-[#150B3F] border border-[#211261] p-5 rounded-2xl space-y-2 shadow-lg">
                <div className="flex justify-between items-center text-stone-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Pending Orders</span>
                  <PackageCheck className="w-5 h-5 text-amber-400" />
                </div>
                <p className="text-3xl font-serif font-bold text-amber-400">{pendingOrders.length}</p>
                <p className="text-[11px] text-stone-400">{deliveredOrders.length} Orders Delivered</p>
              </div>

              <div className="bg-[#150B3F] border border-[#211261] p-5 rounded-2xl space-y-2 shadow-lg">
                <div className="flex justify-between items-center text-stone-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Active Products</span>
                  <Boxes className="w-5 h-5 text-blue-400" />
                </div>
                <p className="text-3xl font-serif font-bold text-white">{products.length}</p>
                <p className="text-[11px] text-stone-400">Across {categories.length} Categories</p>
              </div>

              <div className="bg-[#150B3F] border border-[#211261] p-5 rounded-2xl space-y-2 shadow-lg">
                <div className="flex justify-between items-center text-stone-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Low Stock Alert</span>
                  <AlertCircle className={`w-5 h-5 ${lowStockCount > 0 ? 'text-rose-400' : 'text-[#78C21E]'}`} />
                </div>
                <p className={`text-3xl font-serif font-bold ${lowStockCount > 0 ? 'text-rose-400' : 'text-[#78C21E]'}`}>
                  {lowStockCount} Items
                </p>
                <p className="text-[11px] text-stone-400">Threshold: &le; 5 units remaining</p>
              </div>
            </div>

            {/* Quick Actions & Recent Orders Table */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Recent Orders List */}
              <div className="lg:col-span-8 bg-[#150B3F] border border-[#211261] p-5 rounded-3xl space-y-4">
                <div className="flex justify-between items-center border-b border-[#211261] pb-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <PackageCheck className="w-4 h-4 text-[#78C21E]" />
                    <span>Recent Customer Orders</span>
                  </h3>
                  <button
                    onClick={() => setActiveTab('orders')}
                    className="text-xs text-[#78C21E] hover:underline font-bold"
                  >
                    View All Orders &rarr;
                  </button>
                </div>

                <div className="divide-y divide-[#211261] max-h-[360px] overflow-y-auto">
                  {orders.slice(0, 5).map((ord) => (
                    <div key={ord.id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono text-amber-300 font-bold block">#{ord.orderNumber}</span>
                        <span className="text-stone-300 font-medium">{ord.customerName}</span>
                        <span className="text-[10px] text-stone-500 block">{ord.items.length} items • {new Date(ord.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="text-right space-y-1">
                        <span className="font-bold text-white block">Rs. {ord.totalAmount.toLocaleString()}</span>
                        <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          {ord.orderStatus}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Admin Actions */}
              <div className="lg:col-span-4 bg-[#150B3F] border border-[#211261] p-5 rounded-3xl space-y-4">
                <h3 className="text-sm font-bold text-white border-b border-[#211261] pb-3 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>Admin Shortcuts</span>
                </h3>

                <div className="space-y-2 text-xs">
                  <button
                    onClick={() => {
                      setEditingProduct(null);
                      resetProductForm();
                      setShowAddProductModal(true);
                    }}
                    className="w-full bg-[#211261] hover:bg-[#2A1878] text-white p-3 rounded-2xl flex items-center justify-between font-bold transition-all text-left cursor-pointer"
                  >
                    <span className="flex items-center space-x-2">
                      <Plus className="w-4 h-4 text-[#78C21E]" />
                      <span>Add New Product to Store</span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-stone-400" />
                  </button>

                  <button
                    onClick={() => {
                      setEditingCategory(null);
                      setCatName('');
                      setCatDesc('');
                      setShowCatModal(true);
                    }}
                    className="w-full bg-[#211261] hover:bg-[#2A1878] text-white p-3 rounded-2xl flex items-center justify-between font-bold transition-all text-left cursor-pointer"
                  >
                    <span className="flex items-center space-x-2">
                      <Sliders className="w-4 h-4 text-blue-400" />
                      <span>Create New Category</span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-stone-400" />
                  </button>

                  <button
                    onClick={() => setActiveTab('coupons')}
                    className="w-full bg-[#211261] hover:bg-[#2A1878] text-white p-3 rounded-2xl flex items-center justify-between font-bold transition-all text-left cursor-pointer"
                  >
                    <span className="flex items-center space-x-2">
                      <Tag className="w-4 h-4 text-amber-400" />
                      <span>Create Discount Coupon</span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-stone-400" />
                  </button>

                  <button
                    onClick={() => setActiveTab('reviews')}
                    className="w-full bg-[#211261] hover:bg-[#2A1878] text-white p-3 rounded-2xl flex items-center justify-between font-bold transition-all text-left cursor-pointer"
                  >
                    <span className="flex items-center space-x-2">
                      <MessageSquare className="w-4 h-4 text-rose-400" />
                      <span>Moderate Reviews ({reviews.length})</span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-stone-400" />
                  </button>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ==================== TAB 1: PRODUCTS FULL CRUD CONTROL ==================== */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            
            {/* Filters & Actions Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 bg-[#150B3F] p-4 rounded-2xl border border-[#211261]">
              <div className="relative flex-1 max-w-md w-full">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search products by title, SKU, category..."
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl py-2 pl-10 pr-4 text-xs text-stone-200 focus:outline-none focus:ring-1 focus:ring-[#78C21E]"
                />
              </div>

              <div className="flex items-center space-x-2 w-full md:w-auto">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-[#0D0B18] border border-[#211261] text-xs text-stone-200 rounded-xl px-3 py-2"
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-[#0D0B18] border border-[#211261] text-xs text-stone-200 rounded-xl px-3 py-2"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                </select>

                <button
                  onClick={() => {
                    setEditingProduct(null);
                    resetProductForm();
                    setShowAddProductModal(true);
                  }}
                  className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-xs shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </div>
            </div>

            {/* Products Table */}
            <div className="bg-[#150B3F] border border-[#211261] rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-stone-300">
                  <thead className="bg-[#0D0B18] text-stone-400 uppercase font-mono text-[10px] border-b border-[#211261]">
                    <tr>
                      <th className="py-3 px-4">Item &amp; Image</th>
                      <th className="py-3 px-4">SKU Code</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Retail Price</th>
                      <th className="py-3 px-4">Cost Price</th>
                      <th className="py-3 px-4">Stock</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#211261]">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#211261]/40 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-3">
                            <img
                              src={p.image}
                              alt={p.title}
                              className="w-10 h-10 rounded-xl object-cover border border-[#211261]"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <p className="font-semibold text-white font-serif">{p.title}</p>
                              <p className="text-[10px] text-stone-400">{p.variants?.length || 0} variants</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4 font-mono text-amber-300 font-semibold">{p.sku}</td>

                        <td className="py-3 px-4">
                          <span className="bg-[#211261] text-stone-200 px-2.5 py-1 rounded-md text-[10px] font-semibold">
                            {p.categoryName}
                          </span>
                        </td>

                        <td className="py-3 px-4 font-bold text-white">
                          Rs. {p.price.toLocaleString()}
                          {p.compareAtPrice && (
                            <span className="text-[10px] line-through text-stone-500 block">
                              Rs. {p.compareAtPrice.toLocaleString()}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-stone-400">
                          {p.costPrice ? `Rs. ${p.costPrice.toLocaleString()}` : '-'}
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-2">
                            <input
                              type="number"
                              min={0}
                              value={p.stockQuantity}
                              onChange={(e) => handleUpdateStock(p.id, Number(e.target.value))}
                              className="w-16 bg-[#0D0B18] border border-[#211261] text-center rounded-lg py-1 font-bold text-amber-400 focus:outline-none focus:border-[#78C21E] text-xs"
                            />
                            {p.stockQuantity <= p.lowStockThreshold && (
                              <span className="text-[10px] text-rose-400 font-bold bg-rose-950/60 px-2 py-0.5 rounded border border-rose-800">
                                Low
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            p.status === 'draft'
                              ? 'bg-amber-950/80 text-amber-400 border-amber-800'
                              : 'bg-emerald-950/80 text-emerald-400 border-emerald-800'
                          }`}>
                            {p.status || 'active'}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex justify-end space-x-1">
                            <button
                              onClick={() => {
                                handleOpenEditProduct(p);
                                setShowAddProductModal(true);
                              }}
                              className="p-1.5 bg-[#211261] hover:bg-[#2D1B7E] text-stone-200 rounded-lg transition-colors cursor-pointer"
                              title="Edit Product Details"
                            >
                              <Edit className="w-3.5 h-3.5 text-[#78C21E]" />
                            </button>

                            <button
                              onClick={() => handleDeleteProduct(p)}
                              className="p-1.5 bg-rose-950/50 hover:bg-rose-900 text-rose-300 rounded-lg transition-colors cursor-pointer border border-rose-900/60"
                              title="Delete Product"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ==================== TAB 2: CATEGORIES CONTROL ==================== */}
        {activeTab === 'categories' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center bg-[#150B3F] p-5 rounded-2xl border border-[#211261]">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                  <Sliders className="w-4 h-4 text-[#78C21E]" />
                  <span>Product Categories Catalog</span>
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">Manage store product categories, slugs, and items count.</p>
              </div>

              <button
                onClick={() => {
                  setEditingCategory(null);
                  setCatName('');
                  setCatDesc('');
                  setShowCatModal(true);
                }}
                className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] font-bold px-4 py-2 rounded-xl text-xs uppercase transition-all flex items-center space-x-1.5 shadow-md cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Category</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat) => (
                <div key={cat.id} className="bg-[#150B3F] border border-[#211261] rounded-2xl p-5 space-y-3 relative">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-[#211261] rounded-xl flex items-center justify-center text-[#78C21E]">
                        <Sliders className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm">{cat.name}</h4>
                        <span className="text-[10px] text-amber-300 font-mono">Slug: {cat.slug}</span>
                      </div>
                    </div>

                    <div className="flex space-x-1">
                      <button
                        onClick={() => {
                          setEditingCategory(cat);
                          setCatName(cat.name);
                          setCatDesc(cat.description || '');
                          setShowCatModal(true);
                        }}
                        className="p-1.5 text-stone-400 hover:text-white"
                        title="Edit Category"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(cat)}
                        className="p-1.5 text-stone-400 hover:text-rose-400"
                        title="Delete Category"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-stone-300">{cat.description}</p>

                  <div className="pt-3 border-t border-[#211261] flex justify-between text-xs text-stone-400">
                    <span>Associated Items:</span>
                    <span className="font-bold text-white bg-[#211261] px-2 py-0.5 rounded-full text-[11px]">
                      {products.filter((p) => p.categoryId === cat.id).length} Products
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: ORDERS MANAGEMENT ==================== */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="bg-[#150B3F] border border-[#211261] rounded-2xl p-4 overflow-hidden shadow-xl">
              <h3 className="text-xs font-bold text-stone-300 uppercase tracking-wider mb-3">
                All Webstore Orders Management ({orders.length})
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-stone-300">
                  <thead className="bg-[#0D0B18] text-stone-400 uppercase font-mono text-[10px] border-b border-[#211261]">
                    <tr>
                      <th className="py-3 px-4">Order #</th>
                      <th className="py-3 px-4">Customer &amp; Email</th>
                      <th className="py-3 px-4">Phone &amp; City</th>
                      <th className="py-3 px-4">Items Count</th>
                      <th className="py-3 px-4">Total Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#211261]">
                    {orders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-[#211261]/40 transition-colors">
                        <td className="py-3 px-4 font-mono text-amber-400 font-bold">{ord.orderNumber}</td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-white">{ord.customerName}</p>
                          <p className="text-[10px] text-stone-400">{ord.customerEmail}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-stone-300">{ord.customerPhone || '-'}</p>
                          <p className="text-[10px] text-stone-500">{ord.city || '-'}</p>
                        </td>
                        <td className="py-3 px-4 font-semibold text-stone-300">{ord.items.length} item(s)</td>
                        <td className="py-3 px-4 font-bold text-white">Rs. {ord.totalAmount.toLocaleString()}</td>
                        <td className="py-3 px-4">
                          <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold px-2.5 py-1 rounded-full">
                            {ord.orderStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-1">
                          <button
                            onClick={() => {
                              setSelectedOrder(ord);
                              setUpdateStatus(ord.orderStatus);
                              setUpdateCourier(ord.courierName || 'TCS Express Courier');
                              setUpdateTrackingCode(ord.trackingCode || '');
                            }}
                            className="bg-[#211261] hover:bg-[#2D1B7E] text-[#78C21E] px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            Update Status
                          </button>
                          <button
                            onClick={() => handleDeleteOrder(ord.id, ord.orderNumber)}
                            className="bg-rose-950/60 hover:bg-rose-900 text-rose-300 px-2.5 py-1.5 rounded-lg text-[11px] transition-colors cursor-pointer border border-rose-900"
                            title="Delete Order"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: CUSTOMERS DIRECTORY ==================== */}
        {activeTab === 'customers' && (
          <div className="bg-[#150B3F] border border-[#211261] rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#78C21E]" />
              <span>Registered Customers Directory ({users.length})</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-stone-300">
                <thead className="bg-[#0D0B18] text-stone-400 uppercase font-mono text-[10px] border-b border-[#211261]">
                  <tr>
                    <th className="py-3 px-4">Customer Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Shipping City</th>
                    <th className="py-3 px-4">Account Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#211261]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#211261]/40 transition-colors">
                      <td className="py-3 px-4 font-bold text-white flex items-center space-x-2">
                        <div className="w-7 h-7 bg-[#211261] text-[#78C21E] font-bold rounded-full flex items-center justify-center text-[10px]">
                          {u.fullName[0]?.toUpperCase() || 'U'}
                        </div>
                        <span>{u.fullName}</span>
                      </td>
                      <td className="py-3 px-4 text-amber-300 font-mono">{u.email}</td>
                      <td className="py-3 px-4">{u.phone || 'N/A'}</td>
                      <td className="py-3 px-4">{u.city || 'Pakistan'}</td>
                      <td className="py-3 px-4 text-stone-400">{new Date(u.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== TAB 5: DISCOUNTS & COUPONS ==================== */}
        {activeTab === 'coupons' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center bg-[#150B3F] p-5 rounded-2xl border border-[#211261]">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                  <Tag className="w-4 h-4 text-[#78C21E]" />
                  <span>Promo Codes &amp; Store Discounts</span>
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">Manage customer discount codes for checkout bag.</p>
              </div>

              <button
                onClick={() => setShowAddCouponModal(true)}
                className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] font-bold px-4 py-2 rounded-xl text-xs uppercase transition-all flex items-center space-x-1.5 shadow-md cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Promo Code</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {coupons.map((c) => (
                <div key={c.id} className="bg-[#150B3F] border border-[#211261] rounded-2xl p-5 space-y-2 relative">
                  <span className="font-mono text-base font-bold text-amber-300 bg-[#211261] px-3 py-1 rounded-lg inline-block border border-[#211261]">
                    {c.code}
                  </span>
                  <p className="text-xs text-stone-300 font-bold">
                    {c.discountType === 'percentage' ? `${c.value}% OFF` : `Rs. ${c.value} FLAT OFF`}
                  </p>
                  <p className="text-[10px] text-stone-400">Min Spend: Rs. {c.minSpend}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 6: CUSTOMER REVIEWS ==================== */}
        {activeTab === 'reviews' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#150B3F] border border-[#211261] p-6 rounded-2xl">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                  <Quote className="w-5 h-5 text-[#78C21E]" />
                  <span>Customer Testimonials &amp; Reviews Moderation</span>
                </h3>
                <p className="text-xs text-stone-400 mt-1">
                  Manage purchaser feedback shown on the storefront.
                </p>
              </div>

              <button
                onClick={() => setShowReviewModal(true)}
                className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 shadow-md cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Verified Review</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-[#150B3F] border border-[#211261] rounded-2xl p-5 space-y-3 relative group">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1 text-amber-400">
                      {[...Array(rev.rating || 5)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <button
                      onClick={async () => {
                        if (!confirm('Are you sure you want to delete this review?')) return;
                        try {
                          const res = await fetch(`/api/reviews/${rev.id}`, { method: 'DELETE' });
                          if (res.ok) {
                            setReviews((prev) => prev.filter((r) => r.id !== rev.id));
                          }
                        } catch (err) {
                          console.error('Delete review error:', err);
                        }
                      }}
                      className="text-stone-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-stone-800 transition-colors cursor-pointer"
                      title="Delete Review"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-stone-300 italic font-serif leading-relaxed">
                    "{rev.comment}"
                  </p>

                  <div className="pt-3 border-t border-[#211261] flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-white block">{rev.customerName}</span>
                      <span className="text-[10px] text-stone-400">{rev.location} • {rev.productTitle}</span>
                    </div>
                    <span className="text-[10px] font-bold text-[#78C21E] bg-[#78C21E]/10 px-2 py-0.5 rounded-full border border-[#78C21E]/20 flex items-center space-x-1">
                      <CheckCircle className="w-3 h-3 text-[#78C21E]" />
                      <span>Verified</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 7: ERP & API KEYS ==================== */}
        {activeTab === 'api' && config && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-[#150B3F] border border-[#211261] p-6 rounded-3xl space-y-4">
                <div className="flex items-center space-x-2 border-b border-[#211261] pb-3">
                  <Key className="w-5 h-5 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">External Software &amp; Webhook Synchronization</h3>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">Webhook Endpoint URL</label>
                    <input
                      type="text"
                      readOnly
                      value={config.webhookUrl}
                      className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2.5 font-mono text-amber-300 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">Software API Key (X-API-KEY)</label>
                    <input
                      type="text"
                      readOnly
                      value={config.apiKey}
                      className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2.5 font-mono text-stone-200 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-amber-300 mb-1">Store Header Brand Logo Image URL</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={config.logoUrl || ''}
                        onChange={(e) => setConfig({ ...config, logoUrl: e.target.value })}
                        placeholder="https://..."
                        className="flex-1 bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 font-mono text-stone-200 text-xs focus:border-[#78C21E] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await fetch('/api/inventory/config', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify(config),
                            });
                            showToast({ type: 'success', title: 'Logo Saved', message: 'Header brand logo updated.' });
                          } catch (err) {
                            console.error(err);
                          }
                        }}
                        className="bg-[#78C21E] text-[#150B3F] font-bold px-4 py-2 rounded-xl text-xs transition-colors shrink-0"
                      >
                        Save Logo
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#150B3F] border border-[#211261] p-6 rounded-3xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Sync Activity Logs</span>
              </h3>

              <div className="space-y-3 max-h-[350px] overflow-y-auto">
                {logs.map((log) => (
                  <div key={log.id} className="bg-[#0D0B18] p-3 rounded-2xl border border-[#211261] text-xs space-y-1">
                    <div className="flex justify-between items-center text-[10px] text-stone-500">
                      <span className="font-mono text-amber-400 font-bold">{log.source}</span>
                      <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-stone-300 font-medium">{log.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 8: AI COPYWRITER ==================== */}
        {activeTab === 'ai' && (
          <div className="bg-[#150B3F] border border-[#211261] p-6 md:p-8 rounded-3xl space-y-6 max-w-3xl mx-auto">
            <div className="flex items-center space-x-3 border-b border-[#211261] pb-4">
              <Bot className="w-7 h-7 text-[#78C21E]" />
              <div>
                <h3 className="text-lg font-serif font-bold text-white">Gemini AI Product &amp; SEO Generator</h3>
                <p className="text-xs text-stone-400">
                  Generate product copy and meta-tags using Gemini 3.6 Flash.
                </p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-stone-300 font-semibold mb-1">Product Name *</label>
                <input
                  type="text"
                  value={aiTitle}
                  onChange={(e) => setAiTitle(e.target.value)}
                  placeholder="e.g. Saffron & Rose Face Oil"
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-4 py-2.5 text-stone-200 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-300 font-semibold mb-1">Category</label>
                  <input
                    type="text"
                    value={aiCat}
                    onChange={(e) => setAiCat(e.target.value)}
                    className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-4 py-2 text-stone-200 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-stone-300 font-semibold mb-1">Key Ingredients</label>
                  <input
                    type="text"
                    value={aiIngr}
                    onChange={(e) => setAiIngr(e.target.value)}
                    className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-4 py-2 text-stone-200 text-xs"
                  />
                </div>
              </div>

              <button
                onClick={handleGenerateAI}
                disabled={aiLoading || !aiTitle}
                className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] font-bold px-6 py-3 rounded-xl transition-all shadow-md flex items-center justify-center space-x-2 text-xs w-full cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 fill-current" />
                <span>{aiLoading ? 'Generating...' : 'Generate AI Copy & Meta Tags'}</span>
              </button>

              {aiResult && (
                <div className="mt-6 bg-[#0D0B18] border border-[#211261] p-5 rounded-2xl space-y-3 font-sans">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-amber-400">Generated Product Copy</span>
                    <p className="text-stone-300 text-xs mt-1 leading-relaxed">{aiResult.description}</p>
                  </div>

                  <div className="pt-2 border-t border-[#211261]">
                    <span className="text-[10px] uppercase font-bold text-emerald-400">SEO Title</span>
                    <p className="text-white font-bold text-xs mt-0.5">{aiResult.seoTitle}</p>
                  </div>

                  <div className="pt-2 border-t border-[#211261]">
                    <span className="text-[10px] uppercase font-bold text-emerald-400">SEO Description</span>
                    <p className="text-stone-400 text-xs mt-0.5">{aiResult.seoDescription}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* ==================== MODAL: ADD / EDIT PRODUCT ==================== */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#150B3F] rounded-3xl p-6 max-w-xl w-full shadow-2xl border border-[#211261] space-y-4 text-left my-8">
            <div className="flex justify-between items-center border-b border-[#211261] pb-3">
              <h3 className="text-sm font-bold text-white">
                {editingProduct ? `Edit Product: ${editingProduct.title}` : 'Add New Product to Store'}
              </h3>
              <button onClick={() => setShowAddProductModal(false)} className="text-stone-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3 text-xs">
              <div>
                <label className="block text-stone-400 mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  value={prodTitle}
                  onChange={(e) => setProdTitle(e.target.value)}
                  placeholder="e.g. Silk Hydrating Foundation"
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-400 mb-1">Category *</label>
                  <select
                    value={prodCategoryId}
                    onChange={(e) => setProdCategoryId(e.target.value)}
                    className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3 py-2 text-stone-200"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-stone-400 mb-1">SKU Code</label>
                  <input
                    type="text"
                    value={prodSku}
                    onChange={(e) => setProdSku(e.target.value)}
                    placeholder="Auto-generated"
                    className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-amber-300 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-stone-400 mb-1">Retail Price (Rs.) *</label>
                  <input
                    type="number"
                    required
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    placeholder="1850"
                    className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3 py-2 text-white font-bold"
                  />
                </div>

                <div>
                  <label className="block text-stone-400 mb-1">Compare Price (Rs.)</label>
                  <input
                    type="number"
                    value={prodComparePrice}
                    onChange={(e) => setProdComparePrice(e.target.value)}
                    placeholder="2500"
                    className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3 py-2 text-stone-400"
                  />
                </div>

                <div>
                  <label className="block text-stone-400 mb-1">Cost Price (Rs.)</label>
                  <input
                    type="number"
                    value={prodCost}
                    onChange={(e) => setProdCost(e.target.value)}
                    placeholder="900"
                    className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3 py-2 text-stone-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-400 mb-1">Stock Count</label>
                  <input
                    type="number"
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3 py-2 text-amber-400 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-stone-400 mb-1">Status</label>
                  <select
                    value={prodStatus}
                    onChange={(e: any) => setProdStatus(e.target.value)}
                    className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3 py-2 text-stone-200"
                  >
                    <option value="active">Active Storefront</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Image URL</label>
                <input
                  type="text"
                  value={prodImage}
                  onChange={(e) => setProdImage(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-stone-300 text-[11px]"
                />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Product Description</label>
                <textarea
                  rows={2}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-stone-200"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-300 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] font-bold px-5 py-2 rounded-xl text-xs uppercase cursor-pointer"
                >
                  {editingProduct ? 'Save Product Changes' : 'Save Item to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: ADD / EDIT CATEGORY ==================== */}
      {showCatModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#150B3F] rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#211261] space-y-4 text-left">
            <div className="flex justify-between items-center border-b border-[#211261] pb-3">
              <h3 className="text-sm font-bold text-white">
                {editingCategory ? `Edit Category: ${editingCategory.name}` : 'Add New Category'}
              </h3>
              <button onClick={() => setShowCatModal(false)} className="text-stone-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-3 text-xs">
              <div>
                <label className="block text-stone-400 mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Cleanser & Toners"
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Category collection overview..."
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-stone-200"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCatModal(false)}
                  className="px-4 py-2 bg-stone-800 text-stone-300 font-bold rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#78C21E] text-[#150B3F] font-bold px-5 py-2 rounded-xl text-xs uppercase"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: UPDATE ORDER STATUS ==================== */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#150B3F] rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#211261] space-y-4 text-left">
            <div className="flex justify-between items-center border-b border-[#211261] pb-3">
              <h3 className="text-sm font-bold text-white">Update Status for #{selectedOrder.orderNumber}</h3>
              <button onClick={() => setSelectedOrder(null)} className="text-stone-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleOrderStatusUpdate} className="space-y-3 text-xs">
              <div>
                <label className="block text-stone-400 mb-1">Select Order Status</label>
                <select
                  value={updateStatus}
                  onChange={(e: any) => setUpdateStatus(e.target.value)}
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3 py-2 text-amber-300 font-bold"
                >
                  <option value="Order Received">Order Received</option>
                  <option value="Stock Reserved">Stock Reserved</option>
                  <option value="Processing & Packing">Processing &amp; Packing</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="Out for Delivery">Out for Delivery</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Courier Service Name</label>
                <input
                  type="text"
                  value={updateCourier}
                  onChange={(e) => setUpdateCourier(e.target.value)}
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-stone-200"
                />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Courier Tracking Code / Waybill</label>
                <input
                  type="text"
                  value={updateTrackingCode}
                  onChange={(e) => setUpdateTrackingCode(e.target.value)}
                  placeholder="e.g. TCS-9941208"
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-amber-300 font-mono"
                />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Status Note</label>
                <textarea
                  rows={2}
                  value={updateNote}
                  onChange={(e) => setUpdateNote(e.target.value)}
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-stone-300"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-4 py-2 bg-stone-800 text-stone-300 font-bold rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#78C21E] text-[#150B3F] font-bold px-5 py-2 rounded-xl text-xs uppercase"
                >
                  Save Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: ADD PROMO COUPON ==================== */}
      {showAddCouponModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#150B3F] rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#211261] space-y-4 text-left">
            <div className="flex justify-between items-center border-b border-[#211261] pb-3">
              <h3 className="text-sm font-bold text-white">Create New Promo Coupon</h3>
              <button onClick={() => setShowAddCouponModal(false)} className="text-stone-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-stone-400 mb-1">Coupon Code *</label>
                <input
                  type="text"
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                  placeholder="e.g. SUMMER25"
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-amber-300 font-mono font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-400 mb-1">Discount Type</label>
                  <select
                    value={newCouponType}
                    onChange={(e: any) => setNewCouponType(e.target.value)}
                    className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3 py-2 text-stone-200"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (Rs.)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-stone-400 mb-1">Value</label>
                  <input
                    type="number"
                    value={newCouponValue}
                    onChange={(e) => setNewCouponValue(e.target.value)}
                    className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-white font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCouponModal(false)}
                  className="px-4 py-2 bg-stone-800 text-stone-300 font-bold rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!newCouponCode) return;
                    setCoupons((prev) => [
                      ...prev,
                      {
                        id: `c-${Date.now()}`,
                        code: newCouponCode,
                        discountType: newCouponType,
                        value: Number(newCouponValue),
                        minSpend: 1000,
                        active: true,
                      },
                    ]);
                    setShowAddCouponModal(false);
                    setNewCouponCode('');
                    showToast({ type: 'success', title: 'Coupon Created', message: `Code ${newCouponCode} activated.` });
                  }}
                  className="bg-[#78C21E] text-[#150B3F] font-bold px-5 py-2 rounded-xl text-xs uppercase"
                >
                  Activate Coupon
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: ADD VERIFIED REVIEW ==================== */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#150B3F] rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#211261] space-y-4 text-left">
            <div className="flex justify-between items-center border-b border-[#211261] pb-3">
              <h3 className="text-sm font-bold text-white">Add Customer Review</h3>
              <button onClick={() => setShowReviewModal(false)} className="text-stone-400 hover:text-white">✕</button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!revCustomerName || !revComment) return;
                setSubmittingReview(true);
                try {
                  const res = await fetch('/api/reviews', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      customerName: revCustomerName,
                      location: revLocation || 'Verified Buyer',
                      rating: revRating,
                      comment: revComment,
                      productTitle: revProductTitle || 'Medzar Cosmetics',
                      isVerified: true,
                    }),
                  });
                  if (res.ok) {
                    const added = await res.json();
                    setReviews((prev) => [added, ...prev]);
                    setShowReviewModal(false);
                    setRevCustomerName('');
                    setRevLocation('');
                    setRevComment('');
                    setRevProductTitle('');
                    showToast({ type: 'success', title: 'Review Published', message: 'Review added to store.' });
                  }
                } catch (err) {
                  console.error(err);
                } finally {
                  setSubmittingReview(false);
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-stone-400 mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={revCustomerName}
                  onChange={(e) => setRevCustomerName(e.target.value)}
                  placeholder="e.g. Fatima Ali"
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-400 mb-1">Location</label>
                  <input
                    type="text"
                    value={revLocation}
                    onChange={(e) => setRevLocation(e.target.value)}
                    placeholder="e.g. Lahore"
                    className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-stone-200"
                  />
                </div>

                <div>
                  <label className="block text-stone-400 mb-1">Rating</label>
                  <select
                    value={revRating}
                    onChange={(e) => setRevRating(Number(e.target.value))}
                    className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3 py-2 text-stone-200"
                  >
                    <option value={5}>5 Stars ⭐⭐⭐⭐⭐</option>
                    <option value={4}>4 Stars ⭐⭐⭐⭐</option>
                    <option value={3}>3 Stars ⭐⭐⭐</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Comment *</label>
                <textarea
                  required
                  rows={3}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Review feedback..."
                  className="w-full bg-[#0D0B18] border border-[#211261] rounded-xl px-3.5 py-2 text-stone-200"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-4 py-2 bg-stone-800 text-stone-300 font-bold rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="bg-[#78C21E] text-[#150B3F] font-bold px-5 py-2 rounded-xl text-xs uppercase"
                >
                  {submittingReview ? 'Publishing...' : 'Publish Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
