"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Info,
  Layers,
  Palette,
  Rotate3d,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { getMainGalleryImage, type Product } from "@/data/products";
import { ProductCard } from "./ProductCard";
import { ProductImage } from "./ProductImage";
import { CustomizerPanel } from "./CustomizerPanel";
import { DesignBadge } from "@/components/ui/DesignBadge";
import { Viewer3DLoader } from "@/components/three/Viewer3DLoader";
import { useCart } from "@/hooks/useCart";
import { useSavedDesigns } from "@/hooks/useSavedDesigns";
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FLAT_RATE } from "@/lib/cart";
import { defaultSize, makeCartItem } from "@/lib/cart-helpers";
import {
  generateDesignCode,
  isLightColor,
  resolveDesignForParts,
  weightedPartColors,
} from "@/lib/design";
import { cn, formatINR } from "@/lib/format";

interface ProductDetailProps {
  product: Product;
  related: Product[];
}

type ViewMode = "2d" | "3d";
type Notice = { tone: "info" | "warning"; message: string };

export function ProductDetail({ product, related }: ProductDetailProps) {
  const searchParams = useSearchParams();
  const partIds = useMemo(() => product.customizableParts.map((part) => part.id), [product.customizableParts]);

  /**
   * URL-driven initial state: `?design=STR-…` loads a shared look (checksum validated)
   * and `?view=3d` opens straight into the 3D studio.
   */
  const [initial] = useState(() => {
    const baseColors: Record<string, string> = { ...(product.colors[0]?.parts ?? {}) };
    const designParam = searchParams.get("design");
    const wants3d = searchParams.get("view") === "3d";

    if (designParam) {
      const resolved = resolveDesignForParts(designParam, partIds);
      if (resolved.ok) {
        return {
          colors: resolved.colors,
          colorIndex: -1,
          mode: "3d" as ViewMode,
          notice: {
            tone: "info",
            message: "Shared design loaded from your link — every part has been tuned to the creator's colours.",
          } as Notice,
        };
      }
      return {
        colors: baseColors,
        colorIndex: 0,
        mode: (wants3d ? "3d" : "2d") as ViewMode,
        notice: { tone: "warning", message: `That design link couldn't be loaded. ${resolved.error}` } as Notice,
      };
    }

    return {
      colors: baseColors,
      colorIndex: 0,
      mode: (wants3d ? "3d" : "2d") as ViewMode,
      notice: null as Notice | null,
    };
  });

  const [partColors, setPartColors] = useState<Record<string, string>>(initial.colors);
  const [colorIndex, setColorIndex] = useState(initial.colorIndex);
  const [mode, setMode] = useState<ViewMode>(initial.mode);
  const [notice, setNotice] = useState<Notice | null>(initial.notice);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [selectedPart, setSelectedPart] = useState(() => partIds[0] ?? "");
  // Null until the GLB reports whether it really contains mappable named sub-meshes.
  const [viewerPartsDetected, setViewerPartsDetected] = useState<boolean | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [focusSignal, setFocusSignal] = useState(0);
  const [pulseSignal, setPulseSignal] = useState(0);
  const [studioToast, setStudioToast] = useState<{ id: number; message: string } | null>(null);
  const [added, setAdded] = useState(false);
  const [saveAnnouncement, setSaveAnnouncement] = useState("");

  const addedTimer = useRef<number | null>(null);
  const saveTimer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);

  const { addItem } = useCart();
  const { toggleDesign, isSaved } = useSavedDesigns();

  const namedPartsEnabled = product.hasNamedParts && viewerPartsDetected !== false;
  const designCode = useMemo(
    () => (namedPartsEnabled ? generateDesignCode(partIds, partColors) : ""),
    [namedPartsEnabled, partIds, partColors],
  );
  const badgeColors = useMemo(
    () => (namedPartsEnabled ? weightedPartColors(product.customizableParts, partColors) : []),
    [namedPartsEnabled, product.customizableParts, partColors],
  );
  const saved = designCode ? isSaved(product.id, designCode) : false;

  const baseColorIndex = colorIndex >= 0 ? colorIndex : 0;
  const activeColorway = product.colors[colorIndex] ?? product.colors[0];
  const wholeModelHex = (colorIndex >= 0 ? activeColorway?.hex : product.colors[0]?.hex) ?? product.colors[0]?.hex ?? "#111111";
  const viewerColors = namedPartsEnabled ? partColors : { whole: wholeModelHex };

  // Main photo first (the catalogue normaliser sorts it to the front).
  const galleryShots = useMemo(() => product.gallery, [product.gallery]);
  const safePhotoIndex = Math.min(photoIndex, Math.max(0, galleryShots.length - 1));
  const activeShot = galleryShots[safePhotoIndex] ?? product.gallery[0];
  const selectedSize = product.sizes.find((option) => option.label === size) ?? null;
  const badge = product.badge ?? (product.isNew ? "New" : undefined);

  useEffect(
    () => () => {
      if (addedTimer.current) window.clearTimeout(addedTimer.current);
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  /* ------------------------------ handlers ------------------------------ */

  const announceStudio = useCallback((message: string) => {
    setStudioToast({ id: Date.now(), message });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setStudioToast(null), 2400);
  }, []);

  /**
   * Any customization action pulls the stage into the live 3D studio (if it isn't already),
   * nudges the camera toward the active part and pulses the freshly updated material.
   */
  const enterStudio = useCallback(
    (message: string, options?: { focus?: boolean; pulse?: boolean }) => {
      const switched = mode !== "3d";
      if (switched) setMode("3d");
      if (options?.focus) setFocusSignal((value) => value + 1);
      if (options?.pulse) setPulseSignal((value) => value + 1);
      announceStudio(switched ? `Switched to 3D · ${message}` : message);
    },
    [mode, announceStudio],
  );

  const handleViewerFailure = useCallback((reason: string) => {
    // Console-only diagnostics; the UI simply falls back to the 2D studio shots.
    console.warn("[Stride Studio] 3D preview unavailable — using 2D view.", reason);
    setMode("2d");
    setAutoRotate(false);
    setStudioToast(null);
    setNotice({
      tone: "warning",
      message:
        "The 3D preview isn't available in this browser right now, so we switched to the studio 2D view. Your design and code are safe.",
    });
  }, []);

  /** Clicking a mesh inside the 3D canvas just selects its zone (no camera jump). */
  const handleSelectPart = useCallback((partId: string) => {
    setSelectedPart(partId);
  }, []);

  /** Choosing a part from the customizer panel pulls the user into 3D and aims at that part. */
  const handleSelectPartFromPanel = useCallback(
    (partId: string) => {
      setSelectedPart(partId);
      const label = product.customizableParts.find((part) => part.id === partId)?.label ?? "part";
      enterStudio(`Focused ${label}`, { focus: true, pulse: true });
    },
    [enterStudio, product.customizableParts],
  );

  const handlePickColor = useCallback(
    (partId: string, hex: string) => {
      setPartColors((current) => ({ ...current, [partId]: hex.toUpperCase() }));
      setColorIndex(-1);
      const label = product.customizableParts.find((part) => part.id === partId)?.label ?? "colour";
      enterStudio(`Updated ${label}`, { focus: true, pulse: true });
    },
    [enterStudio, product.customizableParts],
  );

  const handleApplyDesign = useCallback(
    (colors: Record<string, string>) => {
      setPartColors({ ...colors });
      setColorIndex(-1);
      enterStudio("Design loaded", { focus: true, pulse: true });
    },
    [enterStudio],
  );

  const handlePartsDetected = useCallback((hasNamedParts: boolean) => {
    setViewerPartsDetected(hasNamedParts);
  }, []);

  function handleSelectColorway(index: number) {
    const colorway = product.colors[index];
    if (!colorway) return;
    setColorIndex(index);
    setPartColors({ ...colorway.parts });
    const nextPhoto = product.gallery.findIndex((image) => image.colorIndex === index);
    setPhotoIndex(nextPhoto >= 0 ? nextPhoto : 0);
  }

  /** Whole-model preset buttons live inside the customizer, so they also pull into 3D. */
  function handlePresetColorway(index: number) {
    const colorway = product.colors[index];
    if (!colorway) return;
    handleSelectColorway(index);
    enterStudio(`Updated ${colorway.name}`, { pulse: true });
  }

  function handleReset() {
    const targetIndex = colorIndex >= 0 ? colorIndex : 0;
    const colorway = product.colors[targetIndex] ?? product.colors[0];
    setPartColors({ ...colorway.parts });
    setColorIndex(targetIndex);
    enterStudio(`Reset to ${colorway?.name ?? "base colours"}`, { pulse: true });
  }

  function handleShuffle() {
    if (!namedPartsEnabled) return;
    const next: Record<string, string> = {};
    let previous = "";
    for (const part of product.customizableParts) {
      const options = product.palette.filter((hex) => hex.toUpperCase() !== previous);
      const pool = options.length > 0 ? options : product.palette;
      const hex = (pool[Math.floor(Math.random() * pool.length)] ?? "#111111").toUpperCase();
      next[part.id] = hex;
      previous = hex;
    }
    setPartColors(next);
    setColorIndex(-1);
    enterStudio("Shuffled all parts", { focus: true, pulse: true });
  }



  function switchMode(next: ViewMode) {
    setMode(next);
    if (next === "2d") setAutoRotate(false);
  }

  function showPhoto(index: number) {
    const shot = galleryShots[index];
    if (!shot) return;
    setPhotoIndex(index);
    if (shot.colorIndex !== colorIndex) {
      setColorIndex(shot.colorIndex);
      const colorway = product.colors[shot.colorIndex];
      if (colorway) setPartColors({ ...colorway.parts });
    }
    setMode("2d");
  }

  function selectSize(label: string, stock: number) {
    if (stock <= 0) return;
    setSize(label);
    setSizeError(false);
  }

  function handleAddToBag() {
    if (!size) {
      setSizeError(true);
      document.getElementById("size-picker")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const baseColorway = product.colors[baseColorIndex] ?? product.colors[0];
    const isCustom = namedPartsEnabled && colorIndex < 0;
    addItem(
      makeCartItem(product, {
        size,
        colorIndex: baseColorIndex,
        colorName: isCustom ? "Custom Studio" : (baseColorway?.name ?? "Standard"),
        colors: namedPartsEnabled ? { ...partColors } : { whole: baseColorway?.hex ?? wholeModelHex },
        designCode: namedPartsEnabled ? designCode : "",
        qty: 1,
      }),
    );
    setAdded(true);
    if (addedTimer.current) window.clearTimeout(addedTimer.current);
    addedTimer.current = window.setTimeout(() => setAdded(false), 2200);
  }

  function handleToggleSave() {
    if (!designCode) return;
    const primaryShot = getMainGalleryImage(product);
    const nowSaved = toggleDesign({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      model: product.model,
      price: product.price,
      image: primaryShot?.src ?? "",
      colorName: colorIndex >= 0 ? (product.colors[colorIndex]?.name ?? "Colourway") : "Custom Studio",
      size: size ?? defaultSize(product),
      designCode,
      colors: namedPartsEnabled ? { ...partColors } : { ...viewerColors },
    });
    setSaveAnnouncement(
      nowSaved ? "Design saved. Open Saved in the header to find it again." : "Design removed from your saved designs.",
    );
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => setSaveAnnouncement(""), 3200);
  }

  /* -------------------------------- view -------------------------------- */

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-16 pt-5 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-muted sm:mb-5">
        <Link href="/" className="transition hover:text-ink">
          Home
        </Link>
        <ChevronRight size={12} aria-hidden="true" />
        <Link href="/shop" className="transition hover:text-ink">
          Shop
        </Link>
        <ChevronRight size={12} aria-hidden="true" />
        <Link href={`/shop?category=${product.category}`} className="transition hover:text-ink">
          {product.collection}
        </Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span className="truncate font-medium text-ink" aria-current="page">
          {product.name}
        </span>
      </nav>

      <div className="grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:items-start">
        {/* ============================== STAGE ============================== */}
        <div className="order-1 lg:sticky lg:top-[112px] lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <div className="mx-auto w-full max-w-[640px] lg:mx-0">
            <div
              className="relative overflow-hidden rounded-[2rem] shadow-soft"
              style={{ backgroundColor: product.tint }}
            >
              <div className="relative aspect-square">
                {mode === "2d" ? (
                  <ProductImage
                    key={activeShot.src}
                    product={product}
                    src={activeShot.src}
                    alt={activeShot.alt || `${product.name} — ${activeShot.colorName}`}
                    colorIndex={activeShot.colorIndex}
                    priority
                    sizes="(min-width: 1024px) 640px, 100vw"
                  />
                ) : (
                  <Viewer3DLoader
                    modelPath={product.modelPath}
                    modelParts={product.modelParts}
                    colors={viewerColors}
                    selectedPart={selectedPart}
                    onSelectPart={handleSelectPart}
                    autoRotate={autoRotate}
                    resetSignal={resetSignal}
                    focusSignal={focusSignal}
                    pulseSignal={pulseSignal}
                    onPartsDetected={handlePartsDetected}
                    onError={handleViewerFailure}
                  />
                )}

                {/* 2D / 3D toggle */}
                <div className="absolute left-4 top-4 z-10 flex items-center gap-0.5 rounded-full border border-white/70 bg-white/90 p-1 shadow-soft backdrop-blur">
                  <button
                    type="button"
                    onClick={() => switchMode("2d")}
                    aria-pressed={mode === "2d"}
                    className={cn(
                      "inline-flex h-8 items-center rounded-full px-3 text-xs font-semibold transition",
                      mode === "2d" ? "bg-ink text-white shadow-soft" : "text-ink-soft hover:bg-chalk hover:text-ink",
                    )}
                  >
                    2D View
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode("3d")}
                    aria-pressed={mode === "3d"}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition",
                      mode === "3d" ? "bg-ink text-white shadow-soft" : "text-ink-soft hover:bg-chalk hover:text-ink",
                    )}
                  >
                    <Rotate3d size={14} strokeWidth={2.2} aria-hidden="true" />
                    3D View
                  </button>
                </div>

                {/* Stage toolbar (3D) or product badge (2D) */}
                {mode === "3d" ? (
                  <div className="absolute right-4 top-4 z-10 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAutoRotate((value) => !value)}
                      aria-pressed={autoRotate}
                      aria-label={autoRotate ? "Pause automatic rotation" : "Start automatic rotation"}
                      title={autoRotate ? "Pause rotation" : "Auto-rotate"}
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-full border border-white/70 shadow-soft backdrop-blur transition active:scale-95",
                        autoRotate ? "bg-ink text-volt" : "bg-white/90 text-ink hover:bg-white",
                      )}
                    >
                      <Rotate3d size={16} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetSignal((value) => value + 1)}
                      aria-label="Reset camera angle"
                      title="Reset camera"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/90 text-ink shadow-soft backdrop-blur transition hover:bg-white active:scale-95"
                    >
                      <RotateCcw size={15.5} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  badge && (
                    <span
                      className={cn(
                        "absolute right-4 top-4 z-10 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] shadow-soft",
                        badge === "New" ? "bg-volt text-ink" : "bg-ink text-white",
                      )}
                    >
                      {badge}
                    </span>
                  )
                )}

                {/* Bottom caption / 3D hint */}
                <div
                  className={cn(
                    "pointer-events-none absolute inset-x-4 bottom-4 z-10 flex items-end gap-3",
                    mode === "2d" ? "justify-center" : "justify-start",
                  )}
                >
                  {mode === "2d" ? (
                    <span className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-2 text-xs font-semibold text-ink shadow-soft backdrop-blur">
                      <span className="h-1.5 w-1.5 rounded-full bg-ink" aria-hidden="true" />
                      {activeShot.colorName} · {safePhotoIndex + 1}/{Math.max(1, galleryShots.length)}
                    </span>
                  ) : (
                    <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-white/85 px-3.5 py-2 text-[11px] font-medium text-ink-soft shadow-soft backdrop-blur sm:text-xs">
                      <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-ember" aria-hidden="true" />
                      <span className="truncate">
                        <span className="hidden sm:inline">Drag to orbit · Scroll or pinch to zoom · </span>
                        <span className="sm:hidden">Drag to orbit · </span>
                        <span className="font-semibold text-ink">
                          {namedPartsEnabled ? "Tap a part to edit" : "Colourway preview"}
                        </span>
                      </span>
                    </span>
                  )}
                </div>
              </div>

              {/* Brief toast when a customization action switches/highlights the 3D studio */}
              {studioToast && (
                <div className="pointer-events-none absolute inset-x-0 bottom-16 z-20 flex justify-center px-4">
                  <div
                    key={studioToast.id}
                    role="status"
                    aria-live="polite"
                    className="inline-flex max-w-full animate-fade-in items-center gap-2 rounded-full bg-ink/95 px-4 py-2 text-xs font-semibold text-white shadow-lift backdrop-blur"
                  >
                    <Sparkles size={13} className="shrink-0 text-volt" aria-hidden="true" />
                    <span className="truncate">{studioToast.message}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Viewer / link notice */}
            {notice && (
              <div
                role="status"
                className={cn(
                  "mt-3 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-[13px] leading-relaxed",
                  notice.tone === "warning"
                    ? "border-amber-200 bg-amber-50 text-amber-900"
                    : "border-line bg-paper text-ink-soft",
                )}
              >
                <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                <p className="flex-1">{notice.message}</p>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  aria-label="Dismiss notice"
                  className="-mr-1 -mt-0.5 rounded-full p-1 transition hover:bg-black/5"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Thumbnails + caption */}
            <div className="mt-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5" role="group" aria-label="Product gallery">
                {galleryShots.map((shot, index) => {
                  const active = mode === "2d" && index === safePhotoIndex;
                  return (
                    <button
                      key={`${shot.src}-${index}`}
                      type="button"
                      onClick={() => showPhoto(index)}
                      aria-label={`Show photo ${index + 1} of ${galleryShots.length} — ${shot.colorName}`}
                      aria-pressed={active}
                      className={cn(
                        "relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 transition duration-200 sm:h-[70px] sm:w-[70px]",
                        active
                          ? "border-ink shadow-soft"
                          : "border-transparent opacity-75 hover:border-line-strong hover:opacity-100",
                      )}
                      style={{ backgroundColor: product.tint }}
                    >
                      <ProductImage
                        product={product}
                        src={shot.src}
                        alt=""
                        colorIndex={shot.colorIndex}
                        sizes="70px"
                      />
                    </button>
                  );
                })}
              </div>

              <div className="hidden min-w-0 text-right sm:block">
                <p className="eyebrow text-[10px] text-muted">
                  {mode === "3d" ? "Live 3D preview" : "Viewing"}
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-ink">
                  {mode === "3d" ? "Interactive studio model" : activeShot.colorName}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted">
                  {colorIndex >= 0 ? activeColorway?.name : "Custom Studio design"}
                </p>
              </div>
            </div>

            {colorIndex === -1 && mode === "2d" && (
              <p className="mt-3 rounded-2xl bg-chalk px-4 py-3 text-xs leading-relaxed text-ink-soft sm:hidden">
                Studio photos show the base colourway.{" "}
                <button
                  type="button"
                  onClick={() => switchMode("3d")}
                  className="font-semibold text-ink underline underline-offset-2"
                >
                  Open 3D View
                </button>{" "}
                to see your exact custom colours.
              </p>
            )}
          </div>
        </div>

        {/* ============================= BUY BOX ============================= */}
        <div className="order-3 lg:order-none lg:col-start-2 lg:row-start-1">
          <div className="rounded-[2rem] border border-line bg-white p-5 shadow-soft sm:p-7">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              <span className="eyebrow text-[10px] text-muted">
                {product.collection}
              </span>
              <span className="text-muted/50" aria-hidden="true">
                ·
              </span>
              <span className="eyebrow text-[10px] text-muted">{product.audience}</span>
              {badge && (
                <span
                  className={cn(
                    "ml-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em]",
                    badge === "New" ? "bg-volt text-ink" : "bg-ink text-white",
                  )}
                >
                  {badge}
                </span>
              )}
            </div>

            <h1 className="headline mt-2.5 text-[2.5rem] leading-[0.92] sm:text-[3.2rem]">{product.name}</h1>

            <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                In stock · ships in 1–2 days
              </span>
              <span className="text-muted/50" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-muted">
                {product.colors.length} {product.colors.length === 1 ? "colourway" : "colourways"}
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-end gap-2.5">
              <span className="text-[2rem] font-semibold leading-none tracking-[-0.03em] tabular-nums">
                {formatINR(product.price)}
              </span>
              {typeof product.compareAtPrice === "number" && product.compareAtPrice > product.price && (
                <>
                  <span className="pb-0.5 text-base text-muted line-through tabular-nums">
                    {formatINR(product.compareAtPrice)}
                  </span>
                  <span className="mb-0.5 rounded-full bg-ember/10 px-2.5 py-1 text-[11px] font-bold text-ember">
                    Save {formatINR(product.compareAtPrice - product.price)}
                  </span>
                </>
              )}
            </div>

            <p className="mt-3.5 text-sm leading-relaxed text-ink-soft">{product.shortDescription}</p>

            {/* Colourway */}
            <div className="mt-6 border-t border-line pt-5">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <p className="text-sm font-semibold text-ink">Colourway</p>
                <div className="flex items-center gap-2">
                  {namedPartsEnabled && badgeColors.length > 0 ? (
                    <DesignBadge
                      colors={badgeColors.map((color) => ({
                        hex: color.hex,
                        weight: color.weight,
                        label: color.label,
                      }))}
                      size={24}
                      ringColor="#ffffff"
                    />
                  ) : (
                    <span
                      className="h-6 w-6 rounded-full border border-ink/10"
                      style={{ backgroundColor: wholeModelHex }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-sm text-muted">
                    {colorIndex >= 0 ? activeColorway?.name : "Custom Studio design"}
                  </span>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2.5" role="group" aria-label="Colourways">
                {product.colors.map((colorway, index) => {
                  const active = colorIndex === index;
                  return (
                    <button
                      key={colorway.name}
                      type="button"
                      onClick={() => handleSelectColorway(index)}
                      aria-pressed={active}
                      aria-label={`${colorway.name} colourway`}
                      title={colorway.name}
                      className={cn(
                        "relative h-10 w-10 rounded-full border border-ink/10 shadow-[inset_0_0_0_2px_rgba(255,255,255,0.65)] transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-95",
                        active && "ring-2 ring-ink ring-offset-2 ring-offset-white",
                      )}
                      style={{ backgroundColor: colorway.hex }}
                    >
                      {active && (
                        <Check
                          size={15}
                          strokeWidth={3}
                          aria-hidden="true"
                          className={cn(
                            "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
                            isLightColor(colorway.hex) ? "text-ink" : "text-white",
                          )}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-muted">
                {namedPartsEnabled ? (
                  <>
                    Choosing a colourway resets every part. Want something one-of-one? Fine-tune each part in the{" "}
                    <a href="#customizer" className="font-medium text-ink underline underline-offset-2">
                      Custom Studio
                    </a>
                    .
                  </>
                ) : (
                  "This model uses whole-shoe colour presets — pick a colourway to preview it in 3D and photos."
                )}
              </p>
            </div>

            {/* Sizes */}
            <div id="size-picker" className="mt-6 scroll-mt-32 border-t border-line pt-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-ink">Select size</p>
                <span className="text-xs text-muted">Fits true to size</span>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5" role="group" aria-label="Sizes">
                {product.sizes.map((option) => {
                  const soldOut = option.stock <= 0;
                  const active = size === option.label;
                  return (
                    <button
                      key={option.label}
                      type="button"
                      disabled={soldOut}
                      onClick={() => selectSize(option.label, option.stock)}
                      aria-pressed={active}
                      aria-label={`Size ${option.label}${
                        soldOut ? " — sold out" : option.stock <= 3 ? ` — only ${option.stock} left` : " — in stock"
                      }`}
                      title={soldOut ? "Sold out" : undefined}
                      className={cn(
                        "relative h-11 rounded-xl border text-sm font-semibold transition",
                        soldOut
                          ? "cursor-not-allowed border-line bg-chalk/70 text-muted/60 line-through"
                          : active
                            ? "border-ink bg-ink text-white shadow-soft"
                            : "border-line-strong bg-white text-ink hover:border-ink active:scale-[0.97]",
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p
                aria-live="polite"
                className={cn(
                  "mt-2.5 text-xs leading-relaxed",
                  sizeError ? "font-medium text-ember" : "text-muted",
                )}
              >
                {sizeError
                  ? "Choose a size first so we know what to pack."
                  : selectedSize
                    ? selectedSize.stock <= 3
                      ? `Only ${selectedSize.stock} left in size ${selectedSize.label} — grab them while they last.`
                      : `Size ${selectedSize.label} is in stock and ready to customize.`
                    : "Pick a size to add this design to your bag."}
              </p>
            </div>

            {/* Add to bag */}
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleAddToBag}
                className="inline-flex h-14 flex-1 items-center justify-center gap-2.5 rounded-full bg-ink px-5 text-[15px] font-semibold text-white transition hover:bg-ink-soft active:scale-[0.99]"
              >
                {added ? (
                  <Check size={18} strokeWidth={2.6} aria-hidden="true" />
                ) : (
                  <ShoppingBag size={18} strokeWidth={2} aria-hidden="true" />
                )}
                {added ? "Added to bag" : `Add to bag — ${formatINR(product.price)}`}
              </button>
              {designCode && (
                <button
                  type="button"
                  onClick={handleToggleSave}
                  aria-pressed={saved}
                  aria-label={saved ? "Remove design from saved" : "Save this design"}
                  title={saved ? "Saved — click to remove" : "Save this design"}
                  className={cn(
                    "flex h-14 w-14 shrink-0 items-center justify-center rounded-full border transition active:scale-95",
                    saved
                      ? "border-ink bg-volt text-ink"
                      : "border-line-strong bg-white text-ink hover:border-ink hover:bg-chalk",
                  )}
                >
                  {saved ? (
                    <BookmarkCheck size={20} strokeWidth={2.1} aria-hidden="true" />
                  ) : (
                    <Bookmark size={20} strokeWidth={1.9} aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
            <p className="sr-only" role="status" aria-live="polite">
              {saveAnnouncement}
            </p>

            {/* Perks */}
            <ul className="mt-5 grid gap-2.5 border-t border-line pt-5 text-[12.5px] leading-snug text-ink-soft sm:grid-cols-3">
              <li className="flex items-start gap-2">
                <Truck size={15} className="mt-0.5 shrink-0 text-ink" aria-hidden="true" />
                Free shipping over {formatINR(FREE_SHIPPING_THRESHOLD)}
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck size={15} className="mt-0.5 shrink-0 text-ink" aria-hidden="true" />
                30-day free returns
              </li>
              <li className="flex items-start gap-2">
                <Palette size={15} className="mt-0.5 shrink-0 text-ink" aria-hidden="true" />
                Custom builds ship in 3–5 days
              </li>
            </ul>
          </div>
        </div>

        {/* ============================ CUSTOMIZER =========================== */}
        <div id="customizer" className="order-2 scroll-mt-28 lg:order-none lg:col-start-2 lg:row-start-2">
          <CustomizerPanel
            product={product}
            colors={viewerColors}
            selectedPart={selectedPart}
            onSelectPart={handleSelectPartFromPanel}
            onPickColor={handlePickColor}
            onApplyDesign={handleApplyDesign}
            onSelectColorway={handlePresetColorway}
            partsEnabled={viewerPartsDetected !== false}
            onReset={handleReset}
            onShuffle={handleShuffle}
            designCode={designCode}
            saved={saved}
            onToggleSave={handleToggleSave}
          />
        </div>
      </div>

      {/* ============================== DETAILS ============================== */}
      <section aria-labelledby="details-title" className="mt-16 border-t border-line pt-12">
        <div className="grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14">
          <div>
            <p className="eyebrow text-muted">The details</p>
            <h2 id="details-title" className="headline mt-2 text-4xl sm:text-5xl">
              Built to be yours.
            </h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-soft">{product.description}</p>
            <ul className="mt-6 grid gap-2.5">
              {product.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-soft">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-volt">
                    <Check size={12} strokeWidth={3} className="text-ink" aria-hidden="true" />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <Accordion title="Materials & construction" icon={<Layers size={16} aria-hidden="true" />} defaultOpen>
              <p>{product.materials}</p>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                Part-by-part colour changes are made to order. Every custom piece is assembled just for you, so allow
                3–5 business days before dispatch.
              </p>
            </Accordion>
            <Accordion title="Care instructions" icon={<Sparkles size={16} aria-hidden="true" />}>
              <ul className="space-y-2">
                {product.care.map((tip) => (
                  <li key={tip} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink" aria-hidden="true" />
                    {tip}
                  </li>
                ))}
              </ul>
            </Accordion>
            <Accordion title="Shipping & returns" icon={<Truck size={16} aria-hidden="true" />}>
              <ul className="space-y-2">
                <li className="flex items-start gap-2.5">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink" aria-hidden="true" />
                  Free standard shipping on orders over {formatINR(FREE_SHIPPING_THRESHOLD)} — otherwise a flat{" "}
                  {formatINR(SHIPPING_FLAT_RATE)}.
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink" aria-hidden="true" />
                  Stock items leave the studio in 1–2 business days; custom colour builds take 3–5.
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink" aria-hidden="true" />
                  Not feeling the fit? Return unworn pieces within 30 days — custom designs included.
                </li>
              </ul>
            </Accordion>
          </div>
        </div>
      </section>

      {/* =========================== RECOMMENDATIONS ========================= */}
      {related.length > 0 && (
        <section aria-labelledby="related-title" className="mt-16 border-t border-line pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-muted">Complete the rotation</p>
              <h2 id="related-title" className="headline mt-2 text-4xl sm:text-5xl">
                You might also like
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-ink hover:bg-chalk"
            >
              Shop all products
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} sizes="(min-width: 1024px) 22vw, 50vw" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ------------------------------ subcomponents ----------------------------- */

function Accordion({
  title,
  icon,
  defaultOpen = false,
  children,
}: {
  title: string;
  icon: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      open={defaultOpen || undefined}
      className="group rounded-2xl border border-line bg-white px-5 transition-shadow open:shadow-soft"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 text-sm font-semibold text-ink outline-none focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2.5">
          <span className="text-ink-soft">{icon}</span>
          {title}
        </span>
        <ChevronDown
          size={17}
          className="shrink-0 text-muted transition-transform duration-300 group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="border-t border-line py-4 text-sm leading-relaxed text-ink-soft">{children}</div>
    </details>
  );
}
