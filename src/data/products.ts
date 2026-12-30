/**
 * Stride Studio catalog — loaded and normalised from the local `./assest` sneaker pack.
 *
 * The asset pack is the single source of truth: every product, colourway, gallery photo,
 * variant, named mesh map and GLB path comes from `assest/products/<slug>/product.json`.
 * Run `npm run sync:assets` (or `npm run dev` / `npm run build`) to mirror the pack into
 * `public/` before serving it.
 */

import { PALETTE } from "../lib/design";
import { usdToInr } from "../lib/format";

import kixCircuitTrainer from "../../assest/products/kix-circuit-trainer/product.json";
import kixCourt1Retro from "../../assest/products/kix-court-1-retro/product.json";
import kixDrillTr from "../../assest/products/kix-drill-tr/product.json";
import kixMeridianPremium from "../../assest/products/kix-meridian-premium/product.json";
import kixMiniCourt from "../../assest/products/kix-mini-court/product.json";
import kixNightshiftHigh from "../../assest/products/kix-nightshift-high/product.json";
import kixOrbitHigh from "../../assest/products/kix-orbit-high/product.json";
import kixPacer2 from "../../assest/products/kix-pacer-2/product.json";
import kixSandlotSuede from "../../assest/products/kix-sandlot-suede/product.json";
import kixStrapHighLx from "../../assest/products/kix-strap-high-lx/product.json";
import kixSummitHigh from "../../assest/products/kix-summit-high/product.json";
import kixTempoRun from "../../assest/products/kix-tempo-run/product.json";

/* -------------------------------------------------------------------------- */
/*  Public types                                                               */
/* -------------------------------------------------------------------------- */

export const CATEGORIES = ["basketball", "lifestyle", "running", "skate", "training"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  basketball: "Basketball",
  lifestyle: "Lifestyle",
  running: "Running",
  skate: "Skate",
  training: "Training",
};

export const AUDIENCES = ["Men", "Women", "Kids"] as const;
export type Audience = (typeof AUDIENCES)[number];

/** Every product in the pack is a sneaker. */
export type ModelType = "shoe";

export interface Colorway {
  name: string;
  hex: string;
  /** Zone id → hex colour (or `{ whole: hex }` when a model has no named sub-meshes). */
  parts: Record<string, string>;
}

export interface SizeOption {
  label: string;
  /** Positive when the size is available in at least one colourway; 0 when sold out. */
  stock: number;
}

export interface GalleryImage {
  src: string;
  alt: string;
  colorName: string;
  colorIndex: number;
  main: boolean;
}

export interface CustomPart {
  id: string;
  label: string;
  description: string;
  /** Share of the proportional multi-colour design indicator (weights sum to ~1 per product). */
  weight: number;
}

export interface ModelPart {
  mesh: string;
  zone: string;
  label: string;
}

export interface ColorPreset {
  color: string;
  zones: Record<string, string>;
}

export interface ProductVariant {
  color: string;
  size: string;
  price: number;
  compareAtPrice: number | null;
  inStock: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Category;
  /** Display label for the primary lane, e.g. "Basketball". */
  collection: string;
  audience: Audience;
  price: number;
  compareAtPrice?: number;
  shortDescription: string;
  description: string;
  descriptionHtml: string;
  isNew: boolean;
  isPopular: boolean;
  badge?: string;
  model: ModelType;
  /** Public path to the synced GLB, e.g. `/products/<slug>/model.glb`. */
  modelPath: string;
  rotationYDegrees: number;
  madeFromColor?: string;
  zones: string[];
  modelParts: ModelPart[];
  colorPresets: ColorPreset[];
  /** True only when the product exposes named sub-meshes that can be recolored per zone. */
  hasNamedParts: boolean;
  variants: ProductVariant[];
  sizeOptionName: string;
  /** Decorative accent used by the SVG fallback art. */
  accentHex: string;
  /** Soft card/stage background tint derived from the main colourway. */
  tint: string;
  colors: Colorway[];
  sizes: SizeOption[];
  gallery: GalleryImage[];
  materials: string;
  care: string[];
  features: string[];
  customizableParts: CustomPart[];
  /** Curated studio shades plus the product's own asset-pack colours. */
  palette: string[];
}

/* -------------------------------------------------------------------------- */
/*  Normalisation helpers                                                      */
/* -------------------------------------------------------------------------- */

const ZONE_LABELS: Record<string, string> = {
  upper: "Upper",
  sole: "Sole",
  laces: "Laces",
  accent: "Accent",
};

const ZONE_WEIGHTS: Record<string, number> = {
  upper: 0.45,
  sole: 0.3,
  laces: 0.1,
  accent: 0.15,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function readString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function normalizeHex(value: unknown, fallback = "#111111"): string {
  let raw = typeof value === "string" ? value.trim().replace(/^#/, "").toUpperCase() : "";
  if (/^[0-9A-F]{3}$/.test(raw)) {
    raw = raw
      .split("")
      .map((char) => char + char)
      .join("");
  }
  if (!/^[0-9A-F]{6}$/.test(raw)) return fallback;
  return `#${raw}`;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/&#x27;/gi, "'");
}

function stripHtml(value: string): string {
  return decodeEntities(value.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function htmlParagraphs(value: unknown): string[] {
  if (typeof value !== "string" || value.trim() === "") return [];
  const matches = Array.from(value.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi))
    .map((match) => stripHtml(match[1] ?? ""))
    .filter(Boolean);
  if (matches.length > 0) return matches;
  const stripped = stripHtml(value);
  return stripped ? [stripped] : [];
}

function sanitizeRelativePath(value: string): string | null {
  const cleaned = value.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  if (!cleaned || cleaned.split("/").some((segment) => segment === "..")) return null;
  return cleaned;
}

function titleCase(value: string): string {
  return value
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function unique<T>(values: T[]): T[] {
  return Array.from(new Set(values));
}

function softTint(hex: string, amount = 0.86): string {
  const clean = normalizeHex(hex, "#F4F4F1").slice(1);
  const channels = [0, 2, 4].map((offset) => {
    const raw = parseInt(clean.slice(offset, offset + 2), 16);
    return Math.round(raw + (255 - raw) * amount)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

function titleForCategory(value: unknown): Category {
  const lower = typeof value === "string" ? value.trim().toLowerCase() : "";
  return (CATEGORIES as readonly string[]).includes(lower) ? (lower as Category) : "lifestyle";
}

function audienceFor(value: unknown): Audience {
  const lower = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (lower === "men") return "Men";
  if (lower === "kids") return "Kids";
  return "Women";
}

/* -------------------------------------------------------------------------- */
/*  Product normaliser                                                         */
/* -------------------------------------------------------------------------- */

function normalizeProduct(rawInput: unknown): Product {
  const raw = isRecord(rawInput) ? rawInput : {};
  const rawName = readString(raw.name).trim();
  const slug = readString(raw.slug).trim() || rawName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const name = rawName || titleCase(slug);

  const rawPrice = isRecord(raw.price) ? raw.price : {};
  const price = usdToInr(readNumber(rawPrice.amount) ?? readNumber(raw.price) ?? 0);

  const rawCategories = readArray(raw.categories)
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim().toLowerCase());
  const category = titleForCategory(rawCategories.find((entry) => (CATEGORIES as readonly string[]).includes(entry)));
  const audience = audienceFor(rawCategories.find((entry) => ["men", "women", "kids"].includes(entry)));
  const isNew = rawCategories.includes("new-arrivals");
  const isPopular = rawCategories.includes("popular");

  const rawOptions = isRecord(raw.options) ? raw.options : {};
  const rawColorRecords = readArray(rawOptions.colors);
  const rawSizeRecords = readArray(rawOptions.sizes);
  const sizeOptionName = readString(rawOptions.sizeOptionName, "Size").trim() || "Size";

  const descriptionHtml = readString(raw.descriptionHtml);
  const descriptionParagraphs = htmlParagraphs(descriptionHtml);
  const description = descriptionParagraphs.join(" ") || `The ${name}, made to be customized.`;
  const shortDescription = descriptionParagraphs[0] ?? description;

  const infoSections = readArray(raw.infoSections).flatMap((section) => {
    if (!isRecord(section)) return [];
    const title = readString(section.title).trim().toLowerCase();
    if (!title) return [];
    return [{ title, html: readString(section.html) }];
  });
  const sectionParagraphs = (title: string) =>
    htmlParagraphs(infoSections.find((section) => section.title === title)?.html);
  const features = sectionParagraphs("features");
  const materials = sectionParagraphs("materials").join(" ") || "Material details are being updated.";
  const care = sectionParagraphs("care");
  const safeCare = care.length > 0 ? care : ["Wipe clean with a soft, damp cloth."];

  /* ------------------------------- model -------------------------------- */
  const rawModel = isRecord(raw.model) ? raw.model : {};
  const modelFile = sanitizeRelativePath(readString(rawModel.file, "model.glb")) ?? "model.glb";
  const rotationYDegrees = readNumber(rawModel.rotateYDegrees) ?? 0;
  const madeFromColor = readString(rawModel.madeFromColor).trim() || undefined;

  const modelParts: ModelPart[] = readArray(rawModel.parts).flatMap((part) => {
    if (!isRecord(part)) return [];
    const mesh = readString(part.mesh).trim();
    const zone = readString(part.zone).trim().toLowerCase();
    if (!mesh || !zone) return [];
    return [{ mesh, zone, label: readString(part.label).trim() || titleCase(zone) }];
  });

  const rawZones = readArray(rawModel.zones)
    .filter((zone): zone is string => typeof zone === "string")
    .map((zone) => zone.trim().toLowerCase())
    .filter(Boolean);
  const zones = unique([...rawZones, ...modelParts.map((part) => part.zone)]);
  const hasNamedParts = modelParts.length > 0 && zones.length > 0;
  const activeZones = hasNamedParts ? zones : [];
  const activeModelParts = hasNamedParts ? modelParts : [];

  const colorPresets: ColorPreset[] = readArray(rawModel.colorPresets).flatMap((preset) => {
    if (!isRecord(preset)) return [];
    const color = readString(preset.color).trim();
    if (!color) return [];
    const rawPresetZones = isRecord(preset.zones) ? preset.zones : {};
    const presetZones: Record<string, string> = {};
    for (const [zone, hex] of Object.entries(rawPresetZones)) {
      presetZones[zone.trim().toLowerCase()] = normalizeHex(hex);
    }
    return [{ color, zones: presetZones }];
  });

  /* ------------------------------ colours ------------------------------- */
  const rawColorEntries = rawColorRecords.flatMap((entry, index) => {
    if (!isRecord(entry)) return [];
    const colorName = readString(entry.name).trim() || `Colour ${index + 1}`;
    const hex = normalizeHex(entry.hex, "#111111");
    const photos = readArray(entry.photos)
      .map((photo) => (typeof photo === "string" ? sanitizeRelativePath(photo) : null))
      .filter((photo): photo is string => Boolean(photo));
    return [{ name: colorName, hex, photos }];
  });

  const fallbackColors = rawColorEntries.length > 0 ? rawColorEntries : [{ name: "Cloud White", hex: "#F4F4F1", photos: [] }];

  const colors: Colorway[] = fallbackColors.map((entry) => {
    const preset = colorPresets.find((candidate) => candidate.color.toLowerCase() === entry.name.toLowerCase());
    let parts: Record<string, string>;
    if (hasNamedParts) {
      parts = Object.fromEntries(
        activeZones.map((zone) => [zone, normalizeHex(preset?.zones[zone] ?? entry.hex, entry.hex)]),
      );
    } else {
      parts = { whole: entry.hex };
    }
    return { name: entry.name, hex: entry.hex, parts };
  });

  /* ------------------------------- photos ------------------------------- */
  const galleryEntries = readArray(raw.photos).flatMap((entry, index) => {
    if (!isRecord(entry)) return [];
    const file = sanitizeRelativePath(readString(entry.file));
    if (!file) return [];
    const colorName = readString(entry.color).trim() || colors[0].name;
    let colorIndex = colors.findIndex((color) => color.name.toLowerCase() === colorName.toLowerCase());
    if (colorIndex < 0) colorIndex = 0;
    return [
      {
        src: `/products/${slug}/${file}`,
        alt: readString(entry.alt).trim() || `${name} in ${colorName}`,
        colorName: colors[colorIndex]?.name ?? colorName,
        colorIndex,
        main: entry.main === true || (index === 0 && !readArray(raw.photos).some((photo) => isRecord(photo) && photo.main === true)),
      },
    ];
  });

  let gallery: GalleryImage[] = galleryEntries;
  if (gallery.length === 0) {
    const fallbackGallery: GalleryImage[] = [];
    fallbackColors.forEach((entry, colorIndex) => {
      for (const file of entry.photos) {
        fallbackGallery.push({
          src: `/products/${slug}/${file}`,
          alt: `${name} in ${entry.name}`,
          colorName: entry.name,
          colorIndex,
          main: fallbackGallery.length === 0,
        });
      }
    });
    gallery = fallbackGallery;
  }
  gallery = [...gallery].sort((a, b) => Number(b.main) - Number(a.main));

  /* ------------------------------ variants ------------------------------ */
  const rawSizes = rawSizeRecords
    .map((size) => (typeof size === "string" || typeof size === "number" ? String(size).trim() : ""))
    .filter(Boolean);

  const rawVariants = readArray(raw.variants).flatMap((variant) => {
    if (!isRecord(variant)) return [];
    const size =
      typeof variant.size === "string"
        ? variant.size.trim()
        : typeof variant.size === "number"
          ? String(variant.size)
          : "";
    if (!size) return [];
    const colorName = readString(variant.color).trim() || colors[0].name;
    const rawVariantPrice = readNumber(variant.price);
    const variantPrice = rawVariantPrice !== null ? usdToInr(rawVariantPrice) : price;
    const rawCompare = readNumber(variant.compareAtPrice);
    const compare = rawCompare !== null ? usdToInr(rawCompare) : null;
    return [
      {
        color: colorName,
        size,
        price: variantPrice,
        compareAtPrice: compare !== null && compare > variantPrice ? compare : null,
        inStock: typeof variant.inStock === "boolean" ? variant.inStock : true,
      },
    ];
  });

  const variants: ProductVariant[] =
    rawVariants.length > 0
      ? rawVariants
      : colors.flatMap((colorway) =>
          (rawSizes.length > 0 ? rawSizes : ["One Size"]).map((size) => ({
            color: colorway.name,
            size,
            price,
            compareAtPrice: null,
            inStock: true,
          })),
        );

  const sizeLabels = rawSizes.length > 0 ? rawSizes : unique(variants.map((variant) => variant.size));
  const sizes: SizeOption[] = sizeLabels.map((label) => {
    const available = variants.some((variant) => variant.size === label && variant.inStock);
    return { label, stock: available ? 8 : 0 };
  });

  const compareCandidates = variants
    .map((variant) => variant.compareAtPrice)
    .filter((value): value is number => value !== null && value > price);
  const compareAtPrice = compareCandidates.length > 0 ? Math.max(...compareCandidates) : undefined;

  /* ---------------------------- customizable ----------------------------- */
  let customizableParts: CustomPart[] = [];
  if (hasNamedParts) {
    const rawWeights = activeZones.map((zone) => ZONE_WEIGHTS[zone] ?? 0.2);
    const weightTotal = rawWeights.reduce((sum, value) => sum + value, 0) || 1;
    customizableParts = activeZones.map((zone, index) => {
      const labels = unique(activeModelParts.filter((part) => part.zone === zone).map((part) => part.label));
      return {
        id: zone,
        label: ZONE_LABELS[zone] ?? titleCase(zone),
        description: labels.slice(0, 3).join(" · ") || `Recolour the ${zone} zone`,
        weight: Math.round((rawWeights[index] / weightTotal) * 1000) / 1000,
      };
    });
  }

  const accentHex = colors[1]?.hex ?? colors[0]?.hex ?? "#D7FF3F";
  const tint = softTint(colors[0]?.hex ?? "#F4F4F1");
  const catalogPalette = unique([
    ...PALETTE.map((color) => color.hex.toUpperCase()),
    ...fallbackColors.map((color) => color.hex.toUpperCase()),
    ...colorPresets.flatMap((preset) => Object.values(preset.zones).map((hex) => hex.toUpperCase())),
  ]);

  return {
    id: slug,
    slug,
    name,
    category,
    collection: CATEGORY_LABELS[category],
    audience,
    price,
    compareAtPrice,
    shortDescription,
    description,
    descriptionHtml,
    isNew,
    isPopular,
    badge: isNew ? "New" : isPopular ? "Popular" : undefined,
    model: "shoe",
    modelPath: `/products/${slug}/${modelFile}`,
    rotationYDegrees,
    madeFromColor,
    zones: activeZones,
    modelParts: activeModelParts,
    colorPresets,
    hasNamedParts,
    variants,
    sizeOptionName,
    accentHex,
    tint,
    colors,
    sizes,
    gallery,
    materials,
    care: safeCare,
    features,
    customizableParts,
    palette: catalogPalette,
  };
}

/* -------------------------------------------------------------------------- */
/*  Catalog                                                                    */
/* -------------------------------------------------------------------------- */

const RAW_PRODUCTS: unknown[] = [
  kixCircuitTrainer,
  kixCourt1Retro,
  kixDrillTr,
  kixMeridianPremium,
  kixMiniCourt,
  kixNightshiftHigh,
  kixOrbitHigh,
  kixPacer2,
  kixSandlotSuede,
  kixStrapHighLx,
  kixSummitHigh,
  kixTempoRun,
];

export const products: Product[] = RAW_PRODUCTS.map((raw) => normalizeProduct(raw));
export const PRODUCTS = products;

/* -------------------------------------------------------------------------- */
/*  Selectors                                                                  */
/* -------------------------------------------------------------------------- */

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug);
}

export function getProductById(id: string): Product | undefined {
  return products.find((product) => product.id === id) ?? products.find((product) => product.slug === id);
}

export function getProductsByCategory(category: Category): Product[] {
  return products.filter((product) => product.category === category);
}

export function getNewArrivals(): Product[] {
  const arrivals = products.filter((product) => product.isNew);
  return arrivals.length > 0 ? arrivals : products.slice(0, 3);
}

export function getPopularPicks(limit = 8): Product[] {
  const popular = products.filter((product) => product.isPopular);
  return (popular.length > 0 ? popular : products).slice(0, limit);
}

export function getGalleryForColor(product: Product, colorIndex: number): GalleryImage[] {
  const shots = product.gallery.filter((image) => image.colorIndex === colorIndex);
  if (shots.length > 0) return shots;
  return product.gallery.length > 0 ? [product.gallery[0]] : [];
}

export function getMainGalleryImage(product: Product): GalleryImage | undefined {
  return product.gallery.find((image) => image.main) ?? product.gallery[0];
}

/** Picks complementary products for "You might also like" — same lane first, then audience and price proximity. */
export function getRelatedProducts(product: Product, limit = 4): Product[] {
  const candidates = products.filter((candidate) => candidate.id !== product.id);
  const scored = candidates
    .map((candidate) => {
      let score = 0;
      if (candidate.category === product.category) score += 5;
      if (candidate.audience === product.audience) score += 2;
      if (candidate.isPopular) score += 1;
      return { candidate, score, distance: Math.abs(candidate.price - product.price) };
    })
    .sort((a, b) => b.score - a.score || a.distance - b.distance);
  return scored.slice(0, limit).map((entry) => entry.candidate);
}

export const CATEGORY_META: Record<
  Category,
  { label: string; tagline: string; blurb: string; tint: string; image: string; audienceNote: string }
> = {
  basketball: {
    label: "Basketball",
    tagline: "Hardwood heat",
    blurb: "High-top court silhouettes with bold colour-blocking and cushioned landings.",
    tint: "#f4e9e4",
    image: "/categories/basketball.png",
    audienceNote: "Court-ready highs",
  },
  lifestyle: {
    label: "Lifestyle",
    tagline: "Everyday icons",
    blurb: "Retro runners and easy court classics built for daily rotation.",
    tint: "#e9efdf",
    image: "/categories/lifestyle.png",
    audienceNote: "Men · Women · Kids",
  },
  running: {
    label: "Running",
    tagline: "Miles ahead",
    blurb: "Lightweight daily trainers tuned for tempo days and easy miles.",
    tint: "#e8eef3",
    image: "/categories/running.png",
    audienceNote: "Road & tempo",
  },
  skate: {
    label: "Skate",
    tagline: "Street-tested",
    blurb: "Suede and reinforced high-tops made to take a beating and look good doing it.",
    tint: "#f4efe5",
    image: "/categories/skate.png",
    audienceNote: "Suede & durability",
  },
  training: {
    label: "Training",
    tagline: "Gym to street",
    blurb: "Flexible, stable trainers ready for every station in the session.",
    tint: "#f2edf7",
    image: "/categories/training.png",
    audienceNote: "Studio & gym",
  },
};

export function normalizeCategory(value: string | null | undefined): Category | null {
  if (!value) return null;
  const lower = value.trim().toLowerCase();
  return (CATEGORIES as readonly string[]).includes(lower) ? (lower as Category) : null;
}

export function isValidCategory(value: string | null | undefined): value is Category {
  return normalizeCategory(value) === value;
}

export function normalizeAudience(value: string | null | undefined): Audience | null {
  if (!value) return null;
  const lower = value.trim().toLowerCase();
  if (lower === "men") return "Men";
  if (lower === "women") return "Women";
  if (lower === "kids") return "Kids";
  return null;
}

export function isValidAudience(value: string | null | undefined): value is Audience {
  return normalizeAudience(value) === value;
}

export function isModelType(value: unknown): value is ModelType {
  return value === "shoe";
}
