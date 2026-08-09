import { useState, useEffect, FormEvent } from 'react';
import { Product, Order, InventorySyncLog, InventoryConfig, Category, OrderStatus, CustomerReview } from '../types';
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
  Layers,
  MessageSquare,
  Star,
  X,
  Quote,
} from 'lucide-react';

interface InventoryPortalProps {
  onBackToStore: () => void;
}

export default function InventoryPortal({ onBackToStore }: InventoryPortalProps) {
  const [activeTab, setActiveTab] = useState<'inventory' | 'orders' | 'api' | 'ai' | 'reviews'>('inventory');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [logs, setLogs] = useState<InventorySyncLog[]>([]);
  const [config, setConfig] = useState<InventoryConfig | null>(null);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);

  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Review Form State
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [revCustomerName, setRevCustomerName] = useState('');
  const [revLocation, setRevLocation] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revProductTitle, setRevProductTitle] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // New Product Form State
  const [newTitle, setNewTitle] = useState('');
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCost, setNewCost] = useState('');
  const [newStock, setNewStock] = useState('20');
  const [newSku, setNewSku] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newImage, setNewImage] = useState('');

  // Selected Order for Status Update
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updateStatus, setUpdateStatus] = useState<OrderStatus>('Processing & Packing');
  const [updateCourier, setUpdateCourier] = useState('TCS Express Courier');
  const [updateTrackingCode, setUpdateTrackingCode] = useState('');
  const [updateNote, setUpdateNote] = useState('');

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
      const [prodRes, ordRes, catRes, logsRes, cfgRes, revRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/orders'),
        fetch('/api/categories'),
        fetch('/api/inventory/logs'),
        fetch('/api/inventory/config'),
        fetch('/api/reviews/all'),
      ]);

      if (prodRes.ok) setProducts(await prodRes.json());
      if (ordRes.ok) setOrders(await ordRes.json());
      if (catRes.ok) setCategories(await catRes.json());
      if (logsRes.ok) setLogs(await logsRes.json());
      if (cfgRes.ok) setConfig(await cfgRes.json());
      if (revRes.ok) setReviews(await revRes.json());
    } catch (err) {
      console.error('Failed to load inventory data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Add Product to Inventory
  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newPrice) return;

    try {
      const selectedCatObj = categories.find((c) => c.id === newCategoryId);

      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          categoryId: newCategoryId || 'lips',
          categoryName: selectedCatObj ? selectedCatObj.name : 'General',
          price: Number(newPrice),
          costPrice: newCost ? Number(newCost) : undefined,
          stockQuantity: Number(newStock),
          sku: newSku || `INV-SKU-${Math.floor(100 + Math.random() * 900)}`,
          description: newDesc,
          image: newImage || undefined,
        }),
      });

      if (res.ok) {
        setShowAddModal(false);
        setNewTitle('');
        setNewPrice('');
        setNewCost('');
        setNewStock('20');
        setNewSku('');
        setNewDesc('');
        setNewImage('');
        fetchData();
      }
    } catch (err) {
      console.error('Failed to create product:', err);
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
      if (res.ok) fetchData();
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
        setSelectedOrder(null);
        fetchData();
      }
    } catch (err) {
      console.error('Failed to update order status:', err);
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
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  const term = (searchTerm || '').toLowerCase();
  const filteredProducts = products.filter(
    (p) =>
      (p.title || '').toLowerCase().includes(term) ||
      (p.sku || '').toLowerCase().includes(term) ||
      (p.categoryName || '').toLowerCase().includes(term)
  );

  const pendingOrders = orders.filter((o) => o.orderStatus !== 'Delivered' && o.orderStatus !== 'Cancelled');
  const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const lowStockCount = products.filter((p) => p.stockQuantity <= p.lowStockThreshold).length;

  return (
    <div className="py-8 bg-[#150B3F] text-stone-100 min-h-screen font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#211261] pb-5">
          <div>
            <div className="flex items-center space-x-2">
              <span className="bg-[#78C21E]/20 text-[#78C21E] border border-[#78C21E]/40 text-[10px] font-label uppercase font-bold px-2.5 py-0.5 rounded-full">
                Merchant ERP Module
              </span>
              <span className="text-stone-400 text-xs">Connected to Webfront</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display text-[#F8F6F2] font-semibold mt-1 flex items-center gap-2">
              <Boxes className="w-7 h-7 text-[#78C21E]" />
              <span>Inventory Software &amp; Order Sync Hub</span>
            </h1>
            <p className="text-xs text-stone-300 mt-1">
              Manage product catalog, stock counts, incoming web orders with software tracking numbers, and external API webhooks.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={fetchData}
              className="p-2.5 bg-[#211261] hover:bg-[#281870] text-stone-200 rounded-xl transition-colors cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#78C21E]' : ''}`} />
            </button>
            <button
              onClick={onBackToStore}
              className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] font-label font-bold px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all shadow-md flex items-center space-x-1.5 cursor-pointer"
            >
              <span>Return to Storefront</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Stats Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#211261] border border-[#211261]/80 p-5 rounded-2xl space-y-1 swatch-shadow">
            <p className="text-xs font-label uppercase font-bold text-stone-300">Total Products</p>
            <p className="text-2xl font-display font-bold text-white">{products.length} Items</p>
            <p className="text-[11px] text-stone-400">{categories.length} Dynamic Categories</p>
          </div>

          <div className="bg-[#211261] border border-[#211261]/80 p-5 rounded-2xl space-y-1 swatch-shadow">
            <p className="text-xs font-label uppercase font-bold text-stone-300">Pending Orders</p>
            <p className="text-2xl font-display font-bold text-[#78C21E]">{pendingOrders.length} Pending</p>
            <p className="text-[11px] text-stone-400">Total Orders Placed: {orders.length}</p>
          </div>

          <div className="bg-[#211261] border border-[#211261]/80 p-5 rounded-2xl space-y-1 swatch-shadow">
            <p className="text-xs font-label uppercase font-bold text-stone-300">Low Stock Warnings</p>
            <p className={`text-2xl font-display font-bold ${lowStockCount > 0 ? 'text-amber-400' : 'text-[#78C21E]'}`}>
              {lowStockCount} Items
            </p>
            <p className="text-[11px] text-stone-400">Threshold: &le; 5 units</p>
          </div>

          <div className="bg-[#211261] border border-[#211261]/80 p-5 rounded-2xl space-y-1 swatch-shadow">
            <p className="text-xs font-label uppercase font-bold text-stone-300">Total Revenue</p>
            <p className="text-2xl font-display font-bold text-[#78C21E]">Rs. {totalRevenue.toLocaleString()}</p>
            <p className="text-[11px] text-stone-400">Direct Software Sales</p>
          </div>
        </div>

        {/* Tabs Navigation Bar */}
        <div className="flex border-b border-[#211261] space-x-4 overflow-x-auto text-xs font-label font-bold uppercase tracking-wider pb-1">
          <button
            onClick={() => setActiveTab('inventory')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'inventory'
                ? 'border-[#78C21E] text-[#78C21E]'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Boxes className="w-4 h-4" />
            <span>Stock &amp; Product Master ({products.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'orders'
                ? 'border-[#78C21E] text-[#78C21E]'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <PackageCheck className="w-4 h-4" />
            <span>Web Orders &amp; Tracking ({orders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('api')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'api'
                ? 'border-[#78C21E] text-[#78C21E]'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Code2 className="w-4 h-4" />
            <span>External Software API &amp; Webhooks</span>
          </button>

          <button
            onClick={() => setActiveTab('ai')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'ai'
                ? 'border-[#78C21E] text-[#78C21E]'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Bot className="w-4 h-4 text-[#78C21E]" />
            <span>AI Product &amp; SEO Assistant</span>
          </button>

          <button
            onClick={() => setActiveTab('reviews')}
            className={`pb-3 px-3 flex items-center space-x-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'reviews'
                ? 'border-[#78C21E] text-[#78C21E]'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-[#78C21E]" />
            <span>Customer Feedback ({reviews.length})</span>
          </button>
        </div>

        {/* TAB 1: INVENTORY PRODUCTS TABLE */}
        {activeTab === 'inventory' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filter by title, SKU, or category..."
                  className="w-full bg-stone-900 border border-stone-800 rounded-xl py-2 pl-10 pr-4 text-xs text-stone-200 focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
              </div>

              <button
                onClick={() => setShowAddModal(true)}
                className="bg-amber-500 hover:bg-amber-400 text-stone-950 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product to Warehouse</span>
              </button>
            </div>

            {/* Products Table */}
            <div className="bg-stone-900/90 border border-stone-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-stone-300">
                  <thead className="bg-stone-950 text-stone-400 uppercase font-mono text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Item &amp; Image</th>
                      <th className="py-3 px-4">SKU Code</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Retail Price</th>
                      <th className="py-3 px-4">Warehouse Stock</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-800">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-stone-800/50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-3">
                            <img
                              src={p.image}
                              alt={p.title}
                              className="w-10 h-10 rounded-lg object-cover border border-stone-700"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <p className="font-semibold text-white font-serif">{p.title}</p>
                              <p className="text-[10px] text-stone-500">{p.variants?.length || 0} variants</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4 font-mono text-amber-300 font-semibold">{p.sku}</td>

                        <td className="py-3 px-4">
                          <span className="bg-stone-800 text-stone-300 px-2.5 py-1 rounded-md text-[10px] font-semibold">
                            {p.categoryName}
                          </span>
                        </td>

                        <td className="py-3 px-4 font-bold text-white">Rs. {p.price.toLocaleString()}</td>

                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-2">
                            <input
                              type="number"
                              min={0}
                              value={p.stockQuantity}
                              onChange={(e) => handleUpdateStock(p.id, Number(e.target.value))}
                              className="w-16 bg-stone-950 border border-stone-700 text-center rounded-lg py-1 font-bold text-amber-400 focus:outline-none focus:border-amber-400 text-xs"
                            />
                            {p.stockQuantity <= p.lowStockThreshold && (
                              <span className="text-[10px] text-rose-400 font-bold bg-rose-950/60 px-2 py-0.5 rounded">
                                Low
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className="bg-emerald-950/80 text-emerald-400 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-emerald-800">
                            Active Storefront
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={async () => {
                              if (confirm(`Remove product "${p.title}"?`)) {
                                await fetch(`/api/products/${p.id}`, { method: 'DELETE' });
                                fetchData();
                              }
                            }}
                            className="p-1.5 text-stone-500 hover:text-rose-400 transition-colors"
                            title="Delete product"
                          >
                            <Trash2 className="w-4 h-4" />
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

        {/* TAB 2: WEB ORDERS MANAGEMENT */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-stone-200 uppercase tracking-wider">
              Incoming Web Orders with Software Tracking Numbers
            </h3>

            <div className="bg-stone-900/90 border border-stone-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-stone-300">
                  <thead className="bg-stone-950 text-stone-400 uppercase font-mono text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Order # (Software ID)</th>
                      <th className="py-3 px-4">Customer &amp; Email</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Current Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-800">
                    {orders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-stone-800/50 transition-colors">
                        <td className="py-3 px-4 font-mono text-amber-400 font-bold">{ord.orderNumber}</td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-white">{ord.customerName}</p>
                          <p className="text-[10px] text-stone-400">{ord.customerEmail}</p>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-stone-300 font-semibold">{ord.items.length} Product(s)</span>
                        </td>
                        <td className="py-3 px-4 font-bold text-white">Rs. {ord.totalAmount.toLocaleString()}</td>
                        <td className="py-3 px-4">
                          <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold px-2.5 py-1 rounded-full">
                            {ord.orderStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedOrder(ord);
                              setUpdateStatus(ord.orderStatus);
                              setUpdateCourier(ord.courierName || 'TCS Express Courier');
                              setUpdateTrackingCode(ord.trackingCode || '');
                            }}
                            className="bg-stone-800 hover:bg-stone-700 text-amber-400 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors"
                          >
                            Update Status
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

        {/* TAB 3: EXTERNAL SOFTWARE API & WEBHOOKS */}
        {activeTab === 'api' && config && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* Left: Credentials & Endpoints */}
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-stone-900 border border-stone-800 p-6 rounded-3xl space-y-4">
                <div className="flex items-center space-x-2 border-b border-stone-800 pb-3">
                  <Key className="w-5 h-5 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">External ERP / POS Integration Linkage</h3>
                </div>

                <p className="text-xs text-stone-400">
                  Connect your desktop Inventory Management Software, QuickBooks, Odoo, or custom POS via our real-time Webhook API endpoint.
                </p>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">Webhook Endpoint URL</label>
                    <input
                      type="text"
                      readOnly
                      value={config.webhookUrl}
                      className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2.5 font-mono text-amber-300 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">Software API Key (X-API-KEY)</label>
                    <input
                      type="text"
                      readOnly
                      value={config.apiKey}
                      className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2.5 font-mono text-stone-200 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-amber-300 mb-1">Store Realtime Logo Image URL (Picked by Header)</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={config.logoUrl || ''}
                        onChange={(e) => setConfig({ ...config, logoUrl: e.target.value })}
                        placeholder="https://images.unsplash.com/photo-..."
                        className="flex-1 bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 font-mono text-stone-200 text-xs focus:border-amber-500 focus:outline-none"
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
                            alert('Store Logo URL updated in ERP software settings! Header refreshed.');
                          } catch (err) {
                            console.error(err);
                          }
                        }}
                        className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-3 py-2 rounded-xl text-xs transition-colors shrink-0"
                      >
                        Save Logo
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Developer JSON Payload Guide */}
              <div className="bg-stone-900 border border-stone-800 p-6 rounded-3xl space-y-3">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Code2 className="w-4 h-4" />
                  <span>Developer POS Payload Specification</span>
                </h4>
                <p className="text-xs text-stone-400">
                  Post JSON to <code className="text-amber-300">/api/inventory/sync</code> with header <code className="text-amber-300">X-API-KEY: {config.apiKey}</code>:
                </p>

                <pre className="bg-stone-950 p-4 rounded-2xl text-[11px] font-mono text-emerald-400 overflow-x-auto border border-stone-800">
{`{
  "action": "sync_catalog",
  "apiKey": "${config.apiKey}",
  "items": [
    {
      "sku": "INV-LIP-101",
      "title": "Velvet Rose Satin Matte Lipstick",
      "stockQuantity": 50,
      "price": 1850,
      "categoryName": "Lips & Tint"
    }
  ]
}`}
                </pre>
              </div>
            </div>

            {/* Right: Sync Activity Logs */}
            <div className="lg:col-span-5 bg-stone-900 border border-stone-800 p-6 rounded-3xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Real-Time Sync Activity Logs</span>
              </h3>

              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {logs.map((log) => (
                  <div key={log.id} className="bg-stone-950 p-3.5 rounded-2xl border border-stone-800 text-xs space-y-1">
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

        {/* TAB 4: AI PRODUCT & SEO ASSISTANT */}
        {activeTab === 'ai' && (
          <div className="bg-stone-900 border border-stone-800 p-6 md:p-8 rounded-3xl space-y-6 max-w-3xl mx-auto">
            <div className="flex items-center space-x-3 border-b border-stone-800 pb-4">
              <Bot className="w-7 h-7 text-amber-400" />
              <div>
                <h3 className="text-lg font-serif font-bold text-white">Gemini AI Product &amp; SEO Generator</h3>
                <p className="text-xs text-stone-400">
                  Generate luxury cosmetic descriptions and Google search meta-tags instantly using Gemini 3.6 Flash.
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
                  placeholder="e.g. Saffron & Rose Antioxidant Face Oil"
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-2.5 text-stone-200 text-xs focus:ring-1 focus:ring-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-300 font-semibold mb-1">Category</label>
                  <input
                    type="text"
                    value={aiCat}
                    onChange={(e) => setAiCat(e.target.value)}
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-2 text-stone-200 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-stone-300 font-semibold mb-1">Key Botanicals / Notes</label>
                  <input
                    type="text"
                    value={aiIngr}
                    onChange={(e) => setAiIngr(e.target.value)}
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-2 text-stone-200 text-xs"
                  />
                </div>
              </div>

              <button
                onClick={handleGenerateAI}
                disabled={aiLoading || !aiTitle}
                className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-6 py-3 rounded-xl transition-all shadow-md flex items-center justify-center space-x-2 text-xs w-full disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 fill-current" />
                <span>{aiLoading ? 'Generating Copy & SEO Tags...' : 'Generate AI Copy & Meta Tags'}</span>
              </button>

              {aiResult && (
                <div className="mt-6 bg-stone-950 border border-stone-800 p-5 rounded-2xl space-y-3 font-sans">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-amber-400">Generated Product Copy</span>
                    <p className="text-stone-300 text-xs mt-1 leading-relaxed">{aiResult.description}</p>
                  </div>

                  <div className="pt-2 border-t border-stone-800">
                    <span className="text-[10px] uppercase font-bold text-emerald-400">Google SEO Meta Title</span>
                    <p className="text-white font-bold text-xs mt-0.5">{aiResult.seoTitle}</p>
                  </div>

                  <div className="pt-2 border-t border-stone-800">
                    <span className="text-[10px] uppercase font-bold text-emerald-400">Google SEO Meta Description</span>
                    <p className="text-stone-400 text-xs mt-0.5">{aiResult.seoDescription}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Modal: Add Product to Warehouse */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-stone-900 rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-stone-800 space-y-4 text-left animate-scale-in">
            <div className="flex justify-between items-center border-b border-stone-800 pb-3">
              <h3 className="text-sm font-bold text-white">Add New Product to Inventory</h3>
              <button onClick={() => setShowAddModal(false)} className="text-stone-500 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-3 text-xs">
              <div>
                <label className="block text-stone-400 mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Silk Hydrating Foundation"
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-400 mb-1">Category *</label>
                  <select
                    value={newCategoryId}
                    onChange={(e) => setNewCategoryId(e.target.value)}
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-stone-400 mb-1">Software SKU</label>
                  <input
                    type="text"
                    value={newSku}
                    onChange={(e) => setNewSku(e.target.value)}
                    placeholder="Auto-generated if blank"
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-amber-300 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-stone-400 mb-1">Retail Price (Rs.) *</label>
                  <input
                    type="number"
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="1850"
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-white font-bold"
                  />
                </div>

                <div>
                  <label className="block text-stone-400 mb-1">Cost Price (Rs.)</label>
                  <input
                    type="number"
                    value={newCost}
                    onChange={(e) => setNewCost(e.target.value)}
                    placeholder="900"
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-300"
                  />
                </div>

                <div>
                  <label className="block text-stone-400 mb-1">Stock Count</label>
                  <input
                    type="number"
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-amber-400 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Product Description</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Enriched formula details..."
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-stone-200"
                />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Image URL (Optional)</label>
                <input
                  type="text"
                  value={newImage}
                  onChange={(e) => setNewImage(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-stone-300 text-[11px]"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-5 py-2 rounded-xl"
                >
                  Save Item to Catalog
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Update Order Status */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-stone-900 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-stone-800 space-y-4 text-left animate-scale-in">
            <div className="flex justify-between items-center border-b border-stone-800 pb-3">
              <h3 className="text-sm font-bold text-white">Update Status for #{selectedOrder.orderNumber}</h3>
              <button onClick={() => setSelectedOrder(null)} className="text-stone-500 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleOrderStatusUpdate} className="space-y-3 text-xs">
              <div>
                <label className="block text-stone-400 mb-1">Select Order Status</label>
                <select
                  value={updateStatus}
                  onChange={(e: any) => setUpdateStatus(e.target.value)}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-amber-300 font-bold"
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
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-stone-200"
                />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Courier Tracking Code / Waybill</label>
                <input
                  type="text"
                  value={updateTrackingCode}
                  onChange={(e) => setUpdateTrackingCode(e.target.value)}
                  placeholder="e.g. TCS-9941208"
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-amber-300 font-mono"
                />
              </div>

              <div>
                <label className="block text-stone-400 mb-1">Status Note (Shown to Customer)</label>
                <textarea
                  rows={2}
                  value={updateNote}
                  onChange={(e) => setUpdateNote(e.target.value)}
                  placeholder="e.g., Handed over to courier express rider."
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-stone-300"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-5 py-2 rounded-xl"
                >
                  Save &amp; Notify Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 5: CUSTOMER REVIEWS MANAGEMENT */}
      {activeTab === 'reviews' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-stone-900 border border-stone-800 p-6 rounded-2xl">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <Quote className="w-5 h-5 text-[#78C21E]" />
                <span>Verified Customer Reviews &amp; Feedback</span>
              </h3>
              <p className="text-xs text-stone-400 mt-1">
                Manage purchaser feedback shown on the public storefront. Add new reviews or delete outdated ones.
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
              <div key={rev.id} className="bg-stone-900 border border-stone-800 rounded-2xl p-5 space-y-3 relative group">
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

                <p className="text-xs text-stone-300 italic font-display leading-relaxed">
                  "{rev.comment}"
                </p>

                <div className="pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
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

      {/* ADD REVIEW MODAL FOR ADMIN */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-md bg-stone-900 rounded-3xl shadow-2xl border border-stone-800 overflow-hidden text-stone-200">
            <div className="bg-[#211261] text-white p-6 relative">
              <button
                onClick={() => setShowReviewModal(false)}
                className="absolute top-5 right-5 text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="font-display text-xl font-bold text-white flex items-center space-x-2">
                <Quote className="w-5 h-5 text-[#78C21E]" />
                <span>Add Verified Customer Review</span>
              </h3>
              <p className="text-xs text-stone-300 mt-1">
                This review will automatically be displayed on the Home page storefront.
              </p>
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
                      productTitle: revProductTitle || 'Medzar Cosmeceutics',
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
                  }
                } catch (err) {
                  console.error('Failed to add review:', err);
                } finally {
                  setSubmittingReview(false);
                }
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-stone-400 uppercase mb-1">Customer Name *</label>
                <input
                  type="text"
                  value={revCustomerName}
                  onChange={(e) => setRevCustomerName(e.target.value)}
                  placeholder="e.g. Ayesha Khan"
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl py-2 px-3 text-xs text-stone-200 focus:outline-none focus:ring-1 focus:ring-[#78C21E]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-400 uppercase mb-1">Location</label>
                  <input
                    type="text"
                    value={revLocation}
                    onChange={(e) => setRevLocation(e.target.value)}
                    placeholder="e.g. Islamabad"
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl py-2 px-3 text-xs text-stone-200 focus:outline-none focus:ring-1 focus:ring-[#78C21E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-400 uppercase mb-1">Rating</label>
                  <select
                    value={revRating}
                    onChange={(e) => setRevRating(Number(e.target.value))}
                    className="w-full bg-stone-950 border border-stone-800 rounded-xl py-2 px-3 text-xs text-stone-200 focus:outline-none focus:ring-1 focus:ring-[#78C21E]"
                  >
                    <option value={5}>5 Stars ⭐⭐⭐⭐⭐</option>
                    <option value={4}>4 Stars ⭐⭐⭐⭐</option>
                    <option value={3}>3 Stars ⭐⭐⭐</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-400 uppercase mb-1">Product Title</label>
                <input
                  type="text"
                  value={revProductTitle}
                  onChange={(e) => setRevProductTitle(e.target.value)}
                  placeholder="e.g. Velvet Rose Satin Lipstick"
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl py-2 px-3 text-xs text-stone-200 focus:outline-none focus:ring-1 focus:ring-[#78C21E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-400 uppercase mb-1">Review Comment *</label>
                <textarea
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  rows={3}
                  placeholder="Customer feedback..."
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl p-3 text-xs text-stone-200 focus:outline-none focus:ring-1 focus:ring-[#78C21E]"
                  required
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-4 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-300 font-bold rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="bg-[#78C21E] hover:bg-[#5B9915] text-[#150B3F] px-5 py-2.5 rounded-xl text-xs font-bold uppercase transition-all"
                >
                  {submittingReview ? 'Saving...' : 'Publish Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
