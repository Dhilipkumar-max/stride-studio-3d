"use client";

import Image from "next/image";
import { useState } from "react";
import type { Product } from "@/data/products";
import { cn } from "@/lib/format";
import { ProductArt } from "./ProductArt";

interface ProductImageProps {
  product: Product;
  src: string;
  alt: string;
  colorIndex?: number;
  priority?: boolean;
  sizes?: string;
  className?: string;
  artClassName?: string;
}

/**
 * Renders a product photo from /public/products/<slug>/photos. If the image fails to load,
 * it automatically swaps in the lightweight SVG illustration so a card or gallery slot is never empty.
 * Parent must be `relative` (fill layout).
 */
export function ProductImage({
  product,
  src,
  alt,
  colorIndex = 0,
  priority = false,
  sizes = "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw",
  className,
  artClassName,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return <ProductArt product={product} colorIndex={colorIndex} className={artClassName} />;
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized
      priority={priority}
      sizes={sizes}
      className={cn("object-cover", className)}
      onError={() => setFailed(true)}
    />
  );
}
