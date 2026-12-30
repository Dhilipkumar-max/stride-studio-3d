import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopClient, ShopSkeleton } from "@/components/shop/ShopClient";

export const metadata: Metadata = {
  title: "Shop all sneakers",
  description:
    "Browse every Stride Studio sneaker and filter by category, audience, colour and price. Every product is viewable in 3D and available in named-part colourways.",
};

export default function ShopPage() {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <ShopClient />
    </Suspense>
  );
}
