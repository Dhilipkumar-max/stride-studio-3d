"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { createOrderId, saveOrder, type Order } from "@/lib/orders";
import { useCart } from "./useCart";

/**
 * "Place Demo Order" flow: writes a mock receipt to localStorage, clears the bag and
 * routes to /thank-you?order=… — no payment details are ever collected.
 */
export function usePlaceDemoOrder() {
  const router = useRouter();
  const { items, totals, couponCode, clearCart, closeCart } = useCart();
  const [placing, setPlacing] = useState(false);

  const placeOrder = useCallback(() => {
    if (placing || items.length === 0) return;
    setPlacing(true);

    const order: Order = {
      id: createOrderId(),
      createdAt: new Date().toISOString(),
      items,
      subtotal: totals.subtotal,
      discount: totals.discount,
      shipping: totals.shipping,
      tax: totals.tax,
      total: totals.total,
      couponCode,
      couponLabel: totals.coupon?.label ?? null,
    };

    saveOrder(order);
    clearCart();
    closeCart();
    router.push(`/thank-you?order=${encodeURIComponent(order.id)}`);
    // If navigation is slow, let the button return to its resting state.
    window.setTimeout(() => setPlacing(false), 1500);
  }, [placing, items, totals, couponCode, clearCart, closeCart, router]);

  return { placeOrder, placing };
}
