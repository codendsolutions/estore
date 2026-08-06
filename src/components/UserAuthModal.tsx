import { useState, FormEvent, useEffect } from 'react';
import { CustomerUser, Order, OrderStatus } from '../types';
import {
  X,
  CheckCircle,
  LogOut,
  Package,
  Save,
  Edit2,
  MapPin,
  User,
  Mail,
  Phone,
  ArrowLeft,
  Eye,
  EyeOff,
  LayoutDashboard,
  Truck,
  Settings,
  Search,
  ChevronRight,
  ShoppingBag,
  TrendingUp,
  Tag,
  RotateCcw,
  Wallet,
  Zap,
  BarChart2,
  Percent,
} from 'lucide-react';

interface UserAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: CustomerUser | null;
  onLoginSuccess: (user: CustomerUser) => void;
  onLogout: () => void;
  onViewOrders: () => void;
  logoUrl?: string;
}

export default function UserAuthModal({
  isOpen,
  onClose,
  currentUser,
  onLoginSuccess,
  onLogout,
  onViewOrders,
  logoUrl,
}: UserAuthModalProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [viewMode, setViewMode] = useState<'auth' | 'forgot'>('auth');

  // Sidebar navigation for Large Page view
  const [activeSidebarTab, setActiveSidebarTab] = useState<'dashboard' | 'orders' | 'tracking' | 'setting'>('setting');

  // Login fields
  const [email, setEmail] = useState('store@codendsolutions.com');
  const [password, setPassword] = useState('store@123');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Forgot password OTP fields
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotEmail, setForgotEmail] = useState('store@codendsolutions.com');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);

  // Registration / Edit fields
  const [fullName, setFullName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Orders and Tracking data for Large Page View
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [searchTrackNum, setSearchTrackNum] = useState('');
  const [activeTrackOrder, setActiveTrackOrder] = useState<Order | null>(null);
  const [trackSearchError, setTrackSearchError] = useState('');

  // Sync profile fields if currentUser changes and ensure sidebar view is active
  useEffect(() => {
    if (currentUser) {
      setIsEditing(true);
      setFullName(currentUser.fullName || '');
      setEmail(currentUser.email || '');
      setPhone(currentUser.phone || '');
      setAddress(currentUser.address || '');
      setCity(currentUser.city || '');
      setPostalCode(currentUser.postalCode || '');
    }
  }, [currentUser, isOpen]);

  // Fetch orders when user is logged in and Large Page is open
  const fetchUserOrders = async () => {
    if (!currentUser?.email) return;
    setOrdersLoading(true);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(currentUser.email)}`);
      if (res.ok) {
        const data = await res.json();
        const ordersList = Array.isArray(data) ? data : [];
        setUserOrders(ordersList);
        if (ordersList.length > 0 && !activeTrackOrder) {
          setActiveTrackOrder(ordersList[0]);
        }
      } else {
        setUserOrders([]);
      }
    } catch (err) {
      console.error('Failed to load user orders:', err);
      setUserOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser && isEditing) {
      fetchUserOrders();
    }
  }, [currentUser, isEditing]);

  if (!isOpen) return null;

  const displayLogoUrl = logoUrl || '/medzar-logo.svg';

  const handleLoginSubmit = async (e?: FormEvent, overrideEmail?: string) => {
    if (e) e.preventDefault();
    const targetEmail = overrideEmail || email;
    if (!targetEmail) return;
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        onLoginSuccess(data.user);
        onClose();
      } else {
        setErrorMsg(data.error || 'Login failed. Please check your credentials.');
      }
    } catch (err) {
      setErrorMsg('Server connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName || !registerEmail) return;
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email: registerEmail,
          password: registerPassword,
          phone,
          address,
          city,
          postalCode,
        }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        onLoginSuccess(data.user);
        onClose();
      } else {
        setErrorMsg(data.error || 'Registration failed.');
      }
    } catch (err) {
      setErrorMsg('Server connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOTP = async (e: FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        setForgotStep(2);
        setSuccessMsg(data.message || 'OTP code sent!');
      } else {
        setErrorMsg(data.error || 'Failed to send OTP. Please check email address.');
      }
    } catch (err) {
      setErrorMsg('Server connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!otpCode || !newPassword) return;
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: forgotEmail,
          otp: otpCode,
          newPassword,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setEmail(forgotEmail);
        setPassword(newPassword);
        setViewMode('auth');
        setActiveTab('login');
        setForgotStep(1);
        setOtpCode('');
        setNewPassword('');
        setSuccessMsg('Password updated successfully! Please log in with your new password.');
      } else {
        setErrorMsg(data.error || 'Password reset failed. Please check your OTP.');
      }
    } catch (err) {
      setErrorMsg('Server connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/auth/update-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: currentUser.id,
          fullName,
          email,
          phone,
          address,
          city,
          postalCode,
        }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        onLoginSuccess(data.user);
        setSuccessMsg('Profile settings saved successfully!');
      } else {
        setErrorMsg(data.error || 'Failed to update profile.');
      }
    } catch (err) {
      setErrorMsg('Server connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchTrackingNumber = async (numToSearch?: string) => {
    const q = (numToSearch || searchTrackNum).trim();
    if (!q) return;
    setTrackSearchError('');
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setActiveTrackOrder(data[0]);
        } else {
          setTrackSearchError('No matching order found for this Order Number.');
        }
      } else {
        setTrackSearchError('Order not found. Please verify your Order Number (e.g. INV-2026-8942).');
      }
    } catch (err) {
      setTrackSearchError('Failed to search order tracking.');
    }
  };

  const statusSteps: OrderStatus[] = [
    'Order Received',
    'Stock Reserved',
    'Processing & Packing',
    'Dispatched',
    'Out for Delivery',
    'Delivered',
  ];

  const getStepIndex = (status?: OrderStatus) => {
    if (!status || status === 'Cancelled') return -1;
    return statusSteps.indexOf(status);
  };

  // If user is logged in AND isEditing is TRUE -> Render LARGE PAGE WITH SIDEBAR
  if (currentUser && isEditing) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 md:p-6">
        <div className="relative w-full max-w-6xl h-[92vh] max-h-[850px] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row border border-stone-200 animate-scale-in">
          
          {/* LEFT SIDEBAR */}
          <div className="w-full md:w-64 lg:w-72 bg-[#150B3F] text-white flex flex-col justify-between shrink-0 p-5 md:p-6 border-r border-stone-800">
            <div className="space-y-6">
              {/* Company Logo at Top of Sidebar */}
              <div className="bg-white p-3 rounded-xl border border-stone-200/20 shadow-md text-center">
                <img
                  src={displayLogoUrl}
                  alt="Company Logo"
                  className="h-10 sm:h-12 w-auto max-w-[200px] object-contain mx-auto"
                />
              </div>

              {/* Sidebar Navigation Items */}
              <nav className="space-y-1.5 pt-2">
                {/* 1. Dashboard */}
                <button
                  type="button"
                  onClick={() => setActiveSidebarTab('dashboard')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeSidebarTab === 'dashboard'
                      ? 'bg-[#78C21E] text-[#150B3F] shadow-sm'
                      : 'text-stone-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>Dashboard</span>
                </button>

                {/* 2. My Orders */}
                <button
                  type="button"
                  onClick={() => setActiveSidebarTab('orders')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeSidebarTab === 'orders'
                      ? 'bg-[#78C21E] text-[#150B3F] shadow-sm'
                      : 'text-stone-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Package className="w-4 h-4 shrink-0" />
                  <span>My Orders</span>
                </button>

                {/* 3. Tracking */}
                <button
                  type="button"
                  onClick={() => setActiveSidebarTab('tracking')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeSidebarTab === 'tracking'
                      ? 'bg-[#78C21E] text-[#150B3F] shadow-sm'
                      : 'text-stone-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Truck className="w-4 h-4 shrink-0" />
                  <span>Tracking</span>
                </button>

                {/* 4. Setting (Shows profile setting) */}
                <button
                  type="button"
                  onClick={() => setActiveSidebarTab('setting')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeSidebarTab === 'setting'
                      ? 'bg-[#78C21E] text-[#150B3F] shadow-sm'
                      : 'text-stone-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Settings className="w-4 h-4 shrink-0" />
                  <span>Setting</span>
                </button>
              </nav>
            </div>

            {/* LAST ITEM: EXIT BUTTON */}
            <div className="pt-4 border-t border-white/10 mt-auto">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  onClose();
                }}
                className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Exit</span>
              </button>
            </div>
          </div>

          {/* MAIN CONTENT AREA */}
          <div className="flex-1 bg-[#FAF8F5] overflow-y-auto p-6 md:p-8 space-y-6">
            
            {/* Top Bar inside Large Page */}
            <div className="flex items-center justify-between pb-4 border-b border-stone-200">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#150B3F]">
                  {activeSidebarTab === 'dashboard' && 'Account Dashboard'}
                  {activeSidebarTab === 'orders' && 'My Order History'}
                  {activeSidebarTab === 'tracking' && 'Package & Order Tracking'}
                  {activeSidebarTab === 'setting' && 'Profile Settings'}
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Welcome back, <span className="font-semibold text-stone-900">{currentUser.fullName}</span>
                </p>
              </div>

              {/* Close / Return X button */}
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  onClose();
                }}
                className="p-2 text-stone-400 hover:text-stone-700 rounded-full hover:bg-stone-200/70 transition-colors cursor-pointer"
                title="Exit Dashboard"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* TAB 1: DASHBOARD */}
            {activeSidebarTab === 'dashboard' && (() => {
              const dashOrdersCount = userOrders.length;
              const dashGrossSpending = userOrders.reduce((sum, o) => sum + (o.total || 0), 0);
              const dashDiscounts = userOrders.reduce((sum, o) => {
                const diff = o.subtotal && o.total && o.subtotal > o.total ? (o.subtotal - o.total) : 0;
                return sum + (o.discountAmount || diff || 0);
              }, 0);
              const dashRefunds = userOrders
                .filter((o) => o.orderStatus === 'Cancelled' || o.paymentStatus === 'Refunded')
                .reduce((sum, o) => sum + (o.total || 0), 0);
              const dashNetSpending = Math.max(0, dashGrossSpending - dashDiscounts - dashRefunds);

              // Graph Calculations
              const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
              const graphData = monthNames.map((m, idx) => {
                const mOrders = userOrders.filter((o) => {
                  if (!o.createdAt) return idx === 7;
                  const d = new Date(o.createdAt);
                  return d.getMonth() === idx;
                });
                const spend = mOrders.reduce((acc, o) => acc + (o.total || 0), 0);
                return {
                  month: m,
                  spending: spend,
                  orders: mOrders.length,
                };
              });

              const maxSpend = Math.max(...graphData.map((d) => d.spending), 100);
              const graphWidth = 500;
              const graphHeight = 150;
              const pts = graphData.map((d, i) => {
                const x = (i / (graphData.length - 1)) * (graphWidth - 40) + 20;
                const y = graphHeight - 25 - (d.spending / maxSpend) * (graphHeight - 50);
                return { x, y, month: d.month, spending: d.spending, orders: d.orders };
              });

              const pathString = pts.reduce((acc, p, i, a) => {
                if (i === 0) return `M ${p.x} ${p.y}`;
                const prev = a[i - 1];
                const cp1x = prev.x + (p.x - prev.x) / 2;
                const cp1y = prev.y;
                const cp2x = prev.x + (p.x - prev.x) / 2;
                const cp2y = p.y;
                return `${acc} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p.x} ${p.y}`;
              }, '');

              const areaString = `${pathString} L ${pts[pts.length - 1].x} ${graphHeight - 15} L ${pts[0].x} ${graphHeight - 15} Z`;

              return (
                <div className="space-y-6 animate-fade-in">
                  {/* Welcome Banner */}
                  <div className="bg-gradient-to-r from-[#150B3F] to-[#211261] text-white p-6 rounded-2xl shadow-sm relative overflow-hidden">
                    <div className="relative z-10 space-y-2">
                      <span className="inline-block px-3 py-1 bg-[#78C21E] text-[#150B3F] font-extrabold text-[10px] uppercase tracking-wider rounded-full">
                        Verified Account
                      </span>
                      <h3 className="text-xl sm:text-2xl font-bold">
                        Hello, {currentUser.fullName}!
                      </h3>
                      <p className="text-xs text-stone-300 max-w-lg leading-relaxed">
                        Overview of your purchase statistics, orders history, discounts saved, and quick navigation shortcuts.
                      </p>
                    </div>
                  </div>

                  {/* 5 Stats Cards Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                    {/* 1. Orders */}
                    <div className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-2xs space-y-2 relative overflow-hidden group hover:border-[#150B3F] transition-all">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase text-stone-400 tracking-wider">Orders</span>
                        <div className="p-2 rounded-xl bg-purple-50 text-[#150B3F]">
                          <Package className="w-4 h-4" />
                        </div>
                      </div>
                      <div>
                        <div className="text-xl font-black text-[#150B3F]">{dashOrdersCount}</div>
                        <p className="text-[10px] text-stone-500 font-medium">Total Placed</p>
                      </div>
                    </div>

                    {/* 2. Spending */}
                    <div className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-2xs space-y-2 relative overflow-hidden group hover:border-emerald-500 transition-all">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase text-stone-400 tracking-wider">Spending</span>
                        <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                          <TrendingUp className="w-4 h-4" />
                        </div>
                      </div>
                      <div>
                        <div className="text-lg font-black text-emerald-700 truncate">Rs. {dashGrossSpending.toLocaleString()}</div>
                        <p className="text-[10px] text-stone-500 font-medium">Gross Total</p>
                      </div>
                    </div>

                    {/* 3. Discounts */}
                    <div className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-2xs space-y-2 relative overflow-hidden group hover:border-amber-500 transition-all">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase text-stone-400 tracking-wider">Discounts</span>
                        <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                          <Tag className="w-4 h-4" />
                        </div>
                      </div>
                      <div>
                        <div className="text-lg font-black text-amber-700 truncate">Rs. {dashDiscounts.toLocaleString()}</div>
                        <p className="text-[10px] text-stone-500 font-medium">Saved</p>
                      </div>
                    </div>

                    {/* 4. Refunds */}
                    <div className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-2xs space-y-2 relative overflow-hidden group hover:border-rose-500 transition-all">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase text-stone-400 tracking-wider">Refunds</span>
                        <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                          <RotateCcw className="w-4 h-4" />
                        </div>
                      </div>
                      <div>
                        <div className="text-lg font-black text-rose-700 truncate">Rs. {dashRefunds.toLocaleString()}</div>
                        <p className="text-[10px] text-stone-500 font-medium">Returned</p>
                      </div>
                    </div>

                    {/* 5. Net Spending */}
                    <div className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-2xs space-y-2 relative overflow-hidden group hover:border-indigo-500 transition-all col-span-2 sm:col-span-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase text-stone-400 tracking-wider">Net Spending</span>
                        <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                          <Wallet className="w-4 h-4" />
                        </div>
                      </div>
                      <div>
                        <div className="text-lg font-black text-indigo-700 truncate">Rs. {dashNetSpending.toLocaleString()}</div>
                        <p className="text-[10px] text-stone-500 font-medium">Final Paid</p>
                      </div>
                    </div>
                  </div>

                  {/* Graph Card */}
                  <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200/90 shadow-2xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                      <div>
                        <div className="flex items-center space-x-2">
                          <div className="p-1.5 rounded-lg bg-[#78C21E]/20 text-[#150B3F]">
                            <BarChart2 className="w-4 h-4 text-[#150B3F]" />
                          </div>
                          <h4 className="font-extrabold text-[#150B3F] text-sm sm:text-base">Spending & Order Graph</h4>
                        </div>
                        <p className="text-[11px] text-stone-500 mt-0.5">Monthly spending analytics and trend line</p>
                      </div>
                      <div className="flex items-center space-x-3 text-xs">
                        <div className="flex items-center space-x-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#78C21E]"></span>
                          <span className="text-stone-600 font-medium text-[11px]">Monthly Trend</span>
                        </div>
                      </div>
                    </div>

                    {/* SVG Chart */}
                    <div className="relative pt-2">
                      <svg viewBox="0 0 500 150" className="w-full h-40 overflow-visible">
                        <defs>
                          <linearGradient id="spendingGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#78C21E" stopOpacity="0.4" />
                            <stop offset="100%" stopColor="#78C21E" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>

                        {/* Grid Horizontal Lines */}
                        <line x1="20" y1="20" x2="480" y2="20" stroke="#F3F4F6" strokeDasharray="3 3" />
                        <line x1="20" y1="60" x2="480" y2="60" stroke="#F3F4F6" strokeDasharray="3 3" />
                        <line x1="20" y1="100" x2="480" y2="100" stroke="#F3F4F6" strokeDasharray="3 3" />
                        <line x1="20" y1="135" x2="480" y2="135" stroke="#E5E7EB" />

                        {/* Area Fill */}
                        <path d={areaString} fill="url(#spendingGradient)" />

                        {/* Stroke Path */}
                        <path d={pathString} fill="none" stroke="#78C21E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

                        {/* Data Point Nodes */}
                        {pts.map((p, idx) => (
                          <g key={idx} className="group/node cursor-pointer">
                            <circle
                              cx={p.x}
                              cy={p.y}
                              r="4.5"
                              fill="#150B3F"
                              stroke="#78C21E"
                              strokeWidth="2.5"
                              className="transition-all duration-200 group-hover/node:r-6"
                            />
                            {/* X-Axis Month */}
                            <text x={p.x} y="148" textAnchor="middle" className="text-[10px] font-bold fill-stone-400">
                              {p.month}
                            </text>
                          </g>
                        ))}
                      </svg>
                    </div>
                  </div>

                  {/* Shortcuts Sign & Actions */}
                  <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-2xs space-y-3">
                    <div className="flex items-center space-x-2 pb-2 border-b border-stone-100">
                      <div className="w-7 h-7 rounded-lg bg-amber-500/15 flex items-center justify-center text-amber-600 font-bold">
                        <Zap className="w-4 h-4" />
                      </div>
                      <h4 className="font-extrabold text-[#150B3F] text-sm tracking-tight">Shortcuts</h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveSidebarTab('orders')}
                        className="flex items-center justify-between p-3.5 rounded-xl border border-stone-200/80 hover:border-[#78C21E] hover:bg-[#78C21E]/5 transition-all text-left group cursor-pointer"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="p-2.5 rounded-xl bg-emerald-100/80 text-emerald-800">
                            <Package className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-extrabold text-stone-900 group-hover:text-[#150B3F]">My Orders</p>
                            <p className="text-[11px] text-stone-500">Order history & receipts</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-[#78C21E] transition-colors" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveSidebarTab('tracking')}
                        className="flex items-center justify-between p-3.5 rounded-xl border border-stone-200/80 hover:border-[#78C21E] hover:bg-[#78C21E]/5 transition-all text-left group cursor-pointer"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="p-2.5 rounded-xl bg-blue-100/80 text-blue-800">
                            <Truck className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-extrabold text-stone-900 group-hover:text-[#150B3F]">Tracking</p>
                            <p className="text-[11px] text-stone-500">Trace live package</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-[#78C21E] transition-colors" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveSidebarTab('setting')}
                        className="flex items-center justify-between p-3.5 rounded-xl border border-stone-200/80 hover:border-[#78C21E] hover:bg-[#78C21E]/5 transition-all text-left group cursor-pointer"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="p-2.5 rounded-xl bg-purple-100/80 text-purple-800">
                            <Settings className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-extrabold text-stone-900 group-hover:text-[#150B3F]">Setting</p>
                            <p className="text-[11px] text-stone-500">Edit profile & shipping</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-[#78C21E] transition-colors" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* TAB 2: MY ORDERS */}
            {activeSidebarTab === 'orders' && (
              <div className="space-y-4 animate-fade-in">
                {ordersLoading ? (
                  <div className="py-12 text-center text-xs text-stone-500">Loading your order history...</div>
                ) : userOrders.length === 0 ? (
                  <div className="bg-white p-8 rounded-2xl border border-stone-200 text-center space-y-3">
                    <ShoppingBag className="w-10 h-10 text-stone-300 mx-auto" />
                    <h3 className="text-base font-bold text-stone-800">No Orders Found</h3>
                    <p className="text-xs text-stone-500 max-w-sm mx-auto">
                      You haven't placed any orders yet. Once you order, your receipts will show up here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {userOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                          <div>
                            <span className="text-[10px] font-bold text-stone-400 uppercase block">Order Number</span>
                            <span className="text-sm font-extrabold text-[#150B3F]">{ord.orderNumber}</span>
                          </div>
                          <div className="text-right">
                            <span className="inline-block px-3 py-1 rounded-full bg-[#78C21E]/15 text-[#150B3F] text-xs font-bold">
                              {ord.orderStatus}
                            </span>
                          </div>
                        </div>

                        {/* Order Items List */}
                        <div className="space-y-2">
                          {ord.items.map((it, idx) => (
                            <div key={idx} className="flex items-center space-x-3 text-xs">
                              <img
                                src={it.image}
                                alt={it.title}
                                className="w-10 h-10 rounded-lg object-cover border border-stone-200"
                              />
                              <div className="flex-1 truncate">
                                <p className="font-bold text-stone-800 truncate">{it.title}</p>
                                <p className="text-[11px] text-stone-400">
                                  Qty: {it.quantity} &bull; Rs. {it.price.toLocaleString()}
                                </p>
                              </div>
                              <span className="font-bold text-stone-900">
                                Rs. {(it.price * it.quantity).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                          <span className="text-xs text-stone-500 font-medium">
                            Total Amount: <strong className="text-stone-900">Rs. {ord.totalAmount.toLocaleString()}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTrackOrder(ord);
                              setSearchTrackNum(ord.orderNumber);
                              setActiveSidebarTab('tracking');
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-[#150B3F] hover:bg-[#211261] text-[#78C21E] text-xs font-bold transition-all cursor-pointer flex items-center space-x-1"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>Track Package</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: TRACKING */}
            {activeSidebarTab === 'tracking' && (
              <div className="space-y-6 animate-fade-in">
                {/* Search Bar */}
                <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs space-y-2">
                  <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide">
                    Search Order Number
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={searchTrackNum}
                      onChange={(e) => setSearchTrackNum(e.target.value)}
                      placeholder="e.g. INV-2026-8942"
                      className="flex-1 bg-stone-50 border border-stone-200 rounded-xl py-2.5 px-3.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                    />
                    <button
                      type="button"
                      onClick={() => handleSearchTrackingNumber()}
                      className="px-5 py-2.5 bg-[#78C21E] hover:bg-[#68A819] text-[#150B3F] font-bold text-xs rounded-xl uppercase transition-all cursor-pointer flex items-center space-x-1"
                    >
                      <Search className="w-4 h-4" />
                      <span>Search</span>
                    </button>
                  </div>
                  {trackSearchError && (
                    <p className="text-xs text-rose-600 font-medium pt-1">{trackSearchError}</p>
                  )}
                </div>

                {/* Active Tracked Order Timeline */}
                {activeTrackOrder ? (
                  <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-stone-100">
                      <div>
                        <span className="text-[10px] font-bold text-stone-400 uppercase block">Live Tracking Order</span>
                        <h3 className="text-lg font-extrabold text-[#150B3F]">{activeTrackOrder.orderNumber}</h3>
                      </div>
                      <div className="text-right">
                        <span className="px-3 py-1 rounded-full bg-[#78C21E] text-[#150B3F] text-xs font-bold">
                          {activeTrackOrder.orderStatus}
                        </span>
                      </div>
                    </div>

                    {/* Timeline Tracker Steps */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-stone-500 uppercase tracking-wide">Shipment Status Timeline</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {statusSteps.map((step, idx) => {
                          const currentStepIdx = getStepIndex(activeTrackOrder.orderStatus);
                          const isCompleted = idx <= currentStepIdx;
                          return (
                            <div
                              key={step}
                              className={`p-3 rounded-xl border text-xs flex items-center space-x-2 ${
                                isCompleted
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-bold'
                                  : 'bg-stone-50 border-stone-200 text-stone-400 font-normal'
                              }`}
                            >
                              <CheckCircle className={`w-4 h-4 shrink-0 ${isCompleted ? 'text-emerald-600' : 'text-stone-300'}`} />
                              <span className="truncate">{step}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Shipping Address Summary */}
                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 text-xs text-stone-700 space-y-1">
                      <p className="font-bold text-stone-900">Destination Address:</p>
                      <p>{activeTrackOrder.shippingAddress}, {activeTrackOrder.city}</p>
                      <p className="text-stone-500">Recipient: {activeTrackOrder.customerName} ({activeTrackOrder.customerPhone})</p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white p-8 rounded-2xl border border-stone-200 text-center space-y-2">
                    <Truck className="w-10 h-10 text-stone-300 mx-auto" />
                    <p className="text-xs text-stone-500">
                      Enter an Order Number above or select an order from "My Orders" to view live tracking details.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: SETTING (PROFILE SETTINGS FORM) */}
            {activeSidebarTab === 'setting' && (
              <div className="bg-white p-6 md:p-8 rounded-2xl border border-stone-200 shadow-2xs space-y-6 animate-fade-in">
                <div className="pb-2 border-b border-stone-100">
                  <h3 className="text-base font-bold text-stone-900">Edit Profile &amp; Shipping Details</h3>
                  <p className="text-xs text-stone-500">Update your account information for future orders.</p>
                </div>

                {successMsg && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-medium flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-medium">
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleUpdateProfileSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-white border border-stone-200 rounded-md py-2.5 px-3.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white border border-stone-200 rounded-md py-2.5 px-3.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+92 300 1234567"
                      className="w-full bg-white border border-stone-200 rounded-md py-2.5 px-3.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                        City
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Lahore"
                        className="w-full bg-white border border-stone-200 rounded-md py-2.5 px-3.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                        Postal Code
                      </label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="54000"
                        className="w-full bg-white border border-stone-200 rounded-md py-2.5 px-3.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                      Shipping Address
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House / Street Address"
                      className="w-full bg-white border border-stone-200 rounded-md py-2.5 px-3.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-8 py-3 rounded-md bg-[#78C21E] hover:bg-[#68A819] text-[#150B3F] font-bold text-xs uppercase tracking-wider transition-all shadow-xs cursor-pointer flex items-center space-x-1"
                    >
                      <Save className="w-4 h-4" />
                      <span>{loading ? 'Saving...' : 'Save Settings'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // STANDARD MODAL (Logged Out / Compact View)
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden animate-scale-in border border-stone-100 my-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-700 rounded-full hover:bg-stone-100 transition-colors cursor-pointer z-10"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-8 sm:p-10 space-y-6">
          {/* Top Medzar Brand Logo - Exact Match to Header Logo */}
          <div className="flex flex-col items-center justify-center pt-2 pb-2">
            <img
              src={displayLogoUrl}
              alt="Medzar Cosmaceutics Logo"
              className="h-12 sm:h-14 w-auto max-w-[240px] object-contain mx-auto"
            />
          </div>

          {currentUser ? (
            /* Logged In Profile View - Small Card */
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                <div className="flex items-center space-x-3">
                  <div className="w-11 h-11 rounded-full bg-[#150B3F] text-[#78C21E] font-extrabold text-base flex items-center justify-center shrink-0 shadow-sm border border-[#78C21E]/30">
                    {currentUser.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-stone-900">{currentUser.fullName}</h3>
                    <p className="text-xs text-stone-500">{currentUser.email}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(true);
                    setActiveSidebarTab('setting');
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-black hover:bg-stone-800 transition-all flex items-center space-x-1 cursor-pointer shadow-2xs"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
              </div>

              {/* Profile Details Summary */}
              <div className="space-y-4 text-xs text-stone-700 bg-stone-50/80 p-4 rounded-xl border border-stone-200/80">
                <div className="flex items-center space-x-3 pb-2 border-b border-stone-200/60">
                  <User className="w-4 h-4 text-[#78C21E] shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase text-stone-400 block font-bold">Full Name</span>
                    <span className="font-semibold text-stone-900">{currentUser.fullName}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-3 pb-2 border-b border-stone-200/60">
                  <Mail className="w-4 h-4 text-[#78C21E] shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase text-stone-400 block font-bold">Email Address</span>
                    <span className="font-semibold text-stone-900">{currentUser.email}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-3 pb-2 border-b border-stone-200/60">
                  <Phone className="w-4 h-4 text-[#78C21E] shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase text-stone-400 block font-bold">Phone Number</span>
                    <span className="font-semibold text-stone-900">{currentUser.phone || 'Not provided'}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <MapPin className="w-4 h-4 text-[#78C21E] shrink-0" />
                  <div>
                    <span className="text-[10px] uppercase text-stone-400 block font-bold">Shipping Address</span>
                    <span className="font-semibold text-stone-900">
                      {currentUser.address
                        ? `${currentUser.address}${currentUser.city ? `, ${currentUser.city}` : ''}`
                        : 'No saved address'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2">
                <button
                  onClick={onLogout}
                  className="w-full bg-stone-100 hover:bg-rose-50 text-rose-700 border border-stone-200 hover:border-rose-200 py-2.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-600" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : viewMode === 'forgot' ? (
            /* Forgot Password OTP Flow */
            <div className="space-y-5">
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('auth');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="p-1 text-stone-400 hover:text-stone-800 rounded-full hover:bg-stone-100 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h2 className="text-xl sm:text-2xl font-bold text-[#78C21E]">
                  Reset Password via OTP
                </h2>
              </div>

              {successMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 font-medium flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 font-medium">
                  {errorMsg}
                </div>
              )}

              {forgotStep === 1 ? (
                /* Step 1: Enter Gmail for OTP */
                <form onSubmit={handleSendOTP} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                      EMAIL ADDRESS
                    </label>
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="e.g. store@codendsolutions.com"
                      className="w-full bg-white border border-stone-200 rounded-md py-3 px-3.5 text-xs sm:text-sm text-stone-800 focus:outline-none focus:border-[#78C21E] focus:ring-1 focus:ring-[#78C21E] transition-all"
                      required
                    />
                    <p className="text-[11px] text-stone-400 mt-1">
                      Enter your registered Gmail/email address. We will send a 6-digit OTP code to verify your identity.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-auto px-10 py-2.5 mx-auto block rounded-md bg-[#78C21E] hover:bg-[#68A819] text-[#150B3F] font-extrabold text-xs uppercase tracking-wider transition-all shadow-xs cursor-pointer mt-2"
                  >
                    {loading ? 'SENDING OTP...' : 'SEND OTP'}
                  </button>
                </form>
              ) : (
                /* Step 2: Enter OTP & New Password */
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                      6-DIGIT OTP CODE
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="e.g. 123456"
                      className="w-full bg-white border border-stone-200 rounded-md py-3 px-3.5 text-center text-lg font-mono font-bold tracking-widest text-stone-800 focus:outline-none focus:border-[#78C21E] focus:ring-1 focus:ring-[#78C21E] transition-all"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                      NEW PASSWORD
                    </label>
                    <div className="relative">
                      <input
                        type={showForgotNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password"
                        className="w-full bg-white border border-stone-200 rounded-md py-3 pl-3.5 pr-10 text-xs sm:text-sm text-stone-800 focus:outline-none focus:border-[#78C21E] focus:ring-1 focus:ring-[#78C21E] transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer p-1"
                        title={showForgotNewPassword ? 'Hide password' : 'Show password'}
                      >
                        {showForgotNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-auto px-10 py-2.5 mx-auto block rounded-md bg-[#78C21E] hover:bg-[#68A819] text-[#150B3F] font-extrabold text-xs uppercase tracking-wider transition-all shadow-xs cursor-pointer mt-2"
                  >
                    {loading ? 'RESETTING...' : 'RESET PASSWORD'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setForgotStep(1)}
                    className="text-xs text-stone-500 hover:text-stone-800 block mx-auto text-center cursor-pointer transition-colors pt-1"
                  >
                    Resend OTP Code
                  </button>
                </form>
              )}
            </div>
          ) : (
            /* Logged Out View - Title in Green, Buttons in Blue */
            <div>
              {/* Header Row: Title on Left in Green, Toggle Button in Blue on Top Right */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl sm:text-2xl font-bold text-[#78C21E]">
                  {activeTab === 'login' ? 'Login' : 'Create An Account'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(activeTab === 'login' ? 'register' : 'login');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="bg-[#60A5FA] hover:bg-[#3B82F6] text-white px-4 py-2 rounded-md text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-2xs"
                >
                  {activeTab === 'login' ? 'CREATE AN ACCOUNT' : 'LOG IN'}
                </button>
              </div>

              {successMsg && (
                <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 font-medium flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 font-medium">
                  {errorMsg}
                </div>
              )}

              {activeTab === 'login' ? (
                /* Login Form */
                <form onSubmit={handleLoginSubmit} className="space-y-5">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                      EMAIL ADDRESS
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="store@codendsolutions.com"
                      className="w-full bg-white border border-stone-200 rounded-md py-3 px-3.5 text-xs sm:text-sm text-stone-800 focus:outline-none focus:border-[#78C21E] focus:ring-1 focus:ring-[#78C21E] transition-all"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                      PASSWORD
                    </label>
                    <div className="relative">
                      <input
                        type={showLoginPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-white border border-stone-200 rounded-md py-3 pl-3.5 pr-10 text-xs sm:text-sm text-stone-800 focus:outline-none focus:border-[#78C21E] focus:ring-1 focus:ring-[#78C21E] transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer p-1"
                        title={showLoginPassword ? 'Hide password' : 'Show password'}
                      >
                        {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me Switch Row in Brand Green */}
                  <div className="flex items-center justify-between pt-1 pb-1">
                    <div>
                      <span className="block text-xs font-bold text-stone-700 uppercase tracking-wide">
                        Remember Me
                      </span>
                      <span className="text-[11px] text-stone-400">
                        Keep me logged in for two weeks.
                      </span>
                    </div>

                    {/* Toggle Switch */}
                    <button
                      type="button"
                      onClick={() => setRememberMe(!rememberMe)}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer flex items-center ${
                        rememberMe ? 'bg-[#78C21E]' : 'bg-stone-300'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                          rememberMe ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Green LOG IN Button */}
                  <div className="pt-2 text-center">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-auto px-12 py-2.5 mx-auto block rounded-md bg-[#78C21E] hover:bg-[#68A819] text-[#150B3F] font-extrabold text-xs uppercase tracking-wider transition-all shadow-xs cursor-pointer"
                    >
                      {loading ? 'LOGGING IN...' : 'LOG IN'}
                    </button>
                  </div>

                  {/* Red Clickable Forgot Password Link */}
                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode('forgot');
                        setForgotStep(1);
                        setForgotEmail(email || 'store@codendsolutions.com');
                        setErrorMsg('');
                        setSuccessMsg('');
                      }}
                      className="text-rose-600 hover:text-rose-700 hover:underline text-xs font-semibold cursor-pointer block mx-auto transition-colors"
                    >
                      Forgot password?
                    </button>
                  </div>
                </form>
              ) : (
                /* Register Form with Green Button */
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                      FULL NAME *
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Store Admin"
                      className="w-full bg-white border border-stone-200 rounded-md py-2.5 px-3.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                      EMAIL ADDRESS *
                    </label>
                    <input
                      type="email"
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      placeholder="e.g. store@codendsolutions.com"
                      className="w-full bg-white border border-stone-200 rounded-md py-2.5 px-3.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                      PASSWORD *
                    </label>
                    <div className="relative">
                      <input
                        type={showRegisterPassword ? 'text' : 'password'}
                        value={registerPassword}
                        onChange={(e) => setRegisterPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-white border border-stone-200 rounded-md py-2.5 pl-3.5 pr-10 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer p-1"
                        title={showRegisterPassword ? 'Hide password' : 'Show password'}
                      >
                        {showRegisterPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                        PHONE NUMBER
                      </label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+92 300 1234567"
                        className="w-full bg-white border border-stone-200 rounded-md py-2.5 px-3.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                        CITY
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Lahore"
                        className="w-full bg-white border border-stone-200 rounded-md py-2.5 px-3.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wide mb-1.5">
                      SHIPPING ADDRESS
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House / Street Address"
                      className="w-full bg-white border border-stone-200 rounded-md py-2.5 px-3.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                    />
                  </div>

                  {/* Green CREATE ACCOUNT Button */}
                  <div className="pt-2 text-center">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-auto px-12 py-2.5 mx-auto block rounded-md bg-[#78C21E] hover:bg-[#68A819] text-[#150B3F] font-extrabold text-xs uppercase tracking-wider transition-all shadow-xs cursor-pointer"
                    >
                      {loading ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
