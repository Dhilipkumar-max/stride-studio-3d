import { getGalleryForColor, getProductById, products, type Product } from "@/data/products";
import type { CartItem, NewCartItem } from "./cart";
import { generateDesignCode, normalizeHex } from "./design";

/** Resolves the catalog entry for a cart line or saved design. */
export function productForId(productId: string): Product {
  return getProductById(productId) ?? products[0];
}

/** Proportional colour slices for a cart line's design badge (weights come from the product's parts). */
export function badgeColorsForItem(
  item: Pick<CartItem, "productId" | "colors">,
): { hex: string; weight: number; label: string }[] {
  const product = getProductById(item.productId);
  const hasNamedPartColors =
    product !== undefined &&
    product.customizableParts.length > 0 &&
    product.customizableParts.some((part) => typeof item.colors[part.id] === "string");
  if (!product || !hasNamedPartColors) {
    const entries = Object.entries(item.colors);
    const source = entries.length > 0 ? entries : [["whole", "#111111"] as const];
    return source.map(([, hex]) => ({
      hex: normalizeHex(hex) ?? "#111111",
      weight: 1,
      label: "Colour",
    }));
  }
  return product.customizableParts.map((part) => ({
    hex: normalizeHex(item.colors[part.id] ?? "") ?? "#111111",
    weight: part.weight,
    label: part.label,
  }));
}

/** First in-stock size (falls back to the first size when everything is sold out). */
export function defaultSize(product: Product): string {
  return (product.sizes.find((size) => size.stock > 0) ?? product.sizes[0])?.label ?? "One Size";
}

export interface MakeCartItemOptions {
  size?: string;
  colorIndex?: number;
  colorName?: string;
  colors?: Record<string, string>;
  designCode?: string;
  qty?: number;
}

/** Builds a cart line for a product, deriving the design code and swatch data when not supplied. */
export function makeCartItem(product: Product, options: MakeCartItemOptions = {}): NewCartItem {
  const colorIndex = options.colorIndex ?? 0;
  const colorway = product.colors[colorIndex] ?? product.colors[0];
  const partIds = product.customizableParts.map((part) => part.id);
  const colors = options.colors ?? { ...(colorway?.parts ?? {}) };
  const designCode =
    options.designCode ??
    (product.customizableParts.length > 0 ? generateDesignCode(partIds, colors) : "");
  const gallery = getGalleryForColor(product, Math.max(0, colorIndex));
  const image = (gallery[0] ?? product.gallery[0])?.src ?? "";

  return {
    productId: product.id,
    slug: product.slug,
    name: product.name,
    price: product.price,
    image,
    model: product.model,
    size: options.size ?? defaultSize(product),
    colorName: options.colorName ?? colorway?.name ?? "Standard",
    colorHex: colorway?.hex ?? "#111111",
    designCode,
    colors,
    qty: options.qty ?? 1,
  };
}

/** Suggests complementary sneakers that are not already in the bag. */
export function getUpsellProducts(catalog: Product[], items: CartItem[], limit = 3): Product[] {
  const inBag = new Set(items.map((item) => item.productId));
  return catalog
    .filter((product) => !inBag.has(product.id))
    .sort((a, b) => Number(b.isPopular) - Number(a.isPopular) || a.price - b.price)
    .slice(0, limit);
}
