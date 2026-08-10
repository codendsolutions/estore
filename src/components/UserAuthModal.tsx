import { useState, FormEvent, ChangeEvent, useEffect, useRef } from 'react';
import { CustomerUser, Order, OrderStatus } from '../types';
import { useToast } from '../context/ToastContext';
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
  ShieldCheck,
  Camera,
  Upload,
  Trash2,
  Plus,
  Minus,
  AlertCircle,
  ArrowRight,
  Info,
  Printer,
  FileText,
  Download,
} from 'lucide-react';

interface UserAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: CustomerUser | null;
  onLoginSuccess: (user: CustomerUser, source?: 'login' | 'register') => void;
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
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');

  const [viewMode, setViewMode] = useState<'auth' | 'forgot'>('auth');

  // Sidebar navigation for Large Page view
  const [activeSidebarTab, setActiveSidebarTab] = useState<'dashboard' | 'orders' | 'tracking' | 'setting' | 'recycle'>('dashboard');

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
  const [billingAddress, setBillingAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Orders, Tracking and Recycle Bin data for Large Page View
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [recycledOrders, setRecycledOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [searchTrackNum, setSearchTrackNum] = useState('');
  const [activeTrackOrder, setActiveTrackOrder] = useState<Order | null>(null);
  const [trackSearchError, setTrackSearchError] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState<boolean>(false);

  // Modals for Order View & Edit
  const [selectedViewOrder, setSelectedViewOrder] = useState<Order | null>(null);
  const [selectedEditOrder, setSelectedEditOrder] = useState<Order | null>(null);
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  // Multi-step Edit Order & Add Product States
  const [editStep, setEditStep] = useState<number>(1);
  const [editOrderItems, setEditOrderItems] = useState<any[]>([]);
  const [availableProducts, setAvailableProducts] = useState<any[]>([]);
  const [productSearch, setProductSearch] = useState<string>('');
  const [showRefundNotice, setShowRefundNotice] = useState<boolean>(false);

  // Sync profile fields if currentUser changes and ensure sidebar view is active
  useEffect(() => {
    if (currentUser) {
      setIsEditing(true);
      setActiveSidebarTab('dashboard');
      setFullName(currentUser.fullName || '');
      setEmail(currentUser.email || '');
      setPhone(currentUser.phone || '');
      setAddress(currentUser.address || '');
      setBillingAddress(currentUser.billingAddress || '');
      setCity(currentUser.city || '');
      setPostalCode(currentUser.postalCode || '');
      setAvatarUrl(currentUser.avatarUrl || '');
      setIsProfileEditing(false);
    }
  }, [currentUser, isOpen]);

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg('Image size must be less than 5MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Fetch orders when user is logged in and Large Page is open
  const fetchUserOrders = async (isSilent = false) => {
    if (!currentUser?.email) return;
    if (!isSilent) setOrdersLoading(true);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(currentUser.email)}`);
      if (res.ok) {
        const data = await res.json();
        const ordersList: Order[] = Array.isArray(data) ? data : [];
        
        // Filter out items that are currently in recycledOrders locally
        const recycledIds = new Set(recycledOrders.map((r) => r.id));
        const activeOrdersList = ordersList.filter((o) => !recycledIds.has(o.id));

        setUserOrders(activeOrdersList);

        // Keep activeTrackOrder in sync with live status updates if already selected
        if (activeTrackOrder) {
          const updatedTracked = ordersList.find(
            (o) => o.id === activeTrackOrder.id || o.orderNumber === activeTrackOrder.orderNumber
          );
          if (updatedTracked) {
            setActiveTrackOrder(updatedTracked);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load user orders:', err);
    } finally {
      if (!isSilent) setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser && isEditing) {
      fetchUserOrders();
      // Real-time status update polling every 3 seconds
      const timer = setInterval(() => {
        fetchUserOrders(true);
      }, 3000);
      return () => clearInterval(timer);
    }
  }, [currentUser, isEditing, recycledOrders]);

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
        setIsEditing(true);
        setActiveSidebarTab('dashboard');
        onLoginSuccess(data.user, 'login');
      } else {
        const err = data.error || 'Login failed. Please check your credentials.';
        setErrorMsg(err);
        showToast({
          type: 'error',
          title: 'Login Error',
          message: err,
        });
      }
    } catch (err) {
      const msg = 'Server connection error. Please try again.';
      setErrorMsg(msg);
      showToast({
        type: 'error',
        title: 'Network Error',
        message: msg,
      });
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
        onLoginSuccess(data.user, 'register');
        onClose();
      } else {
        const err = data.error || 'Registration failed.';
        setErrorMsg(err);
        showToast({
          type: 'error',
          title: 'Registration Error',
          message: err,
        });
      }
    } catch (err) {
      const msg = 'Server connection error. Please try again.';
      setErrorMsg(msg);
      showToast({
        type: 'error',
        title: 'Network Error',
        message: msg,
      });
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
        const msg = data.message || 'OTP code sent to your email!';
        setSuccessMsg(msg);
        showToast({
          type: 'info',
          title: 'OTP Sent 🔑',
          message: msg,
        });
      } else {
        const err = data.error || 'Failed to send OTP. Please check email address.';
        setErrorMsg(err);
        showToast({
          type: 'error',
          title: 'Error',
          message: err,
        });
      }
    } catch (err) {
      const msg = 'Server connection error. Please try again.';
      setErrorMsg(msg);
      showToast({
        type: 'error',
        title: 'Network Error',
        message: msg,
      });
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
        showToast({
          type: 'success',
          title: 'Password Reset Successful',
          message: 'Your password has been reset. Please sign in with your new password.',
        });
      } else {
        const err = data.error || 'Invalid OTP code or reset failed.';
        setErrorMsg(err);
        showToast({
          type: 'error',
          title: 'Reset Failed',
          message: err,
        });
      }
    } catch (err) {
      const msg = 'Server connection error. Please try again.';
      setErrorMsg(msg);
      showToast({
        type: 'error',
        title: 'Network Error',
        message: msg,
      });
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
          billingAddress,
          city,
          postalCode,
          avatarUrl,
        }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        onLoginSuccess(data.user);
        setSuccessMsg('Profile updated successfully!');
        setIsProfileEditing(false);
        showToast({
          type: 'success',
          title: 'Profile Updated',
          message: 'Your profile details have been saved.',
        });
      } else {
        const err = data.error || 'Failed to update profile.';
        setErrorMsg(err);
        showToast({
          type: 'error',
          title: 'Update Error',
          message: err,
        });
      }

    } catch (err) {
      setErrorMsg('Server connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchTrackingNumber = async (numToSearch?: string) => {
    const q = (numToSearch || searchTrackNum).trim();
    if (!q) {
      setTrackSearchError('Please enter an Order Number (e.g., INV-2026-8942).');
      setActiveTrackOrder(null);
      return;
    }
    setTrackSearchError('');

    // Check local userOrders / recycledOrders first
    const matchedLocal = [...userOrders, ...recycledOrders].find(
      (o) => o.orderNumber.toLowerCase() === q.toLowerCase() || o.id.toLowerCase() === q.toLowerCase()
    );

    if (matchedLocal) {
      setActiveTrackOrder(matchedLocal);
      return;
    }

    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setActiveTrackOrder(data[0]);
        } else {
          setActiveTrackOrder(null);
          setTrackSearchError('No matching order found for this Order Number.');
        }
      } else {
        setActiveTrackOrder(null);
        setTrackSearchError('Order not found. Please verify your Order Number (e.g. INV-2026-8942).');
      }
    } catch (err) {
      setActiveTrackOrder(null);
      setTrackSearchError('Failed to search order tracking.');
    }
  };

  // Soft Delete Order -> Move to Recycle Bin
  const handleDeleteOrder = async (orderId: string) => {
    const target = userOrders.find((o) => o.id === orderId);
    if (!target) return;

    setUserOrders((prev) => prev.filter((o) => o.id !== orderId));
    setRecycledOrders((prev) => [target, ...prev]);

    try {
      await fetch(`/api/orders/${orderId}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Delete order error:', err);
    }
  };

  // Restore Order from Recycle Bin
  const handleRestoreOrder = (orderId: string) => {
    const target = recycledOrders.find((o) => o.id === orderId);
    if (!target) return;

    setRecycledOrders((prev) => prev.filter((o) => o.id !== orderId));
    setUserOrders((prev) => [target, ...prev]);
  };

  // Permanent Delete Order from Recycle Bin
  const handlePermanentDelete = (orderId: string) => {
    setRecycledOrders((prev) => prev.filter((o) => o.id !== orderId));
  };

  // Download & Print Invoice Handler
  const handleDownloadInvoice = (order: Order) => {
    const invNum = order.orderNumber.replace(/^(ODR|ORD)-?/i, 'INV-');
    const dateStr = new Date(order.createdAt).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const itemsHtml = (order.items || []).map((it) => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${it.title}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e5e7eb; text-align: center; font-weight: bold;">${it.quantity}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e5e7eb; text-align: right;">Rs. ${it.price.toLocaleString()}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: bold;">Rs. ${(it.price * it.quantity).toLocaleString()}</td>
      </tr>
    `).join('');

    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Sales Invoice - ${invNum}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 30px; color: #1f2937; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #150B3F; padding-bottom: 16px; margin-bottom: 20px; }
    .title { font-size: 20px; font-weight: 800; color: #150B3F; }
    .badge { background: #d1fae5; color: #065f46; padding: 4px 12px; border-radius: 9999px; font-weight: 800; font-size: 11px; text-transform: uppercase; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; background: #f9fafb; border: 1px solid #e5e7eb; padding: 16px; border-radius: 12px; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; }
    th { background: #150B3F; color: white; text-align: left; padding: 10px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
    .subtotal-box { margin-top: 20px; padding-top: 12px; border-top: 1px solid #e5e7eb; display: flex; justify-content: space-between; font-size: 14px; font-weight: 800; color: #150B3F; }
    .footer { text-align: center; margin-top: 40px; font-size: 11px; color: #6b7280; border-top: 1px solid #f3f4f6; padding-top: 16px; }
    @media print {
      body { margin: 0; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="title">Sales Invoice # ${invNum}</div>
      <div style="font-size: 12px; color: #6b7280; margin-top: 4px;">Invoice No: ${invNum}</div>
      <div style="font-size: 12px; color: #6b7280;">Date: ${dateStr}</div>
    </div>
    <div style="text-align: right;">
      <span class="badge">Order Completed & Delivered</span>
      <div style="font-size: 11px; color: #9ca3af; margin-top: 6px; font-family: monospace;">Tracking: ${order.trackingCode || `EXP-${order.orderNumber.replace(/[^0-9]/g, '')}`}</div>
    </div>
  </div>

  <div class="grid">
    <div>
      <div style="font-size: 10px; font-weight: 800; color: #9ca3af; text-transform: uppercase; margin-bottom: 4px;">Customer Information</div>
      <div style="font-weight: 700; color: #111827;">${order.customerName}</div>
      <div style="font-size: 12px; color: #4b5563;">${order.customerPhone}</div>
      <div style="font-size: 12px; color: #4b5563;">${order.shippingAddress}, ${order.city}</div>
    </div>
    <div style="text-align: right;">
      <div style="font-size: 10px; font-weight: 800; color: #9ca3af; text-transform: uppercase; margin-bottom: 4px;">Payment Details</div>
      <div style="font-weight: 700; color: #047857;">Status: Paid & Delivered</div>
      <div style="font-size: 12px; color: #4b5563;">Method: ${order.paymentMethod || 'Cash on Delivery / Online'}</div>
      <div style="font-size: 12px; color: #4b5563;">Verified Official Receipt</div>
    </div>
  </div>

  <div style="font-size: 11px; font-weight: 800; color: #9ca3af; text-transform: uppercase; margin-bottom: 6px;">Ordered Items</div>
  <table>
    <thead>
      <tr>
        <th>Item Description</th>
        <th style="text-align: center;">Qty</th>
        <th style="text-align: right;">Unit Price</th>
        <th style="text-align: right;">Total</th>
      </tr>
    </thead>
    <tbody>
      ${itemsHtml}
    </tbody>
  </table>

  <div class="subtotal-box">
    <span>Grand Total Paid:</span>
    <span>Rs. ${order.totalAmount.toLocaleString()}</span>
  </div>

  <div class="footer">
    Thank you for your order! Velvet & Vow Cosmetics - Official Tax Invoice Receipt
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 200);
    };
  </script>
</body>
</html>`;

    // 1. Trigger automatic file download
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Invoice_${invNum}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    // 2. Open printable view window if popup allowed
    try {
      const printWin = window.open('', '_blank');
      if (printWin) {
        printWin.document.write(htmlContent);
        printWin.document.close();
      } else {
        window.print();
      }
    } catch {
      window.print();
    }
  };

  // Open Edit Order Modal
  const handleOpenEditOrder = (ord: Order) => {
    if (['delivered', 'completed'].includes((ord.orderStatus || '').toLowerCase())) {
      setSelectedViewOrder(ord);
      return;
    }
    setSelectedEditOrder(ord);
    setEditPhone(ord.customerPhone || '');
    setEditAddress(ord.shippingAddress || '');
    setEditCity(ord.city || '');
    setEditNotes(ord.notes || '');
    setEditStep(1);
    setShowRefundNotice(false);
    setProductSearch('');

    const initialItems = (ord.items || []).map((it) => ({
      ...it,
      isOriginal: true,
    }));
    setEditOrderItems(initialItems);

    fetch('/api/products')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setAvailableProducts(data);
      })
      .catch((err) => console.error('Failed to load catalog products:', err));
  };

  const handleAddProductToOrder = (prod: any) => {
    setEditOrderItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === prod.id || i.title === prod.title);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      } else {
        return [
          ...prev,
          {
            productId: prod.id,
            title: prod.title,
            price: prod.price,
            quantity: 1,
            image: prod.image,
            isOriginal: false,
          },
        ];
      }
    });
  };

  const handleUpdateItemQuantity = (index: number, delta: number) => {
    const item = editOrderItems[index];
    if (item.isOriginal && delta < 0) {
      setShowRefundNotice(true);
      return;
    }
    setEditOrderItems((prev) => {
      const copy = [...prev];
      const target = copy[index];
      const newQty = target.quantity + delta;
      if (newQty <= 0) {
        if (target.isOriginal) {
          setShowRefundNotice(true);
          return prev;
        }
        return prev.filter((_, i) => i !== index);
      }
      copy[index] = { ...target, quantity: newQty };
      return copy;
    });
  };

  const handleRemoveItem = (index: number) => {
    const item = editOrderItems[index];
    if (item.isOriginal) {
      setShowRefundNotice(true);
    } else {
      setEditOrderItems((prev) => prev.filter((_, i) => i !== index));
    }
  };

  // Save Edited Order
  const handleSaveEditOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEditOrder) return;

    setEditSaving(true);
    try {
      const cleanItems = editOrderItems.map(({ isOriginal, ...rest }) => rest);
      const subtotal = cleanItems.reduce((sum, it) => sum + (it.price * it.quantity), 0);
      const shippingFee = selectedEditOrder.shippingFee || 0;
      const totalAmount = subtotal + shippingFee;

      const res = await fetch(`/api/orders/${selectedEditOrder.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerPhone: editPhone,
          shippingAddress: editAddress,
          city: editCity,
          notes: editNotes,
          items: cleanItems,
          subtotal,
          totalAmount,
        }),
      });

      const updatedData = res.ok ? await res.json() : null;

      setUserOrders((prev) =>
        prev.map((o) =>
          o.id === selectedEditOrder.id
            ? {
                ...o,
                customerPhone: editPhone,
                shippingAddress: editAddress,
                city: editCity,
                notes: editNotes,
                items: cleanItems,
                subtotal,
                totalAmount,
                ...(updatedData || {}),
              }
            : o
        )
      );

      setSelectedEditOrder(null);
    } catch (err) {
      console.error('Save edit order error:', err);
    } finally {
      setEditSaving(false);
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
      <div className="fixed inset-0 z-50 overflow-hidden bg-stone-900/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 md:p-6">
        <div className="relative w-full max-w-6xl h-[90vh] max-h-[850px] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row border border-stone-200 animate-scale-in">
          
          {/* LEFT SIDEBAR */}
          <div className="w-full md:w-56 lg:w-60 bg-[#150B3F] text-white flex flex-col justify-between shrink-0 p-4 border-r border-stone-800 overflow-y-auto">
            <div className="space-y-4">
              {/* Company Logo at Top of Sidebar */}
              <div className="bg-white p-2.5 rounded-xl border border-stone-200/20 shadow-md text-center">
                <img
                  src={displayLogoUrl}
                  alt="Company Logo"
                  className="h-9 sm:h-10 w-auto max-w-[180px] object-contain mx-auto"
                />
              </div>

              {/* Sidebar Navigation Items */}
              <nav className="space-y-1 pt-1">
                {/* 1. Dashboard */}
                <button
                  type="button"
                  onClick={() => setActiveSidebarTab('dashboard')}
                  className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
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
                  className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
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
                  className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeSidebarTab === 'tracking'
                      ? 'bg-[#78C21E] text-[#150B3F] shadow-sm'
                      : 'text-stone-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Truck className="w-4 h-4 shrink-0" />
                  <span>Tracking</span>
                </button>

                {/* 5. Recycle Bin */}
                <button
                  type="button"
                  onClick={() => setActiveSidebarTab('recycle')}
                  className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeSidebarTab === 'recycle'
                      ? 'bg-[#78C21E] text-[#150B3F] shadow-sm'
                      : 'text-stone-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>Recycle Bin</span>
                  {recycledOrders.length > 0 && (
                    <span className="ml-auto px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold">
                      {recycledOrders.length}
                    </span>
                  )}
                </button>
              </nav>
            </div>

            {/* LAST ITEM: LOGOUT BUTTON */}
            <div className="pt-3 border-t border-white/10 mt-auto">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  onLogout();
                }}
                className="w-full flex items-center justify-center space-x-2 px-3.5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-sm"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* MAIN CONTENT AREA */}
          <div className="flex-1 flex flex-col h-full bg-[#FAF8F5] overflow-hidden">
            
            {/* Top Bar inside Large Page - FIXED HEADER */}
            <div className="shrink-0 flex items-center justify-between px-4 py-3.5 md:px-6 md:py-4 border-b border-stone-200/90 bg-[#FAF8F5] z-10 shadow-2xs">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#150B3F]">
                  {activeSidebarTab === 'dashboard' && 'Dashboard'}
                  {activeSidebarTab === 'orders' && 'My Orders'}
                  {activeSidebarTab === 'tracking' && 'Order Tracking'}
                  {activeSidebarTab === 'setting' && 'Profile'}
                  {activeSidebarTab === 'recycle' && 'Recycle Bin'}
                </h2>
                {activeSidebarTab === 'dashboard' && (
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Welcome back, <span className="font-semibold text-stone-900">{currentUser.fullName}</span>
                  </p>
                )}
              </div>

              {/* Right Side Header Controls: Verified Badge (Dashboard only) & Close Button */}
              <div className="flex items-center space-x-2 sm:space-x-3">
                {activeSidebarTab === 'dashboard' && (
                  <div className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-[#78C21E]/15 border border-[#78C21E]/30 text-[#150B3F] font-black text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#78C21E] shrink-0" />
                    <span>Verified</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    onClose();
                  }}
                  className="p-1.5 text-stone-400 hover:text-stone-700 rounded-full hover:bg-stone-200/70 transition-colors cursor-pointer"
                  title="Exit Dashboard"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* SCROLLABLE CONTENT BODY */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 md:p-6 space-y-5">

            {/* TAB 1: DASHBOARD */}
            {activeSidebarTab === 'dashboard' && (() => {
              const dashOrdersCount = userOrders.length;
              const dashGrossSpending = userOrders.reduce((sum, o) => sum + (o.totalAmount ?? (o as any).total ?? 0), 0);
              const dashDiscounts = userOrders.reduce((sum, o) => {
                const itemSum = (o.items || []).reduce((iSum, it) => iSum + (it.price * it.quantity), 0);
                const orderTotal = o.totalAmount ?? (o as any).total ?? 0;
                const sub = o.subtotal || itemSum;
                const calcDisc = sub > orderTotal ? (sub - orderTotal) : 0;
                return sum + ((o as any).discountAmount || calcDisc || 0);
              }, 0);
              const dashRefunds = userOrders
                .filter((o) => o.orderStatus === 'Cancelled' || o.paymentStatus === 'Refunded' || (o.paymentStatus as any) === 'refunded')
                .reduce((sum, o) => sum + (o.totalAmount ?? (o as any).total ?? 0), 0);
              const dashNetSpending = Math.max(0, dashGrossSpending - dashRefunds);

              // Graph Calculations
              const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
              const graphData = monthNames.map((m, idx) => {
                const mOrders = userOrders.filter((o) => {
                  if (!o.createdAt) return idx === 7;
                  const d = new Date(o.createdAt);
                  return d.getMonth() === idx;
                });
                const spend = mOrders.reduce((acc, o) => acc + (o.totalAmount ?? (o as any).total ?? 0), 0);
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
                <div className="space-y-5 animate-fade-in">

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

                  {/* Graph Card with Integrated Shortcuts Icons */}
                  <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200/90 shadow-2xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
                      <div>
                        <div className="flex items-center space-x-2">
                          <div className="p-1.5 rounded-lg bg-[#78C21E]/20 text-[#150B3F]">
                            <BarChart2 className="w-4 h-4 text-[#150B3F]" />
                          </div>
                          <h4 className="font-extrabold text-[#150B3F] text-sm sm:text-base">Spending & Order Graph</h4>
                        </div>
                        <p className="text-[11px] text-stone-500 mt-0.5">Monthly spending analytics and trend line</p>
                      </div>

                      {/* Integrated Shortcuts Icons */}
                      <div className="flex items-center space-x-1.5 bg-stone-50 p-1.5 rounded-xl border border-stone-200/80">
                        <span className="text-[10px] font-extrabold uppercase text-stone-400 px-1.5 flex items-center space-x-1">
                          <Zap className="w-3.5 h-3.5 text-amber-500" />
                          <span className="hidden sm:inline">Shortcuts:</span>
                        </span>

                        {/* Shortcut 1: My Orders */}
                        <button
                          type="button"
                          onClick={() => setActiveSidebarTab('orders')}
                          title="My Orders"
                          className="p-2.5 rounded-xl bg-white hover:bg-[#78C21E] text-stone-700 hover:text-[#150B3F] border border-stone-200 hover:border-[#78C21E] shadow-2xs transition-all cursor-pointer group relative flex items-center justify-center"
                        >
                          <Package className="w-4 h-4" />
                          <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-stone-900 text-white text-[10px] font-bold py-0.5 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-20 shadow-md">
                            My Orders
                          </span>
                        </button>

                        {/* Shortcut 2: Tracking */}
                        <button
                          type="button"
                          onClick={() => setActiveSidebarTab('tracking')}
                          title="Tracking"
                          className="p-2.5 rounded-xl bg-white hover:bg-[#78C21E] text-stone-700 hover:text-[#150B3F] border border-stone-200 hover:border-[#78C21E] shadow-2xs transition-all cursor-pointer group relative flex items-center justify-center"
                        >
                          <Truck className="w-4 h-4" />
                          <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-stone-900 text-white text-[10px] font-bold py-0.5 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-20 shadow-md">
                            Tracking
                          </span>
                        </button>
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
                  <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#150B3F] text-white uppercase text-[10px] tracking-wider">
                          <tr>
                            <th className="py-3 px-4 whitespace-nowrap">Sr. #</th>
                            <th className="py-3 px-4 whitespace-nowrap">Date &amp; Time</th>
                            <th className="py-3 px-4 whitespace-nowrap">Order #</th>
                            <th className="py-3 px-4 whitespace-nowrap">Description</th>
                            <th className="py-3 px-4 whitespace-nowrap">Order Value</th>
                            <th className="py-3 px-4 text-center whitespace-nowrap">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 font-medium text-stone-700">
                          {userOrders.map((ord, index) => {
                            const formattedDate = new Date(ord.createdAt).toLocaleString('en-US', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            });
                            const desc = ord.items.map((it) => `${it.quantity}x ${it.title}`).join(', ');
                            const isOrderCompleted = ['delivered', 'completed'].includes((ord.orderStatus || '').toLowerCase());

                            return (
                              <tr key={ord.id} className="hover:bg-stone-50/80 transition-colors">
                                <td className="py-3 px-4 font-bold text-stone-900">{index + 1}</td>
                                <td className="py-3 px-4 whitespace-nowrap text-stone-600">{formattedDate}</td>
                                <td className="py-3 px-4 font-extrabold text-[#150B3F]">{ord.orderNumber}</td>
                                <td className="py-3 px-4 max-w-xs truncate text-stone-600" title={desc}>
                                  {desc}
                                </td>
                                <td className="py-3 px-4 font-extrabold text-stone-900 whitespace-nowrap">
                                  Rs. {ord.totalAmount.toLocaleString()}
                                </td>
                                <td className="py-3 px-4 text-center whitespace-nowrap">
                                  <div className="flex items-center justify-center space-x-1.5">
                                    {/* View Button */}
                                    <button
                                      type="button"
                                      onClick={() => setSelectedViewOrder(ord)}
                                      className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 transition-all cursor-pointer"
                                      title={isOrderCompleted ? "View Official Invoice" : "View Order Details"}
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                    </button>

                                    {/* Edit Button - Only show if order is NOT Delivered/Completed */}
                                    {!isOrderCompleted && (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditOrder(ord)}
                                        className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-all cursor-pointer shadow-2xs"
                                        title="Edit Order"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}

                                    {/* Delete Button */}
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteOrder(ord.id)}
                                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 transition-all cursor-pointer"
                                      title="Move to Recycle Bin"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: TRACKING */}
            {activeSidebarTab === 'tracking' && (() => {
              const allTrackingStages: OrderStatus[] = [
                'Order Received',
                'Stock Reserved',
                'Processing & Packing',
                'Dispatched',
                'Out for Delivery',
                'Delivered',
              ];

              const currentStageIndex = activeTrackOrder
                ? allTrackingStages.indexOf(activeTrackOrder.orderStatus as OrderStatus)
                : -1;

              // Generate tracking logs from history or fallback
              const historyLogs = activeTrackOrder?.statusHistory && activeTrackOrder.statusHistory.length > 0
                ? activeTrackOrder.statusHistory
                : activeTrackOrder
                ? allTrackingStages
                    .slice(0, Math.max(1, currentStageIndex + 1))
                    .map((stg, i) => ({
                      status: stg,
                      timestamp: new Date(new Date(activeTrackOrder.createdAt).getTime() + i * 3600000 * 4).toISOString(),
                      note: `Consignment status updated to ${stg} at Express Courier Hub`,
                    }))
                : [];

              return (
                <div className="space-y-3 animate-fade-in text-stone-800 max-w-full">
                  {/* Search / Find Bar */}
                  <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-stone-200 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-black text-[#150B3F] uppercase tracking-wide">
                        Track Shipment
                      </label>
                    </div>

                    <div className="flex gap-2 relative">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400 z-10" />
                        <input
                          type="text"
                          value={searchTrackNum}
                          onFocus={() => setIsSearchFocused(true)}
                          onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                          onChange={(e) => {
                            setSearchTrackNum(e.target.value);
                            setIsSearchFocused(true);
                          }}
                          placeholder="Type order number e.g. INV-2026-8942"
                          className="w-full bg-stone-50 border border-stone-200 rounded-lg py-2 pl-9 pr-3 text-xs text-stone-800 font-semibold focus:outline-none focus:border-[#78C21E] focus:bg-white transition-all"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              setIsSearchFocused(false);
                              handleSearchTrackingNumber();
                            }
                          }}
                        />

                        {/* Recent Orders Auto-Suggest Dropdown on Click or Type */}
                        {isSearchFocused && userOrders.length > 0 && (
                          <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-stone-200 rounded-xl shadow-xl z-30 max-h-56 overflow-y-auto divide-y divide-stone-100 animate-fade-in">
                            <div className="px-3 py-1.5 bg-stone-100 text-[10px] font-black text-stone-600 uppercase tracking-wider flex justify-between items-center sticky top-0 z-10">
                              <span>Recent Orders</span>
                              <span className="text-[9px] text-[#150B3F] font-bold">Select to Track</span>
                            </div>
                            {userOrders
                              .filter((o) =>
                                !searchTrackNum.trim()
                                  ? true
                                  : o.orderNumber.toLowerCase().includes(searchTrackNum.toLowerCase()) ||
                                    o.customerName.toLowerCase().includes(searchTrackNum.toLowerCase()) ||
                                    o.orderStatus.toLowerCase().includes(searchTrackNum.toLowerCase())
                              )
                              .map((o) => (
                                <button
                                  key={o.id}
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    setSearchTrackNum(o.orderNumber);
                                    handleSearchTrackingNumber(o.orderNumber);
                                    setIsSearchFocused(false);
                                  }}
                                  className="w-full px-3 py-2 text-left hover:bg-stone-50 transition-colors flex items-center justify-between group cursor-pointer"
                                >
                                  <div>
                                    <div className="flex items-center space-x-2">
                                      <span className="text-xs font-black text-[#150B3F] group-hover:text-[#78C21E] transition-colors">
                                        {o.orderNumber}
                                      </span>
                                      <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold ${
                                        o.orderStatus === 'Delivered'
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : o.orderStatus === 'Cancelled'
                                          ? 'bg-rose-100 text-rose-800'
                                          : 'bg-[#78C21E]/20 text-[#150B3F]'
                                      }`}>
                                        {o.orderStatus}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-stone-500 font-medium pt-0.5">
                                      {o.customerName} &bull; Rs. {o.totalAmount.toLocaleString()} &bull; {new Date(o.createdAt).toLocaleDateString()}
                                    </p>
                                  </div>
                                  <span className="text-[10px] font-extrabold text-[#78C21E] group-hover:translate-x-0.5 transition-transform">
                                    Track ➔
                                  </span>
                                </button>
                              ))}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setIsSearchFocused(false);
                          handleSearchTrackingNumber();
                        }}
                        className="px-5 py-2 bg-[#78C21E] hover:bg-[#68A819] text-[#150B3F] font-black text-xs rounded-lg uppercase transition-all cursor-pointer flex items-center space-x-1.5 shadow-2xs shrink-0"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>Find</span>
                      </button>
                    </div>

                    {trackSearchError && (
                      <p className="text-xs text-rose-600 font-bold flex items-center space-x-1 pt-0.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{trackSearchError}</span>
                      </p>
                    )}
                  </div>

                  {/* Shipment Details View - Single Page Layout */}
                  {activeTrackOrder ? (
                    <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-stone-200 shadow-2xs space-y-3">
                      {/* Header Banner */}
                      <div className="bg-[#150B3F] text-white p-3 rounded-lg flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center space-x-2.5">
                          <div className="w-7 h-7 rounded bg-[#78C21E] text-[#150B3F] flex items-center justify-center font-black">
                            <Truck className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-black text-white">Order #{activeTrackOrder.orderNumber}</span>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-[#78C21E] text-[#150B3F] font-black">
                                {activeTrackOrder.orderStatus}
                              </span>
                            </div>
                            <span className="text-[10px] text-stone-300 block">
                              Consignment: <strong className="text-stone-100 font-mono">{activeTrackOrder.trackingCode || `EXP-${activeTrackOrder.orderNumber.replace(/[^0-9]/g, '')}`}</strong> &bull; {activeTrackOrder.courierName || 'Express Courier'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-4 text-xs">
                          <div className="text-right">
                            <span className="text-[9px] text-stone-400 block uppercase font-bold">Route</span>
                            <span className="font-bold text-white text-[11px]">Origin ➔ {activeTrackOrder.city}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-[9px] text-stone-400 block uppercase font-bold">Est. Delivery</span>
                            <span className="font-extrabold text-[#78C21E] text-[11px]">
                              {new Date(new Date(activeTrackOrder.createdAt).getTime() + 3 * 86400000).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* 2 Column Layout for single page view */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                        {/* Left Column: Stage Milestones & Receiver */}
                        <div className="lg:col-span-7 space-y-3">
                          {/* Stage Progress Tracker */}
                          {activeTrackOrder.orderStatus === 'Cancelled' ? (
                            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center space-x-2 text-rose-800 text-xs">
                              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                              <div>
                                <p className="font-bold text-xs">Order Cancelled</p>
                                <p className="text-[10px] text-rose-700">This order has been cancelled in system.</p>
                              </div>
                            </div>
                          ) : (
                            <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-extrabold text-stone-900 uppercase text-[11px]">
                                  Milestone Progress
                                </span>
                                <span className="text-[10px] font-bold text-[#150B3F]">
                                  Step {Math.max(1, currentStageIndex + 1)} of {allTrackingStages.length}
                                </span>
                              </div>

                              <div className="grid grid-cols-6 gap-1 pt-1">
                                {allTrackingStages.map((stg, i) => {
                                  const isCompleted = i <= currentStageIndex;
                                  const isCurrent = i === currentStageIndex;
                                  return (
                                    <div key={stg} className="flex flex-col items-center text-center space-y-1">
                                      <div
                                        className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-[10px] transition-all ${
                                          isCurrent
                                            ? 'bg-[#150B3F] text-[#78C21E] ring-2 ring-[#78C21E]/30 scale-105'
                                            : isCompleted
                                            ? 'bg-[#78C21E] text-[#150B3F]'
                                            : 'bg-stone-200 text-stone-500'
                                        }`}
                                      >
                                        {isCompleted ? <CheckCircle className="w-3.5 h-3.5" /> : i + 1}
                                      </div>
                                      <span
                                        className={`text-[9px] font-extrabold leading-tight ${
                                          isCurrent ? 'text-[#150B3F]' : isCompleted ? 'text-stone-800' : 'text-stone-400'
                                        }`}
                                      >
                                        {stg}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Recipient & Shipping Address */}
                          <div className="grid grid-cols-2 gap-2 text-xs bg-stone-50 p-2.5 rounded-lg border border-stone-200">
                            <div>
                              <span className="text-[9px] font-bold text-stone-400 uppercase block">Receiver Contact</span>
                              <p className="font-bold text-stone-800 truncate">{activeTrackOrder.customerName}</p>
                              <p className="text-[11px] text-stone-500 truncate">{activeTrackOrder.customerPhone}</p>
                            </div>
                            <div>
                              <span className="text-[9px] font-bold text-stone-400 uppercase block">Destination Address</span>
                              <p className="font-bold text-stone-800 truncate">{activeTrackOrder.shippingAddress}</p>
                              <p className="text-[11px] text-stone-500 truncate">{activeTrackOrder.city} &bull; Rs. {activeTrackOrder.totalAmount.toLocaleString()}</p>
                            </div>
                          </div>
                        </div>

                        {/* Right Column: Detailed Logs Stream */}
                        <div className="lg:col-span-5 space-y-2">
                          <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-2">
                            <div className="flex items-center justify-between border-b border-stone-200 pb-1">
                              <span className="font-extrabold text-stone-900 text-xs uppercase">
                                Delivery Updates &amp; Logs
                              </span>
                              <span className="text-[9px] text-stone-400">Live Stream</span>
                            </div>

                            <div className="max-h-44 overflow-y-auto space-y-2 pr-1 text-xs relative pl-3 before:absolute before:left-1.5 before:top-1 before:bottom-1 before:w-0.5 before:bg-stone-200">
                              {historyLogs.slice().reverse().map((log, idx) => {
                                const formattedTime = new Date(log.timestamp).toLocaleString('en-US', {
                                  day: '2-digit',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                });

                                return (
                                  <div key={idx} className="relative pl-3 space-y-0.5 text-xs">
                                    <span
                                      className={`absolute -left-1.5 top-1 w-2.5 h-2.5 rounded-full border border-white ${
                                        idx === 0 ? 'bg-[#78C21E] ring-2 ring-[#78C21E]/40' : 'bg-[#150B3F]'
                                      }`}
                                    ></span>
                                    <div className="flex items-center justify-between text-[11px]">
                                      <span className="font-extrabold text-[#150B3F]">{log.status}</span>
                                      <span className="text-[9px] text-stone-400">{formattedTime}</span>
                                    </div>
                                    <p className="text-[10px] text-stone-600 font-medium leading-tight">
                                      {log.note || `Status recorded at ${activeTrackOrder.city} Courier Station.`}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Initial Empty State before searching */
                    <div className="bg-white p-6 sm:p-8 rounded-xl border border-stone-200 text-center space-y-2">
                      <div className="w-12 h-12 rounded-xl bg-[#150B3F]/5 border border-[#150B3F]/10 flex items-center justify-center mx-auto text-[#150B3F]">
                        <Truck className="w-6 h-6 text-[#150B3F]" />
                      </div>
                      <h3 className="text-sm font-extrabold text-[#150B3F]">Order Shipment Tracking</h3>
                      <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
                        Type or click in the search box above to select from your recent pending orders and view real-time delivery status.
                      </p>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* TAB 4: SETTING (SINGLE SCREEN PROFILE SETTINGS) */}
            {activeSidebarTab === 'setting' && (
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-2xs h-full flex flex-col justify-between overflow-hidden animate-fade-in">
                <div className="space-y-3">
                  {/* Profile Avatar Header Bar */}
                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt="Profile Avatar"
                          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-[#78C21E] shadow-sm"
                        />
                      ) : (
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#150B3F] text-[#78C21E] font-black text-lg flex items-center justify-center border-2 border-[#78C21E] shadow-sm">
                          {fullName ? fullName.charAt(0).toUpperCase() : 'U'}
                        </div>
                      )}
                      <div>
                        <p className="text-xs font-bold text-stone-900">{fullName || 'User Profile'}</p>
                        <p className="text-[11px] text-stone-500">{email}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="hidden"
                        disabled={!isProfileEditing}
                      />
                      {isProfileEditing && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#78C21E] text-stone-800 hover:text-[#150B3F] border border-stone-300 text-[11px] font-bold transition-all cursor-pointer shadow-2xs flex items-center space-x-1"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Photo</span>
                        </button>
                      )}
                      {avatarUrl && isProfileEditing && (
                        <button
                          type="button"
                          onClick={() => setAvatarUrl('')}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold transition-all cursor-pointer flex items-center space-x-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 2-Column Form Fields Grid */}
                  <form id="profile-form" onSubmit={handleUpdateProfileSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wide mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        disabled={!isProfileEditing}
                        className={`w-full border rounded-lg py-2 px-3 text-xs text-stone-800 focus:outline-none transition-all ${
                          !isProfileEditing
                            ? 'bg-stone-100/80 border-stone-200 text-stone-600 cursor-not-allowed'
                            : 'bg-stone-50 border-stone-200 focus:border-[#78C21E]'
                        }`}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wide mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={!isProfileEditing}
                        className={`w-full border rounded-lg py-2 px-3 text-xs text-stone-800 focus:outline-none transition-all ${
                          !isProfileEditing
                            ? 'bg-stone-100/80 border-stone-200 text-stone-600 cursor-not-allowed'
                            : 'bg-stone-50 border-stone-200 focus:border-[#78C21E]'
                        }`}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wide mb-1">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+92 300 1234567"
                        disabled={!isProfileEditing}
                        className={`w-full border rounded-lg py-2 px-3 text-xs text-stone-800 focus:outline-none transition-all ${
                          !isProfileEditing
                            ? 'bg-stone-100/80 border-stone-200 text-stone-600 cursor-not-allowed'
                            : 'bg-stone-50 border-stone-200 focus:border-[#78C21E]'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wide mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Lahore"
                        disabled={!isProfileEditing}
                        className={`w-full border rounded-lg py-2 px-3 text-xs text-stone-800 focus:outline-none transition-all ${
                          !isProfileEditing
                            ? 'bg-stone-100/80 border-stone-200 text-stone-600 cursor-not-allowed'
                            : 'bg-stone-50 border-stone-200 focus:border-[#78C21E]'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wide mb-1">
                        Postal Code
                      </label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="54000"
                        disabled={!isProfileEditing}
                        className={`w-full border rounded-lg py-2 px-3 text-xs text-stone-800 focus:outline-none transition-all ${
                          !isProfileEditing
                            ? 'bg-stone-100/80 border-stone-200 text-stone-600 cursor-not-allowed'
                            : 'bg-stone-50 border-stone-200 focus:border-[#78C21E]'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wide mb-1">
                        Shipping Address
                      </label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="House / Street Address"
                        disabled={!isProfileEditing}
                        className={`w-full border rounded-lg py-2 px-3 text-xs text-stone-800 focus:outline-none transition-all ${
                          !isProfileEditing
                            ? 'bg-stone-100/80 border-stone-200 text-stone-600 cursor-not-allowed'
                            : 'bg-stone-50 border-stone-200 focus:border-[#78C21E]'
                        }`}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wide mb-1 flex items-center justify-between">
                        <span>Billing Address</span>
                        <span className="text-[9px] font-normal text-stone-400 lowercase">(optional)</span>
                      </label>
                      <input
                        type="text"
                        value={billingAddress}
                        onChange={(e) => setBillingAddress(e.target.value)}
                        placeholder="Billing Address (Optional - leave blank if same as shipping address)"
                        disabled={!isProfileEditing}
                        className={`w-full border rounded-lg py-2 px-3 text-xs text-stone-800 focus:outline-none transition-all ${
                          !isProfileEditing
                            ? 'bg-stone-100/80 border-stone-200 text-stone-600 cursor-not-allowed'
                            : 'bg-stone-50 border-stone-200 focus:border-[#78C21E]'
                        }`}
                      />
                    </div>
                  </form>
                </div>

                {/* Footer Edit / Update Button */}
                <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                  {successMsg ? (
                    <span className="text-xs text-emerald-700 font-bold flex items-center space-x-1">
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>{successMsg}</span>
                    </span>
                  ) : errorMsg ? (
                    <span className="text-xs text-rose-600 font-bold">{errorMsg}</span>
                  ) : (
                    <span className="text-[11px] text-stone-400">Account profile &amp; billing details</span>
                  )}

                  {!isProfileEditing ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileEditing(true);
                        setSuccessMsg('');
                        setErrorMsg('');
                      }}
                      className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center space-x-1.5 shadow-xs"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileEditing(false);
                          setErrorMsg('');
                        }}
                        className="px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-all cursor-pointer shadow-2xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        form="profile-form"
                        disabled={loading}
                        className="px-6 py-2.5 rounded-lg bg-[#78C21E] hover:bg-[#68A819] text-[#150B3F] font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center space-x-1.5 shadow-xs"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{loading ? 'Saving...' : 'Update'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: RECYCLE BIN */}
            {activeSidebarTab === 'recycle' && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
                  <div className="p-4 border-b border-stone-100 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-stone-900">Recycle Bin</h3>
                      <p className="text-[11px] text-stone-500">Deleted orders are moved here and can be restored anytime.</p>
                    </div>
                    {recycledOrders.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setRecycledOrders([])}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition-all cursor-pointer flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Empty Bin</span>
                      </button>
                    )}
                  </div>

                  {recycledOrders.length === 0 ? (
                    <div className="p-8 text-center space-y-2">
                      <RotateCcw className="w-8 h-8 text-stone-300 mx-auto" />
                      <p className="text-xs text-stone-500">Recycle Bin is empty.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#150B3F] text-white uppercase text-[10px] tracking-wider">
                          <tr>
                            <th className="py-3 px-4 whitespace-nowrap">Sr. #</th>
                            <th className="py-3 px-4 whitespace-nowrap">Date &amp; Time</th>
                            <th className="py-3 px-4 whitespace-nowrap">Order #</th>
                            <th className="py-3 px-4 whitespace-nowrap">Description</th>
                            <th className="py-3 px-4 whitespace-nowrap">Order Value</th>
                            <th className="py-3 px-4 text-center whitespace-nowrap">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 font-medium text-stone-700">
                          {recycledOrders.map((ord, index) => {
                            const formattedDate = new Date(ord.createdAt).toLocaleString('en-US', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            });
                            const desc = ord.items.map((it) => `${it.quantity}x ${it.title}`).join(', ');

                            return (
                              <tr key={ord.id} className="hover:bg-stone-50/80 transition-colors">
                                <td className="py-3 px-4 font-bold text-stone-900">{index + 1}</td>
                                <td className="py-3 px-4 whitespace-nowrap text-stone-600">{formattedDate}</td>
                                <td className="py-3 px-4 font-extrabold text-[#150B3F]">{ord.orderNumber}</td>
                                <td className="py-3 px-4 max-w-xs truncate text-stone-600" title={desc}>
                                  {desc}
                                </td>
                                <td className="py-3 px-4 font-extrabold text-stone-900 whitespace-nowrap">
                                  Rs. {ord.totalAmount.toLocaleString()}
                                </td>
                                <td className="py-3 px-4 text-center whitespace-nowrap">
                                  <div className="flex items-center justify-center space-x-1.5">
                                    {/* Restore Button */}
                                    <button
                                      type="button"
                                      onClick={() => handleRestoreOrder(ord.id)}
                                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-xs font-bold transition-all cursor-pointer flex items-center space-x-1"
                                      title="Restore Order"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                      <span>Restore</span>
                                    </button>

                                    {/* Permanent Delete Button */}
                                    <button
                                      type="button"
                                      onClick={() => handlePermanentDelete(ord.id)}
                                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 transition-all cursor-pointer"
                                      title="Permanently Delete"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
            </div>
          </div>
        </div>

        {/* MODAL 1: VIEW ORDER DETAILS OR INVOICE */}
        {selectedViewOrder && (() => {
          const isCompleted = ['delivered', 'completed'].includes((selectedViewOrder.orderStatus || '').toLowerCase());

          if (isCompleted) {
            return (
              <div className="fixed inset-0 z-60 bg-stone-900/80 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-stone-200 animate-scale-in flex flex-col max-h-[90vh]">
                  {/* Modal Header */}
                  <div className="flex items-center justify-between p-4 bg-[#150B3F] text-white">
                    <div className="flex items-center space-x-2">
                      <FileText className="w-5 h-5 text-[#78C21E]" />
                      <div>
                        <h3 className="text-base font-extrabold">Sales Invoice # {selectedViewOrder.orderNumber.replace(/^(ODR|ORD)-?/i, 'INV-')}</h3>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 font-black text-[10px] flex items-center space-x-1">
                        <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span className="uppercase">{selectedViewOrder.orderStatus}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedViewOrder(null)}
                        className="p-1 text-stone-300 hover:text-white rounded-full hover:bg-white/10 transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Printable Invoice Body */}
                  <div id="printable-invoice" className="p-6 space-y-5 overflow-y-auto text-xs text-stone-700 bg-white">
                    <style>{`
                      @media print {
                        body * {
                          visibility: hidden !important;
                        }
                        #printable-invoice, #printable-invoice * {
                          visibility: visible !important;
                        }
                        #printable-invoice {
                          position: fixed !important;
                          left: 0 !important;
                          top: 0 !important;
                          width: 100% !important;
                          height: 100% !important;
                          padding: 30px !important;
                          background: white !important;
                          color: black !important;
                          z-index: 99999 !important;
                        }
                        .no-print {
                          display: none !important;
                        }
                      }
                    `}</style>

                    {/* Invoice Header */}
                    <div className="flex items-start justify-between pb-4 border-b border-stone-200">
                      <div>
                        <p className="text-xs text-stone-700 font-bold">Invoice No: {selectedViewOrder.orderNumber.replace(/^(ODR|ORD)-?/i, 'INV-')}</p>
                        <p className="text-[10px] text-stone-500">
                          Date: {new Date(selectedViewOrder.createdAt).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="inline-block px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-[11px] uppercase tracking-wider">
                          Order Completed
                        </span>
                        <p className="text-[10px] text-stone-400 mt-1 font-mono">
                          Tracking: {selectedViewOrder.trackingCode || `EXP-${selectedViewOrder.orderNumber.replace(/[^0-9]/g, '')}`}
                        </p>
                      </div>
                    </div>

                    {/* Customer & Payment Info */}
                    <div className="grid grid-cols-2 gap-4 p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                      <div className="space-y-1">
                        <span className="text-[10px] font-extrabold text-stone-400 uppercase tracking-wider block">Customer Information</span>
                        <p className="font-bold text-stone-900">{selectedViewOrder.customerName}</p>
                        <p className="text-stone-600 font-medium">{selectedViewOrder.customerPhone}</p>
                        <p className="text-stone-600 leading-tight">{selectedViewOrder.shippingAddress}, {selectedViewOrder.city}</p>
                      </div>
                      <div className="space-y-1 text-right">
                        <span className="text-[10px] font-extrabold text-stone-400 uppercase tracking-wider block">Payment Details</span>
                        <p className="font-bold text-stone-900">Status: <span className="text-emerald-700">Paid &amp; Delivered</span></p>
                        <p className="text-stone-600 font-medium">Method: {selectedViewOrder.paymentMethod || 'Cash on Delivery / Online'}</p>
                        <p className="text-stone-600 font-medium">Verified Official Receipt</p>
                      </div>
                    </div>

                    {/* Itemized Table */}
                    <div className="space-y-2">
                      <span className="text-[10px] font-extrabold text-stone-400 uppercase tracking-wider block">Ordered Items</span>
                      <div className="border border-stone-200 rounded-xl overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-stone-100 text-stone-700 font-bold uppercase text-[10px]">
                            <tr>
                              <th className="py-2.5 px-3">Item Description</th>
                              <th className="py-2.5 px-3 text-center">Qty</th>
                              <th className="py-2.5 px-3 text-right">Unit Price</th>
                              <th className="py-2.5 px-3 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {selectedViewOrder.items.map((it, idx) => (
                              <tr key={idx} className="hover:bg-stone-50/50">
                                <td className="py-2.5 px-3 font-semibold text-stone-900 flex items-center space-x-2">
                                  <img src={it.image} alt={it.title} className="w-7 h-7 rounded border border-stone-200 object-cover shrink-0 no-print" />
                                  <span className="line-clamp-1">{it.title}</span>
                                </td>
                                <td className="py-2.5 px-3 text-center font-bold text-stone-700">{it.quantity}</td>
                                <td className="py-2.5 px-3 text-right text-stone-600">Rs. {it.price.toLocaleString()}</td>
                                <td className="py-2.5 px-3 text-right font-bold text-stone-900">Rs. {(it.price * it.quantity).toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Totals Summary */}
                    <div className="pt-2 border-t border-stone-200 space-y-1.5 text-xs">
                      <div className="flex justify-between text-stone-600 font-medium">
                        <span>Subtotal:</span>
                        <span>Rs. {selectedViewOrder.items.reduce((acc, i) => acc + (i.price * i.quantity), 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-stone-600 font-medium">
                        <span>Delivery Fee:</span>
                        <span className="text-emerald-700 font-bold">Free</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-stone-200 text-sm font-black text-[#150B3F]">
                        <span>Grand Total Paid:</span>
                        <span>Rs. {selectedViewOrder.totalAmount.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Footer note */}
                    <div className="pt-3 text-center text-[10px] text-stone-400 border-t border-stone-100 font-medium">
                      Thank you for your order! This official receipt confirms order completion and successful delivery.
                    </div>
                  </div>

                  {/* Footer Actions - No Edit Button allowed for delivered/completed orders */}
                  <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between no-print">
                    <button
                      type="button"
                      onClick={() => handleDownloadInvoice(selectedViewOrder)}
                      className="px-4 py-2.5 rounded-xl bg-[#78C21E] hover:bg-[#68A819] text-[#150B3F] text-xs font-black flex items-center space-x-2 transition-all cursor-pointer shadow-2xs"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Download / Print Invoice</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedViewOrder(null)}
                      className="px-5 py-2.5 rounded-xl bg-[#150B3F] hover:bg-[#1f125a] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            );
          }

          // Standard View for Active / Pending Orders
          return (
            <div className="fixed inset-0 z-60 bg-stone-900/80 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-stone-200 animate-scale-in">
                <div className="flex items-center justify-between p-4 bg-[#150B3F] text-white">
                  <div>
                    <h3 className="text-base font-extrabold">Order # {selectedViewOrder.orderNumber.replace(/^(INV|ORD)-?/i, 'ODR-')}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedViewOrder(null)}
                    className="p-1 text-stone-300 hover:text-white rounded-full hover:bg-white/10 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto text-xs text-stone-700">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                    <span>Order Status:</span>
                    <span className="px-3 py-1 rounded-full bg-[#78C21E]/20 text-[#150B3F] font-bold">
                      {selectedViewOrder.orderStatus}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1">
                    <p className="font-bold text-stone-900">Delivery Address:</p>
                    <p>{selectedViewOrder.customerName} ({selectedViewOrder.customerPhone})</p>
                    <p>{selectedViewOrder.shippingAddress}, {selectedViewOrder.city}</p>
                  </div>

                  <div className="space-y-2">
                    <p className="font-bold text-stone-900">Items Ordered:</p>
                    <div className="divide-y divide-stone-100">
                      {selectedViewOrder.items.map((it, idx) => (
                        <div key={idx} className="py-2 flex items-center justify-between">
                          <div className="flex items-center space-x-2.5">
                            <img src={it.image} alt={it.title} className="w-9 h-9 rounded-md object-cover border border-stone-200" />
                            <div>
                              <p className="font-bold text-stone-800">{it.title}</p>
                              <p className="text-[11px] text-stone-400">Qty: {it.quantity} x Rs. {it.price.toLocaleString()}</p>
                            </div>
                          </div>
                          <span className="font-bold text-stone-900">Rs. {(it.price * it.quantity).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between font-bold text-sm text-[#150B3F]">
                    <span>Total Paid Value:</span>
                    <span>Rs. {selectedViewOrder.totalAmount.toLocaleString()}</span>
                  </div>
                </div>

                <div className="p-3 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      const orderToEdit = selectedViewOrder;
                      setSelectedViewOrder(null);
                      handleOpenEditOrder(orderToEdit);
                    }}
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedViewOrder(null)}
                    className="px-5 py-2 rounded-lg bg-[#150B3F] hover:bg-[#1f125a] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* MODAL 2: EDIT ORDER DETAILS (MULTI-STEP) */}
        {selectedEditOrder && (
          <div className="fixed inset-0 z-60 bg-stone-900/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-stone-200 animate-scale-in flex flex-col max-h-[90vh]">
              {/* Modal Header with Step Tabs */}
              <div className="p-4 bg-[#150B3F] text-white">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-base font-extrabold flex items-center space-x-2">
                      <span>Edit Order # {selectedEditOrder.orderNumber.replace(/^(INV|ORD)-?/i, 'ODR-')}</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#78C21E]/20 text-[#78C21E] border border-[#78C21E]/30">
                        {selectedEditOrder.orderStatus}
                      </span>
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedEditOrder(null)}
                    className="p-1.5 text-stone-300 hover:text-white rounded-full hover:bg-white/10 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Multi-Step Indicator */}
                <div className="flex items-center space-x-2 bg-white/10 p-1 rounded-xl text-xs">
                  <button
                    type="button"
                    onClick={() => setEditStep(1)}
                    className={`flex-1 py-1.5 px-3 rounded-lg font-bold text-center transition-all cursor-pointer flex items-center justify-center space-x-1.5 ${
                      editStep === 1
                        ? 'bg-[#78C21E] text-[#150B3F] shadow-xs'
                        : 'text-stone-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-[#150B3F]/20 flex items-center justify-center text-[10px] font-extrabold">1</span>
                    <span>Delivery &amp; Contact Details</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditStep(2)}
                    className={`flex-1 py-1.5 px-3 rounded-lg font-bold text-center transition-all cursor-pointer flex items-center justify-center space-x-1.5 ${
                      editStep === 2
                        ? 'bg-[#78C21E] text-[#150B3F] shadow-xs'
                        : 'text-stone-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-[#150B3F]/20 flex items-center justify-center text-[10px] font-extrabold">2</span>
                    <span>Add Additional Products</span>
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <form onSubmit={handleSaveEditOrder} className="flex-1 overflow-y-auto p-5 text-xs text-stone-700 space-y-4">
                {/* STEP 1: Delivery & Contact Details */}
                {editStep === 1 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wide mb-1">
                          Customer Phone
                        </label>
                        <input
                          type="text"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-lg p-2.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wide mb-1">
                          City
                        </label>
                        <input
                          type="text"
                          value={editCity}
                          onChange={(e) => setEditCity(e.target.value)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-lg p-2.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wide mb-1">
                        Shipping Address
                      </label>
                      <input
                        type="text"
                        value={editAddress}
                        onChange={(e) => setEditAddress(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-lg p-2.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wide mb-1">
                        Order Notes / Instructions
                      </label>
                      <textarea
                        rows={2}
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-lg p-2.5 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                        placeholder="Add special delivery instructions..."
                      />
                    </div>

                    {/* Refund & Item Deletion Policy Alert Box */}
                    <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1.5">
                      <div className="flex items-center space-x-2 text-amber-900 font-bold text-xs">
                        <Info className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Important Notice: Item Modification &amp; Refund Policy</span>
                      </div>
                      <p className="text-[11px] text-amber-800 leading-relaxed">
                        Original items in an active order <span className="font-bold underline">cannot be deleted or removed directly</span>.
                        If you wish to cancel or return existing items, the order will be placed in <b>Refund status</b> and your payment will be refunded within <b>7 working days</b>.
                        You can add new additional products to this order in Step 2.
                      </p>
                    </div>

                    {/* Current Items List Preview */}
                    <div className="border border-stone-200 rounded-xl p-3 bg-stone-50/50 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-stone-900">Current Items in Order ({editOrderItems.length})</span>
                        <span className="text-[10px] text-stone-500 font-semibold">Original items are locked</span>
                      </div>
                      <div className="divide-y divide-stone-100 max-h-40 overflow-y-auto">
                        {editOrderItems.map((it, idx) => (
                          <div key={idx} className="py-2 flex items-center justify-between text-xs">
                            <div className="flex items-center space-x-2.5">
                              <img src={it.image} alt={it.title} className="w-8 h-8 rounded-md object-cover border border-stone-200" />
                              <div>
                                <p className="font-bold text-stone-800">{it.title}</p>
                                <div className="flex items-center space-x-1.5 text-[10px] text-stone-500">
                                  <span>Qty: {it.quantity} x Rs. {it.price.toLocaleString()}</span>
                                  {it.isOriginal && (
                                    <span className="px-1.5 py-0.2 rounded bg-stone-200 text-stone-600 font-bold text-[9px]">Original</span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <span className="font-bold text-stone-900">Rs. {(it.price * it.quantity).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: Add Additional Products */}
                {editStep === 2 && (
                  <div className="space-y-4">
                    {/* Refund Notice if User Triggered Reduction */}
                    {showRefundNotice && (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2 text-rose-800 animate-fadeIn">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <div className="text-[11px] leading-relaxed">
                          <p className="font-bold">Original items cannot be deleted directly.</p>
                          <p>To cancel or return original items, please request an Order Refund (Refund processed within 7 working days). You can add new items below!</p>
                        </div>
                      </div>
                    )}

                    {/* Order Total Live Calculation Bar */}
                    <div className="p-3 bg-[#150B3F] text-white rounded-xl flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-stone-300 uppercase font-bold">Updated Order Total</p>
                        <p className="text-base font-black text-[#78C21E]">
                          Rs. {(editOrderItems.reduce((sum, it) => sum + (it.price * it.quantity), 0) + (selectedEditOrder.shippingFee || 0)).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right text-[11px] text-stone-300">
                        <p>{editOrderItems.length} item(s) selected</p>
                        <p className="text-[10px] text-stone-400">Includes delivery charges</p>
                      </div>
                    </div>

                    {/* Selected Order Items List with Qty Controls */}
                    <div className="border border-stone-200 rounded-xl p-3 bg-stone-50/50 space-y-2">
                      <span className="font-bold text-stone-900 block">Selected Items in Updated Order</span>
                      <div className="divide-y divide-stone-100 max-h-36 overflow-y-auto pr-1">
                        {editOrderItems.map((it, idx) => (
                          <div key={idx} className="py-2 flex items-center justify-between">
                            <div className="flex items-center space-x-2.5">
                              <img src={it.image} alt={it.title} className="w-9 h-9 rounded-md object-cover border border-stone-200" />
                              <div>
                                <div className="flex items-center space-x-1.5">
                                  <p className="font-bold text-stone-800 text-xs">{it.title}</p>
                                  {it.isOriginal ? (
                                    <span className="px-1.5 py-0.2 rounded bg-stone-200 text-stone-600 font-bold text-[9px]">Original</span>
                                  ) : (
                                    <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-700 font-bold text-[9px]">Added</span>
                                  )}
                                </div>
                                <p className="text-[10px] text-stone-500">Rs. {it.price.toLocaleString()} each</p>
                              </div>
                            </div>

                            {/* Qty & Remove Controls */}
                            <div className="flex items-center space-x-2">
                              <div className="flex items-center space-x-1 bg-white border border-stone-200 rounded-lg p-0.5 shadow-2xs">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateItemQuantity(idx, -1)}
                                  className="w-5 h-5 rounded flex items-center justify-center hover:bg-stone-100 text-stone-600 transition-colors cursor-pointer"
                                  title={it.isOriginal ? "Original items cannot be removed" : "Decrease quantity"}
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="w-5 text-center font-bold text-xs">{it.quantity}</span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateItemQuantity(idx, 1)}
                                  className="w-5 h-5 rounded flex items-center justify-center hover:bg-stone-100 text-stone-600 transition-colors cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>

                              {!it.isOriginal && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveItem(idx)}
                                  className="p-1 rounded text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                                  title="Remove item"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Catalog Section to Add More Products */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-stone-900">Add More Products from Store</span>
                        <span className="text-[10px] text-stone-400">Click + to append to order</span>
                      </div>

                      {/* Product Search Input */}
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-stone-400" />
                        <input
                          type="text"
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          placeholder="Search products by title..."
                          className="w-full bg-stone-50 border border-stone-200 rounded-lg py-2 pl-8 pr-3 text-xs text-stone-800 focus:outline-none focus:border-[#78C21E]"
                        />
                      </div>

                      {/* Products Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1 bg-stone-100/50 rounded-xl border border-stone-200/60">
                        {availableProducts
                          .filter((p) => p.title.toLowerCase().includes(productSearch.toLowerCase()))
                          .map((prod) => {
                            const isAlreadyAdded = editOrderItems.some((i) => i.productId === prod.id || i.title === prod.title);
                            return (
                              <div
                                key={prod.id}
                                className="p-2 bg-white rounded-lg border border-stone-200/80 shadow-2xs flex items-center justify-between hover:border-[#78C21E] transition-all"
                              >
                                <div className="flex items-center space-x-2 overflow-hidden">
                                  <img src={prod.image} alt={prod.title} className="w-8 h-8 rounded-md object-cover border border-stone-100 shrink-0" />
                                  <div className="truncate">
                                    <p className="font-bold text-stone-800 text-[11px] truncate">{prod.title}</p>
                                    <p className="text-[10px] font-extrabold text-[#150B3F]">Rs. {prod.price.toLocaleString()}</p>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleAddProductToOrder(prod)}
                                  className={`px-2 py-1 rounded-md text-[10px] font-bold flex items-center space-x-1 shrink-0 cursor-pointer transition-all ${
                                    isAlreadyAdded
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                      : 'bg-[#78C21E] hover:bg-[#68A819] text-[#150B3F]'
                                  }`}
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>{isAlreadyAdded ? 'Add More' : 'Add'}</span>
                                </button>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Footer Navigation Buttons */}
                <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setSelectedEditOrder(null)}
                    className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-all cursor-pointer shadow-2xs"
                  >
                    Cancel
                  </button>

                  <div className="flex items-center space-x-2">
                    {editStep === 1 ? (
                      <button
                        type="button"
                        onClick={() => setEditStep(2)}
                        className="px-5 py-2.5 rounded-lg bg-[#150B3F] hover:bg-[#211261] text-white font-bold flex items-center space-x-1.5 cursor-pointer shadow-xs"
                      >
                        <span>Next: Add Products</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#78C21E]" />
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditStep(1)}
                          className="px-4 py-2.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold cursor-pointer"
                        >
                          Back
                        </button>
                        <button
                          type="submit"
                          disabled={editSaving}
                          className="px-6 py-2.5 rounded-lg bg-[#78C21E] hover:bg-[#68A819] text-[#150B3F] font-bold flex items-center space-x-1.5 cursor-pointer shadow-xs"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{editSaving ? 'Saving...' : 'Update'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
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
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-all flex items-center space-x-1 cursor-pointer shadow-2xs"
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
