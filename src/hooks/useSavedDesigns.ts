"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { ModelType } from "@/data/products";
import { createPersistentStore } from "@/lib/store";

export const SAVED_DESIGNS_STORAGE_KEY = "stride:saved-designs:v1";
const MAX_SAVED_DESIGNS = 40;

export interface SavedDesign {
  id: string;
  productId: string;
  slug: string;
  name: string;
  model: ModelType;
  price: number;
  image: string;
  colorName: string;
  size: string;
  designCode: string;
  colors: Record<string, string>;
  createdAt: number;
}

export type NewSavedDesign = Omit<SavedDesign, "id" | "createdAt">;

export function savedDesignId(productId: string, designCode: string): string {
  return `${productId}:${designCode}`;
}

const EMPTY_DESIGNS: SavedDesign[] = [];

const MODEL_TYPES: ModelType[] = ["shoe"];

function isSavedDesign(value: unknown): value is SavedDesign {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  const stringFields = [
    "id",
    "productId",
    "slug",
    "name",
    "image",
    "colorName",
    "size",
    "designCode",
  ];
  if (!stringFields.every((field) => typeof record[field] === "string")) return false;
  if (typeof record.price !== "number" || typeof record.createdAt !== "number") return false;
  if (!MODEL_TYPES.includes(record.model as ModelType)) return false;
  if (typeof record.colors !== "object" || record.colors === null || Array.isArray(record.colors)) return false;
  if (!Object.values(record.colors as Record<string, unknown>).every((color) => typeof color === "string")) {
    return false;
  }
  return true;
}

function sanitizeDesigns(value: unknown): SavedDesign[] {
  if (!Array.isArray(value)) return EMPTY_DESIGNS;
  const seen = new Set<string>();
  const result: SavedDesign[] = [];
  for (const entry of value) {
    if (!isSavedDesign(entry) || seen.has(entry.id)) continue;
    seen.add(entry.id);
    result.push(entry);
    if (result.length >= MAX_SAVED_DESIGNS) break;
  }
  return result;
}

const savedStore = createPersistentStore<SavedDesign[]>(
  SAVED_DESIGNS_STORAGE_KEY,
  EMPTY_DESIGNS,
  sanitizeDesigns,
);

export function useSavedDesigns() {
  const designs = useSyncExternalStore(savedStore.subscribe, savedStore.getSnapshot, savedStore.getServerSnapshot);

  const saveDesign = useCallback((input: NewSavedDesign): SavedDesign => {
    const design: SavedDesign = {
      ...input,
      id: savedDesignId(input.productId, input.designCode),
      createdAt: Date.now(),
    };
    savedStore.set((current) => [design, ...current.filter((entry) => entry.id !== design.id)].slice(0, MAX_SAVED_DESIGNS));
    return design;
  }, []);

  const removeDesign = useCallback((id: string) => {
    savedStore.set((current) => current.filter((entry) => entry.id !== id));
  }, []);

  /** Saves the design, or removes it when it is already saved. Returns true when the design is now saved. */
  const toggleDesign = useCallback((input: NewSavedDesign): boolean => {
    const id = savedDesignId(input.productId, input.designCode);
    const exists = savedStore.getSnapshot().some((entry) => entry.id === id);
    if (exists) {
      savedStore.set((current) => current.filter((entry) => entry.id !== id));
      return false;
    }
    savedStore.set((current) =>
      [
        { ...input, id, createdAt: Date.now() },
        ...current.filter((entry) => entry.id !== id),
      ].slice(0, MAX_SAVED_DESIGNS),
    );
    return true;
  }, []);

  const clearDesigns = useCallback(() => savedStore.set(EMPTY_DESIGNS), []);

  const isSaved = useCallback(
    (productId: string, designCode: string) =>
      designs.some((entry) => entry.id === savedDesignId(productId, designCode)),
    [designs],
  );

  return { designs, saveDesign, removeDesign, toggleDesign, clearDesigns, isSaved };
}
