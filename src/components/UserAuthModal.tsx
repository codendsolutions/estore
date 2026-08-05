import { useState, FormEvent } from 'react';
import { CustomerUser } from '../types';
import { User, Mail, Lock, MapPin, Phone, CheckCircle, LogOut, Package, X, Sparkles, UserPlus, ArrowRight } from 'lucide-react';

interface UserAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: CustomerUser | null;
  onLoginSuccess: (user: CustomerUser) => void;
  onLogout: () => void;
  onViewOrders: () => void;
}

export default function UserAuthModal({
  isOpen,
  onClose,
  currentUser,
  onLoginSuccess,
  onLogout,
  onViewOrders,
}: UserAuthModalProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Registration fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        onLoginSuccess(data.user);
        onClose();
      } else {
        setErrorMsg(data.error || 'Login failed. Please check your credentials.');
      }
    } catch (err) {
      setErrorMsg('Server error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName || !email) return;
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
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

  const fillDemoCustomer = () => {
    setEmail('customer@velvetvow.com');
    setPassword('password123');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-amber-900/20 overflow-hidden animate-scale-in">
        {/* Modal Header */}
        <div className="bg-[#141110] text-white p-6 border-b border-amber-900/40 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 text-stone-400 hover:text-white rounded-full bg-stone-900/80 hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center space-x-3">
            <div className="p-3 bg-gradient-to-br from-amber-500/20 to-amber-700/20 text-amber-300 rounded-2xl border border-amber-500/30">
              <User className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
                Customer Account
              </span>
              <h3 className="font-serif text-xl font-bold text-white">
                {currentUser ? `Welcome back, ${currentUser.fullName}` : 'Sign In to Velvet & Vow'}
              </h3>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {currentUser ? (
            /* Logged In View */
            <div className="space-y-6">
              <div className="bg-[#FAF6F0] p-4 rounded-2xl border border-[#E8DFD8] space-y-3">
                <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                  <span className="text-xs font-bold text-stone-600 uppercase tracking-wider">Account Status</span>
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                    <CheckCircle className="w-3 h-3 text-emerald-600" />
                    <span>Logged In &amp; Synced</span>
                  </span>
                </div>

                <div className="text-xs space-y-1.5 text-stone-700">
                  <p><strong className="text-stone-900">Name:</strong> {currentUser.fullName}</p>
                  <p><strong className="text-stone-900">Email:</strong> {currentUser.email}</p>
                  {currentUser.phone && <p><strong className="text-stone-900">Phone:</strong> {currentUser.phone}</p>}
                  {currentUser.address && (
                    <p><strong className="text-stone-900">Address:</strong> {currentUser.address}, {currentUser.city}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  onClick={() => {
                    onClose();
                    onViewOrders();
                  }}
                  className="w-full bg-[#141110] hover:bg-stone-800 text-amber-200 py-3 rounded-full text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center space-x-2 border border-amber-900/30 shadow-md"
                >
                  <Package className="w-4 h-4 text-amber-400" />
                  <span>View My Orders &amp; Track Packages</span>
                </button>

                <button
                  onClick={onLogout}
                  className="w-full bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 py-3 rounded-full text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center space-x-2"
                >
                  <LogOut className="w-4 h-4 text-rose-600" />
                  <span>Sign Out Account</span>
                </button>
              </div>
            </div>
          ) : (
            /* Login / Register Forms */
            <div>
              {/* Form Navigation Tabs */}
              <div className="flex bg-[#F3EFEA] p-1 rounded-full mb-6 border border-[#E2D8CF]">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('login');
                    setErrorMsg('');
                  }}
                  className={`flex-1 py-2 text-xs font-bold rounded-full transition-all ${
                    activeTab === 'login'
                      ? 'bg-[#141110] text-amber-200 shadow-md'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('register');
                    setErrorMsg('');
                  }}
                  className={`flex-1 py-2 text-xs font-bold rounded-full transition-all ${
                    activeTab === 'register'
                      ? 'bg-[#141110] text-amber-200 shadow-md'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  New Account
                </button>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-medium">
                  {errorMsg}
                </div>
              )}

              {activeTab === 'login' ? (
                /* Login Form */
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="e.g. customer@velvetvow.com"
                        className="w-full bg-[#FAF8F5] border border-[#E2D8CF] rounded-xl py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-[#FAF8F5] border border-[#E2D8CF] rounded-xl py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                      />
                    </div>
                  </div>

                  {/* Demo Quick Fill Button */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={fillDemoCustomer}
                      className="w-full py-1.5 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg text-[11px] font-semibold text-amber-900 flex items-center justify-center space-x-1.5 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>One-Click Fill Demo Customer Credentials</span>
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#A86454] hover:bg-[#8F5244] text-white py-3 rounded-full text-xs font-bold uppercase tracking-wider transition-all shadow-md flex items-center justify-center space-x-2"
                  >
                    <span>{loading ? 'Signing In...' : 'Sign In Now'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                /* Register Form */
                <form onSubmit={handleRegisterSubmit} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ayesha Khan"
                      className="w-full bg-[#FAF8F5] border border-[#E2D8CF] rounded-xl py-2 px-3 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. ayesha@example.com"
                      className="w-full bg-[#FAF8F5] border border-[#E2D8CF] rounded-xl py-2 px-3 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+92 300 1234567"
                        className="w-full bg-[#FAF8F5] border border-[#E2D8CF] rounded-xl py-2 px-3 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Islamabad"
                        className="w-full bg-[#FAF8F5] border border-[#E2D8CF] rounded-xl py-2 px-3 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Shipping Address
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House/Street Address"
                      className="w-full bg-[#FAF8F5] border border-[#E2D8CF] rounded-xl py-2 px-3 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#141110] hover:bg-stone-800 text-amber-200 py-3 rounded-full text-xs font-bold uppercase tracking-wider transition-all shadow-md flex items-center justify-center space-x-2 border border-amber-900/30 mt-2"
                  >
                    <UserPlus className="w-4 h-4 text-amber-400" />
                    <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
