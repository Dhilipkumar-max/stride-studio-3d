import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Rotate3d,
  Share2,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import {
  CATEGORIES,
  CATEGORY_META,
  PRODUCTS,
  getMainGalleryImage,
  getNewArrivals,
  getPopularPicks,
  getProductBySlug,
} from "@/data/products";
import { ProductCard } from "@/components/product/ProductCard";
import { DesignBadge } from "@/components/ui/DesignBadge";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/cart";
import { generateDesignCode, weightedPartColors } from "@/lib/design";
import { cn, formatINR } from "@/lib/format";

export const metadata: Metadata = {
  title: {
    absolute: "Stride Studio — Customizable Sneakers in 3D",
  },
};

const VALUE_PROPS = [
  {
    icon: Rotate3d,
    title: "Live 3D viewer",
    body: "Load the real GLB model, orbit it in real time and recolor named mesh zones.",
  },
  {
    icon: Share2,
    title: "Shareable design codes",
    body: "Named-part combinations get a validated STR- code you can send or reload.",
  },
  {
    icon: Truck,
    title: `Free shipping over ${formatINR(FREE_SHIPPING_THRESHOLD)}`,
    body: "Carbon-neutral delivery on every order, custom builds included.",
  },
  {
    icon: ShieldCheck,
    title: "No account needed",
    body: "Your bag, saved looks and demo checkout live right in this browser.",
  },
];

const STUDIO_STEPS = [
  {
    title: "Pick a sneaker",
    body: "Twelve silhouettes across basketball, lifestyle, running, skate and training.",
  },
  {
    title: "Tune the colourway",
    body: "Recolour each named zone from the studio palette, or switch a whole-shoe colour preset.",
  },
  {
    title: "Save it or share the code",
    body: "Every named-part combo gets its own STR- design code. Copy it, share the link or save the look.",
  },
];

function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  linkLabel,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="max-w-2xl">
        <p className="eyebrow text-muted">{eyebrow}</p>
        <h2 className="headline mt-2 text-4xl sm:text-5xl lg:text-[3.4rem]">{title}</h2>
        {description && <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{description}</p>}
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-ink hover:bg-chalk"
        >
          {linkLabel}
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export default function HomePage() {
  const heroProduct = getProductBySlug("kix-court-1-retro") ?? PRODUCTS[0];
  const heroColorway = heroProduct.colors[0];
  const heroImage = getMainGalleryImage(heroProduct) ?? heroProduct.gallery[0];
  const heroParts = heroProduct.customizableParts;
  const heroCode =
    heroParts.length > 0
      ? generateDesignCode(
          heroParts.map((part) => part.id),
          heroColorway.parts,
        )
      : "";
  const heroBadge = weightedPartColors(heroParts, heroColorway.parts);
  const heroHref = `/product/${heroProduct.slug}?view=3d`;
  const newArrivals = getNewArrivals();
  const popular = getPopularPicks(8);
  const partCounts = PRODUCTS.map((product) => product.customizableParts.length).filter((count) => count > 0);
  const minParts = partCounts.length > 0 ? Math.min(...partCounts) : 0;
  const maxParts = partCounts.length > 0 ? Math.max(...partCounts) : 0;
  const partRange = minParts === maxParts ? String(maxParts) : `${minParts}–${maxParts}`;

  return (
    <div className="pb-4">
      {/* ================================= HERO ================================ */}
      <section className="relative overflow-hidden border-b border-line bg-chalk">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(17,17,17,0.08)_1px,transparent_1px)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,black,transparent_78%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 top-10 h-[30rem] w-[30rem] rounded-full bg-volt/45 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-sky/60 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-[1440px] items-center gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.04fr_0.96fr] lg:gap-8 lg:px-8 lg:pb-24 lg:pt-16">
          {/* Copy */}
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink shadow-soft">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ember" aria-hidden="true" />
              New · Custom Studio 3D
            </span>

            <h1 className="headline mt-6 text-[3.6rem] leading-[0.86] sm:text-[5.2rem] lg:text-[5.4rem] xl:text-[6.4rem]">
              Make it
              <br />
              yours.
            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-ink-soft sm:text-lg">
              Twelve sneakers across five lines — inspect the real GLB in live 3D, recolor named parts or pick a
              colourway, save the look and share its design code.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="inline-flex h-13 items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-ink-soft active:scale-[0.98]"
              >
                Shop the collection
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href={heroHref}
                className="inline-flex h-13 items-center gap-2 rounded-full border border-line-strong bg-white px-6 py-3.5 text-sm font-semibold text-ink transition hover:border-ink hover:bg-paper active:scale-[0.98]"
              >
                <Rotate3d size={17} aria-hidden="true" />
                Open the 3D Studio
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-ink/10 pt-6">
              <div>
                <dt className="sr-only">Silhouettes</dt>
                <dd className="font-display text-4xl leading-none tracking-wide">12</dd>
                <p className="mt-1.5 text-xs leading-snug text-muted">silhouettes to make your own</p>
              </div>
              <div>
                <dt className="sr-only">Customizable parts</dt>
                <dd className="font-display text-4xl leading-none tracking-wide">{partRange}</dd>
                <p className="mt-1.5 text-xs leading-snug text-muted">named parts to recolor per model</p>
              </div>
              <div>
                <dt className="sr-only">Color combinations</dt>
                <dd className="font-display text-4xl leading-none tracking-wide">∞</dd>
                <p className="mt-1.5 text-xs leading-snug text-muted">combos, each with its own code</p>
              </div>
            </dl>
          </div>

          {/* Visual */}
          <div className="group relative mx-auto w-full max-w-[560px] animate-rise lg:max-w-none">
            <div className="relative aspect-square">
              <div
                aria-hidden="true"
                className="absolute inset-8 rounded-full border border-ink/10 bg-white/60"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full border border-dashed border-ink/10"
              />
              {heroImage && (
                <Image
                  src={heroImage.src}
                  alt={heroImage.alt}
                  width={800}
                  height={800}
                  priority
                  unoptimized
                  sizes="(min-width: 1024px) 46vw, 100vw"
                  className="animate-float-soft relative z-10 h-full w-full rounded-[2.75rem] object-cover shadow-lift"
                />
              )}
            </div>

            {/* 360° sticker */}
            <div className="absolute right-3 top-3 z-20 rotate-6 rounded-2xl bg-ink px-3.5 py-2.5 text-white shadow-lift sm:right-6 sm:top-6">
              <p className="font-display text-2xl leading-none tracking-wide text-volt">360°</p>
              <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.16em]">Live 3D</p>
            </div>

            {/* Floating feature bubble */}
            <div className="absolute left-0 top-8 z-20 hidden -rotate-3 items-center gap-2.5 rounded-2xl border border-line bg-white/95 px-3.5 py-2.5 shadow-lift backdrop-blur sm:flex lg:-left-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-volt">
                <Sparkles size={15} className="text-ink" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11.5px] font-bold leading-none">Part-by-part colour</p>
                <p className="mt-1 text-[10.5px] text-muted">Live in the 3D studio</p>
              </div>
            </div>

            {/* Design code card */}
            <div className="absolute inset-x-4 -bottom-5 z-20 mx-auto flex max-w-[420px] items-center gap-3 rounded-2xl border border-line bg-white/95 p-3.5 shadow-lift backdrop-blur sm:inset-x-auto sm:bottom-8 sm:right-2 sm:mx-0">
              {heroBadge.length > 0 ? (
                <DesignBadge colors={heroBadge} size={42} />
              ) : (
                <span
                  className="h-10 w-10 shrink-0 rounded-full border border-ink/10"
                  style={{ backgroundColor: heroColorway.hex }}
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="eyebrow truncate text-[9.5px] text-muted">
                  {heroProduct.name} · {heroColorway.name}
                </p>
                <p className="mt-1 truncate font-mono text-[10.5px] font-semibold text-ink sm:text-xs">
                  {heroCode || "Colourway preset"}
                </p>
              </div>
              <Link
                href={heroHref}
                aria-label={`Customize the ${heroProduct.name} in 3D`}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-white transition hover:bg-ink-soft active:scale-95"
              >
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============================ VALUE PROPS ============================= */}
      <section aria-label="Why Stride Studio" className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-px bg-line px-0 sm:grid-cols-2 lg:grid-cols-4">
          {VALUE_PROPS.map((item) => (
            <div key={item.title} className="flex items-start gap-3.5 bg-white px-5 py-6 sm:px-7 lg:px-8">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-chalk text-ink">
                <item.icon size={18} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ========================== SHOP BY CATEGORY ========================== */}
      <section className="mx-auto max-w-[1440px] px-4 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <SectionHeading
          eyebrow="Find your lane"
          title="Shop by category"
          description="Five lanes, one studio. Every sneaker opens with real product photography and a live 3D model."
          href="/shop"
          linkLabel="View all products"
        />
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-6">
          {CATEGORIES.map((category, index) => {
            const meta = CATEGORY_META[category];
            const count = PRODUCTS.filter((product) => product.category === category).length;
            return (
              <Link
                key={category}
                href={`/shop?category=${category}`}
                className={cn(
                  "group flex flex-col rounded-[2rem] p-6 ring-1 ring-ink/5 transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-7",
                  index >= 3 ? "lg:col-span-3" : "lg:col-span-2",
                )}
                style={{ backgroundColor: meta.tint }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow text-[10px] text-ink/55">{meta.tagline}</p>
                    <h3 className="headline mt-2 text-4xl sm:text-[2.6rem]">{meta.label}</h3>
                  </div>
                  <span className="shrink-0 rounded-full bg-white/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-soft">
                    {count} styles
                  </span>
                </div>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-soft">{meta.blurb}</p>
                <div className="mt-7 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink/50">
                      {meta.audienceNote}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-white transition group-hover:bg-ink-soft">
                      Shop {meta.label}
                      <ArrowUpRight
                        size={14}
                        className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                  <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-[1.6rem] bg-white/40 shadow-soft transition duration-500 group-hover:-rotate-3 group-hover:scale-105 sm:h-36 sm:w-36">
                    <Image
                      src={meta.image}
                      alt={`${meta.label} from Stride Studio`}
                      fill
                      unoptimized
                      sizes="144px"
                      className="object-cover"
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ============================ NEW ARRIVALS ============================ */}
      <section className="mx-auto max-w-[1440px] px-4 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <SectionHeading
          eyebrow="Fresh from the studio"
          title="New arrivals"
          description="Just landed and ready for your palette — each one customizable in 3D from day one."
          href="/shop?sort=newest"
          linkLabel="Shop new arrivals"
        />
        <div className="no-scrollbar -mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-5 sm:gap-y-8 sm:overflow-visible sm:px-0 lg:grid-cols-3">
          {newArrivals.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              priority={index < 2}
              className="w-[76%] shrink-0 snap-start sm:w-auto"
              sizes="(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 76vw"
            />
          ))}
        </div>
      </section>

      {/* =============================== PROMO ================================ */}
      <section className="mx-auto max-w-[1440px] px-4 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <div className="grid overflow-hidden rounded-[2.5rem] bg-ink text-white shadow-lift lg:grid-cols-2">
          <div className="relative flex flex-col justify-center p-7 sm:p-10 lg:p-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-volt/20 blur-3xl"
            />
            <div className="relative">
              <p className="eyebrow flex items-center gap-2 text-volt">
                <span className="h-1.5 w-1.5 rounded-full bg-volt" aria-hidden="true" />
                The Custom Studio
              </p>
              <h2 className="headline mt-3 text-4xl leading-[0.92] sm:text-5xl lg:text-[3.5rem]">
                Three steps to
                <br />a one-of-one.
              </h2>
              <ol className="mt-8 space-y-5">
                {STUDIO_STEPS.map((step, index) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="font-display text-2xl leading-none tracking-wide text-volt" aria-hidden="true">
                      0{index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{step.title}</p>
                      <p className="mt-1 text-[13px] leading-relaxed text-white/60">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  href={heroHref}
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-volt px-5 text-sm font-semibold text-ink transition hover:bg-[#e3ff70] active:scale-[0.98]"
                >
                  Open the 3D Studio
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link
                  href="/shop"
                  className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 px-5 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/5 active:scale-[0.98]"
                >
                  Browse all products
                </Link>
              </div>
            </div>
          </div>

          <div className="relative min-h-[360px] p-5 sm:p-8 lg:min-h-[560px]">
            <div className="relative h-full min-h-[320px] overflow-hidden rounded-[2rem] bg-[#edf2e2]">
              {heroImage && (
                <Image
                  src={heroImage.src}
                  alt={`${heroProduct.name} preview in the 3D studio`}
                  fill
                  unoptimized
                  sizes="(min-width: 1024px) 46vw, 100vw"
                  className="object-cover"
                />
              )}
            </div>
            <div className="absolute bottom-9 left-9 right-9 flex items-center justify-between gap-3 rounded-2xl border border-line bg-white/95 p-4 text-ink shadow-lift backdrop-blur sm:bottom-11 sm:left-11 sm:right-11">
              <div className="flex min-w-0 items-center gap-3">
                {heroBadge.length > 0 && <DesignBadge colors={heroBadge} size={38} />}
                <div className="min-w-0">
                  <p className="eyebrow text-[9.5px] text-muted">
                    {heroCode ? `Saved design · ${heroColorway.name}` : `Colourway · ${heroColorway.name}`}
                  </p>
                  <p className="mt-1 truncate font-mono text-xs font-semibold text-ink">
                    {heroCode || heroProduct.name}
                  </p>
                </div>
              </div>
              <span className="hidden shrink-0 rounded-full bg-volt px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink sm:inline">
                {heroParts.length > 0 ? `${heroParts.length} parts · 360°` : "360°"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ============================ POPULAR PICKS =========================== */}
      <section className="mx-auto max-w-[1440px] px-4 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <SectionHeading
          eyebrow="Fan favourites"
          title="Popular picks"
          description="The silhouettes our community keeps coming back to — and keeps remixing."
          href="/shop"
          linkLabel="Shop all products"
        />
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
          {popular.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              priority={index < 4}
              sizes="(min-width: 1024px) 23vw, 50vw"
            />
          ))}
        </div>
      </section>
    </div>
  );
}
