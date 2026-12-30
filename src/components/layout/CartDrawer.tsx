"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBag, Trash2, X } from "lucide-react";
import { useMemo } from "react";
import { products as ALL_PRODUCTS } from "@/data/products";
import { DesignBadge } from "@/components/ui/DesignBadge";
import { DesignCodePill } from "@/components/ui/DesignCodePill";
import { ProductImage } from "@/components/product/ProductImage";
import { QuantityStepper } from "@/components/cart/QuantityStepper";
import { TotalsList } from "@/components/cart/TotalsList";
import { UpsellProducts } from "@/components/cart/UpsellProducts";
import { useCart, useOverlayBehaviour } from "@/hooks/useCart";
import { usePlaceDemoOrder } from "@/hooks/usePlaceDemoOrder";
import { badgeColorsForItem, getUpsellProducts, productForId } from "@/lib/cart-helpers";
import { FREE_SHIPPING_THRESHOLD, MAX_ITEM_QTY } from "@/lib/cart";
import { formatINR } from "@/lib/format";

export function CartDrawer() {
  const { isCartOpen, closeCart, items, totals, updateQty, removeItem } = useCart();
  const { placeOrder, placing } = usePlaceDemoOrder();
  useOverlayBehaviour(isCartOpen, closeCart);

  const upsell = useMemo(() => getUpsellProducts(ALL_PRODUCTS, items, 2), [items]);
  const progress = Math.max(
    0,
    Math.min(100, Math.round(((FREE_SHIPPING_THRESHOLD - totals.amountToFreeShipping) / FREE_SHIPPING_THRESHOLD) * 100)),
  );

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <button
        type="button"
        aria-label="Close bag"
        onClick={closeCart}
        className="absolute inset-0 h-full w-full animate-fade-in cursor-default bg-ink/45 backdrop-blur-[3px]"
      />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[27rem] animate-slide-in-right flex-col bg-white shadow-lift">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="flex items-center gap-2 text-base font-semibold tracking-[-0.01em]">
            Your bag
            <span className="rounded-full bg-chalk px-2 py-0.5 text-xs font-semibold tabular-nums text-ink-soft">
              {totals.itemCount}
            </span>
          </h2>
          <button
            type="button"
            onClick={closeCart}
            autoFocus
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition hover:bg-chalk focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            aria-label="Close bag"
          >
            <X size={19} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-chalk">
              <ShoppingBag size={30} strokeWidth={1.5} />
            </span>
            <h3 className="headline mt-5 text-3xl">Your bag is empty</h3>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
              Pick a silhouette, tune every part in 3D and add your one-of-one design to the bag.
            </p>
            <Link
              href="/shop"
              onClick={closeCart}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-ink-soft"
            >
              Start shopping
              <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <>
            {/* Free shipping meter */}
            <div className="border-b border-line bg-paper px-5 py-3.5">
              <p className="text-xs font-medium text-ink-soft">
                {totals.freeShipping ? (
                  <span className="font-semibold text-emerald-700">Free standard shipping unlocked.</span>
                ) : (
                  <>
                    You&apos;re <span className="font-semibold text-ink">{formatINR(totals.amountToFreeShipping)}</span>{" "}
                    away from free shipping.
                  </>
                )}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-ink transition-[width] duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain">
              <ul className="divide-y divide-line px-5">
                {items.map((item) => {
                  const product = productForId(item.productId);
                  return (
                    <li key={item.key} className="flex gap-3.5 py-4">
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={closeCart}
                        className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl"
                        style={{ backgroundColor: product.tint }}
                        aria-label={`View ${item.name}`}
                      >
                        <ProductImage
                          product={product}
                          src={item.image}
                          alt={item.name}
                          sizes="96px"
                        />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <Link
                              href={`/product/${item.slug}`}
                              onClick={closeCart}
                              className="line-clamp-1 text-sm font-semibold text-ink underline-offset-2 hover:underline"
                            >
                              {item.name}
                            </Link>
                            <p className="mt-0.5 text-xs text-muted">
                              Size {item.size} · {item.colorName}
                            </p>
                          </div>
                          <p className="shrink-0 text-sm font-semibold tabular-nums">
                            {formatINR(item.price * item.qty)}
                          </p>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <DesignBadge colors={badgeColorsForItem(item)} size={22} ringColor="#F5F4F1" />
                          {item.designCode && <DesignCodePill code={item.designCode} compact />}
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <QuantityStepper
                            value={item.qty}
                            onChange={(next) => updateQty(item.key, next)}
                            max={MAX_ITEM_QTY}
                            label={`${item.name} quantity`}
                            compact
                          />
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-muted transition hover:bg-chalk hover:text-ink"
                            aria-label={`Remove ${item.name} from bag`}
                          >
                            <Trash2 size={13} />
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {upsell.length > 0 && (
                <div className="border-t border-line px-5 py-4">
                  <h3 className="eyebrow text-[10px] text-muted">Pairs well with</h3>
                  <div className="mt-3">
                    <UpsellProducts products={upsell} compact />
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="safe-bottom border-t border-line bg-white px-5 pt-4">
              <TotalsList totals={totals} compact />
              <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
                {totals.coupon ? `${totals.coupon.code} applied. ` : ""}
                Taxes are estimated. Demo checkout — no payment required.
              </p>
              <div className="mt-3.5 flex flex-col gap-2">
                <Link
                  href="/cart"
                  onClick={closeCart}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-white transition hover:bg-ink-soft active:scale-[0.99]"
                >
                  View bag &amp; checkout
                  <ArrowRight size={16} />
                </Link>
                <button
                  type="button"
                  onClick={placeOrder}
                  disabled={placing}
                  className="inline-flex h-11 items-center justify-center rounded-full border border-line-strong text-sm font-semibold text-ink transition hover:border-ink hover:bg-chalk disabled:cursor-wait disabled:opacity-70"
                >
                  {placing ? "Placing demo order…" : "Place demo order"}
                </button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
