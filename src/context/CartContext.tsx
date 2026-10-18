'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { logger } from '@/lib/logger';

export interface CartItem {
  listingId: string;
  title: string;
  originalPrice: number;
  discountedPrice: number;
  discountPercentage: number;
  quantity: number;
  maxAvailable: number;
  imageUrl?: string;
  businessId: string;
  businessName: string;
  businessAddress: string;
  pickupStart: string;
  pickupEnd: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => { success: boolean; message?: string };
  removeItem: (listingId: string) => void;
  updateQuantity: (listingId: string, quantity: number) => void;
  clearCart: () => void;
  itemCount: number;
  totalOriginal: number;
  totalDiscounted: number;
  totalSavings: number;
  businessId: string | null;
  businessName: string | null;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'barakaup_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const sanitized = parsed.filter(
            (i: any) =>
              i &&
              typeof i.listingId === 'string' &&
              typeof i.quantity === 'number' &&
              i.quantity > 0 &&
              typeof i.discountedPrice === 'number' &&
              i.discountedPrice >= 0
          );
          setItems(sanitized);
        }
      }
    } catch (e) {
      logger.warn('Failed to parse cart storage', { error: String(e) });
      try {
        localStorage.removeItem(CART_STORAGE_KEY);
      } catch {
        // ignore
      }
    } finally {
      setInitialized(true);
    }
  }, []);

  useEffect(() => {
    if (initialized) {
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
      } catch (e) {
        logger.warn('Failed to save cart to localStorage', { error: String(e) });
      }
    }
  }, [items, initialized]);

  const businessId = items.length > 0 ? items[0].businessId : null;
  const businessName = items.length > 0 ? items[0].businessName : null;

  const addItem = (newItem: Omit<CartItem, 'quantity'>, quantity = 1) => {
    if (!newItem || !newItem.listingId || newItem.maxAvailable <= 0 || quantity <= 0) {
      return { success: false, message: 'Item is sold out or unavailable.' };
    }

    // If cart has items from another business, prompt customer
    if (businessId && businessId !== newItem.businessId) {
      if (
        typeof window !== 'undefined' &&
        window.confirm(
          `Your cart contains items from "${businessName}". Each pickup order must be from one merchant. Would you like to clear your cart and start an order from "${newItem.businessName}"?`
        )
      ) {
        const initialQty = Math.max(1, Math.min(quantity, newItem.maxAvailable));
        setItems([{ ...newItem, quantity: initialQty }]);
        return { success: true };
      } else {
        return { success: false, message: 'Pickup orders must be placed with one merchant at a time.' };
      }
    }

    setItems((prev) => {
      const existing = prev.find((i) => i.listingId === newItem.listingId);
      if (existing) {
        const nextQty = Math.min(existing.quantity + quantity, newItem.maxAvailable);
        return prev.map((i) =>
          i.listingId === newItem.listingId ? { ...i, quantity: nextQty } : i
        );
      } else {
        const initialQty = Math.max(1, Math.min(quantity, newItem.maxAvailable));
        return [...prev, { ...newItem, quantity: initialQty }];
      }
    });

    return { success: true };
  };

  const removeItem = (listingId: string) => {
    setItems((prev) => prev.filter((i) => i.listingId !== listingId));
  };

  const updateQuantity = (listingId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(listingId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => {
        if (i.listingId === listingId) {
          return { ...i, quantity: Math.min(quantity, i.maxAvailable) };
        }
        return i;
      })
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalOriginal = items.reduce((sum, item) => sum + item.originalPrice * item.quantity, 0);
  const totalDiscounted = items.reduce((sum, item) => sum + item.discountedPrice * item.quantity, 0);
  const totalSavings = totalOriginal - totalDiscounted;

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        itemCount,
        totalOriginal,
        totalDiscounted,
        totalSavings,
        businessId,
        businessName,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
