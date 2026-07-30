import { useState, useEffect } from 'react';
import { Product, Order, Category, InventorySyncLog } from '../types';
import { Boxes, PackageCheck, RefreshCw, ArrowUpRight, LayoutDashboard, BookOpen, Settings, LogOut } from 'lucide-react';
import AdminLogin from './admin/AdminLogin';
import DashboardTab from './admin/DashboardTab';
import ProductsTab from './admin/ProductsTab';
import OrdersTab from './admin/OrdersTab';
import BlogTab from './admin/BlogTab';
import SettingsTab from './admin/SettingsTab';

interface InventoryPortalProps {
  onBackToStore: () => void;
}

type AdminTab = 'dashboard' | 'products' | 'orders' | 'blog' | 'settings';

export default function InventoryPortal({ onBackToStore }: InventoryPortalProps) {
  const [checkingSession, setCheckingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [logs, setLogs] = useState<InventorySyncLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/session')
      .then((r) => r.json())
      .then((d) => setAuthenticated(!!d.authenticated))
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    if (authenticated) fetchData();
  }, [authenticated]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [prodRes, ordRes, catRes, logsRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/orders'),
        fetch('/api/categories'),
        fetch('/api/inventory/logs'),
      ]);
      if (prodRes.ok) setProducts(await prodRes.json());
      if (ordRes.ok) setOrders(await ordRes.json());
      if (catRes.ok) setCategories(await catRes.json());
      if (logsRes.ok) setLogs(await logsRes.json());
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthenticated(false);
  };

  if (checkingSession) {
    return <div className="min-h-screen bg-[#181413]" />;
  }

  if (!authenticated) {
    return <AdminLogin onSuccess={() => setAuthenticated(true)} onBackToStore={onBackToStore} />;
  }

  const tabs: { id: AdminTab; label: string; icon: any }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: `Products (${products.length})`, icon: Boxes },
    { id: 'orders', label: `Orders (${orders.length})`, icon: PackageCheck },
    { id: 'blog', label: 'Blog', icon: BookOpen },
    { id: 'settings', label: 'Site Settings', icon: Settings },
  ];

  return (
    <div className="py-8 bg-[#181413] text-stone-100 min-h-screen font-sans">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 space-y-8">

        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-800 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-amber-400/20 text-amber-400 border border-amber-400/40 text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full">
                Admin Panel
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif text-white font-bold mt-1 flex items-center gap-2">
              <Boxes className="w-7 h-7 text-amber-400" />
              <span>Store Admin</span>
            </h1>
            <p className="text-xs text-stone-400 mt-1">
              Manage products, orders, blog posts, and site settings — all changes go live immediately.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={fetchData} className="p-2.5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-xl transition-colors" title="Refresh Data">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            </button>
            <button onClick={handleLogout} className="flex items-center gap-1.5 bg-stone-800 hover:bg-stone-700 text-stone-300 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors">
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>
            <button
              onClick={onBackToStore}
              className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-md flex items-center gap-1.5"
            >
              <span>Return to Website</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs Navigation Bar */}
        <div className="flex border-b border-stone-800 gap-4 overflow-x-auto text-xs font-semibold pb-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3 px-3 flex items-center gap-2 border-b-2 whitespace-nowrap transition-all ${
                  isActive ? 'border-amber-400 text-amber-400' : 'border-transparent text-stone-400 hover:text-stone-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'dashboard' && (
          <DashboardTab orders={orders} products={products} categories={categories} logs={logs} />
        )}

        {activeTab === 'products' && <ProductsTab products={products} categories={categories} onRefresh={fetchData} />}
        {activeTab === 'orders' && <OrdersTab orders={orders} onRefresh={fetchData} />}
        {activeTab === 'blog' && <BlogTab products={products} />}
        {activeTab === 'settings' && <SettingsTab />}
      </div>
    </div>
  );
}
