import type { ModelType } from "@/data/products";

export const CART_STORAGE_KEY = "stride:cart:v1";
export const FREE_SHIPPING_THRESHOLD = 12000;
export const SHIPPING_FLAT_RATE = 640;
export const TAX_RATE = 0.08;
export const MAX_ITEM_QTY = 10;

export interface CartItem {
  /** Stable identity: product + size + colorway + exact design code. */
  key: string;
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  model: ModelType;
  size: string;
  colorName: string;
  colorHex: string;
  designCode: string;
  /** Part id → hex color for the proportional design badge. */
  colors: Record<string, string>;
  qty: number;
}

export type NewCartItem = Omit<CartItem, "key" | "qty"> & { qty?: number };

export function cartItemKey(item: Pick<CartItem, "productId" | "size" | "colorName" | "designCode">): string {
  return [item.productId, item.size, item.colorName, item.designCode].join("|");
}

export interface Coupon {
  code: string;
  kind: "percent" | "free-shipping";
  /** Fraction (0–1) for percent coupons. */
  value: number;
  label: string;
  description: string;
}

export const COUPONS: Coupon[] = [
  { code: "SAVE15", kind: "percent", value: 0.15, label: "15% off", description: "15% off your order subtotal" },
  { code: "WELCOME10", kind: "percent", value: 0.1, label: "10% off", description: "10% off your order subtotal" },
  { code: "FREESHIP", kind: "free-shipping", value: 0, label: "Free shipping", description: "Free standard shipping on this order" },
];

export function normalizeCouponCode(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}

export function findCoupon(input: string | null | undefined): Coupon | undefined {
  if (!input) return undefined;
  const code = normalizeCouponCode(input);
  return COUPONS.find((coupon) => coupon.code === code);
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  coupon: Coupon | null;
  freeShipping: boolean;
  amountToFreeShipping: number;
}

/** Rounds a money amount to whole rupees so subtotals, tax and receipts add up exactly. */
function roundMoney(value: number): number {
  return Math.round(value + Number.EPSILON);
}

export function calculateTotals(items: CartItem[], couponCode: string | null): CartTotals {
  const itemCount = items.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.price * item.qty, 0));
  const coupon = findCoupon(couponCode) ?? null;

  const discount = roundMoney(
    coupon?.kind === "percent" ? subtotal * coupon.value : 0,
  );
  const discountedSubtotal = roundMoney(subtotal - discount);

  const freeShipping =
    itemCount === 0 ||
    coupon?.kind === "free-shipping" ||
    discountedSubtotal >= FREE_SHIPPING_THRESHOLD;
  const shipping = itemCount === 0 || freeShipping ? 0 : SHIPPING_FLAT_RATE;
  const tax = roundMoney(discountedSubtotal * TAX_RATE);
  const total = roundMoney(discountedSubtotal + shipping + tax);

  return {
    itemCount,
    subtotal,
    discount,
    shipping,
    tax,
    total,
    coupon,
    freeShipping,
    amountToFreeShipping: Math.max(0, roundMoney(FREE_SHIPPING_THRESHOLD - discountedSubtotal)),
  };
}

/* ----------------------------- sanitisation ------------------------------ */

const MODEL_TYPES: ModelType[] = ["shoe"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isCartItem(value: unknown): value is CartItem {
  if (!isRecord(value)) return false;
  const stringFields = [
    "key",
    "productId",
    "slug",
    "name",
    "image",
    "size",
    "colorName",
    "colorHex",
    "designCode",
  ];
  if (!stringFields.every((field) => typeof value[field] === "string")) return false;
  if (typeof value.price !== "number" || !Number.isFinite(value.price) || value.price < 0) return false;
  if (typeof value.qty !== "number" || !Number.isFinite(value.qty) || value.qty < 1) return false;
  if (!MODEL_TYPES.includes(value.model as ModelType)) return false;
  if (!isRecord(value.colors)) return false;
  if (!Object.values(value.colors).every((color) => typeof color === "string")) return false;
  return true;
}

export interface StoredCart {
  items: CartItem[];
  couponCode: string | null;
}

export function sanitizeStoredCart(value: unknown): StoredCart {
  if (!isRecord(value)) return { items: [], couponCode: null };
  const items = Array.isArray(value.items)
    ? value.items.filter(isCartItem).map((item) => ({
        ...item,
        qty: Math.max(1, Math.min(MAX_ITEM_QTY, Math.round(item.qty))),
      }))
    : [];
  const coupon = typeof value.couponCode === "string" ? findCoupon(value.couponCode) : undefined;
  return { items, couponCode: coupon ? coupon.code : null };
}
