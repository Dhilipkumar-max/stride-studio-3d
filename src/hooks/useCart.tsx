"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  CART_STORAGE_KEY,
  MAX_ITEM_QTY,
  calculateTotals,
  cartItemKey,
  findCoupon,
  normalizeCouponCode,
  sanitizeStoredCart,
  type CartItem,
  type CartTotals,
  type NewCartItem,
  type StoredCart,
} from "@/lib/cart";
import { createPersistentStore } from "@/lib/store";

const EMPTY_CART: StoredCart = { items: [], couponCode: null };

/** Module-level store so cart state survives route changes and syncs across tabs. */
const cartStore = createPersistentStore<StoredCart>(CART_STORAGE_KEY, EMPTY_CART, sanitizeStoredCart);

export interface CouponResult {
  ok: boolean;
  message: string;
}

export interface CartContextValue {
  items: CartItem[];
  couponCode: string | null;
  totals: CartTotals;
  /** Total quantity of items in the bag. */
  count: number;
  addItem: (input: NewCartItem) => CartItem;
  updateQty: (key: string, qty: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => CouponResult;
  removeCoupon: () => void;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const cart = useSyncExternalStore(cartStore.subscribe, cartStore.getSnapshot, cartStore.getServerSnapshot);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const addItem = useCallback((input: NewCartItem): CartItem => {
    const qty = Math.max(1, Math.min(MAX_ITEM_QTY, Math.round(input.qty ?? 1)));
    const key = cartItemKey(input);
    const item: CartItem = { ...input, key, qty };
    cartStore.set((current) => {
      const existing = current.items.find((entry) => entry.key === key);
      const items = existing
        ? current.items.map((entry) =>
            entry.key === key
              ? { ...entry, ...item, qty: Math.min(MAX_ITEM_QTY, entry.qty + qty) }
              : entry,
          )
        : [...current.items, item];
      return { ...current, items };
    });
    setIsCartOpen(true);
    return item;
  }, []);

  const updateQty = useCallback((key: string, qty: number) => {
    const nextQty = Math.round(qty);
    cartStore.set((current) => ({
      ...current,
      items:
        nextQty <= 0
          ? current.items.filter((entry) => entry.key !== key)
          : current.items.map((entry) =>
              entry.key === key ? { ...entry, qty: Math.min(MAX_ITEM_QTY, nextQty) } : entry,
            ),
    }));
  }, []);

  const removeItem = useCallback((key: string) => {
    cartStore.set((current) => ({
      ...current,
      items: current.items.filter((entry) => entry.key !== key),
    }));
  }, []);

  const clearCart = useCallback(() => {
    // Keep the same object reference as EMPTY_CART so snapshots stay stable.
    cartStore.set(EMPTY_CART);
  }, []);

  const applyCoupon = useCallback((raw: string): CouponResult => {
    const code = normalizeCouponCode(raw);
    if (!code) return { ok: false, message: "Enter a promo code first." };
    const coupon = findCoupon(code);
    if (!coupon) {
      return {
        ok: false,
        message: `"${code}" isn't a valid code. Try SAVE15, FREESHIP or WELCOME10.`,
      };
    }
    cartStore.set((current) => ({ ...current, couponCode: coupon.code }));
    return { ok: true, message: `${coupon.code} applied — ${coupon.description}.` };
  }, []);

  const removeCoupon = useCallback(() => {
    cartStore.set((current) => ({ ...current, couponCode: null }));
  }, []);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const totals = useMemo(() => calculateTotals(cart.items, cart.couponCode), [cart.items, cart.couponCode]);

  const value = useMemo<CartContextValue>(
    () => ({
      items: cart.items,
      couponCode: cart.couponCode,
      totals,
      count: totals.itemCount,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      applyCoupon,
      removeCoupon,
      isCartOpen,
      openCart,
      closeCart,
    }),
    [
      cart.items,
      cart.couponCode,
      totals,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      applyCoupon,
      removeCoupon,
      isCartOpen,
      openCart,
      closeCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside <CartProvider>.");
  }
  return context;
}

/** Locks page scroll while a slide-over is open and closes it on Escape. */
export function useOverlayBehaviour(open: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);
}
