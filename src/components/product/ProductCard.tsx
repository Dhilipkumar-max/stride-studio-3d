import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Product } from "@/data/products";
import { cn, formatINR } from "@/lib/format";
import { ProductImage } from "./ProductImage";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  className?: string;
  sizes?: string;
}

export function ProductCard({ product, priority = false, className, sizes }: ProductCardProps) {
  const primary = product.gallery.find((image) => image.main) ?? product.gallery[0];
  const secondary =
    product.gallery.find((image) => image !== primary && image.colorIndex !== primary?.colorIndex) ??
    product.gallery.find((image) => image !== primary) ??
    primary;
  const badge = product.badge;

  return (
    <Link
      href={`/product/${product.slug}`}
      className={cn("group block rounded-[1.75rem] outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-4", className)}
      aria-label={`${product.name} — ${formatINR(product.price)}`}
    >
      <div
        className="relative overflow-hidden rounded-[1.75rem]"
        style={{ backgroundColor: product.tint }}
      >
        <div className="relative aspect-square">
          {primary && (
            <ProductImage
              product={product}
              src={primary.src}
              alt={primary.alt}
              colorIndex={primary.colorIndex}
              priority={priority}
              sizes={sizes}
              className="transition-transform duration-700 ease-out group-hover:scale-[1.05]"
            />
          )}
          {secondary && secondary !== primary && (
            <div className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
              <ProductImage
                product={product}
                src={secondary.src}
                alt={secondary.alt}
                colorIndex={secondary.colorIndex}
                sizes={sizes}
                className="scale-[1.03]"
              />
            </div>
          )}
        </div>

        <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap gap-2">
          {badge && (
            <span
              className={cn(
                "rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em]",
                badge === "New" ? "bg-volt text-ink" : "bg-ink text-white",
              )}
            >
              {badge}
            </span>
          )}
        </div>

        <span className="pointer-events-none absolute bottom-4 left-4 right-4 flex translate-y-3 items-center justify-between rounded-full bg-white/95 px-4 py-2.5 text-xs font-semibold text-ink opacity-0 shadow-soft backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          Customize in 3D
          <ArrowUpRight size={15} strokeWidth={2.2} />
        </span>
      </div>

      <div className="mt-4 flex items-start justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <p className="eyebrow text-[10px] text-muted">
            {product.collection} · {product.audience}
          </p>
          <h3 className="mt-1.5 truncate text-[15px] font-semibold tracking-[-0.01em] text-ink underline-offset-4 group-hover:underline">
            {product.name}
          </h3>
          <p className="mt-1 line-clamp-1 text-[13px] text-muted max-sm:hidden">{product.shortDescription}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <p className="text-[15px] font-semibold tabular-nums tracking-[-0.01em]">
            {formatINR(product.price)}
          </p>
          <div className="flex items-center gap-1" aria-label={`${product.colors.length} colorways`}>
            {product.colors.slice(0, 4).map((color) => (
              <span
                key={color.name}
                title={color.name}
                className="h-3 w-3 rounded-full border border-ink/15"
                style={{ backgroundColor: color.hex }}
              />
            ))}
            {product.colors.length > 4 && (
              <span className="text-[10px] font-semibold text-muted">+{product.colors.length - 4}</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
