import { isCartItem, type CartItem } from "./cart";
import { createPersistentStore } from "./store";

export const ORDERS_STORAGE_KEY = "stride:orders:v1";
const MAX_STORED_ORDERS = 25;

export interface Order {
  id: string;
  createdAt: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  couponCode: string | null;
  couponLabel: string | null;
}

type OrderMap = Record<string, Order>;

const EMPTY_ORDERS: OrderMap = Object.freeze({}) as OrderMap;

function isOrder(value: unknown): value is Order {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.createdAt === "string" &&
    Array.isArray(record.items) &&
    record.items.every(isCartItem) &&
    typeof record.subtotal === "number" &&
    typeof record.discount === "number" &&
    typeof record.shipping === "number" &&
    typeof record.tax === "number" &&
    typeof record.total === "number"
  );
}

function sanitizeOrders(value: unknown): OrderMap {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return EMPTY_ORDERS;
  const result: OrderMap = {};
  for (const [id, order] of Object.entries(value as Record<string, unknown>)) {
    if (isOrder(order)) result[id] = order;
  }
  return result;
}

export const ordersStore = createPersistentStore<OrderMap>(ORDERS_STORAGE_KEY, EMPTY_ORDERS, sanitizeOrders);

/** Generates a readable, collision-resistant demo order id, e.g. STR-M4K2X-7QZ. */
export function createOrderId(): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5).padStart(5, "0");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let index = 0; index < 3; index++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `STR-${stamp}-${suffix}`;
}

/** Persists a demo order receipt in localStorage, keeping only the most recent receipts. */
export function saveOrder(order: Order): void {
  ordersStore.set((current) => {
    const next: OrderMap = { ...current, [order.id]: order };
    const entries = Object.entries(next).sort(([, a], [, b]) => b.createdAt.localeCompare(a.createdAt));
    return Object.fromEntries(entries.slice(0, MAX_STORED_ORDERS));
  });
}

export function getOrder(id: string): Order | null {
  const orders = ordersStore.getSnapshot();
  return orders[id] ?? null;
}
