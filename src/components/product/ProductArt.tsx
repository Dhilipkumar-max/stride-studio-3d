import type { Product } from "@/data/products";
import { shade } from "@/lib/design";
import { cn } from "@/lib/format";

interface ProductArtProps {
  product: Product;
  colorIndex?: number;
  className?: string;
}

/**
 * Lightweight inline SVG sneaker used only as an onError fallback when a synced product
 * photo cannot be loaded. Real product photography comes from `public/products/<slug>/photos`.
 */
export function ProductArt({ product, colorIndex = 0, className }: ProductArtProps) {
  const colorway = product.colors[colorIndex] ?? product.colors[0];
  const parts = colorway?.parts ?? {};
  const fallback = colorway?.hex ?? product.accentHex;
  const upper = parts.upper ?? parts.whole ?? fallback;
  const sole = parts.sole ?? parts.whole ?? "#F4F1EA";
  const laces = parts.laces ?? parts.whole ?? "#F4F1EA";
  const accent = parts.accent ?? parts.whole ?? product.accentHex;

  return (
    <div className={cn("absolute inset-0 overflow-hidden", className)} style={{ backgroundColor: product.tint }}>
      <svg
        viewBox="0 0 800 800"
        className="h-full w-full"
        role="img"
        aria-label={`${product.name}${colorway ? ` — ${colorway.name}` : ""} illustration`}
        preserveAspectRatio="xMidYMid slice"
      >
        <rect width="800" height="800" fill={product.tint} />
        <circle cx="650" cy="130" r="230" fill="#ffffff" opacity="0.4" />
        <circle cx="110" cy="700" r="200" fill="#ffffff" opacity="0.3" />
        <g transform="translate(400 410) rotate(-5) scale(0.94) translate(-400 -410)">
          <ellipse cx="404" cy="612" rx="272" ry="24" fill="#111111" opacity="0.14" />
          <path
            d="M112 556 C108 584 136 602 178 604 L648 604 C692 604 712 582 704 552 C700 540 688 534 672 534 L145 520 C126 520 114 535 112 556 Z"
            fill={shade(sole, -0.38)}
          />
          <path
            d="M114 510 C104 548 130 580 182 584 L656 582 C694 580 712 556 702 524 C694 500 664 494 630 490 L160 466 C132 466 120 484 114 510 Z"
            fill={sole}
          />
          <path
            d="M148 480 C140 430 146 366 178 328 C210 292 264 286 306 306 C330 318 346 340 366 352 C410 378 470 398 534 426 C584 448 634 466 664 486 C672 492 668 500 652 502 C590 508 512 502 438 498 C360 494 256 490 190 488 C166 487 150 486 148 480 Z"
            fill={upper}
          />
          <path
            d="M148 480 C140 430 146 366 178 328 C194 311 216 301 238 298 C258 330 266 410 250 487 C216 488 176 486 148 480 Z"
            fill={shade(upper, -0.18)}
          />
          <path
            d="M556 436 C598 450 640 468 664 486 C672 492 668 500 652 502 C610 506 566 504 522 500 C530 478 544 456 556 436 Z"
            fill={shade(sole, -0.05)}
          />
          <ellipse cx="286" cy="302" rx="48" ry="17" transform="rotate(-16 286 302)" fill={shade(upper, -0.45)} />
          <path
            d="M208 478 C288 432 420 410 566 460 C580 465 582 479 566 486 C432 450 312 466 232 496 C214 502 198 488 208 478 Z"
            fill={accent}
          />
          <g stroke={laces} strokeWidth="14" strokeLinecap="round">
            <line x1="348" y1="376" x2="374" y2="349" />
            <line x1="377" y1="389" x2="403" y2="362" />
            <line x1="406" y1="402" x2="432" y2="375" />
            <line x1="435" y1="415" x2="461" y2="388" />
          </g>
        </g>
        <text
          x="56"
          y="752"
          fontFamily="Helvetica, Arial, sans-serif"
          fontSize="18"
          fontWeight="800"
          letterSpacing="4"
          fill="#111111"
          opacity="0.45"
        >
          STRIDE STUDIO
        </text>
      </svg>
    </div>
  );
}
