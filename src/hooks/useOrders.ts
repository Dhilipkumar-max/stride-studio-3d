"use client";

import { useSyncExternalStore } from "react";
import { ordersStore, type Order } from "@/lib/orders";

/** Live view of demo order receipts stored in this browser. */
export function useOrders(): Record<string, Order> {
  return useSyncExternalStore(ordersStore.subscribe, ordersStore.getSnapshot, ordersStore.getServerSnapshot);
}
