/**
 * A tiny localStorage-backed external store designed for React's `useSyncExternalStore`.
 *
 * - `getSnapshot` is referentially stable while the underlying storage is unchanged.
 * - `getServerSnapshot` always returns the SSR fallback, so hydration is mismatch-free.
 * - `subscribe` also listens to the window `storage` event to keep tabs in sync.
 * - If storage is blocked (private mode, quota), the store degrades to in-memory state.
 */
export interface PersistentStore<T> {
  getSnapshot: () => T;
  getServerSnapshot: () => T;
  subscribe: (listener: () => void) => () => void;
  set: (next: T | ((current: T) => T)) => void;
  reset: () => void;
}

export function createPersistentStore<T>(
  key: string,
  fallback: T,
  sanitize?: (value: unknown) => T,
): PersistentStore<T> {
  let cache: T = fallback;
  // `undefined` means "not read yet"; `null` means "storage had no entry".
  let rawCache: string | null | undefined = undefined;
  let memoryOnly = false;
  const listeners = new Set<() => void>();

  const parse = (raw: string): T => {
    try {
      const parsed: unknown = JSON.parse(raw);
      return sanitize ? sanitize(parsed) : (parsed as T);
    } catch {
      return fallback;
    }
  };

  const getSnapshot = (): T => {
    if (typeof window === "undefined" || memoryOnly) return cache;
    let raw: string | null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      return cache;
    }
    if (raw === rawCache) return cache;
    rawCache = raw;
    cache = raw === null ? fallback : parse(raw);
    return cache;
  };

  const getServerSnapshot = (): T => fallback;

  const emit = () => {
    listeners.forEach((listener) => listener());
  };

  const set = (next: T | ((current: T) => T)) => {
    const current = getSnapshot();
    const value = typeof next === "function" ? (next as (current: T) => T)(current) : next;
    try {
      const raw = JSON.stringify(value);
      window.localStorage.setItem(key, raw);
      rawCache = raw;
      cache = value;
      memoryOnly = false;
    } catch {
      memoryOnly = true;
      rawCache = undefined;
      cache = value;
    }
    emit();
  };

  const reset = () => {
    try {
      window.localStorage.removeItem(key);
      memoryOnly = false;
      rawCache = null;
    } catch {
      memoryOnly = true;
    }
    cache = fallback;
    emit();
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === key) emit();
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    if (typeof window !== "undefined" && listeners.size === 1) {
      window.addEventListener("storage", onStorage);
    }
    return () => {
      listeners.delete(listener);
      if (typeof window !== "undefined" && listeners.size === 0) {
        window.removeEventListener("storage", onStorage);
      }
    };
  };

  return { getSnapshot, getServerSnapshot, subscribe, set, reset };
}
