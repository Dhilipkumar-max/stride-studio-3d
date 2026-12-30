import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { NewsletterForm } from "./NewsletterForm";

const SHOP_LINKS = [
  { href: "/shop", label: "All products" },
  { href: "/shop?category=basketball", label: "Basketball" },
  { href: "/shop?category=running", label: "Running" },
  { href: "/shop?category=lifestyle", label: "Lifestyle" },
  { href: "/shop?sort=newest", label: "New arrivals" },
];

const STUDIO_LINKS = [
  { href: "/product/kix-court-1-retro?view=3d", label: "3D Studio" },
  { href: "/saved", label: "Saved designs" },
  { href: "/cart", label: "Your bag" },
  { href: "/product/kix-circuit-trainer?view=3d", label: "Customize a trainer" },
];

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-paper">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.25fr_0.8fr_0.9fr_1.25fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              A light-mode local sneaker storefront. Pick a silhouette, tune its named parts or colourway,
              and share the code.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-full border border-line bg-white px-3 py-1 text-[11px] font-semibold text-ink-soft">
                React Three Fiber
              </span>
              <span className="rounded-full border border-line bg-white px-3 py-1 text-[11px] font-semibold text-ink-soft">
                Shareable design codes
              </span>
              <span className="rounded-full border border-line bg-white px-3 py-1 text-[11px] font-semibold text-ink-soft">
                No login needed
              </span>
            </div>
          </div>

          <div>
            <h2 className="eyebrow text-[10px] text-muted">Shop</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {SHOP_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-ink-soft underline-offset-4 transition hover:text-ink hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="eyebrow text-[10px] text-muted">Studio</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {STUDIO_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-ink-soft underline-offset-4 transition hover:text-ink hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="eyebrow text-[10px] text-muted">Stay in the loop</h2>
            <NewsletterForm />
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Stride Studio. Concept storefront — demo orders only, no real payments or shipping.</p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Sample codes:</span>
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-ink">SAVE15</code>
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-ink">FREESHIP</code>
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-ink">WELCOME10</code>
          </p>
        </div>
      </div>
    </footer>
  );
}
