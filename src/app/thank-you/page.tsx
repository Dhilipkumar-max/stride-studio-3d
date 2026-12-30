import type { Metadata } from "next";
import { Suspense } from "react";
import { ThankYouSkeleton, ThankYouView } from "@/components/checkout/ThankYouView";

export const metadata: Metadata = {
  title: "Order confirmed",
  description: "Your Stride Studio demo order receipt.",
};

export default function ThankYouPage() {
  return (
    <Suspense fallback={<ThankYouSkeleton />}>
      <ThankYouView />
    </Suspense>
  );
}
