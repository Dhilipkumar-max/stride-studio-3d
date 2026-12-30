"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  BadgePercent,
  Check,
  ChevronRight,
  CreditCard,
  LoaderCircle,
  Lock,
  Rotate3d,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { getPopularPicks, getProductById, products as ALL_PRODUCTS } from "@/data/products";
import { DesignBadge } from "@/components/ui/DesignBadge";
import { DesignCodePill } from "@/components/ui/DesignCodePill";
import { ProductImage } from "@/components/product/ProductImage";
import { ProductCard } from "@/components/product/ProductCard";
import { QuantityStepper } from "@/components/cart/QuantityStepper";
import { TotalsList } from "@/components/cart/TotalsList";
import { UpsellProducts } from "@/components/cart/UpsellProducts";
import { useCart } from "@/hooks/useCart";
import { useHydrated } from "@/hooks/useHydrated";
import { usePlaceDemoOrder } from "@/hooks/usePlaceDemoOrder";
import { badgeColorsForItem, getUpsellProducts, productForId } from "@/lib/cart-helpers";
import { COUPONS, FREE_SHIPPING_THRESHOLD, MAX_ITEM_QTY, SHIPPING_FLAT_RATE } from "@/lib/cart";
import { designSharePath } from "@/lib/design";
import { cn, formatINR } from "@/lib/format";

type CouponFeedback = { tone: "error" | "success" | "info"; message: string } | null;

export function CartSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] animate-pulse px-4 pb-20 pt-6 sm:px-6 lg:px-8" aria-hidden="true">
      <div className="h-3 w-40 rounded-full bg-chalk" />
      <div className="mt-5 h-12 w-64 rounded-2xl bg-chalk" />
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-4">
          <div className="h-20 rounded-[2rem] bg-chalk" />
          <div className="h-[420px] rounded-[2rem] bg-chalk" />
        </div>
        <div className="h-[460px] rounded-[2rem] bg-chalk" />
      </div>
      <span className="sr-only" role="status">
        Loading your bag…
      </span>
    </div>
  );
}

export function CartView() {
  const hydrated = useHydrated();
  const { items, totals, couponCode, updateQty, removeItem, clearCart, applyCoupon, removeCoupon, count } = useCart();
  const { placeOrder, placing } = usePlaceDemoOrder();
  const [couponInput, setCouponInput] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<CouponFeedback>(null);

  const upsell = useMemo(() => getUpsellProducts(ALL_PRODUCTS, items, 3), [items]);
  const popular = useMemo(() => getPopularPicks(4), []);
  const progress = Math.max(
    0,
    Math.min(
      100,
      Math.round(((FREE_SHIPPING_THRESHOLD - totals.amountToFreeShipping) / FREE_SHIPPING_THRESHOLD) * 100),
    ),
  );

  function handleApplyCoupon(raw: string) {
    const result = applyCoupon(raw);
    if (result.ok) {
      setCouponInput("");
      setCouponFeedback({ tone: "success", message: result.message });
    } else {
      setCouponFeedback({ tone: "error", message: result.message });
    }
  }

  function handleCouponSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    handleApplyCoupon(couponInput);
  }

  if (!hydrated) return <CartSkeleton />;

  /* --------------------------- order being placed -------------------------- */
  if (placing && items.length === 0) {
    return (
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-center px-4 py-24 text-center sm:px-6 lg:px-8">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-chalk">
          <LoaderCircle size={28} className="animate-spin text-ink" aria-hidden="true" />
        </span>
        <h1 className="headline mt-6 text-4xl sm:text-5xl">Wrapping up your order…</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted" role="status">
          Saving your demo receipt and clearing the bag. You&apos;ll be taken to your confirmation in a moment.
        </p>
      </div>
    );
  }

  /* ------------------------------- empty bag ------------------------------- */
  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs text-muted">
          <Link href="/" className="transition hover:text-ink">
            Home
          </Link>
          <ChevronRight size={12} aria-hidden="true" />
          <span className="font-medium text-ink" aria-current="page">
            Bag
          </span>
        </nav>

        <section className="relative overflow-hidden rounded-[2.5rem] border border-line bg-chalk px-6 py-14 text-center sm:px-12 sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-volt/40 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-sky/70 blur-3xl"
          />
          <div className="relative mx-auto max-w-lg">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-soft">
              <ShoppingBag size={32} strokeWidth={1.5} className="text-ink" aria-hidden="true" />
            </span>
            <p className="eyebrow mt-6 text-muted">Your bag</p>
            <h1 className="headline mt-2 text-4xl sm:text-5xl">Your bag is empty.</h1>
            <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-ink-soft">
              Nothing in here yet. Pick a silhouette, tune every part in the 3D studio and add a one-of-one design —
              your saved codes keep the look alive.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/shop"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition hover:bg-ink-soft active:scale-[0.98]"
              >
                Shop the collection
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/product/kix-court-1-retro?view=3d"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-line-strong bg-white px-5 text-sm font-semibold text-ink transition hover:border-ink hover:bg-paper active:scale-[0.98]"
              >
                <Rotate3d size={16} aria-hidden="true" />
                Open the 3D Studio
              </Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="empty-bag-picks" className="mt-14">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-muted">Start here</p>
              <h2 id="empty-bag-picks" className="headline mt-2 text-3xl sm:text-4xl">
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
      </div>
    );
  }

  /* ------------------------------- filled bag ------------------------------ */

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-muted">
        <Link href="/" className="transition hover:text-ink">
          Home
        </Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span className="font-medium text-ink" aria-current="page">
          Bag
        </span>
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-muted">Your bag</p>
          <h1 className="headline mt-2 flex flex-wrap items-center gap-3 text-5xl sm:text-6xl">
            Bag &amp; checkout
            <span className="rounded-full bg-chalk px-3.5 py-1.5 font-sans text-sm font-semibold tracking-normal text-ink-soft tabular-nums">
              {count} {count === 1 ? "item" : "items"}
            </span>
          </h1>
        </div>
        <Link
          href="/shop"
          className="inline-flex h-11 items-center gap-2 rounded-full border border-line-strong bg-white px-4 text-sm font-semibold text-ink transition hover:border-ink hover:bg-chalk"
        >
          Continue shopping
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_25rem]">
        {/* ============================ LEFT: ITEMS ============================ */}
        <div className="min-w-0 space-y-6">
          {/* Free shipping meter */}
          <div className="rounded-[1.75rem] border border-line bg-paper px-5 py-4">
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm font-medium text-ink-soft">
                <Truck size={16} className="shrink-0 text-ink" aria-hidden="true" />
                {totals.coupon?.kind === "free-shipping" ? (
                  <span>
                    <span className="font-semibold text-emerald-700">FREE SHIPPING</span> applied — standard shipping
                    is on us.
                  </span>
                ) : totals.freeShipping ? (
                  <span>
                    <span className="font-semibold text-emerald-700">Free standard shipping unlocked.</span> Nice
                    haul.
                  </span>
                ) : (
                  <span>
                    You&apos;re{" "}
                    <span className="font-semibold text-ink">{formatINR(totals.amountToFreeShipping)}</span> away
                    from free standard shipping.
                  </span>
                )}
              </p>
              <span className="hidden shrink-0 text-xs font-semibold tabular-nums text-muted sm:inline">
                {progress}%
              </span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-500",
                  totals.freeShipping ? "bg-emerald-600" : "bg-ink",
                )}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Items */}
          <ul className="divide-y divide-line overflow-hidden rounded-[2rem] border border-line bg-white shadow-soft">
            {items.map((item, index) => {
              const product = getProductById(item.productId);
              const tint = product?.tint ?? "#f5f4f1";
              const imageProduct = product ?? productForId(item.productId);
              const badge = badgeColorsForItem(item);
              return (
                <li key={item.key} className="flex gap-4 p-4 sm:gap-5 sm:p-5">
                  <Link
                    href={
                      item.designCode
                        ? designSharePath(item.slug, item.designCode)
                        : `/product/${item.slug}`
                    }
                    className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl outline-none ring-ink/10 transition hover:ring-2 focus-visible:ring-2 focus-visible:ring-ink sm:h-32 sm:w-32"
                    style={{ backgroundColor: tint }}
                    aria-label={item.designCode ? `Open ${item.name} design in 3D` : `View ${item.name}`}
                  >
                    <ProductImage
                      product={imageProduct}
                      src={item.image}
                      alt={item.name}
                      priority={index === 0}
                      sizes="(min-width: 640px) 128px, 96px"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/product/${item.slug}`}
                          className="line-clamp-1 text-[15px] font-semibold tracking-[-0.01em] text-ink underline-offset-2 hover:underline"
                        >
                          {item.name}
                        </Link>
                        <p className="mt-1 text-xs text-muted">
                          Size {item.size} · {item.colorName}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[15px] font-semibold tabular-nums tracking-[-0.01em]">
                          {formatINR(item.price * item.qty)}
                        </p>
                        {item.qty > 1 && (
                          <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                            {formatINR(item.price)} each
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <DesignBadge colors={badge} size={24} ringColor="#ffffff" />
                      {item.designCode && (
                        <>
                          <DesignCodePill code={item.designCode} />
                          <Link
                            href={designSharePath(item.slug, item.designCode)}
                            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-semibold text-ink underline decoration-line-strong underline-offset-2 transition hover:decoration-ink"
                          >
                            <Rotate3d size={12.5} aria-hidden="true" />
                            Open in 3D
                          </Link>
                        </>
                      )}
                    </div>

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3.5">
                      <QuantityStepper
                        value={item.qty}
                        onChange={(next) => updateQty(item.key, next)}
                        max={MAX_ITEM_QTY}
                        label={`${item.name} quantity`}
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-muted transition hover:bg-chalk hover:text-ink"
                        aria-label={`Remove ${item.name} from bag`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                clearCart();
                setCouponFeedback(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-muted underline decoration-line-strong underline-offset-4 transition hover:text-ink hover:decoration-ink"
            >
              <Trash2 size={13} aria-hidden="true" />
              Clear bag
            </button>
          </div>

          {/* Recommendations */}
          {upsell.length > 0 && (
            <section
              aria-labelledby="cart-upsell-title"
              className="rounded-[2rem] border border-line bg-paper p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow text-muted">Pairs well with</p>
                  <h2 id="cart-upsell-title" className="headline mt-1.5 text-2xl sm:text-3xl">
                    Complete the fit
                  </h2>
                </div>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink underline underline-offset-4 decoration-line-strong transition hover:decoration-ink"
                >
                  Browse all
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-4">
                <UpsellProducts products={upsell} eager />
              </div>
            </section>
          )}
        </div>

        {/* =========================== RIGHT: SUMMARY ========================== */}
        <aside aria-label="Order summary" className="lg:sticky lg:top-[112px]">
          <div className="rounded-[2rem] border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="text-lg font-semibold tracking-[-0.01em] text-ink">Order summary</h2>

            {/* Coupon */}
            <div className="mt-5 border-b border-line pb-5">
              {couponCode ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                        <Tag size={14} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-mono text-sm font-bold tracking-wide text-emerald-900">
                          {couponCode}
                        </p>
                        <p className="truncate text-[11.5px] text-emerald-800">
                          {totals.coupon?.description ?? "Promo code applied"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        removeCoupon();
                        setCouponFeedback(null);
                      }}
                      aria-label={`Remove coupon ${couponCode}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-emerald-900 transition hover:bg-emerald-100"
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <form onSubmit={handleCouponSubmit} className="flex gap-2" noValidate>
                    <label htmlFor="cart-coupon" className="sr-only">
                      Promo code
                    </label>
                    <div className="relative min-w-0 flex-1">
                      <BadgePercent
                        size={16}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                        aria-hidden="true"
                      />
                      <input
                        id="cart-coupon"
                        name="coupon"
                        type="text"
                        value={couponInput}
                        onChange={(event) => {
                          setCouponInput(event.target.value);
                          if (couponFeedback) setCouponFeedback(null);
                        }}
                        placeholder="Promo code"
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        aria-invalid={couponFeedback?.tone === "error"}
                        aria-describedby="cart-coupon-feedback"
                        className="h-11 w-full rounded-full border border-line-strong bg-white pl-10 pr-3 font-mono text-xs uppercase tracking-wide text-ink outline-none transition placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-muted focus:border-ink"
                      />
                    </div>
                    <button
                      type="submit"
                      className="h-11 shrink-0 rounded-full bg-ink px-4 text-sm font-semibold text-white transition hover:bg-ink-soft active:scale-[0.98]"
                    >
                      Apply
                    </button>
                  </form>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-muted">Try:</span>
                    {COUPONS.map((coupon) => (
                      <button
                        key={coupon.code}
                        type="button"
                        onClick={() => handleApplyCoupon(coupon.code)}
                        title={coupon.description}
                        className="rounded-full border border-line bg-paper px-2.5 py-1 font-mono text-[10.5px] font-semibold text-ink-soft transition hover:border-ink hover:text-ink"
                      >
                        {coupon.code}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div id="cart-coupon-feedback" aria-live="polite" className="mt-2 empty:hidden">
                {couponFeedback && !couponCode && (
                  <p
                    className={cn(
                      "flex items-start gap-1.5 text-xs leading-relaxed",
                      couponFeedback.tone === "error" ? "text-ember" : "text-emerald-700",
                    )}
                  >
                    {couponFeedback.tone === "error" ? (
                      <X size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Check size={13} strokeWidth={2.6} className="mt-0.5 shrink-0" aria-hidden="true" />
                    )}
                    {couponFeedback.message}
                  </p>
                )}
              </div>
            </div>

            {/* Totals */}
            <TotalsList totals={totals} className="mt-5" />

            {/* Demo checkout */}
            <button
              type="button"
              onClick={placeOrder}
              disabled={placing}
              className="mt-6 inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-ink px-5 text-[15px] font-semibold text-white transition hover:bg-ink-soft active:scale-[0.99] disabled:cursor-wait disabled:opacity-70"
            >
              {placing ? (
                <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
              ) : (
                <CreditCard size={18} strokeWidth={2} aria-hidden="true" />
              )}
              {placing ? "Placing demo order…" : `Place demo order — ${formatINR(totals.total)}`}
            </button>
            <p className="mt-3 flex items-start gap-2 text-[11.5px] leading-relaxed text-muted">
              <Lock size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Demo checkout — no payment details are collected and nothing ships. We&apos;ll save a mock receipt to
                this browser and take you to the confirmation page.
              </span>
            </p>

            <ul className="mt-5 grid gap-2.5 border-t border-line pt-5 text-xs leading-snug text-ink-soft">
              <li className="flex items-center gap-2.5">
                <Truck size={15} className="shrink-0 text-ink" aria-hidden="true" />
                Free standard shipping over {formatINR(FREE_SHIPPING_THRESHOLD)} · flat {formatINR(SHIPPING_FLAT_RATE)} otherwise
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck size={15} className="shrink-0 text-ink" aria-hidden="true" />
                30-day returns, custom builds included
              </li>
              <li className="flex items-center gap-2.5">
                <Rotate3d size={15} className="shrink-0 text-ink" aria-hidden="true" />
                Every custom design ships in 3–5 business days
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
