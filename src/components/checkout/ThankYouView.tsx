"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ChevronRight,
  CircleCheck,
  Home,
  Lock,
  Receipt,
  Rotate3d,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { DesignBadge } from "@/components/ui/DesignBadge";
import { ProductImage } from "@/components/product/ProductImage";
import { TotalsList } from "@/components/cart/TotalsList";
import { useHydrated } from "@/hooks/useHydrated";
import { useOrders } from "@/hooks/useOrders";
import { FREE_SHIPPING_THRESHOLD, findCoupon, type CartTotals } from "@/lib/cart";
import { badgeColorsForItem, productForId } from "@/lib/cart-helpers";
import { designSharePath } from "@/lib/design";
import { formatDate, formatINR } from "@/lib/format";

const NEXT_STEPS = [
  {
    icon: Receipt,
    title: "Receipt saved",
    body: "Your demo order is stored right here in this browser — bookmark this page if you want to keep it handy.",
  },
  {
    icon: Sparkles,
    title: "Studio build",
    body: "Custom colour builds are assembled part by part, so allow 3–5 business days before dispatch.",
  },
  {
    icon: Truck,
    title: "On its way",
    body: `Standard shipping is free on orders over ${formatINR(FREE_SHIPPING_THRESHOLD)}, with carbon-neutral delivery on every parcel.`,
  },
];

export function ThankYouSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] animate-pulse px-4 pb-20 pt-6 sm:px-6 lg:px-8" aria-hidden="true">
      <div className="h-[300px] rounded-[2.5rem] bg-chalk sm:h-[340px]" />
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-4">
          <div className="h-28 rounded-[2rem] bg-chalk" />
          <div className="h-28 rounded-[2rem] bg-chalk" />
        </div>
        <div className="h-[420px] rounded-[2rem] bg-chalk" />
      </div>
      <span className="sr-only" role="status">
        Loading your order confirmation…
      </span>
    </div>
  );
}

export function ThankYouView() {
  const hydrated = useHydrated();
  const searchParams = useSearchParams();
  const orders = useOrders();
  const orderId = searchParams.get("order")?.trim() ?? "";
  const order = orderId ? orders[orderId] : undefined;

  if (!hydrated) return <ThankYouSkeleton />;

  /* --------------------------- receipt not found --------------------------- */
  if (!order) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs text-muted">
          <Link href="/" className="transition hover:text-ink">
            Home
          </Link>
          <ChevronRight size={12} aria-hidden="true" />
          <span className="font-medium text-ink" aria-current="page">
            Order
          </span>
        </nav>

        <section className="relative overflow-hidden rounded-[2.5rem] border border-line bg-chalk px-6 py-14 text-center sm:px-12 sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blush/80 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-sky/70 blur-3xl"
          />
          <div className="relative mx-auto max-w-lg">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-soft">
              <Receipt size={30} strokeWidth={1.6} className="text-ink" aria-hidden="true" />
            </span>
            <p className="eyebrow mt-6 text-muted">Order lookup</p>
            <h1 className="headline mt-2 text-4xl sm:text-5xl">We couldn&apos;t find that receipt.</h1>
            <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-ink-soft">
              {orderId ? (
                <>
                  Order{" "}
                  <code className="rounded-md bg-white/80 px-1.5 py-0.5 font-mono text-[13px] font-semibold text-ink">
                    {orderId}
                  </code>{" "}
                  isn&apos;t stored in this browser.{" "}
                </>
              ) : (
                "No order number was included in this link. "
              )}
              Demo receipts live only in the browser where the order was placed — clearing site data or opening the
              link on another device will hide them.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/shop"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition hover:bg-ink-soft active:scale-[0.98]"
              >
                <ShoppingBag size={16} aria-hidden="true" />
                Start a new bag
              </Link>
              <Link
                href="/cart"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-line-strong bg-white px-5 text-sm font-semibold text-ink transition hover:border-ink hover:bg-paper active:scale-[0.98]"
              >
                View bag &amp; checkout
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link
                href="/"
                className="inline-flex h-12 items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink underline-offset-4 transition hover:underline"
              >
                <Home size={16} aria-hidden="true" />
                Back home
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  /* ------------------------------ found order ------------------------------ */

  const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0);
  const coupon = findCoupon(order.couponCode);
  const totals: CartTotals = {
    itemCount,
    subtotal: order.subtotal,
    discount: order.discount,
    shipping: order.shipping,
    tax: order.tax,
    total: order.total,
    coupon: coupon ?? null,
    freeShipping: order.shipping === 0,
    amountToFreeShipping: 0,
  };
  const orderedAt = formatDate(order.createdAt, true);
  const summaryCode = coupon?.code ?? order.couponCode ?? null;

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs text-muted">
        <Link href="/" className="transition hover:text-ink">
          Home
        </Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span className="font-medium text-ink" aria-current="page">
          Order confirmed
        </span>
      </nav>

      {/* ================================ HERO ================================ */}
      <section className="relative overflow-hidden rounded-[2.5rem] border border-line bg-chalk px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(17,17,17,0.07)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom_right,black,transparent_75%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-volt/50 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-sky/70 blur-3xl"
        />

        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-ink text-volt shadow-lift">
              <CircleCheck size={28} strokeWidth={2} aria-hidden="true" />
            </span>
            <p className="eyebrow mt-6 text-muted">Order confirmed</p>
            <h1 className="headline mt-2 text-5xl leading-[0.88] sm:text-6xl lg:text-7xl">You&apos;re all set.</h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink-soft">
              Thanks for building with Stride Studio. Your demo order is locked in and the receipt below is saved to
              this browser — come back to this page any time to see it again.
            </p>
          </div>

          <dl className="grid shrink-0 grid-cols-2 gap-3 lg:w-[25rem]">
            <div className="col-span-2 rounded-2xl border border-line bg-white/90 px-4 py-3.5 shadow-soft backdrop-blur">
              <dt className="eyebrow text-[9.5px] text-muted">Order no.</dt>
              <dd className="mt-1.5 font-mono text-[13px] font-bold tracking-[-0.01em] text-ink">{order.id}</dd>
            </div>
            <div className="rounded-2xl border border-line bg-white/90 px-4 py-3.5 shadow-soft backdrop-blur">
              <dt className="eyebrow text-[9.5px] text-muted">Placed</dt>
              <dd className="mt-1.5 text-[13px] font-semibold leading-snug text-ink">{orderedAt}</dd>
            </div>
            <div className="rounded-2xl border border-line bg-white/90 px-4 py-3.5 shadow-soft backdrop-blur">
              <dt className="eyebrow text-[9.5px] text-muted">Total</dt>
              <dd className="mt-1.5 text-[17px] font-semibold tabular-nums tracking-[-0.02em] text-ink">
                {formatINR(order.total)}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ============================== RECEIPT =============================== */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="min-w-0 space-y-6">
          {/* Items */}
          <section aria-labelledby="receipt-items-title" className="overflow-hidden rounded-[2rem] border border-line bg-white shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
              <h2 id="receipt-items-title" className="text-lg font-semibold tracking-[-0.01em] text-ink">
                Your order
              </h2>
              <span className="rounded-full bg-chalk px-2.5 py-1 text-xs font-semibold tabular-nums text-ink-soft">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </span>
            </div>

            <ul className="divide-y divide-line">
              {order.items.map((item) => {
                const product = productForId(item.productId);
                return (
                  <li key={item.key} className="flex gap-4 p-4 sm:gap-5 sm:p-5">
                    <Link
                      href={
                        item.designCode
                          ? designSharePath(item.slug, item.designCode)
                          : `/product/${item.slug}`
                      }
                      className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl outline-none ring-ink/10 transition hover:ring-2 focus-visible:ring-2 focus-visible:ring-ink sm:h-28 sm:w-28"
                      style={{ backgroundColor: product.tint }}
                      aria-label={item.designCode ? `Open ${item.name} design in 3D` : `View ${item.name}`}
                    >
                      <ProductImage
                        product={product}
                        src={item.image}
                        alt={item.name}
                        sizes="(min-width: 640px) 112px, 96px"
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
                          <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                            {item.qty} × {formatINR(item.price)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                        <DesignBadge colors={badgeColorsForItem(item)} size={24} ringColor="#ffffff" />
                        {item.designCode && (
                          <>
                            <code className="max-w-full break-all rounded-md bg-chalk px-2 py-1 font-mono text-[10.5px] font-medium leading-relaxed text-ink-soft">
                              {item.designCode}
                            </code>
                            <Link
                              href={designSharePath(item.slug, item.designCode)}
                              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-semibold text-ink underline decoration-line-strong underline-offset-2 transition hover:decoration-ink"
                            >
                              <Rotate3d size={12.5} aria-hidden="true" />
                              Reopen design in 3D
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* What happens next */}
          <section aria-labelledby="receipt-next-title" className="rounded-[2rem] border border-line bg-paper p-5 sm:p-6">
            <p className="eyebrow text-muted">What happens next</p>
            <h2 id="receipt-next-title" className="headline mt-1.5 text-2xl sm:text-3xl">
              From studio to doorstep
            </h2>
            <ol className="mt-5 grid gap-5 sm:grid-cols-3 sm:gap-4">
              {NEXT_STEPS.map((step, index) => (
                <li key={step.title} className="rounded-2xl border border-line bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-chalk text-ink">
                      <step.icon size={17} strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    <span className="font-display text-xl leading-none tracking-wide text-muted" aria-hidden="true">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-sm font-semibold text-ink">{step.title}</h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* ============================ SUMMARY CARD =========================== */}
        <aside aria-label="Order summary" className="space-y-4 lg:sticky lg:top-[112px]">
          <div className="rounded-[2rem] border border-line bg-white p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold tracking-[-0.01em] text-ink">Receipt</h2>
              <span className="rounded-full bg-volt px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ink">
                Demo order
              </span>
            </div>

            <dl className="mt-4 space-y-2 border-b border-line pb-4 text-[13px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Order number</dt>
                <dd className="font-mono font-semibold text-ink">{order.id}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Placed</dt>
                <dd className="font-medium text-ink">{orderedAt}</dd>
              </div>
              {summaryCode && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Promo code</dt>
                  <dd className="font-mono font-semibold text-ink">{summaryCode}</dd>
                </div>
              )}
            </dl>

            <TotalsList totals={totals} className="mt-4" />

            <p className="mt-5 flex items-start gap-2 rounded-2xl bg-chalk px-3.5 py-3 text-[11.5px] leading-relaxed text-ink-soft">
              <Lock size={13} className="mt-0.5 shrink-0 text-ink" aria-hidden="true" />
              <span>
                This is a demo receipt. No payment was processed, no card details were collected and no physical
                order will ship.
              </span>
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                href="/shop"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-white transition hover:bg-ink-soft active:scale-[0.99]"
              >
                Keep shopping
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/product/kix-court-1-retro?view=3d"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line-strong bg-white text-sm font-semibold text-ink transition hover:border-ink hover:bg-paper active:scale-[0.99]"
              >
                <Rotate3d size={15} aria-hidden="true" />
                Design another in 3D
              </Link>
              <Link
                href="/saved"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold text-ink underline-offset-4 transition hover:underline"
              >
                Back to saved designs
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
