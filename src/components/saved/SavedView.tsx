"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronRight,
  Rotate3d,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import { getPopularPicks } from "@/data/products";
import { DesignBadge } from "@/components/ui/DesignBadge";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductImage } from "@/components/product/ProductImage";
import { useCart } from "@/hooks/useCart";
import { useHydrated } from "@/hooks/useHydrated";
import { useSavedDesigns, type SavedDesign } from "@/hooks/useSavedDesigns";
import { makeCartItem, productForId } from "@/lib/cart-helpers";
import { designSharePath, weightedPartColors } from "@/lib/design";
import { cn, formatDate, formatINR } from "@/lib/format";

export function SavedSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] animate-pulse px-4 pb-20 pt-6 sm:px-6 lg:px-8" aria-hidden="true">
      <div className="h-3 w-40 rounded-full bg-chalk" />
      <div className="mt-5 h-12 w-72 rounded-2xl bg-chalk" />
      <div className="mt-4 h-4 w-full max-w-lg rounded-full bg-chalk" />
      <div className="mt-9 grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index}>
            <div className="aspect-square rounded-[1.75rem] bg-chalk" />
            <div className="mt-4 h-4 w-2/3 rounded-full bg-chalk" />
            <div className="mt-2 h-3 w-1/3 rounded-full bg-chalk" />
          </div>
        ))}
      </div>
      <span className="sr-only" role="status">
        Loading saved designs…
      </span>
    </div>
  );
}

export function SavedView() {
  const hydrated = useHydrated();
  const { designs, removeDesign, clearDesigns } = useSavedDesigns();
  const { addItem } = useCart();
  const [addedId, setAddedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const addedTimer = useRef<number | null>(null);
  const confirmTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (addedTimer.current) window.clearTimeout(addedTimer.current);
      if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
    },
    [],
  );

  function handleAdd(design: SavedDesign) {
    const product = productForId(design.productId);
    addItem(
      makeCartItem(product, {
        size: design.size,
        colorIndex: 0,
        colorName: design.colorName,
        colors: design.colors,
        designCode: design.designCode,
        qty: 1,
      }),
    );
    setAddedId(design.id);
    if (addedTimer.current) window.clearTimeout(addedTimer.current);
    addedTimer.current = window.setTimeout(() => {
      setAddedId((current) => (current === design.id ? null : current));
    }, 2200);
  }

  function handleClearAll() {
    if (!confirmClear) {
      setConfirmClear(true);
      if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
      confirmTimer.current = window.setTimeout(() => setConfirmClear(false), 3200);
      return;
    }
    if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
    setConfirmClear(false);
    clearDesigns();
  }

  if (!hydrated) return <SavedSkeleton />;

  const popular = designs.length === 0 ? getPopularPicks(4) : [];

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-muted">
        <Link href="/" className="transition hover:text-ink">
          Home
        </Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span className="font-medium text-ink" aria-current="page">
          Saved designs
        </span>
      </nav>

      {designs.length === 0 ? (
        <>
          <section className="relative overflow-hidden rounded-[2.5rem] border border-line bg-chalk px-6 py-14 text-center sm:px-12 sm:py-20">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-volt/45 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-blush/80 blur-3xl"
            />
            <div className="relative mx-auto max-w-lg">
              <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-soft">
                <Bookmark size={30} strokeWidth={1.6} className="text-ink" aria-hidden="true" />
              </span>
              <p className="eyebrow mt-6 text-muted">Your studio shelf</p>
              <h1 className="headline mt-2 text-4xl sm:text-5xl">No saved designs yet.</h1>
              <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-ink-soft">
                Recolor a silhouette in the 3D studio and tap <span className="font-semibold text-ink">Save</span>.
                Your looks — with their exact part colours and design codes — stay right here in this browser.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  href="/product/kix-court-1-retro?view=3d"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition hover:bg-ink-soft active:scale-[0.98]"
                >
                  <Rotate3d size={16} aria-hidden="true" />
                  Open the 3D Studio
                </Link>
                <Link
                  href="/shop"
                  className="inline-flex h-12 items-center gap-2 rounded-full border border-line-strong bg-white px-5 text-sm font-semibold text-ink transition hover:border-ink hover:bg-paper active:scale-[0.98]"
                >
                  Browse the collection
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
              <p className="mt-5 inline-flex items-center gap-1.5 text-[11.5px] text-muted">
                <Sparkles size={13} aria-hidden="true" />
                No account needed — saved looks live only on this device.
              </p>
            </div>
          </section>

          <section aria-labelledby="saved-empty-picks" className="mt-14">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow text-muted">Need a starting point?</p>
                <h2 id="saved-empty-picks" className="headline mt-2 text-3xl sm:text-4xl">
                  Popular picks
                </h2>
              </div>
              <Link
                href="/shop"
                className="hidden items-center gap-1.5 text-sm font-semibold text-ink underline-offset-4 hover:underline sm:inline-flex"
              >
                Shop all
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
              {popular.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={index < 2}
                  sizes="(min-width: 1024px) 22vw, 50vw"
                />
              ))}
            </div>
          </section>
        </>
      ) : (
        <>
          {/* Header */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="eyebrow text-muted">Your studio shelf</p>
              <h1 className="headline mt-2 flex flex-wrap items-center gap-3 text-5xl sm:text-6xl">
                Saved designs
                <span className="rounded-full bg-chalk px-3.5 py-1.5 font-sans text-sm font-semibold tracking-normal text-ink-soft tabular-nums">
                  {designs.length} {designs.length === 1 ? "look" : "looks"}
                </span>
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
                Every look keeps its exact part colours and design code. Reopen one in the 3D studio, add it straight
                to your bag, or clear the shelf.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleClearAll}
                className={cn(
                  "inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition active:scale-[0.98]",
                  confirmClear
                    ? "border-ember bg-ember text-white"
                    : "border-line-strong bg-white text-ink hover:border-ink hover:bg-chalk",
                )}
              >
                <Trash2 size={15} aria-hidden="true" />
                {confirmClear ? "Tap again to clear all" : "Clear all"}
              </button>
              <Link
                href="/shop"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white transition hover:bg-ink-soft active:scale-[0.98]"
              >
                Find more to remix
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Saved grid */}
          <ul className="mt-9 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {designs.map((design, index) => {
              const product = productForId(design.productId);
              const badge = weightedPartColors(product.customizableParts, design.colors).map((color) => ({
                hex: color.hex,
                weight: color.weight,
                label: color.label,
              }));
              const added = addedId === design.id;
              const shareHref = designSharePath(design.slug, design.designCode);
              return (
                <li key={design.id} className="flex flex-col">
                  <div className="group relative overflow-hidden rounded-[1.75rem]" style={{ backgroundColor: product.tint }}>
                    <Link
                      href={shareHref}
                      aria-label={`Open ${design.name} in the 3D studio`}
                      className="relative block aspect-square outline-none focus-visible:ring-2 focus-visible:ring-ink"
                    >
                      <ProductImage
                        product={product}
                        src={design.image}
                        alt={`${design.name} — ${design.colorName} design`}
                        priority={index === 0}
                        sizes="(min-width: 1280px) 23vw, (min-width: 1024px) 30vw, (min-width: 640px) 46vw, 90vw"
                        className="transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                      />
                      <span className="pointer-events-none absolute inset-x-4 bottom-4 flex translate-y-3 items-center justify-between rounded-full bg-white/95 px-4 py-2.5 text-xs font-semibold text-ink opacity-0 shadow-soft backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                        <span className="inline-flex items-center gap-1.5">
                          <Rotate3d size={14} aria-hidden="true" />
                          Reopen in 3D Studio
                        </span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </Link>
                    <span className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ink shadow-soft backdrop-blur">
                      <span className="h-1.5 w-1.5 rounded-full bg-volt ring-1 ring-ink/20" aria-hidden="true" />
                      Saved
                    </span>
                  </div>

                  <div className="mt-4 flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="eyebrow text-[10px] text-muted">
                          {product.collection} · {design.colorName}
                        </p>
                        <Link
                          href={`/product/${design.slug}`}
                          className="mt-1.5 block truncate text-[15px] font-semibold tracking-[-0.01em] text-ink underline-offset-4 hover:underline"
                        >
                          {design.name}
                        </Link>
                      </div>
                      <p className="shrink-0 text-[15px] font-semibold tabular-nums tracking-[-0.01em]">
                        {formatINR(design.price)}
                      </p>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2.5">
                      <DesignBadge colors={badge} size={26} />
                      <div className="min-w-0">
                        <code className="block truncate font-mono text-[10.5px] font-semibold text-ink-soft">
                          {design.designCode}
                        </code>
                        <p className="mt-0.5 truncate text-[10.5px] text-muted">
                          Size {design.size} · Saved {formatDate(design.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <Link
                        href={shareHref}
                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-3 text-[13px] font-semibold text-white transition hover:bg-ink-soft active:scale-[0.98]"
                      >
                        <Rotate3d size={14.5} aria-hidden="true" />
                        Open in 3D
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleAdd(design)}
                        aria-label={`Add ${design.name} design to bag`}
                        title={added ? "Added to bag" : "Add this design to bag"}
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition active:scale-95",
                          added
                            ? "border-ink bg-volt text-ink"
                            : "border-line-strong bg-white text-ink hover:border-ink hover:bg-chalk",
                        )}
                      >
                        {added ? (
                          <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                        ) : (
                          <ShoppingBag size={16} strokeWidth={2} aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeDesign(design.id)}
                        aria-label={`Remove ${design.name} from saved designs`}
                        title="Remove from saved"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line-strong bg-white text-muted transition hover:border-ember hover:text-ember active:scale-95"
                      >
                        <Trash2 size={15.5} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <p role="status" aria-live="polite" className="sr-only">
            {addedId
              ? `Added ${designs.find((design) => design.id === addedId)?.name ?? "design"} to your bag.`
              : ""}
          </p>
        </>
      )}
    </div>
  );
}
