import Link from "next/link";
import { ArrowRight, Home, Search } from "lucide-react";
import { getPopularPicks } from "@/data/products";
import { ProductCard } from "@/components/product/ProductCard";

export default function NotFound() {
  const picks = getPopularPicks(4);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <section className="relative overflow-hidden rounded-[2.5rem] border border-line bg-chalk px-6 py-14 sm:px-12 lg:px-16 lg:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-volt/50 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-sky/60 blur-3xl"
        />
        <div className="relative max-w-2xl">
          <p className="eyebrow text-muted">Error 404</p>
          <p className="headline mt-3 text-[6rem] leading-[0.82] text-ink sm:text-[9rem]">404</p>
          <h1 className="headline mt-5 text-3xl sm:text-5xl">This page laced out.</h1>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-ink-soft">
            We couldn&apos;t find the page you were looking for. It may have moved, sold out, or never made it out of
            the studio. Let&apos;s get you back to something good.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition hover:bg-ink-soft active:scale-[0.98]"
            >
              <Home size={16} aria-hidden="true" />
              Back home
            </Link>
            <Link
              href="/shop"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-line-strong bg-white px-5 text-sm font-semibold text-ink transition hover:border-ink hover:bg-paper active:scale-[0.98]"
            >
              <Search size={16} aria-hidden="true" />
              Browse the shop
            </Link>
            <Link
              href="/product/kix-court-1-retro?view=3d"
              className="inline-flex h-12 items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink underline-offset-4 transition hover:underline"
            >
              Open the 3D Studio
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="not-found-picks" className="mt-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-muted">While you&apos;re here</p>
            <h2 id="not-found-picks" className="headline mt-2 text-3xl sm:text-4xl">
              Popular picks
            </h2>
          </div>
          <Link
            href="/shop"
            className="hidden items-center gap-1.5 text-sm font-semibold text-ink underline-offset-4 hover:underline sm:inline-flex"
          >
            Shop all
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
          {picks.map((product) => (
            <ProductCard key={product.id} product={product} sizes="(min-width: 1024px) 22vw, 50vw" />
          ))}
        </div>
      </section>
    </div>
  );
}
