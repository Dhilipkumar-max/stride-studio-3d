"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { Check, ChevronDown, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import {
  AUDIENCES,
  CATEGORIES,
  CATEGORY_LABELS,
  CATEGORY_META,
  PRODUCTS,
  normalizeAudience,
  normalizeCategory,
  type Audience,
  type Category,
} from "@/data/products";
import { ProductCard } from "@/components/product/ProductCard";
import { colorNameForHex, isLightColor, normalizeHex } from "@/lib/design";
import { cn, formatINR } from "@/lib/format";

/* ------------------------------- constants -------------------------------- */

const PRICE_FLOOR = 4000;
const PRICE_CEIL = 20000;
const PRICE_STEP = 500;

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;

type SortValue = (typeof SORTS)[number]["value"];

const PARAM_ORDER = ["q", "category", "audience", "color", "min", "max", "sort"] as const;

const AUDIENCE_LABELS: Record<Audience, string> = {
  Men: "Men",
  Women: "Women",
  Kids: "Kids",
};

/** Primary colourway swatches that actually appear in the synced catalogue. */
const CATALOG_COLORS = new Map<string, string>();
for (const product of PRODUCTS) {
  for (const colorway of product.colors) {
    const normalized = normalizeHex(colorway.hex);
    if (normalized && !CATALOG_COLORS.has(normalized)) {
      CATALOG_COLORS.set(normalized, colorNameForHex(normalized));
    }
  }
}
const FILTER_COLORS = Array.from(CATALOG_COLORS.entries())
  .map(([hex, name]) => ({ hex, name }))
  .sort((a, b) => a.name.localeCompare(b.name));

/* -------------------------------- helpers --------------------------------- */

function isSortValue(value: string | null): value is SortValue {
  return SORTS.some((option) => option.value === value);
}

function parsePrice(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  const stepped = Math.round(parsed / PRICE_STEP) * PRICE_STEP;
  return Math.min(PRICE_CEIL, Math.max(PRICE_FLOOR, stepped));
}

/**
 * Reads the URL price filter from `min` / `max` (canonical) or a `price=min-max` /
 * `price=max` alias, returning a clamped [min, max] pair.
 */
function readPriceRange(params: URLSearchParams): [number, number] {
  const minRaw = params.get("min");
  const maxRaw = params.get("max");
  if (minRaw !== null || maxRaw !== null) {
    return [parsePrice(minRaw, PRICE_FLOOR), parsePrice(maxRaw, PRICE_CEIL)];
  }
  const priceRaw = params.get("price");
  if (priceRaw) {
    const [rawA, rawB] = priceRaw.split("-");
    if (rawB !== undefined) {
      const a = parsePrice(rawA ?? null, PRICE_FLOOR);
      const b = parsePrice(rawB, PRICE_CEIL);
      return a <= b ? [a, b] : [b, a];
    }
    return [PRICE_FLOOR, parsePrice(rawA ?? null, PRICE_CEIL)];
  }
  return [PRICE_FLOOR, PRICE_CEIL];
}

function productHasColor(product: (typeof PRODUCTS)[number], color: string): boolean {
  const target = color.toUpperCase();
  if (
    product.colors.some(
      (colorway) =>
        colorway.hex.toUpperCase() === target ||
        Object.values(colorway.parts).some((hex) => hex.toUpperCase() === target),
    )
  ) {
    return true;
  }
  return product.colorPresets.some((preset) =>
    Object.values(preset.zones).some((hex) => hex.toUpperCase() === target),
  );
}

/* ------------------------------- skeleton --------------------------------- */

export function ShopSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] animate-pulse px-4 pb-16 pt-6 sm:px-6 lg:px-8" aria-hidden="true">
      <div className="h-3 w-24 rounded-full bg-chalk" />
      <div className="mt-4 h-12 w-64 rounded-2xl bg-chalk" />
      <div className="mt-4 h-4 w-full max-w-md rounded-full bg-chalk" />
      <div className="mt-9 grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] xl:gap-10">
        <div className="hidden h-[620px] rounded-[2rem] bg-chalk lg:block" />
        <div>
          <div className="flex gap-2.5">
            <div className="h-11 flex-1 rounded-full bg-chalk" />
            <div className="h-11 w-40 rounded-full bg-chalk" />
          </div>
          <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index}>
                <div className="aspect-square rounded-[1.75rem] bg-chalk" />
                <div className="mt-4 h-4 w-2/3 rounded-full bg-chalk" />
                <div className="mt-2 h-3 w-1/3 rounded-full bg-chalk" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only" role="status">
        Loading products…
      </span>
    </div>
  );
}

/* ------------------------------- subviews --------------------------------- */

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink">{title}</h3>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function pillClass(active: boolean): string {
  return cn(
    "rounded-full border px-3 py-1.5 text-xs font-medium transition active:scale-[0.97]",
    active
      ? "border-ink bg-ink text-white shadow-soft"
      : "border-line-strong bg-white text-ink-soft hover:border-ink hover:text-ink",
  );
}

/* -------------------------------- main UI --------------------------------- */

export function ShopClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  /* ------------------------- state derived from URL ----------------------- */
  const qParam = searchParams.get("q") ?? searchParams.get("search") ?? "";
  const category = normalizeCategory(searchParams.get("category"));
  const audience = normalizeAudience(searchParams.get("audience"));
  const color = normalizeHex(searchParams.get("color") ?? "");
  const sortParam = searchParams.get("sort");
  const sort: SortValue = isSortValue(sortParam) ? sortParam : "featured";

  const [parsedMin, parsedMax] = readPriceRange(searchParams);
  const minPrice = Math.min(parsedMin, parsedMax);
  const maxPrice = Math.max(parsedMin, parsedMax);
  const priceFiltered = minPrice > PRICE_FLOOR || maxPrice < PRICE_CEIL;

  /* ----------------------------- draft state ------------------------------ */
  const [queryDraft, setQueryDraft] = useState(qParam);
  const [priceDraft, setPriceDraft] = useState<[number, number]>([minPrice, maxPrice]);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const queryTimer = useRef<number | null>(null);
  const priceTimer = useRef<number | null>(null);
  const committedQuery = useRef(qParam);
  const committedPrice = useRef(`${minPrice}:${maxPrice}`);

  const updateParams = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const next = new URLSearchParams(searchParams.toString());
      // Canonicalise the `search` / `price` aliases into `q` and `min` / `max`.
      if (!next.get("q")) {
        const aliasSearch = next.get("search");
        if (aliasSearch) next.set("q", aliasSearch);
      }
      if (!next.get("min") && !next.get("max")) {
        const aliasPrice = next.get("price");
        if (aliasPrice) {
          const [lo, hi] = readPriceRange(new URLSearchParams({ price: aliasPrice }));
          if (lo > PRICE_FLOOR) next.set("min", String(lo));
          if (hi < PRICE_CEIL) next.set("max", String(hi));
        }
      }
      next.delete("search");
      next.delete("price");
      mutate(next);
      const ordered = new URLSearchParams();
      for (const key of PARAM_ORDER) {
        const value = next.get(key);
        if (value) ordered.set(key, value);
      }
      const queryString = ordered.toString();
      startTransition(() => {
        router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
      });
    },
    [pathname, router, searchParams],
  );

  /* Keep drafts in sync with external URL changes (back button, header links). */
  useEffect(() => {
    const urlQuery = searchParams.get("q") ?? searchParams.get("search") ?? "";
    if (urlQuery !== committedQuery.current) {
      committedQuery.current = urlQuery;
      setQueryDraft(urlQuery);
    }

    const [nextMin, nextMax] = readPriceRange(searchParams);
    const clamped: [number, number] = nextMin <= nextMax ? [nextMin, nextMax] : [nextMax, nextMin];
    const key = `${clamped[0]}:${clamped[1]}`;
    if (key !== committedPrice.current) {
      committedPrice.current = key;
      setPriceDraft(clamped);
    }
  }, [searchParams]);

  useEffect(
    () => () => {
      if (queryTimer.current) window.clearTimeout(queryTimer.current);
      if (priceTimer.current) window.clearTimeout(priceTimer.current);
    },
    [],
  );

  /* ------------------------------- mutations ------------------------------ */

  const commitQuery = useCallback(
    (value: string) => {
      const trimmed = value.trim();
      committedQuery.current = trimmed;
      updateParams((params) => {
        if (trimmed) params.set("q", trimmed);
        else params.delete("q");
        params.delete("search");
      });
    },
    [updateParams],
  );

  function handleQueryChange(value: string) {
    setQueryDraft(value);
    if (queryTimer.current) window.clearTimeout(queryTimer.current);
    if (value.trim() === "") {
      commitQuery("");
      return;
    }
    queryTimer.current = window.setTimeout(() => commitQuery(value), 280);
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (queryTimer.current) window.clearTimeout(queryTimer.current);
    commitQuery(queryDraft);
  }

  const commitPrice = useCallback(
    (next: [number, number]) => {
      committedPrice.current = `${next[0]}:${next[1]}`;
      updateParams((params) => {
        if (next[0] > PRICE_FLOOR) params.set("min", String(next[0]));
        else params.delete("min");
        if (next[1] < PRICE_CEIL) params.set("max", String(next[1]));
        else params.delete("max");
        params.delete("price");
      });
    },
    [updateParams],
  );

  function handlePriceChange(nextMin: number, nextMax: number) {
    const low = Math.min(nextMin, nextMax);
    const high = Math.max(nextMin, nextMax);
    const next: [number, number] = [low, high];
    setPriceDraft(next);
    if (priceTimer.current) window.clearTimeout(priceTimer.current);
    priceTimer.current = window.setTimeout(() => commitPrice(next), 300);
  }

  function setCategory(next: Category | null) {
    updateParams((params) => {
      if (next) params.set("category", next);
      else params.delete("category");
    });
  }

  function setAudience(next: Audience | null) {
    updateParams((params) => {
      if (next) params.set("audience", next);
      else params.delete("audience");
    });
  }

  function setColor(next: string | null) {
    updateParams((params) => {
      if (next) params.set("color", next.replace("#", "").toUpperCase());
      else params.delete("color");
    });
  }

  function setSort(next: SortValue) {
    updateParams((params) => {
      if (next === "featured") params.delete("sort");
      else params.set("sort", next);
    });
  }

  function clearAll() {
    if (queryTimer.current) window.clearTimeout(queryTimer.current);
    if (priceTimer.current) window.clearTimeout(priceTimer.current);
    committedQuery.current = "";
    committedPrice.current = `${PRICE_FLOOR}:${PRICE_CEIL}`;
    setQueryDraft("");
    setPriceDraft([PRICE_FLOOR, PRICE_CEIL]);
    updateParams((params) => {
      for (const key of PARAM_ORDER) params.delete(key);
    });
  }

  /* ------------------------------ derived data ---------------------------- */

  const needle = qParam.trim().toLowerCase();
  const filtered = PRODUCTS.filter((product) => {
    if (category && product.category !== category) return false;
    if (audience && product.audience !== audience) return false;
    if (color && !productHasColor(product, color)) return false;
    if (product.price < minPrice || product.price > maxPrice) return false;
    if (needle) {
      const haystack = [
        product.name,
        product.shortDescription,
        product.description,
        product.category,
        product.collection,
        product.audience,
        ...product.colors.map((colorway) => colorway.name),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });

  const results = [...filtered];
  if (sort === "price-asc") results.sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
  else if (sort === "price-desc") results.sort((a, b) => b.price - a.price || a.name.localeCompare(b.name));
  else if (sort === "newest") results.sort((a, b) => Number(b.isNew) - Number(a.isNew) || a.name.localeCompare(b.name));

  const activeFilterCount =
    (qParam.trim() ? 1 : 0) +
    (category ? 1 : 0) +
    (audience ? 1 : 0) +
    (color ? 1 : 0) +
    (priceFiltered ? 1 : 0);

  const sortLabel = SORTS.find((option) => option.value === sort)?.label ?? "Featured";

  type ChipKey = "q" | "category" | "audience" | "color" | "price" | "sort";
  const chips: Array<{ key: ChipKey; label: string; swatch?: string }> = [];
  if (qParam.trim()) chips.push({ key: "q", label: `“${qParam.trim()}”` });
  if (category) chips.push({ key: "category", label: CATEGORY_LABELS[category] });
  if (audience) chips.push({ key: "audience", label: AUDIENCE_LABELS[audience] });
  if (color) chips.push({ key: "color", label: colorNameForHex(color), swatch: color });
  if (priceFiltered) chips.push({ key: "price", label: `${formatINR(minPrice)} – ${formatINR(maxPrice)}` });
  if (sort !== "featured") chips.push({ key: "sort", label: `Sort: ${sortLabel}` });

  function removeChip(key: ChipKey) {
    if (key === "q") {
      if (queryTimer.current) window.clearTimeout(queryTimer.current);
      committedQuery.current = "";
      setQueryDraft("");
      updateParams((params) => {
        params.delete("q");
        params.delete("search");
      });
    } else if (key === "category") {
      setCategory(null);
    } else if (key === "audience") {
      setAudience(null);
    } else if (key === "color") {
      setColor(null);
    } else if (key === "price") {
      if (priceTimer.current) window.clearTimeout(priceTimer.current);
      committedPrice.current = `${PRICE_FLOOR}:${PRICE_CEIL}`;
      setPriceDraft([PRICE_FLOOR, PRICE_CEIL]);
      updateParams((params) => {
        params.delete("min");
        params.delete("max");
        params.delete("price");
      });
    } else {
      setSort("featured");
    }
  }

  const minPercent = ((priceDraft[0] - PRICE_FLOOR) / (PRICE_CEIL - PRICE_FLOOR)) * 100;
  const maxPercent = ((priceDraft[1] - PRICE_FLOOR) / (PRICE_CEIL - PRICE_FLOOR)) * 100;

  /* ------------------------------ filter panel ---------------------------- */

  const filterPanel = (
    <div className="space-y-7">
      <FilterGroup title="Category">
        <div className="flex flex-col gap-1">
          {CATEGORIES.map((option) => {
            const active = category === option;
            const count = PRODUCTS.filter((product) => product.category === option).length;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(active ? null : option)}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-sm transition",
                  active
                    ? "bg-ink font-semibold text-white shadow-soft"
                    : "text-ink-soft hover:bg-chalk hover:text-ink",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-chalk">
                    <Image
                      src={CATEGORY_META[option].image}
                      alt=""
                      fill
                      unoptimized
                      sizes="32px"
                      className="object-cover"
                    />
                  </span>
                  <span className="truncate">{CATEGORY_LABELS[option]}</span>
                </span>
                <span className={cn("text-xs tabular-nums", active ? "text-white/70" : "text-muted")}>{count}</span>
              </button>
            );
          })}
        </div>
      </FilterGroup>

      <FilterGroup title="Audience">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by audience">
          {AUDIENCES.map((option) => {
            const active = audience === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => setAudience(active ? null : option)}
                className={pillClass(active)}
              >
                {AUDIENCE_LABELS[option]}
              </button>
            );
          })}
        </div>
      </FilterGroup>

      <FilterGroup title="Colour">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by colour">
          <button
            type="button"
            aria-pressed={!color}
            onClick={() => setColor(null)}
            className={cn(
              "h-8 rounded-full border px-3 text-[11px] font-semibold transition",
              !color
                ? "border-ink bg-ink text-white shadow-soft"
                : "border-line-strong bg-white text-ink-soft hover:border-ink hover:text-ink",
            )}
          >
            Any
          </button>
          {FILTER_COLORS.map((swatch) => {
            const active = color === swatch.hex;
            return (
              <button
                key={swatch.hex}
                type="button"
                aria-pressed={active}
                aria-label={`${swatch.name}${active ? " (selected)" : ""}`}
                title={swatch.name}
                onClick={() => setColor(active ? null : swatch.hex)}
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full border border-ink/10 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)] transition hover:scale-110 active:scale-95",
                  active && "ring-2 ring-ink ring-offset-2 ring-offset-white",
                )}
                style={{ backgroundColor: swatch.hex }}
              >
                {active && (
                  <Check
                    size={14}
                    strokeWidth={3}
                    aria-hidden="true"
                    className={isLightColor(swatch.hex) ? "text-ink" : "text-white"}
                  />
                )}
              </button>
            );
          })}
        </div>
      </FilterGroup>

      <FilterGroup title="Price">
        <div className="flex items-center justify-between text-sm font-semibold tabular-nums">
          <span>{formatINR(priceDraft[0])}</span>
          <span className="text-xs font-normal text-muted">to</span>
          <span>{formatINR(priceDraft[1])}</span>
        </div>
        <div className="relative mt-3 h-6">
          <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-line" aria-hidden="true" />
          <div
            className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-ink"
            style={{ left: `${minPercent}%`, right: `${100 - maxPercent}%` }}
            aria-hidden="true"
          />
          <input
            type="range"
            min={PRICE_FLOOR}
            max={PRICE_CEIL}
            step={PRICE_STEP}
            value={priceDraft[0]}
            onChange={(event) => handlePriceChange(Number(event.target.value), priceDraft[1])}
            aria-label="Minimum price"
            aria-valuetext={formatINR(priceDraft[0])}
            className="range-thumb"
          />
          <input
            type="range"
            min={PRICE_FLOOR}
            max={PRICE_CEIL}
            step={PRICE_STEP}
            value={priceDraft[1]}
            onChange={(event) => handlePriceChange(priceDraft[0], Number(event.target.value))}
            aria-label="Maximum price"
            aria-valuetext={formatINR(priceDraft[1])}
            className="range-thumb"
          />
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted">Drag either end to set your budget.</p>
      </FilterGroup>
    </div>
  );

  /* --------------------------------- view --------------------------------- */

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      {/* Page header */}
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-muted">
        <Link href="/" className="transition hover:text-ink">
          Home
        </Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span className="font-medium text-ink" aria-current="page">
          Shop
        </span>
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <p className="eyebrow text-muted">The collection</p>
          <h1 className="headline mt-2 text-5xl sm:text-6xl">Shop all</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
            {PRODUCTS.length} sneakers across basketball, lifestyle, running, skate and training — every one viewable
            in 3D. Filter by category, audience, colour and price to find your next pair.
          </p>
        </div>
        <Link
          href="/product/kix-court-1-retro?view=3d"
          className="inline-flex h-11 items-center gap-2 rounded-full border border-line-strong bg-white px-4 text-sm font-semibold text-ink transition hover:border-ink hover:bg-chalk"
        >
          <Search size={15} aria-hidden="true" />
          Not sure? Start in the 3D Studio
        </Link>
      </div>

      {/* The five category banners, always visible on desktop and scrollable on mobile */}
      <div
        className="no-scrollbar -mx-4 mt-7 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5"
        role="group"
        aria-label="Shop by category"
      >
        {CATEGORIES.map((option) => {
          const meta = CATEGORY_META[option];
          const active = category === option;
          const count = PRODUCTS.filter((product) => product.category === option).length;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(active ? null : option)}
              className={cn(
                "group relative h-24 min-w-[11rem] snap-start overflow-hidden rounded-2xl text-left ring-1 ring-ink/5 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:min-w-0",
                active && "ring-2 ring-ink ring-offset-2 ring-offset-white",
              )}
            >
              <Image
                src={meta.image}
                alt={`${meta.label} category banner`}
                fill
                unoptimized
                sizes="(min-width: 1024px) 20vw, (min-width: 640px) 30vw, 70vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span
                className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent"
                aria-hidden="true"
              />
              <span className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2 text-white">
                <span className="min-w-0">
                  <span className="block truncate text-[9px] font-semibold uppercase tracking-[0.14em] text-white/70">
                    {meta.tagline}
                  </span>
                  <span className="block truncate text-lg font-semibold leading-tight">{meta.label}</span>
                </span>
                <span className="shrink-0 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold tabular-nums backdrop-blur">
                  {count}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] xl:gap-10">
        {/* Desktop sidebar */}
        <aside className="hidden lg:block" aria-label="Product filters">
          <div className="no-scrollbar sticky top-[112px] max-h-[calc(100dvh-8rem)] overflow-y-auto rounded-[2rem] border border-line bg-white p-6 shadow-soft">
            <div className="mb-5 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink">Filters</p>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="rounded-full px-2 py-1 text-xs font-semibold text-ink underline decoration-line-strong underline-offset-4 transition hover:decoration-ink"
                >
                  Clear all ({activeFilterCount})
                </button>
              )}
            </div>
            {filterPanel}
          </div>
        </aside>

        {/* Results column */}
        <div className="min-w-0">
          {/* Toolbar */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <form role="search" onSubmit={handleSearchSubmit} className="relative min-w-0 flex-1">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={queryDraft}
                  onChange={(event) => handleQueryChange(event.target.value)}
                  placeholder="Search sneakers, colours, models…"
                  aria-label="Search products"
                  enterKeyHint="search"
                  autoComplete="off"
                  className="h-11 w-full rounded-full border border-line-strong bg-white pl-11 pr-11 text-sm text-ink outline-none transition placeholder:text-muted focus:border-ink [&::-webkit-search-cancel-button]:appearance-none"
                />
                {queryDraft && (
                  <button
                    type="button"
                    onClick={() => handleQueryChange("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-chalk hover:text-ink"
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                )}
              </form>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFiltersOpen((open) => !open)}
                  aria-expanded={filtersOpen}
                  aria-controls="mobile-filters"
                  className={cn(
                    "inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition lg:hidden",
                    filtersOpen || activeFilterCount > 0
                      ? "border-ink bg-ink text-white"
                      : "border-line-strong bg-white text-ink hover:border-ink",
                  )}
                >
                  <SlidersHorizontal size={15} aria-hidden="true" />
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-volt px-1 text-[11px] font-bold text-ink">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                <div className="relative min-w-0 flex-1 sm:flex-none">
                  <select
                    aria-label="Sort products"
                    value={sort}
                    onChange={(event) => setSort(event.target.value as SortValue)}
                    className="h-11 w-full cursor-pointer appearance-none rounded-full border border-line-strong bg-white pl-4 pr-10 text-sm font-medium text-ink outline-none transition hover:border-ink focus:border-ink sm:w-[13.5rem]"
                  >
                    {SORTS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted" aria-live="polite">
                Showing <span className="font-semibold text-ink">{results.length}</span> of {PRODUCTS.length}{" "}
                {results.length === 1 ? "product" : "products"}
                {isPending && <span className="ml-2 text-xs text-muted/80">Updating…</span>}
              </p>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-xs font-semibold text-ink underline decoration-line-strong underline-offset-4 transition hover:decoration-ink lg:hidden"
                >
                  Clear all filters
                </button>
              )}
            </div>

            {/* Active filter chips */}
            {chips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
                {chips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => removeChip(chip.key)}
                    className="group inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white py-1.5 pl-3 pr-2 text-xs font-medium text-ink transition hover:border-ink hover:bg-chalk"
                    aria-label={`Remove filter: ${chip.label}`}
                  >
                    {chip.swatch && (
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-ink/15"
                        style={{ backgroundColor: chip.swatch }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="max-w-[14rem] truncate">{chip.label}</span>
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-chalk text-muted transition group-hover:bg-ink group-hover:text-white">
                      <X size={10} strokeWidth={3} aria-hidden="true" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Mobile filter panel */}
          {filtersOpen && (
            <div
              id="mobile-filters"
              className="mt-4 animate-rise rounded-[2rem] border border-line bg-white p-5 shadow-soft lg:hidden"
            >
              {filterPanel}
              <div className="mt-6 flex items-center gap-2.5 border-t border-line pt-5">
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="h-11 flex-1 rounded-full bg-ink text-sm font-semibold text-white transition hover:bg-ink-soft active:scale-[0.99]"
                >
                  Show {results.length} {results.length === 1 ? "result" : "results"}
                </button>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="h-11 rounded-full border border-line-strong px-5 text-sm font-semibold text-ink transition hover:border-ink hover:bg-chalk"
                  >
                    Clear all
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Results */}
          <div className={cn("mt-6 transition-opacity duration-200", isPending && "opacity-60")}>
            {results.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 xl:grid-cols-3">
                {results.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    priority={index < 3}
                    sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 30vw, 50vw"
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-[2rem] border border-dashed border-line-strong bg-paper px-6 py-16 text-center sm:py-20">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-chalk">
                  <Search size={26} className="text-ink-soft" aria-hidden="true" />
                </span>
                <h2 className="headline mt-5 text-3xl sm:text-4xl">No matches — yet.</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
                  We couldn&apos;t find any sneakers with those filters. Try widening your price range, removing a
                  colour, or clearing everything to see all {PRODUCTS.length} styles.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={clearAll}
                    className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white transition hover:bg-ink-soft active:scale-[0.98]"
                  >
                    Clear all filters
                  </button>
                  <Link
                    href="/product/kix-court-1-retro?view=3d"
                    className="inline-flex h-11 items-center rounded-full border border-line-strong bg-white px-5 text-sm font-semibold text-ink transition hover:border-ink hover:bg-chalk"
                  >
                    Design one in 3D instead
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
