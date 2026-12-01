"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { CartItem } from "@/types/store";

interface CartContextValue {
  items: CartItem[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (item: CartItem) => void;
  updateQty: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  totalCount: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  tenantSlug,
  children,
}: {
  tenantSlug: string;
  children: React.ReactNode;
}) {
  const storageKey = `saas_cart_${tenantSlug}`;
  const [items, setItems] = useState<CartItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        setItems(JSON.parse(raw) as CartItem[]);
      }
    } catch {
      setItems([]);
    }
  }, [storageKey]);

  function persist(next: CartItem[]) {
    setItems(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  function addItem(item: CartItem) {
    const existing = items.find((i) => i.key === item.key);
    if (existing) {
      persist(
        items.map((i) =>
          i.key === item.key
            ? { ...i, quantity: Math.min(i.maxStock || 99, i.quantity + item.quantity) }
            : i
        )
      );
    } else {
      persist([...items, item]);
    }
    setDrawerOpen(true);
  }

  function updateQty(key: string, quantity: number) {
    if (quantity <= 0) {
      persist(items.filter((i) => i.key !== key));
      return;
    }
    persist(
      items.map((i) =>
        i.key === key ? { ...i, quantity: Math.min(i.maxStock || 99, quantity) } : i
      )
    );
  }

  function removeItem(key: string) {
    persist(items.filter((i) => i.key !== key));
  }

  function clearCart() {
    persist([]);
  }

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        drawerOpen,
        setDrawerOpen,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        totalCount,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
