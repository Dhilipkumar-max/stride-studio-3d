import type { Metadata } from "next";
import { Suspense } from "react";
import { CartSkeleton, CartView } from "@/components/cart/CartView";

export const metadata: Metadata = {
  title: "Your bag",
  description: "Review your Stride Studio bag, apply a promo code and place a demo order — no payment required.",
};

export default function CartPage() {
  return (
    <Suspense fallback={<CartSkeleton />}>
      <CartView />
    </Suspense>
  );
}
