import { cn } from "@/lib/format";
import { colorNameForHex, normalizeHex } from "@/lib/design";

export interface DesignBadgeColor {
  hex: string;
  /** Relative share of the circle (any positive number; defaults to 1). */
  weight?: number;
  label?: string;
}

interface DesignBadgeProps {
  colors: DesignBadgeColor[];
  /** Pixel size of the square SVG. */
  size?: number;
  /** Hole radius as a fraction of the outer radius (0 = pie, 0.5 = donut). */
  hole?: number;
  className?: string;
  /** Optional ring colour drawn around the outside. */
  ringColor?: string;
  title?: string;
}

interface Slice {
  hex: string;
  a0: number;
  a1: number;
}

function buildSlices(colors: DesignBadgeColor[]): Slice[] {
  const clean = colors
    .map((color) => ({
      hex: normalizeHex(color.hex) ?? "#111111",
      weight: Math.max(0, color.weight ?? 1),
    }))
    .filter((color) => color.weight > 0);

  if (clean.length === 0) return [];
  const total = clean.reduce((sum, color) => sum + color.weight, 0);
  let angle = -Math.PI / 2;
  return clean.map((color) => {
    const sweep = (color.weight / total) * Math.PI * 2;
    const slice = { hex: color.hex, a0: angle, a1: angle + sweep };
    angle += sweep;
    return slice;
  });
}

function point(cx: number, cy: number, radius: number, angle: number): [number, number] {
  return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
}

function wedgePath(cx: number, cy: number, outer: number, inner: number, a0: number, a1: number): string {
  const sweep = a1 - a0;
  const full = sweep >= Math.PI * 2 - 1e-4;
  if (full) {
    // Two arcs for the outer circle, two reversed arcs for the inner circle.
    return [
      `M ${cx} ${cy - outer}`,
      `A ${outer} ${outer} 0 1 1 ${cx} ${cy + outer}`,
      `A ${outer} ${outer} 0 1 1 ${cx} ${cy - outer} Z`,
      `M ${cx} ${cy - inner}`,
      `A ${inner} ${inner} 0 1 0 ${cx} ${cy + inner}`,
      `A ${inner} ${inner} 0 1 0 ${cx} ${cy - inner} Z`,
    ].join(" ");
  }
  const large = sweep > Math.PI ? 1 : 0;
  const [ox0, oy0] = point(cx, cy, outer, a0);
  const [ox1, oy1] = point(cx, cy, outer, a1);
  const [ix1, iy1] = point(cx, cy, inner, a1);
  const [ix0, iy0] = point(cx, cy, inner, a0);
  return [
    `M ${ox0.toFixed(3)} ${oy0.toFixed(3)}`,
    `A ${outer} ${outer} 0 ${large} 1 ${ox1.toFixed(3)} ${oy1.toFixed(3)}`,
    `L ${ix1.toFixed(3)} ${iy1.toFixed(3)}`,
    `A ${inner} ${inner} 0 ${large} 0 ${ix0.toFixed(3)} ${iy0.toFixed(3)}`,
    "Z",
  ].join(" ");
}

/**
 * Proportional multi-colour circle indicator. Each customizable part owns an arc sized by its weight,
 * so the badge is a tiny fingerprint of the whole design.
 */
export function DesignBadge({
  colors,
  size = 28,
  hole = 0.42,
  className,
  ringColor,
  title,
}: DesignBadgeProps) {
  const slices = buildSlices(colors);
  const view = 40;
  const cx = view / 2;
  const cy = view / 2;
  const outer = 19.25;
  const inner = Math.max(0.01, outer * Math.min(0.95, Math.max(0, hole)));

  const label =
    title ??
    `Design colors: ${colors
      .map((color, index) => {
        const hex = normalizeHex(color.hex) ?? "#111111";
        return `${color.label ?? `Part ${index + 1}`} ${colorNameForHex(hex)}`;
      })
      .join(", ")}`;

  return (
    <svg
      viewBox={`0 0 ${view} ${view}`}
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <circle cx={cx} cy={cy} r={outer + 0.9} fill={ringColor ?? "#ffffff"} />
      {slices.length === 0 ? (
        <circle cx={cx} cy={cy} r={outer} fill="#E7E4DE" />
      ) : (
        slices.map((slice, index) => (
          <path
            key={`${slice.hex}-${index}`}
            d={wedgePath(cx, cy, outer, inner, slice.a0, slice.a1)}
            fill={slice.hex}
            fillRule="evenodd"
            stroke={ringColor ?? "#ffffff"}
            strokeWidth={slice.a1 - slice.a0 >= Math.PI * 2 - 1e-4 ? 0 : 0.3}
            strokeLinejoin="round"
          />
        ))
      )}
    </svg>
  );
}
