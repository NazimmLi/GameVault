import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import type { CartItem, CartSummary, Product, ProductOffer } from '../types/marketplace';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const GUEST_CART_KEY = 'gamevault_guest_cart_v1';

interface CartContextValue {
  cart: CartSummary;
  loading: boolean;
  addOffer: (product: Product, offer: ProductOffer, quantity?: number) => Promise<void>;
  updateQuantity: (itemId: number, offerId: number, quantity: number) => Promise<void>;
  removeItem: (itemId: number, offerId: number) => Promise<void>;
  refreshCart: () => Promise<void>;
  clearLocalSummary: () => void;
}

const EMPTY_CART: CartSummary = { items: [], item_count: 0, subtotal: 0, service_fee: 0, total: 0 };

function computeSummary(items: CartItem[]): CartSummary {
  let subtotal = 0;
  let count = 0;
  const normalized = items.map((item) => {
    const line_total = Math.round(item.unit_price * item.quantity * 100) / 100;
    subtotal += line_total;
    count += item.quantity;
    return { ...item, line_total };
  });
  subtotal = Math.round(subtotal * 100) / 100;
  const service_fee = subtotal > 0 ? Math.round(Math.min(2.49, subtotal * 0.03) * 100) / 100 : 0;
  const total = Math.round((subtotal + service_fee) * 100) / 100;
  return { items: normalized, item_count: count, subtotal, service_fee, total };
}

function readGuestCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItem[]): void {
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(GUEST_CART_KEY);
    } else {
      window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore storage quota errors
  }
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const { notify } = useToast();
  const [cart, setCart] = useState<CartSummary>(() => computeSummary(readGuestCart()));
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(computeSummary(readGuestCart()));
      return;
    }
    setLoading(true);
    try {
      const res = await api.getCart();
      setCart(res.data);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Merge guest localStorage cart into database cart immediately after sign-in
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setCart(computeSummary(readGuestCart()));
      return;
    }

    let cancelled = false;
    async function syncAndMerge() {
      setLoading(true);
      try {
        const guestItems = readGuestCart();
        if (guestItems.length > 0) {
          const merged = await api.mergeCart(
            guestItems.map((i) => ({ offer_id: i.offer_id, quantity: i.quantity }))
          );
          writeGuestCart([]);
          if (!cancelled) {
            setCart(merged.data);
            notify('Your guest cart items have been merged into your account.', 'info');
          }
        } else {
          const res = await api.getCart();
          if (!cancelled) setCart(res.data);
        }
      } catch {
        if (!cancelled) setCart(EMPTY_CART);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    syncAndMerge();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user, notify]);

  const addOffer = useCallback(
    async (product: Product, offer: ProductOffer, quantity = 1) => {
      if (!offer.is_available || offer.stock_quantity < 1) {
        notify('This seller offer is currently out of stock.', 'error');
        return;
      }

      if (isAuthenticated) {
        const res = await api.addToCart(offer.id, quantity);
        setCart(res.data);
        notify(`Added ${product.title} (${offer.seller_name}) to cart.`, 'success');
        return;
      }

      // Guest localStorage cart — prevent duplicate product + seller offer entries
      const current = readGuestCart();
      const idx = current.findIndex((i) => i.offer_id === offer.id);
      if (idx >= 0) {
        const maxQty = Math.min(10, offer.stock_quantity);
        current[idx] = {
          ...current[idx],
          quantity: Math.min(maxQty, current[idx].quantity + quantity),
        };
      } else {
        current.unshift({
          id: offer.id,
          product_id: product.id,
          offer_id: offer.id,
          quantity: Math.min(10, Math.min(offer.stock_quantity, quantity)),
          title: product.title,
          slug: product.slug,
          image_url: product.image_url,
          drm_launcher: product.drm_launcher,
          platform_name: product.platform_name,
          region_name: offer.region_name,
          seller_id: offer.seller_id,
          seller_name: offer.seller_name,
          seller_rating: offer.seller_rating,
          unit_price: offer.price,
          original_price: offer.original_price,
          line_total: offer.price * quantity,
          stock_quantity: offer.stock_quantity,
          is_available: offer.is_available,
        });
      }
      writeGuestCart(current);
      setCart(computeSummary(current));
      notify(`Added ${product.title} (${offer.seller_name}) to cart.`, 'success');
    },
    [isAuthenticated, notify]
  );

  const updateQuantity = useCallback(
    async (itemId: number, offerId: number, quantity: number) => {
      if (isAuthenticated) {
        const res = await api.updateCartItem(itemId, quantity);
        setCart(res.data);
        return;
      }
      const current = readGuestCart();
      const next =
        quantity <= 0
          ? current.filter((i) => i.offer_id !== offerId)
          : current.map((i) =>
              i.offer_id === offerId ? { ...i, quantity: Math.min(10, Math.min(i.stock_quantity, quantity)) } : i
            );
      writeGuestCart(next);
      setCart(computeSummary(next));
    },
    [isAuthenticated]
  );

  const removeItem = useCallback(
    async (itemId: number, offerId: number) => {
      if (isAuthenticated) {
        const res = await api.removeCartItem(itemId);
        setCart(res.data);
        notify('Removed item from cart.', 'info');
        return;
      }
      const next = readGuestCart().filter((i) => i.offer_id !== offerId);
      writeGuestCart(next);
      setCart(computeSummary(next));
      notify('Removed item from cart.', 'info');
    },
    [isAuthenticated, notify]
  );

  const clearLocalSummary = useCallback(() => {
    writeGuestCart([]);
    setCart(EMPTY_CART);
  }, []);

  return (
    <CartContext.Provider
      value={{ cart, loading, addOffer, updateQuantity, removeItem, refreshCart, clearLocalSummary }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
