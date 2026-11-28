import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { cartService } from '../services/cartService';
import { getErrorMessage } from '../services/api';
import type { CartResponse } from '../types';
import { useAuth } from './AuthContext';

const EMPTY_CART: CartResponse = { items: [], itemCount: 0, subtotal: 0 };

export interface CartContextValue {
  cart: CartResponse;
  loading: boolean;
  error: string | null;
  itemCount: number;
  subtotal: number;
  refresh: () => Promise<void>;
  addItem: (variantId: number, quantity: number) => Promise<void>;
  updateItem: (variantId: number, quantity: number) => Promise<void>;
  removeItem: (variantId: number) => Promise<void>;
  clear: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState<CartResponse>(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (): Promise<void> => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setCart(await cartService.getCart());
    } catch (loadError) {
      setCart(EMPTY_CART);
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      setError(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    cartService.getCart()
      .then((data) => {
        if (active) {
          setCart(data);
        }
      })
      .catch((loadError) => {
        if (active) {
          setCart(EMPTY_CART);
          setError(getErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const addItem = useCallback(async (variantId: number, quantity: number): Promise<void> => {
    if (!isAuthenticated) {
      return;
    }
    setCart(await cartService.addItem(variantId, quantity));
  }, [isAuthenticated]);

  const updateItem = useCallback(async (variantId: number, quantity: number): Promise<void> => {
    if (!isAuthenticated) {
      return;
    }
    setCart(await cartService.updateItem(variantId, quantity));
  }, [isAuthenticated]);

  const removeItem = useCallback(async (variantId: number): Promise<void> => {
    if (!isAuthenticated) {
      return;
    }
    await cartService.removeItem(variantId);
    await refresh();
  }, [isAuthenticated, refresh]);

  const clear = useCallback(async (): Promise<void> => {
    if (!isAuthenticated) {
      return;
    }
    await cartService.clear();
    setCart(EMPTY_CART);
  }, [isAuthenticated]);

  const itemCount = useMemo(
    () => cart.itemCount ?? cart.items.reduce((total, item) => total + (item.quantity ?? 0), 0),
    [cart],
  );

  const subtotal = useMemo(
    () => cart.subtotal ?? cart.items.reduce((total, item) => total + (item.lineTotal ?? 0), 0),
    [cart],
  );

  const value = useMemo<CartContextValue>(() => ({
    cart,
    loading,
    error,
    itemCount,
    subtotal,
    refresh,
    addItem,
    updateItem,
    removeItem,
    clear,
  }), [cart, loading, error, itemCount, subtotal, refresh, addItem, updateItem, removeItem, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
