/**
 * Generates the editorial SVG product art served from /public/products.
 *
 *   node scripts/generate-product-art.mjs
 *
 * Each product gets four studio shots per colourway:
 *   {slug}-c{colorIndex}-{profile|angle|top|detail}.svg
 *
 * The catalogue (src/data/products.ts) is the single source of truth, imported
 * directly thanks to Node's native TypeScript type stripping.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { products } from "../src/data/products.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "public", "products");
const PREVIEW_DIR = process.env.ART_PREVIEW_DIR || "";

/* ------------------------------- helpers ---------------------------------- */

const esc = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function norm(hex) {
  let value = String(hex).trim().replace(/^#/, "").toUpperCase();
  if (value.length === 3) value = value.split("").map((c) => c + c).join("");
  return value.padEnd(6, "0").slice(0, 6);
}

function shade(hex, amount) {
  const value = norm(hex);
  const clamped = Math.max(-1, Math.min(1, amount));
  const target = clamped >= 0 ? 255 : 0;
  const factor = Math.abs(clamped);
  const mix = (offset) => {
    const channel = parseInt(value.slice(offset, offset + 2), 16);
    return Math.round(channel + (target - channel) * factor).toString(16).padStart(2, "0");
  };
  return `#${mix(0)}${mix(2)}${mix(4)}`.toUpperCase();
}

function frame({ tint, content }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800" role="img">
  <defs>
    <radialGradient id="bg" cx="44%" cy="34%" r="86%">
      <stop offset="0" stop-color="${shade(tint, 0.62)}"/>
      <stop offset="0.62" stop-color="${shade(tint, 0.22)}"/>
      <stop offset="1" stop-color="${tint}"/>
    </radialGradient>
    <filter id="b18" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
    <filter id="b8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
    <filter id="b4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
    <linearGradient id="vol" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.26"/>
      <stop offset="0.48" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.22"/>
    </linearGradient>
    <linearGradient id="volSoft" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.2"/>
      <stop offset="0.55" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.14"/>
    </linearGradient>
  </defs>
  <rect width="800" height="800" fill="url(#bg)"/>
  <circle cx="668" cy="112" r="250" fill="#ffffff" opacity="0.42"/>
  <circle cx="96" cy="726" r="230" fill="#ffffff" opacity="0.3"/>
  <circle cx="698" cy="642" r="118" fill="${shade(tint, -0.14)}" opacity="0.32"/>
  ${content}
</svg>
`;
}

function speedLines(color) {
  return `<g stroke="${color}" stroke-width="17" stroke-linecap="round" opacity="0.8">
    <line x1="110" y1="322" x2="216" y2="292"/>
    <line x1="76" y1="384" x2="162" y2="360"/>
    <line x1="118" y1="446" x2="178" y2="429"/>
  </g>`;
}

function zoomFrame(inner, scale, fx, fy) {
  // Circular close-up crop centred on (fx, fy) of the source drawing.
  const tx = 400 - fx * scale;
  const ty = 400 - fy * scale;
  return `
  <defs>
    <clipPath id="zoomClip"><circle cx="400" cy="400" r="282"/></clipPath>
  </defs>
  <circle cx="400" cy="400" r="296" fill="#ffffff" opacity="0.38"/>
  <g clip-path="url(#zoomClip)">
    <rect x="0" y="0" width="800" height="800" fill="${shade("#ffffff", 0)}" opacity="0"/>
    <g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${scale})">${inner}</g>
  </g>
  <circle cx="400" cy="400" r="282" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="3"/>
  <circle cx="400" cy="400" r="296" fill="none" stroke="#111111" stroke-opacity="0.12" stroke-width="2" stroke-dasharray="2 12" stroke-linecap="round"/>
  `;
}

/* --------------------------------- SHOE ----------------------------------- */

function shoeDrawing(parts, { shadow = true } = {}) {
  const base = parts.upper;
  const soleC = parts.sole;
  const laceC = parts.laces;
  const accC = parts.accent;

  const upperPath =
    "M148 480 C140 430 146 366 178 328 C210 292 264 286 306 306 C330 318 346 340 366 352 C410 378 470 398 534 426 C584 448 634 466 664 486 C672 492 668 500 652 502 C590 508 512 502 438 498 C360 494 256 490 190 488 C166 487 150 486 148 480 Z";

  const laces = [0, 1, 2, 3]
    .map((i) => {
      const x1 = 348 + i * 29;
      const y1 = 376 + i * 13;
      const x2 = x1 + 26;
      const y2 = y1 - 27;
      return `<line x1="${x1}" y1="${y1 + 3}" x2="${x2}" y2="${y2 + 3}" stroke="${shade(laceC, -0.35)}" stroke-width="14" stroke-linecap="round" opacity="0.45"/>
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${laceC}" stroke-width="13" stroke-linecap="round"/>
      <line x1="${x1 + 2}" y1="${y1 - 2}" x2="${x2 - 2}" y2="${y2 + 2}" stroke="${shade(laceC, 0.35)}" stroke-width="3" stroke-linecap="round" opacity="0.6"/>`;
    })
    .join("");

  return `
  ${
    shadow
      ? `<ellipse cx="404" cy="620" rx="292" ry="30" fill="#111111" opacity="0.2" filter="url(#b18)"/>
  <ellipse cx="412" cy="614" rx="238" ry="11" fill="#111111" opacity="0.26" filter="url(#b8)"/>`
      : ""
  }
  <!-- outsole -->
  <path d="M112 556 C108 584 136 602 178 604 L648 604 C692 604 712 582 704 552 C700 540 688 534 672 534 L145 520 C126 520 114 535 112 556 Z" fill="${shade(soleC, -0.4)}"/>
  <g stroke="${shade(soleC, -0.62)}" stroke-width="5" stroke-linecap="round" opacity="0.5">
    <line x1="190" y1="588" x2="196" y2="602"/><line x1="240" y1="588" x2="246" y2="602"/><line x1="290" y1="588" x2="296" y2="602"/><line x1="340" y1="588" x2="346" y2="602"/><line x1="390" y1="588" x2="396" y2="602"/><line x1="440" y1="588" x2="446" y2="602"/><line x1="490" y1="588" x2="496" y2="602"/><line x1="540" y1="588" x2="546" y2="602"/><line x1="590" y1="588" x2="596" y2="602"/><line x1="640" y1="588" x2="646" y2="602"/>
  </g>
  <!-- midsole -->
  <path d="M114 510 C104 548 130 580 182 584 L656 582 C694 580 712 556 702 524 C694 500 664 494 630 490 L160 466 C132 466 120 484 114 510 Z" fill="${soleC}"/>
  <path d="M114 510 C104 548 130 580 182 584 L656 582 C694 580 712 556 702 524 C694 500 664 494 630 490 L160 466 C132 466 120 484 114 510 Z" fill="url(#vol)"/>
  <path d="M134 512 C190 500 300 520 420 530 C520 538 620 534 684 532" stroke="#ffffff" stroke-opacity="0.5" stroke-width="8" stroke-linecap="round"/>
  <rect x="150" y="524" width="88" height="32" rx="16" fill="${shade(soleC, -0.24)}" opacity="0.9"/>
  <line x1="168" y1="540" x2="222" y2="540" stroke="${shade(soleC, 0.34)}" stroke-width="5" stroke-linecap="round" opacity="0.75"/>
  <!-- upper -->
  <path d="${upperPath}" fill="${base}"/>
  <path d="${upperPath}" fill="url(#vol)"/>
  <!-- tongue -->
  <path d="M322 318 C344 296 376 298 392 322 C398 340 392 364 376 378 C354 362 334 342 322 318 Z" fill="${shade(base, -0.12)}"/>
  <path d="M322 318 C344 296 376 298 392 322 C398 340 392 364 376 378 C354 362 334 342 322 318 Z" fill="url(#volSoft)"/>
  <!-- eyestay -->
  <path d="M342 348 C384 360 426 378 462 398 L448 424 C412 404 372 388 332 376 Z" fill="${shade(base, -0.24)}"/>
  <g fill="${accC}">
    <circle cx="352" cy="380" r="5.5"/><circle cx="381" cy="393" r="5.5"/><circle cx="410" cy="406" r="5.5"/><circle cx="439" cy="419" r="5.5"/>
  </g>
  ${laces}
  <!-- collar & lining -->
  <ellipse cx="286" cy="302" rx="48" ry="17" transform="rotate(-16 286 302)" fill="${shade(base, -0.5)}"/>
  <path d="M228 306 C260 282 304 286 330 316 C304 306 268 306 244 320 Z" fill="${shade(base, -0.26)}"/>
  <!-- heel counter -->
  <path d="M148 480 C140 430 146 366 178 328 C194 311 216 301 238 298 C258 330 266 410 250 487 C216 488 176 486 148 480 Z" fill="${shade(base, -0.18)}"/>
  <path d="M148 480 C140 430 146 366 178 328 C194 311 216 301 238 298 C258 330 266 410 250 487 C216 488 176 486 148 480 Z" fill="url(#volSoft)"/>
  <!-- toe cap -->
  <path d="M556 436 C598 450 640 468 664 486 C672 492 668 500 652 502 C610 506 566 504 522 500 C530 478 544 456 556 436 Z" fill="${shade(soleC, -0.05)}"/>
  <path d="M556 436 C598 450 640 468 664 486 C672 492 668 500 652 502 C610 506 566 504 522 500 C530 478 544 456 556 436 Z" fill="url(#volSoft)"/>
  <g stroke="${shade(base, -0.28)}" stroke-width="3" stroke-linecap="round" opacity="0.42">
    <path d="M300 332 C318 388 328 438 326 488"/>
    <path d="M414 380 C436 418 446 458 444 496"/>
    <path d="M500 420 C514 448 516 472 508 500"/>
  </g>
  <!-- accent flash -->
  <path d="M208 478 C288 432 420 410 566 460 C580 465 582 479 566 486 C432 450 312 466 232 496 C214 502 198 488 208 478 Z" fill="${accC}"/>
  <path d="M208 478 C288 432 420 410 566 460 C580 465 582 479 566 486 C432 450 312 466 232 496 C214 502 198 488 208 478 Z" fill="url(#volSoft)"/>
  <!-- heel tab -->
  <rect x="136" y="316" width="28" height="66" rx="13" transform="rotate(-14 150 349)" fill="${accC}"/>
  <rect x="143" y="327" width="14" height="44" rx="7" transform="rotate(-14 150 349)" fill="${shade(accC, -0.25)}" opacity="0.55"/>
  <!-- gloss -->
  <path d="M180 348 C204 318 250 306 286 312 C252 318 216 336 196 366 Z" fill="#ffffff" opacity="0.2"/>
  `;
}

function shoeTopDrawing(parts) {
  const base = parts.upper;
  const soleC = parts.sole;
  const laceC = parts.laces;
  const accC = parts.accent;

  const outer =
    "M400 86 C474 86 524 150 534 252 C548 384 544 524 522 626 C508 682 460 708 400 708 C340 708 292 682 278 626 C256 524 252 384 266 252 C276 150 326 86 400 86 Z";
  const inner =
    "M400 140 C452 140 488 186 496 262 C506 372 502 494 486 578 C476 618 444 636 400 636 C356 636 324 618 314 578 C298 494 294 372 304 262 C312 186 348 140 400 140 Z";

  const laceBars = [0, 1, 2, 3, 4]
    .map((i) => {
      const y = 336 + i * 34;
      return `<path d="M368 ${y} C384 ${y - 8} 416 ${y - 8} 432 ${y}" stroke="${shade(laceC, -0.3)}" stroke-width="17" stroke-linecap="round" opacity="0.35" fill="none" transform="translate(0 4)"/>
      <path d="M368 ${y} C384 ${y - 8} 416 ${y - 8} 432 ${y}" stroke="${laceC}" stroke-width="15" stroke-linecap="round" fill="none"/>`;
    })
    .join("");

  return `
  <ellipse cx="404" cy="712" rx="176" ry="26" fill="#111111" opacity="0.22" filter="url(#b18)"/>
  <path d="${outer}" fill="${shade(soleC, -0.38)}" transform="translate(0 12)"/>
  <path d="${outer}" fill="${soleC}"/>
  <path d="${outer}" fill="url(#vol)"/>
  <path d="${inner}" fill="${shade(base, -0.12)}"/>
  <defs><clipPath id="topUpper"><path d="${inner}"/></clipPath></defs>
  <g clip-path="url(#topUpper)">
    <rect x="286" y="230" width="228" height="28" fill="${shade(base, -0.26)}"/>
    <!-- toe cap -->
    <path d="M286 288 C312 206 362 164 400 164 C438 164 488 206 514 288 C468 262 332 262 286 288 Z" fill="${shade(soleC, -0.05)}"/>
    <!-- quarter panels shading -->
    <path d="M300 300 C270 400 286 520 320 620 L240 620 L240 300 Z" fill="${shade(base, -0.16)}" opacity="0.7"/>
    <path d="M500 300 C530 400 514 520 480 620 L560 620 L560 300 Z" fill="${shade(base, -0.16)}" opacity="0.7"/>
    <!-- accent flashes -->
    <path d="M316 560 C338 470 356 392 376 330" stroke="${accC}" stroke-width="22" stroke-linecap="round" fill="none"/>
    <path d="M484 560 C462 470 444 392 424 330" stroke="${accC}" stroke-width="22" stroke-linecap="round" fill="none"/>
    <!-- tongue -->
    <rect x="360" y="286" width="80" height="214" rx="30" fill="${shade(base, -0.16)}"/>
    <rect x="338" y="300" width="26" height="192" rx="13" fill="${shade(base, -0.3)}"/>
    <rect x="436" y="300" width="26" height="192" rx="13" fill="${shade(base, -0.3)}"/>
    ${laceBars}
    <g fill="${accC}">
      <circle cx="351" cy="348" r="5"/><circle cx="351" cy="382" r="5"/><circle cx="351" cy="416" r="5"/><circle cx="351" cy="450" r="5"/>
      <circle cx="449" cy="348" r="5"/><circle cx="449" cy="382" r="5"/><circle cx="449" cy="416" r="5"/><circle cx="449" cy="450" r="5"/>
    </g>
    <!-- collar -->
    <ellipse cx="400" cy="574" rx="112" ry="80" fill="${shade(base, -0.3)}"/>
    <ellipse cx="400" cy="580" rx="78" ry="52" fill="${shade(base, -0.56)}"/>
    <ellipse cx="400" cy="580" rx="78" ry="52" fill="none" stroke="${shade(base, 0.22)}" stroke-width="4" opacity="0.5"/>
    ${""}
  </g>
  <path d="${inner}" fill="none" stroke="${shade(base, 0.16)}" stroke-width="3" opacity="0.45"/>
  <rect x="378" y="684" width="44" height="22" rx="9" fill="${accC}"/>
  `;
}

function shoeArt(product, view, colors) {
  if (view === "top") return { bg: "shoe", content: shoeTopDrawing(colors) };
  if (view === "detail") {
    return {
      bg: "shoe",
      content: zoomFrame(shoeDrawing(colors, { shadow: false }), 2.05, 410, 400),
    };
  }
  if (view === "angle") {
    const inner = `<g transform="translate(400 418) rotate(-7) scale(1.02) translate(-400 -418)">${shoeDrawing(colors)}</g>`;
    return {
      bg: "shoe",
      content: `${speedLines(colors.accent)}${inner}`,
    };
  }
  return { bg: "shoe", content: shoeDrawing(colors) };
}

/* -------------------------------- HOODIE ---------------------------------- */

function hoodieDrawing(product, parts, { shadow = true, jacket = false } = {}) {
  const body = parts.body;
  const hood = parts.hood;
  const sleeves = parts.sleeves;
  const cord = parts.drawstring;
  const accent = product.accentHex;
  const isJacket = jacket || product.collection === "Jackets";

  const bodyPath =
    "M286 286 C286 260 304 246 336 242 L464 242 C496 246 514 260 514 286 L524 600 C526 628 510 644 480 646 L320 646 C290 644 274 628 276 600 Z";

  const sleeve = (mirror) => `
  <g ${mirror ? 'transform="translate(800 0) scale(-1 1)"' : ""}>
    <line x1="296" y1="318" x2="186" y2="566" stroke="${shade(sleeves, -0.32)}" stroke-width="108" stroke-linecap="round" opacity="0.25" transform="translate(0 9)"/>
    <line x1="296" y1="312" x2="186" y2="558" stroke="${sleeves}" stroke-width="104" stroke-linecap="round"/>
    <line x1="286" y1="322" x2="184" y2="548" stroke="#ffffff" stroke-opacity="0.16" stroke-width="26" stroke-linecap="round"/>
    <rect x="122" y="548" width="116" height="42" rx="15" transform="rotate(21.5 180 569)" fill="${shade(sleeves, -0.18)}"/>
    <g transform="rotate(21.5 180 569)" stroke="${shade(sleeves, -0.36)}" stroke-width="3" opacity="0.5">
      <line x1="140" y1="556" x2="140" y2="590"/><line x1="158" y1="556" x2="158" y2="590"/><line x1="176" y1="556" x2="176" y2="590"/><line x1="194" y1="556" x2="194" y2="590"/><line x1="212" y1="556" x2="212" y2="590"/>
    </g>
  </g>`;

  const ribs = Array.from({ length: 15 }, (_, i) => 294 + i * 15)
    .map(
      (x) =>
        `<line x1="${x}" y1="612" x2="${x + 1}" y2="646" stroke="${shade(body, -0.32)}" stroke-width="3" opacity="0.38"/>`,
    )
    .join("");

  const zipper = isJacket
    ? `
    <line x1="400" y1="306" x2="400" y2="644" stroke="${shade(body, -0.45)}" stroke-width="7" stroke-linecap="round"/>
    <line x1="400" y1="306" x2="400" y2="644" stroke="${shade(body, 0.35)}" stroke-width="2" stroke-dasharray="3 6" opacity="0.7"/>
    <rect x="388" y="312" width="24" height="30" rx="8" fill="${shade(body, -0.3)}"/>
    <path d="M394 336 L394 398" stroke="${cord}" stroke-width="8" stroke-linecap="round"/>
    <circle cx="394" cy="406" r="9" fill="${cord}"/>`
    : "";

  const chevron = isJacket
    ? `<path d="M300 404 L400 456 L500 404" stroke="${accent}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.95"/>
       <path d="M318 384 L400 428 L482 384" stroke="${accent}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.7"/>`
    : `<g transform="translate(452 352)" stroke="${accent}" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M-18 8 L0 -6 L18 8" stroke-width="6"/>
        <path d="M-10 20 L0 13 L10 20" stroke-width="5"/>
      </g>`;

  const pocket = isJacket
    ? `<path d="M312 500 C344 490 456 490 488 500 L494 590 C462 600 338 600 306 590 Z" fill="${shade(body, -0.1)}"/>
       <path d="M318 512 L314 588" stroke="${shade(body, -0.34)}" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
       <path d="M482 512 L486 588" stroke="${shade(body, -0.34)}" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
       <path d="M312 500 C344 490 456 490 488 500" stroke="${shade(body, -0.26)}" stroke-width="3" fill="none" opacity="0.6"/>`
    : `<path d="M310 484 C342 464 458 464 490 484 L502 594 C470 604 330 604 298 594 Z" fill="${shade(body, -0.1)}"/>
       <path d="M310 484 C342 464 458 464 490 484 L502 594 C470 604 330 604 298 594 Z" fill="url(#volSoft)"/>
       <path d="M330 490 C322 524 318 560 318 596" stroke="${shade(body, -0.34)}" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
       <path d="M470 490 C478 524 482 560 482 596" stroke="${shade(body, -0.34)}" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
       <rect x="288" y="588" width="42" height="16" rx="6" fill="${accent}" transform="rotate(-4 309 596)"/>`;

  return `
  ${
    shadow
      ? `<ellipse cx="400" cy="676" rx="228" ry="24" fill="#111111" opacity="0.2" filter="url(#b18)"/>
  <ellipse cx="400" cy="670" rx="176" ry="10" fill="#111111" opacity="0.24" filter="url(#b8)"/>`
      : ""
  }
  ${sleeve(false)}
  ${sleeve(true)}
  <!-- torso -->
  <path d="${bodyPath}" fill="${body}"/>
  <path d="${bodyPath}" fill="url(#vol)"/>
  <!-- soft side shading -->
  <path d="M300 300 C294 420 292 520 300 610 C290 540 288 420 296 300 Z" fill="#000000" opacity="0.1"/>
  <path d="M500 300 C506 420 508 520 500 610 C510 540 512 420 504 300 Z" fill="#000000" opacity="0.12"/>
  <!-- hem rib -->
  <path d="M278 600 C326 612 474 612 522 600 L518 644 C478 654 322 654 282 644 Z" fill="${shade(body, -0.16)}"/>
  ${ribs}
  <path d="M278 600 C326 612 474 612 522 600" stroke="${shade(body, -0.3)}" stroke-width="4" fill="none" opacity="0.7"/>
  <!-- shoulder seams -->
  <path d="M330 250 C342 268 346 286 346 300" stroke="${shade(body, -0.28)}" stroke-width="4" fill="none" opacity="0.5" stroke-linecap="round"/>
  <path d="M470 250 C458 268 454 286 454 300" stroke="${shade(body, -0.28)}" stroke-width="4" fill="none" opacity="0.5" stroke-linecap="round"/>
  ${pocket}
  ${chevron}
  ${zipper}
  <!-- hood bag (behind neckline) -->
  <path d="M310 262 C292 216 322 160 376 142 C388 138 412 138 424 142 C478 160 508 216 490 262 C468 300 332 300 310 262 Z" fill="${hood}"/>
  <path d="M310 262 C292 216 322 160 376 142 C388 138 412 138 424 142 C478 160 508 216 490 262 C468 300 332 300 310 262 Z" fill="url(#vol)"/>
  <path d="M356 196 C368 168 384 152 400 144" stroke="${shade(hood, -0.22)}" stroke-width="4" fill="none" opacity="0.5" stroke-linecap="round"/>
  <path d="M444 196 C432 168 416 152 400 144" stroke="${shade(hood, -0.22)}" stroke-width="4" fill="none" opacity="0.5" stroke-linecap="round"/>
  <!-- neckline -->
  <ellipse cx="400" cy="262" rx="82" ry="42" fill="${shade(hood, -0.44)}"/>
  <ellipse cx="400" cy="262" rx="82" ry="42" fill="none" stroke="${shade(hood, 0.22)}" stroke-width="5" opacity="0.45"/>
  <path d="M318 262 C330 292 362 306 400 306 C438 306 470 292 482 262 C470 286 440 296 400 296 C360 296 330 286 318 262 Z" fill="${shade(hood, -0.12)}"/>
  ${
    isJacket
      ? ""
      : `<!-- drawstrings -->
  <path d="M378 292 C374 334 370 378 366 426" stroke="${shade(cord, -0.4)}" stroke-width="11" stroke-linecap="round" fill="none" opacity="0.22" transform="translate(4 4)"/>
  <path d="M422 292 C426 334 430 378 434 426" stroke="${shade(cord, -0.4)}" stroke-width="11" stroke-linecap="round" fill="none" opacity="0.22" transform="translate(4 4)"/>
  <path d="M378 292 C374 334 370 378 366 426" stroke="${cord}" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M422 292 C426 334 430 378 434 426" stroke="${cord}" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M365 424 L364 444" stroke="${shade(cord, -0.35)}" stroke-width="13" stroke-linecap="round"/>
  <path d="M435 424 L436 444" stroke="${shade(cord, -0.35)}" stroke-width="13" stroke-linecap="round"/>`
  }
  <!-- chest highlight -->
  <path d="M310 300 C316 280 332 266 352 258 C336 272 326 288 322 312 Z" fill="#ffffff" opacity="0.14"/>
  `;
}

function hoodieBackDrawing(product, parts) {
  const body = parts.body;
  const hood = parts.hood;
  const sleeves = parts.sleeves;
  const accent = product.accentHex;
  const isJacket = product.collection === "Jackets";

  const bodyPath =
    "M286 286 C286 260 304 246 336 242 L464 242 C496 246 514 260 514 286 L524 600 C526 628 510 644 480 646 L320 646 C290 644 274 628 276 600 Z";

  const sleeve = (mirror) => `
  <g ${mirror ? 'transform="translate(800 0) scale(-1 1)"' : ""}>
    <line x1="296" y1="318" x2="186" y2="566" stroke="${shade(sleeves, -0.32)}" stroke-width="108" stroke-linecap="round" opacity="0.25" transform="translate(0 9)"/>
    <line x1="296" y1="312" x2="186" y2="558" stroke="${sleeves}" stroke-width="104" stroke-linecap="round"/>
    <rect x="122" y="548" width="116" height="42" rx="15" transform="rotate(21.5 180 569)" fill="${shade(sleeves, -0.18)}"/>
  </g>`;

  const ribs = Array.from({ length: 15 }, (_, i) => 294 + i * 15)
    .map(
      (x) =>
        `<line x1="${x}" y1="612" x2="${x + 1}" y2="646" stroke="${shade(body, -0.32)}" stroke-width="3" opacity="0.38"/>`,
    )
    .join("");

  return `
  <ellipse cx="400" cy="676" rx="228" ry="24" fill="#111111" opacity="0.2" filter="url(#b18)"/>
  <ellipse cx="400" cy="670" rx="176" ry="10" fill="#111111" opacity="0.24" filter="url(#b8)"/>
  ${sleeve(false)}
  ${sleeve(true)}
  <path d="${bodyPath}" fill="${body}"/>
  <path d="${bodyPath}" fill="url(#vol)"/>
  <!-- back yoke seam -->
  <path d="M304 330 C350 348 450 348 496 330" stroke="${shade(body, -0.3)}" stroke-width="4" fill="none" opacity="0.55"/>
  <!-- hem rib -->
  <path d="M278 600 C326 612 474 612 522 600 L518 644 C478 654 322 654 282 644 Z" fill="${shade(body, -0.16)}"/>
  ${ribs}
  <!-- hood resting on the back -->
  <path d="M316 268 C316 342 350 400 400 400 C450 400 484 342 484 268 C478 244 444 232 400 232 C356 232 322 244 316 268 Z" fill="${hood}"/>
  <path d="M316 268 C316 342 350 400 400 400 C450 400 484 342 484 268 C478 244 444 232 400 232 C356 232 322 244 316 268 Z" fill="url(#vol)"/>
  <path d="M400 240 L400 398" stroke="${shade(hood, -0.24)}" stroke-width="4" opacity="0.5"/>
  <path d="M340 268 C344 326 366 370 400 384 C434 370 456 326 460 268" stroke="${shade(hood, 0.2)}" stroke-width="4" fill="none" opacity="0.35"/>
  <path d="M306 270 C336 250 464 250 494 270 C480 254 446 244 400 244 C354 244 320 254 306 270 Z" fill="${shade(hood, -0.14)}"/>
  ${
    isJacket
      ? `<rect x="322" y="322" width="156" height="40" rx="12" fill="${shade(body, -0.2)}" opacity="0.8"/>
  <rect x="372" y="334" width="56" height="16" rx="7" fill="${product.accentHex}"/>`
      : `<g transform="translate(400 318)" stroke="${accent}" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M-18 8 L0 -6 L18 8" stroke-width="6"/>
        <path d="M-10 20 L0 13 L10 20" stroke-width="5"/>
      </g>`
  }
  `;
}

function hoodieArt(product, view, colors) {
  if (view === "top") return { bg: "hoodie", content: hoodieBackDrawing(product, colors) };
  if (view === "detail") {
    return {
      bg: "hoodie",
      content: zoomFrame(hoodieDrawing(product, colors, { shadow: false }), 1.95, 400, 320),
    };
  }
  if (view === "angle") {
    const inner = `<g transform="translate(400 420) rotate(-6) scale(1.02) translate(-400 -420)">${hoodieDrawing(product, colors)}</g>`;
    return { bg: "hoodie", content: `${speedLines(product.accentHex)}${inner}` };
  }
  return { bg: "hoodie", content: hoodieDrawing(product, colors) };
}

/* ---------------------------------- CAP ----------------------------------- */

function capCrownPath() {
  return "M170 508 C168 330 280 226 408 226 C536 226 628 322 634 500 C636 512 628 520 614 520 L190 520 C176 520 168 518 170 508 Z";
}

function capSideDrawing(product, parts, { shadow = true } = {}) {
  const crown = parts.crown;
  const visor = parts.visor;
  const strap = parts.strap;
  const accent = product.accentHex;

  return `
  ${
    shadow
      ? `<ellipse cx="404" cy="622" rx="250" ry="26" fill="#111111" opacity="0.2" filter="url(#b18)"/>
  <ellipse cx="420" cy="616" rx="200" ry="10" fill="#111111" opacity="0.24" filter="url(#b8)"/>`
      : ""
  }
  <!-- visor underside -->
  <path d="M566 540 C640 566 716 570 762 550 C756 572 734 590 698 598 C654 606 612 594 584 574 Z" fill="${shade(visor, -0.32)}"/>
  <!-- crown -->
  <path d="${capCrownPath()}" fill="${crown}"/>
  <path d="${capCrownPath()}" fill="url(#vol)"/>
  <!-- panel seams -->
  <g fill="none" stroke="${shade(crown, -0.24)}" stroke-width="4" opacity="0.55" stroke-linecap="round">
    <path d="M412 228 C422 320 430 420 432 518"/>
    <path d="M412 228 C342 290 284 392 260 516"/>
    <path d="M412 228 C500 290 566 394 592 516"/>
  </g>
  <!-- eyelets -->
  <g fill="${shade(crown, -0.36)}" opacity="0.85">
    <circle cx="566" cy="398" r="7"/><circle cx="528" cy="454" r="7"/><circle cx="582" cy="456" r="7"/>
    <circle cx="310" cy="420" r="6" opacity="0.6"/>
  </g>
  <!-- back strap + buckle -->
  <rect x="134" y="482" width="92" height="38" rx="13" fill="${strap}"/>
  <rect x="134" y="482" width="92" height="38" rx="13" fill="url(#volSoft)"/>
  <rect x="148" y="474" width="32" height="54" rx="9" fill="${shade(strap, -0.3)}"/>
  <g fill="${shade(strap, 0.2)}" opacity="0.8"><circle cx="196" cy="501" r="4"/><circle cx="210" cy="501" r="4"/></g>
  <!-- visor top -->
  <path d="M552 510 C602 486 676 476 730 496 C758 506 776 530 766 550 C722 568 644 568 592 550 C562 540 542 524 552 510 Z" fill="${visor}"/>
  <path d="M552 510 C602 486 676 476 730 496 C758 506 776 530 766 550 C722 568 644 568 592 550 C562 540 542 524 552 510 Z" fill="url(#volSoft)"/>
  <path d="M590 538 C642 552 702 552 748 538" stroke="#ffffff" stroke-opacity="0.28" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 12" fill="none"/>
  <path d="M590 504 C618 492 650 486 684 488" stroke="#ffffff" stroke-opacity="0.3" stroke-width="5" stroke-linecap="round" fill="none"/>
  <!-- top button -->
  <circle cx="410" cy="222" r="15" fill="${shade(crown, -0.28)}"/>
  <circle cx="406" cy="217" r="5" fill="#ffffff" opacity="0.25"/>
  <!-- front emblem -->
  <g transform="translate(548 376)" fill="none" stroke="${accent}" stroke-linecap="round" stroke-linejoin="round">
    <circle r="24" stroke-width="7"/>
    <path d="M-11 3 L0 -10 L11 3" stroke-width="7"/>
  </g>
  <!-- highlight -->
  <path d="M232 400 C244 320 300 262 366 246 C314 274 268 330 254 410 Z" fill="#ffffff" opacity="0.18"/>
  `;
}

function capFrontDrawing(product, parts) {
  const crown = parts.crown;
  const visor = parts.visor;
  const strap = parts.strap;
  const accent = product.accentHex;

  const dome =
    "M196 470 C196 304 290 218 400 218 C510 218 604 304 604 470 C604 486 592 496 576 496 L224 496 C208 496 196 486 196 470 Z";

  return `
  <ellipse cx="400" cy="630" rx="238" ry="26" fill="#111111" opacity="0.2" filter="url(#b18)"/>
  <ellipse cx="400" cy="624" rx="180" ry="10" fill="#111111" opacity="0.24" filter="url(#b8)"/>
  <!-- strap peeking at the back -->
  <rect x="372" y="222" width="56" height="26" rx="10" fill="${strap}"/>
  <!-- visor underside lip -->
  <path d="M238 584 C330 616 470 616 562 584 C560 602 532 620 482 632 C422 646 378 646 318 632 C268 620 242 602 238 584 Z" fill="${shade(visor, -0.32)}"/>
  <!-- crown -->
  <path d="${dome}" fill="${crown}"/>
  <path d="${dome}" fill="url(#vol)"/>
  <g fill="none" stroke="${shade(crown, -0.24)}" stroke-width="4" opacity="0.55" stroke-linecap="round">
    <path d="M400 222 L400 494"/>
    <path d="M400 222 C334 300 286 396 268 494"/>
    <path d="M400 222 C466 300 514 396 532 494"/>
  </g>
  <g fill="${shade(crown, -0.36)}" opacity="0.85">
    <circle cx="306" cy="380" r="6"/><circle cx="494" cy="380" r="6"/>
    <circle cx="286" cy="438" r="6"/><circle cx="514" cy="438" r="6"/>
  </g>
  <circle cx="400" cy="214" r="15" fill="${shade(crown, -0.28)}"/>
  <circle cx="396" cy="209" r="5" fill="#ffffff" opacity="0.25"/>
  <!-- emblem -->
  <g transform="translate(400 356)" fill="none" stroke="${accent}" stroke-linecap="round" stroke-linejoin="round">
    <circle r="30" stroke-width="8"/>
    <path d="M-13 4 L0 -12 L13 4" stroke-width="8"/>
  </g>
  <!-- visor -->
  <path d="M244 482 C298 462 502 462 556 482 C608 516 620 560 566 590 C474 622 326 622 234 590 C180 560 192 516 244 482 Z" fill="${visor}"/>
  <path d="M244 482 C298 462 502 462 556 482 C608 516 620 560 566 590 C474 622 326 622 234 590 C180 560 192 516 244 482 Z" fill="url(#volSoft)"/>
  <path d="M252 566 C340 594 460 594 548 566" stroke="#ffffff" stroke-opacity="0.26" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 12" fill="none"/>
  <path d="M262 500 C320 484 480 484 538 500" stroke="${shade(visor, -0.26)}" stroke-width="4" opacity="0.5" fill="none"/>
  <path d="M226 372 C238 296 294 246 356 232 C304 260 264 312 252 384 Z" fill="#ffffff" opacity="0.18"/>
  `;
}

function capBackDrawing(parts) {
  const crown = parts.crown;
  const strap = parts.strap;
  const dome =
    "M196 470 C196 304 290 218 400 218 C510 218 604 304 604 470 C604 486 592 496 576 496 L224 496 C208 496 196 486 196 470 Z";

  return `
  <ellipse cx="400" cy="600" rx="238" ry="26" fill="#111111" opacity="0.2" filter="url(#b18)"/>
  <ellipse cx="400" cy="594" rx="180" ry="10" fill="#111111" opacity="0.24" filter="url(#b8)"/>
  <path d="${dome}" fill="${crown}"/>
  <path d="${dome}" fill="url(#vol)"/>
  <g fill="none" stroke="${shade(crown, -0.24)}" stroke-width="4" opacity="0.55" stroke-linecap="round">
    <path d="M400 222 L400 400"/>
    <path d="M400 222 C328 286 274 372 252 470"/>
    <path d="M400 222 C472 286 526 372 548 470"/>
  </g>
  <circle cx="400" cy="214" r="15" fill="${shade(crown, -0.28)}"/>
  <path d="M226 372 C238 296 294 246 356 232 C304 260 264 312 252 384 Z" fill="#ffffff" opacity="0.18"/>
  <!-- back opening -->
  <path d="M286 496 C286 384 514 384 514 496 Z" fill="${shade(crown, -0.56)}"/>
  <path d="M286 496 C286 384 514 384 514 496" fill="none" stroke="${shade(crown, -0.2)}" stroke-width="6" opacity="0.7"/>
  <path d="M300 496 C300 402 500 402 500 496" fill="none" stroke="${shade(crown, 0.24)}" stroke-width="4" opacity="0.28"/>
  <!-- snapback strap -->
  <rect x="272" y="430" width="256" height="44" rx="15" fill="${strap}"/>
  <rect x="272" y="430" width="256" height="44" rx="15" fill="url(#volSoft)"/>
  <rect x="352" y="418" width="96" height="68" rx="14" fill="${shade(strap, -0.28)}"/>
  <rect x="374" y="440" width="52" height="24" rx="8" fill="${shade(strap, 0.18)}"/>
  <g fill="${shade(strap, -0.45)}" opacity="0.7">
    <circle cx="306" cy="452" r="5"/><circle cx="328" cy="452" r="5"/><circle cx="472" cy="452" r="5"/><circle cx="494" cy="452" r="5"/>
  </g>
  <path d="M300 496 L500 496" stroke="${shade(crown, -0.4)}" stroke-width="6" stroke-linecap="round" opacity="0.5"/>
  `;
}

function capArt(product, view, colors) {
  if (view === "top") return { bg: "cap", content: capBackDrawing(colors) };
  if (view === "detail") {
    return {
      bg: "cap",
      content: zoomFrame(capSideDrawing(product, colors, { shadow: false }), 1.95, 520, 410),
    };
  }
  if (view === "angle") {
    const inner = `<g transform="translate(400 420) rotate(-3) scale(1.02) translate(-400 -420)">${capFrontDrawing(product, colors)}</g>`;
    return { bg: "cap", content: `${speedLines(product.accentHex)}${inner}` };
  }
  return { bg: "cap", content: capSideDrawing(product, colors) };
}

/* ------------------------------- BACKPACK --------------------------------- */

function backpackDrawing(product, parts, { shadow = true } = {}) {
  const shell = parts.shell;
  const straps = parts.straps;
  const pocket = parts.pocket;
  const zippers = parts.zippers;
  const accent = product.accentHex;
  const bodyPath =
    "M300 202 L500 202 C566 202 606 246 606 312 L606 588 C606 646 564 678 508 678 L292 678 C236 678 194 646 194 588 L194 312 C194 246 234 202 300 202 Z";

  return `
  ${
    shadow
      ? `<ellipse cx="400" cy="688" rx="224" ry="22" fill="#111111" opacity="0.2" filter="url(#b18)"/>
  <ellipse cx="400" cy="682" rx="168" ry="9" fill="#111111" opacity="0.24" filter="url(#b8)"/>`
      : ""
  }
  <!-- grab handle -->
  <path d="M350 214 C350 150 450 150 450 214" fill="none" stroke="${shade(straps, -0.28)}" stroke-width="26" stroke-linecap="round"/>
  <path d="M350 214 C350 150 450 150 450 214" fill="none" stroke="${straps}" stroke-width="20" stroke-linecap="round"/>
  <!-- shell -->
  <path d="${bodyPath}" fill="${shell}"/>
  <path d="${bodyPath}" fill="url(#vol)"/>
  <!-- side compression tabs -->
  <rect x="174" y="420" width="26" height="92" rx="11" fill="${shade(shell, -0.26)}"/>
  <rect x="600" y="420" width="26" height="92" rx="11" fill="${shade(shell, -0.26)}"/>
  <!-- lid seam -->
  <path d="M206 300 C300 332 500 332 594 300" fill="none" stroke="${shade(shell, -0.3)}" stroke-width="4" opacity="0.5"/>
  <!-- brand patch -->
  <rect x="292" y="352" width="76" height="34" rx="10" fill="${accent}"/>
  <g fill="${shade(accent, -0.72)}" opacity="0.75">
    <rect x="304" y="364" width="22" height="4" rx="2"/><rect x="304" y="372" width="34" height="4" rx="2"/>
    <rect x="346" y="362" width="10" height="14" rx="3"/>
  </g>
  <!-- main zipper -->
  <path d="M224 296 C312 326 488 326 576 296" fill="none" stroke="${shade(zippers, -0.3)}" stroke-width="17" stroke-linecap="round" opacity="0.4" transform="translate(0 4)"/>
  <path d="M224 296 C312 326 488 326 576 296" fill="none" stroke="${zippers}" stroke-width="13" stroke-linecap="round"/>
  <path d="M224 296 C312 326 488 326 576 296" fill="none" stroke="${shade(zippers, -0.3)}" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" opacity="0.6"/>
  <g transform="rotate(16 556 318)">
    <rect x="549" y="306" width="15" height="54" rx="7" fill="${shade(zippers, -0.22)}"/>
    <circle cx="556.5" cy="360" r="10" fill="${zippers}"/>
    <circle cx="556.5" cy="360" r="4" fill="${shade(zippers, -0.5)}"/>
  </g>
  <!-- front pocket -->
  <path d="M280 478 C320 462 480 462 520 478 C534 484 540 496 540 510 L536 588 C534 618 512 640 482 642 L318 642 C288 640 266 618 264 588 L260 510 C260 496 266 484 280 478 Z" fill="${pocket}"/>
  <path d="M280 478 C320 462 480 462 520 478 C534 484 540 496 540 510 L536 588 C534 618 512 640 482 642 L318 642 C288 640 266 618 264 588 L260 510 C260 496 266 484 280 478 Z" fill="url(#volSoft)"/>
  <!-- pocket zipper -->
  <path d="M286 500 C334 486 466 486 514 500" fill="none" stroke="${shade(zippers, -0.3)}" stroke-width="15" stroke-linecap="round" opacity="0.4" transform="translate(0 4)"/>
  <path d="M286 500 C334 486 466 486 514 500" fill="none" stroke="${zippers}" stroke-width="11" stroke-linecap="round"/>
  <g transform="rotate(18 506 498)">
    <rect x="500" y="492" width="13" height="44" rx="6" fill="${shade(zippers, -0.22)}"/>
    <circle cx="506.5" cy="538" r="9" fill="${zippers}"/>
    <circle cx="506.5" cy="538" r="3.5" fill="${shade(zippers, -0.5)}"/>
  </g>
  <!-- pocket webbing + patch -->
  <rect x="304" y="590" width="192" height="18" rx="8" fill="${shade(pocket, -0.3)}"/>
  <g stroke="${shade(pocket, 0.3)}" stroke-width="3" stroke-dasharray="10 8" opacity="0.55">
    <line x1="314" y1="599" x2="486" y2="599"/>
  </g>
  <rect x="370" y="546" width="60" height="28" rx="9" fill="${shade(pocket, -0.34)}" opacity="0.85"/>
  <g fill="${shade(pocket, 0.34)}" opacity="0.7">
    <rect x="382" y="556" width="36" height="4" rx="2"/><rect x="388" y="563" width="24" height="4" rx="2"/>
  </g>
  <!-- highlights -->
  <path d="M236 286 C250 240 280 222 316 216 C286 230 262 258 250 302 Z" fill="#ffffff" opacity="0.16"/>
  `;
}

function backpackBackDrawing(product, parts) {
  const shell = parts.shell;
  const straps = parts.straps;
  const pocket = parts.pocket;
  const accent = product.accentHex;
  const bodyPath =
    "M300 202 L500 202 C566 202 606 246 606 312 L606 588 C606 646 564 678 508 678 L292 678 C236 678 194 646 194 588 L194 312 C194 246 234 202 300 202 Z";

  const strapPath = "M384 212 C306 246 258 356 268 470 C276 548 302 606 342 646";

  return `
  <ellipse cx="400" cy="688" rx="224" ry="22" fill="#111111" opacity="0.2" filter="url(#b18)"/>
  <ellipse cx="400" cy="682" rx="168" ry="9" fill="#111111" opacity="0.24" filter="url(#b8)"/>
  <path d="${bodyPath}" fill="${shell}"/>
  <path d="${bodyPath}" fill="url(#vol)"/>
  <!-- padded back panel -->
  <path d="M262 300 C262 266 290 246 328 246 L472 246 C510 246 538 266 538 300 L538 590 C538 622 512 642 478 642 L322 642 C288 642 262 622 262 590 Z" fill="${shade(shell, -0.18)}"/>
  <path d="M262 300 C262 266 290 246 328 246 L472 246 C510 246 538 266 538 300 L538 590 C538 622 512 642 478 642 L322 642 C288 642 262 622 262 590 Z" fill="url(#volSoft)"/>
  <g stroke="${shade(shell, -0.34)}" stroke-width="4" fill="none" opacity="0.55" stroke-linecap="round">
    <path d="M300 470 C330 486 470 486 500 470"/>
    <path d="M316 520 C340 534 460 534 484 520"/>
    <path d="M300 560 C330 576 470 576 500 560"/>
  </g>
  <!-- padded shoulder straps -->
  ${[false, true]
    .map(
      (mirror) => `
  <g ${mirror ? 'transform="translate(800 0) scale(-1 1)"' : ""}>
    <path d="${strapPath}" fill="none" stroke="${shade(straps, -0.34)}" stroke-width="66" stroke-linecap="round" opacity="0.3" transform="translate(6 8)"/>
    <path d="${strapPath}" fill="none" stroke="${straps}" stroke-width="60" stroke-linecap="round"/>
    <path d="${strapPath}" fill="none" stroke="${shade(straps, 0.16)}" stroke-width="30" stroke-linecap="round" opacity="0.5"/>
    <path d="${strapPath}" fill="none" stroke="${shade(straps, -0.34)}" stroke-width="34" stroke-dasharray="3 12" stroke-linecap="round" opacity="0.35"/>
  </g>`,
    )
    .join("")}
  <!-- sternum strap -->
  <rect x="262" y="438" width="276" height="20" rx="9" fill="${shade(straps, -0.16)}"/>
  <rect x="372" y="428" width="56" height="40" rx="9" fill="${shade(straps, -0.4)}"/>
  <rect x="386" y="440" width="28" height="16" rx="4" fill="${accent}"/>
  <!-- grab handle -->
  <path d="M350 214 C350 150 450 150 450 214" fill="none" stroke="${shade(straps, -0.28)}" stroke-width="26" stroke-linecap="round"/>
  <path d="M350 214 C350 150 450 150 450 214" fill="none" stroke="${straps}" stroke-width="20" stroke-linecap="round"/>
  <!-- small brand tab -->
  <rect x="372" y="618" width="56" height="18" rx="6" fill="${pocket}" opacity="0.9"/>
  `;
}

function backpackArt(product, view, colors) {
  if (view === "top") return { bg: "backpack", content: backpackBackDrawing(product, colors) };
  if (view === "detail") {
    return {
      bg: "backpack",
      content: zoomFrame(backpackDrawing(product, colors, { shadow: false }), 1.9, 410, 500),
    };
  }
  if (view === "angle") {
    const inner = `<g transform="translate(400 420) rotate(-4) scale(1.02) translate(-400 -420)">${backpackDrawing(product, colors)}</g>`;
    return { bg: "backpack", content: `${speedLines(product.accentHex)}${inner}` };
  }
  return { bg: "backpack", content: backpackDrawing(product, colors) };
}

/* ------------------------------- assembly --------------------------------- */

const RENDERERS = { shoe: shoeArt, hoodie: hoodieArt, cap: capArt, backpack: backpackArt };

function renderProduct(product, colorway, view) {
  const { content } = RENDERERS[product.model](product, view, colorway.parts);
  return frame({
    tint: product.tint,
    content,
  });
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  let count = 0;
  const preview = [];

  for (const product of products) {
    for (let colorIndex = 0; colorIndex < product.colors.length; colorIndex++) {
      const colorway = product.colors[colorIndex];
      for (const view of ["profile", "angle", "top", "detail"]) {
        const svg = renderProduct(product, colorway, view);
        const fileName = `${product.slug}-c${colorIndex}-${view}.svg`;
        await writeFile(path.join(OUT_DIR, fileName), svg, "utf8");
        count++;
        if (colorIndex === 0) {
          preview.push({ caption: `${product.name} · ${view}`, fileName });
        }
      }
    }
  }

  if (PREVIEW_DIR) {
    await mkdir(PREVIEW_DIR, { recursive: true });
    const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff;font-family:Arial;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:8px">
    ${preview
      .map(
        (item) =>
          `<div><img src="file:///${path.join(OUT_DIR, item.fileName).replace(/\\/g, "/")}" style="width:100%;display:block;border-radius:10px"/><div style="font-size:12px;padding:4px 2px;color:#555">${esc(item.caption)}</div></div>`,
      )
      .join("")}
    </body>`;
    await writeFile(path.join(PREVIEW_DIR, "index.html"), html, "utf8");
    console.log(`Preview sheet written to ${path.join(PREVIEW_DIR, "index.html")}`);
  }

  console.log(`Generated ${count} SVG files in public/products`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
