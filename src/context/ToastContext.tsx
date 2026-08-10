import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, ShoppingBag, X, Trash2 } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning' | 'cart';

export interface ToastOptions {
  message: string;
  title?: string;
  type?: ToastType;
  duration?: number;
}

interface ToastContextType {
  showToast: (options: ToastOptions) => void;
  hideToast: () => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<(ToastOptions & { id: number }) | null>(null);

  const hideToast = useCallback(() => {
    setToast(null);
  }, []);

  const showToast = useCallback(({ message, title, type = 'success', duration = 2800 }: ToastOptions) => {
    const id = Date.now();
    setToast({ message, title, type, duration, id });

    if (duration > 0) {
      setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, duration);
    }
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}
      {toast && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 pointer-events-none bg-stone-900/30 backdrop-blur-[2px] animate-fade-in">
          <div className="pointer-events-auto bg-white/95 backdrop-blur-md border border-stone-200 shadow-2xl rounded-2xl p-4 sm:p-5 max-w-sm w-full mx-auto flex items-start space-x-3.5 transform transition-all animate-scale-in my-auto relative">
            {/* Icon based on type */}
            <div className="shrink-0 pt-0.5">
              {toast.type === 'success' && (
                <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              )}
              {toast.type === 'cart' && (
                <div className="w-10 h-10 rounded-full bg-[#150B3F] text-[#78C21E] flex items-center justify-center shadow-sm">
                  <ShoppingBag className="w-5 h-5" />
                </div>
              )}
              {toast.type === 'error' && (
                <div className="w-10 h-10 rounded-full bg-rose-100 border border-rose-200 text-rose-600 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5" />
                </div>
              )}
              {toast.type === 'warning' && (
                <div className="w-10 h-10 rounded-full bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center">
                  <Trash2 className="w-5 h-5" />
                </div>
              )}
              {toast.type === 'info' && (
                <div className="w-10 h-10 rounded-full bg-blue-100 border border-blue-200 text-blue-700 flex items-center justify-center">
                  <Info className="w-5 h-5" />
                </div>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 pr-4">
              <h4 className="text-sm font-bold text-stone-900 leading-tight">
                {toast.title || (
                  toast.type === 'cart' ? 'Shopping Bag Updated' :
                  toast.type === 'success' ? 'Success' :
                  toast.type === 'error' ? 'Error' :
                  toast.type === 'warning' ? 'Notice' : 'Information'
                )}
              </h4>
              <p className="text-xs text-stone-600 font-medium mt-1 leading-snug">
                {toast.message}
              </p>
            </div>

            {/* Close Button */}
            <button
              onClick={hideToast}
              className="absolute top-3 right-3 text-stone-400 hover:text-stone-700 p-1 rounded-full transition-colors cursor-pointer"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
