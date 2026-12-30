"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { getMainGalleryImage, type Product } from "@/data/products";
import { useCart } from "@/hooks/useCart";
import { makeCartItem } from "@/lib/cart-helpers";
import { cn, formatINR } from "@/lib/format";
import { ProductImage } from "@/components/product/ProductImage";

interface UpsellProductsProps {
  products: Product[];
  compact?: boolean;
  /** Eager-load the first recommendation (used when the grid is above the fold on the cart page). */
  eager?: boolean;
}

/** Quick-add recommendations shown in the cart drawer and on the cart page. */
export function UpsellProducts({ products, compact = false, eager = false }: UpsellProductsProps) {
  const { addItem } = useCart();
  if (products.length === 0) return null;

  return (
    <div className={cn("grid gap-3", compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}>
      {products.map((product, index) => {
        const image = getMainGalleryImage(product) ?? product.gallery[0];
        return (
          <div key={product.id} className="flex flex-col rounded-2xl border border-line bg-white p-2.5">
            <div
              className="relative aspect-square overflow-hidden rounded-xl"
              style={{ backgroundColor: product.tint }}
            >
              {image && (
                <ProductImage
                  product={product}
                  src={image.src}
                  alt={image.alt}
                  priority={eager && index === 0}
                  sizes="(min-width: 1024px) 200px, 30vw"
                />
              )}
            </div>
            <Link
              href={`/product/${product.slug}`}
              className="mt-2.5 line-clamp-1 text-[13px] font-semibold text-ink underline-offset-2 hover:underline"
            >
              {product.name}
            </Link>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold tabular-nums">{formatINR(product.price)}</span>
              <button
                type="button"
                onClick={() => addItem(makeCartItem(product))}
                className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-ink-soft active:scale-95"
                aria-label={`Add ${product.name} to bag`}
              >
                <Plus size={12} strokeWidth={2.6} />
                Add
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
