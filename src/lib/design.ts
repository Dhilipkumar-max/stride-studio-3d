/**
 * Design-code utilities and shared colour helpers.
 *
 * Code format:  STR-<CHECK>-<RRGGBB>-<RRGGBB>-...  (one 6-digit hex block per customizable part)
 *
 *   STR-8F2A-2F3237-F4F1EA-F4F1EA-D7FF3F
 *       ^^^^ checksum (16-bit FNV-1a of the concatenated colour blocks)
 *
 * The checksum makes codes self-validating, so a mistyped or truncated code is rejected
 * instead of silently loading the wrong colours. Because parts are encoded positionally,
 * a code can be shared between any two products that have the same number of parts
 * (e.g. all sneakers have upper / sole / laces / accent).
 */

export interface PaletteColor {
  name: string;
  hex: string;
}

/** Curated studio palette — every shade offered in the customizer. */
export const PALETTE: PaletteColor[] = [
  { name: "Onyx", hex: "#111111" },
  { name: "Graphite", hex: "#2F3237" },
  { name: "Smoke", hex: "#6B6E73" },
  { name: "Heather Stone", hex: "#B9BBC0" },
  { name: "Cloud White", hex: "#FFFFFF" },
  { name: "Sail", hex: "#F4F1EA" },
  { name: "Bone", hex: "#E4DED2" },
  { name: "Sand", hex: "#D7CFC0" },
  { name: "Khaki", hex: "#D9C7A3" },
  { name: "Gum", hex: "#C98A5B" },
  { name: "Canyon", hex: "#7A3E2B" },
  { name: "Espresso", hex: "#4A2E2A" },
  { name: "Varsity Red", hex: "#B3261E" },
  { name: "Ember", hex: "#FF5A1F" },
  { name: "Solar Gold", hex: "#F2B134" },
  { name: "Volt", hex: "#D7FF3F" },
  { name: "Pine", hex: "#2F5D3A" },
  { name: "Sage", hex: "#7FA88B" },
  { name: "Deep Teal", hex: "#0F766E" },
  { name: "Glacier", hex: "#7FD1E8" },
  { name: "Cobalt", hex: "#1F5FD6" },
  { name: "Midnight", hex: "#2B2D6E" },
  { name: "Navy", hex: "#1E2A4A" },
  { name: "Violet", hex: "#9B5DE5" },
  { name: "Hyper Pink", hex: "#F15BB5" },
  { name: "Rose Quartz", hex: "#F4A6A0" },
];

export const PALETTE_BY_HEX: Record<string, PaletteColor> = Object.fromEntries(
  PALETTE.map((color) => [color.hex.toUpperCase(), color]),
);

/** Friendly names for the colourways supplied by the local asset pack. */
const CATALOG_COLOR_NAMES: Record<string, string> = {
  "#151515": "Black",
  "#1C1C1C": "Black",
  "#1F1F1F": "Black",
  "#1F2A44": "Navy",
  "#262D52": "Midnight Navy",
  "#2B6CB0": "Ocean Blue",
  "#2F4A3A": "Forest",
  "#3A3D42": "Graphite",
  "#4330A0": "Royal Purple",
  "#4A4D52": "Graphite",
  "#4C8BA0": "Teal",
  "#4F6B45": "Forest",
  "#5AA9E0": "Sky Blue",
  "#5B2A86": "Grape",
  "#5E35B1": "Royal Purple",
  "#6B1F2E": "Burgundy",
  "#6DB3E3": "Sky Blue",
  "#6E4B34": "Mocha",
  "#7A5238": "Brown",
  "#8C8476": "Taupe",
  "#8E1B24": "Crimson",
  "#8EC5E8": "Sky Blue",
  "#A3194F": "Berry",
  "#A39A8B": "Stone",
  "#A9C2A4": "Sage",
  "#B3202A": "Team Red",
  "#B5652E": "Blaze",
  "#B57A3F": "Gum",
  "#B9A8DE": "Lavender",
  "#BDB6A8": "Stone",
  "#C5CAD1": "Silver",
  "#C8955A": "Wheat",
  "#C99242": "Wheat",
  "#C9BBE8": "Lavender Mist",
  "#CBBFE6": "Lilac",
  "#E9B8C2": "Pink Foam",
  "#EC5FA0": "Pink",
  "#EDE6D6": "Sail",
  "#EEC9D0": "Blush",
  "#F08A7E": "Coral Glow",
  "#F2561D": "Blaze Orange",
  "#F2B5C4": "Petal Pink",
  "#F2F3F5": "Cloud White",
  "#F4F4F1": "Cloud White",
  "#F4F4F2": "Cloud White",
  "#F5F5F2": "Cloud White",
};

export const DESIGN_PREFIX = "STR";
const HEX_COLOR_RE = /^[0-9A-F]{6}$/;

/** Normalises "#abc", "abc", "#AABBCC" → "#AABBCC". Returns null when invalid. */
export function normalizeHex(input: string): string | null {
  let value = input.trim().replace(/^#/, "").toUpperCase();
  if (/^[0-9A-F]{3}$/.test(value)) {
    value = value
      .split("")
      .map((char) => char + char)
      .join("");
  }
  if (!/^[0-9A-F]{6}$/.test(value)) return null;
  return `#${value}`;
}

export function colorNameForHex(hex: string): string {
  const normalized = normalizeHex(hex);
  if (!normalized) return "Custom";
  return PALETTE_BY_HEX[normalized]?.name ?? CATALOG_COLOR_NAMES[normalized] ?? `Custom ${normalized}`;
}

/** Relative luminance (0 = black, 1 = white) — handy for picking readable text/check colours on swatches. */
export function luminance(hex: string): number {
  const normalized = normalizeHex(hex) ?? "#000000";
  const channel = (offset: number) => {
    const value = parseInt(normalized.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function isLightColor(hex: string): boolean {
  return luminance(hex) > 0.55;
}

/** Mix a hex colour towards white (amount > 0) or black (amount < 0). Amount is clamped to [-1, 1]. */
export function shade(hex: string, amount: number): string {
  const normalized = normalizeHex(hex) ?? "#000000";
  const clamped = Math.max(-1, Math.min(1, amount));
  const target = clamped >= 0 ? 255 : 0;
  const factor = Math.abs(clamped);
  const mix = (offset: number) => {
    const value = parseInt(normalized.slice(offset, offset + 2), 16);
    return Math.round(value + (target - value) * factor)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${mix(1)}${mix(3)}${mix(5)}`.toUpperCase();
}

export function hexToRgba(hex: string, alpha: number): string {
  const normalized = normalizeHex(hex) ?? "#000000";
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** 16-bit FNV-1a checksum rendered as 4 uppercase hex characters. */
export function designChecksum(colorBlocks: string[]): string {
  const payload = colorBlocks.join("").toUpperCase();
  let hash = 0x811c9dc5;
  for (let index = 0; index < payload.length; index++) {
    hash ^= payload.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash & 0xffff).toString(16).padStart(4, "0").toUpperCase();
}

/** Builds the deterministic design code for a list of parts and their chosen hex colours. */
export function generateDesignCode(partIds: readonly string[], colors: Record<string, string>): string {
  const blocks = partIds.map((partId) => {
    const normalized = normalizeHex(colors[partId] ?? "") ?? "#111111";
    return normalized.slice(1);
  });
  return `${DESIGN_PREFIX}-${designChecksum(blocks)}-${blocks.join("-")}`;
}

export type ParseDesignResult =
  | { ok: true; code: string; colorBlocks: string[]; colors: string[] }
  | { ok: false; error: string };

/** Parses and validates a STR- design code. Case-insensitive; tolerates surrounding whitespace. */
export function parseDesignCode(input: string): ParseDesignResult {
  const cleaned = input.trim().toUpperCase().replace(/\s+/g, "");
  if (!cleaned) {
    return { ok: false, error: "Paste a design code to load a shared look." };
  }
  const parts = cleaned.split("-");
  if (parts[0] !== DESIGN_PREFIX) {
    return { ok: false, error: "Design codes start with STR- (for example STR-8F2A-2F3237-…)." };
  }
  if (parts.length < 4 || parts.length > 8) {
    return {
      ok: false,
      error: "That code is incomplete. Copy the full code shown in the customizer and try again.",
    };
  }
  const [, checksum, ...blocks] = parts;
  if (!/^[0-9A-F]{4}$/.test(checksum)) {
    return { ok: false, error: "The checksum in that code isn't valid. Double-check the first block after STR-." };
  }
  if (blocks.some((block) => !HEX_COLOR_RE.test(block))) {
    return { ok: false, error: "Each colour block in a design code must be 6 hex characters." };
  }
  const expected = designChecksum(blocks);
  if (expected !== checksum) {
    return { ok: false, error: "That code didn't pass its checksum — check for typos and try again." };
  }
  const code = `${DESIGN_PREFIX}-${checksum}-${blocks.join("-")}`;
  return { ok: true, code, colorBlocks: blocks, colors: blocks.map((block) => `#${block}`) };
}

export type ResolveDesignResult =
  | { ok: true; code: string; colors: Record<string, string> }
  | { ok: false; error: string };

/** Parses a code and maps its colour blocks onto a product's customizable parts. */
export function resolveDesignForParts(
  input: string,
  partIds: readonly string[],
): ResolveDesignResult {
  const parsed = parseDesignCode(input);
  if (!parsed.ok) return parsed;
  if (parsed.colors.length !== partIds.length) {
    return {
      ok: false,
      error: `That code colors ${parsed.colors.length} parts, but this product's studio has ${partIds.length} parts.`,
    };
  }
  const colors: Record<string, string> = {};
  partIds.forEach((partId, index) => {
    colors[partId] = parsed.colors[index];
  });
  return { ok: true, code: parsed.code, colors };
}

/** Extracts the colour blocks from a code without needing part ids (used for colour-only previews). */
export function colorsFromCode(code: string): string[] {
  const parsed = parseDesignCode(code);
  return parsed.ok ? parsed.colors : [];
}

export interface WeightedColor {
  id: string;
  label: string;
  hex: string;
  weight: number;
}

/** Builds the proportional colour list used by the DesignBadge circle indicator. */
export function weightedPartColors(
  parts: readonly { id: string; label: string; weight: number }[],
  colors: Record<string, string>,
): WeightedColor[] {
  return parts.map((part) => ({
    id: part.id,
    label: part.label,
    hex: normalizeHex(colors[part.id] ?? "") ?? "#111111",
    weight: part.weight,
  }));
}

/** Shareable design URL for a product page. */
export function designSharePath(slug: string, code: string): string {
  return `/product/${slug}?design=${encodeURIComponent(code)}&view=3d`;
}
