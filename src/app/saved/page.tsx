import type { Metadata } from "next";
import { Suspense } from "react";
import { SavedSkeleton, SavedView } from "@/components/saved/SavedView";

export const metadata: Metadata = {
  title: "Saved designs",
  description: "Your saved Stride Studio designs, kept in this browser with their exact colours and design codes.",
};

export default function SavedPage() {
  return (
    <Suspense fallback={<SavedSkeleton />}>
      <SavedView />
    </Suspense>
  );
}
