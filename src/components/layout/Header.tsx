"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Bookmark, ChevronRight, Menu, Search, ShoppingBag, Truck, X } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { useCart } from "@/hooks/useCart";
import { useSavedDesigns } from "@/hooks/useSavedDesigns";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/cart";
import { cn, formatINR } from "@/lib/format";

const STUDIO_HREF = "/product/kix-court-1-retro?view=3d";

const NAV_LINKS = [
  { href: "/shop", label: "Shop All", section: "shop" },
  { href: "/shop?category=basketball", label: "Basketball" },
  { href: "/shop?category=running", label: "Running" },
  { href: "/shop?category=lifestyle", label: "Lifestyle" },
  { href: STUDIO_HREF, label: "3D Studio", section: "studio" },
];

const MOBILE_GROUPS = [
  { href: "/shop?category=basketball", label: "Basketball", note: "Court-ready highs" },
  { href: "/shop?category=running", label: "Running", note: "Road & tempo trainers" },
  { href: "/shop?category=lifestyle", label: "Lifestyle", note: "Everyday icons" },
  { href: "/shop?category=skate", label: "Skate", note: "Suede & durability" },
  { href: "/shop?category=training", label: "Training", note: "Studio & gym" },
];

export function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { count, openCart, isCartOpen } = useCart();
  const { designs } = useSavedDesigns();
  const savedCount = designs.length;

  const isActive = (section?: string) => {
    if (section === "shop") return pathname.startsWith("/shop");
    if (section === "studio") return pathname.startsWith("/product");
    return false;
  };

  const badge = count > 99 ? "99+" : String(count);
  const savedBadge = savedCount > 99 ? "99+" : String(savedCount);

  return (
    <header className="sticky top-0 z-40">
      {/* Announcement bar */}
      <div className="bg-ink text-white">
        <div className="mx-auto flex h-9 max-w-[1440px] items-center justify-center gap-3 px-4 text-[11px] font-medium tracking-[0.01em] sm:gap-5">
          <span className="inline-flex items-center gap-1.5">
            <Truck size={13} strokeWidth={2} className="text-volt" />
            Free shipping over {formatINR(FREE_SHIPPING_THRESHOLD)}
          </span>
          <span className="hidden h-3 w-px bg-white/25 sm:block" aria-hidden="true" />
          <span className="hidden sm:inline">
            Use <span className="font-mono font-semibold tracking-wide text-volt">SAVE15</span> for 15% off
          </span>
          <span className="hidden h-3 w-px bg-white/25 lg:block" aria-hidden="true" />
          <span className="hidden lg:inline text-white/80">Every silhouette customizable in live 3D</span>
        </div>
      </div>

      {/* Main bar */}
      <div className="border-b border-line bg-white/90 backdrop-blur-xl">
        <div className="relative mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-chalk lg:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
            <Logo />
          </div>

          <nav aria-label="Primary" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.section);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3.5 py-2 text-[13.5px] font-medium transition-colors",
                    active ? "bg-chalk font-semibold text-ink" : "text-ink-soft hover:bg-chalk hover:text-ink",
                    link.section === "studio" && !active && "text-ink",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-0.5 sm:gap-1">
            <Link
              href="/shop"
              aria-label="Search the catalog"
              className="hidden h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-chalk sm:flex"
            >
              <Search size={19} strokeWidth={1.9} />
            </Link>

            <Link
              href="/saved"
              aria-label={`Saved designs (${savedCount})`}
              aria-current={pathname.startsWith("/saved") ? "page" : undefined}
              className={cn(
                "relative flex h-10 items-center gap-2 rounded-full px-2.5 text-sm font-medium transition hover:bg-chalk sm:px-3",
                pathname.startsWith("/saved") && "bg-chalk",
              )}
            >
              <span className={cn("relative flex", savedCount > 0 && "mr-2")}>
                <Bookmark size={19} strokeWidth={1.9} />
                {savedCount > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-volt px-1 text-[9px] font-bold text-ink ring-2 ring-white">
                    {savedBadge}
                  </span>
                )}
              </span>
              <span className="hidden xl:inline">Saved</span>
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-label={`Open bag, ${count} ${count === 1 ? "item" : "items"}`}
              aria-haspopup="dialog"
              aria-expanded={isCartOpen}
              className="-mr-1 flex h-10 items-center gap-2 rounded-full px-2.5 text-sm font-semibold transition hover:bg-chalk sm:px-3"
            >
              <span className={cn("relative flex", count > 0 && "mr-1.5")}>
                <ShoppingBag size={19} strokeWidth={1.9} />
                {count > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ink px-1 text-[9.5px] font-bold text-white">
                    {badge}
                  </span>
                )}
              </span>
              <span className="hidden sm:inline">Bag</span>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <>
            <button
              type="button"
              aria-label="Close menu"
              className="fixed inset-0 z-30 animate-fade-in cursor-default bg-ink/30 backdrop-blur-[2px] lg:hidden"
              onClick={() => setMenuOpen(false)}
            />
            <div
              id="mobile-menu"
              className="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-6.25rem)] animate-rise overflow-y-auto border-b border-line bg-white px-4 pb-6 pt-2 shadow-lift sm:px-6 lg:hidden"
            >
              <nav aria-label="Mobile" className="flex flex-col">
                <Link
                  href="/shop"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between border-b border-line py-3.5 text-lg font-semibold tracking-[-0.01em]"
                >
                  Shop all products
                  <ChevronRight size={18} className="text-muted" />
                </Link>
                {MOBILE_GROUPS.map((group) => (
                  <Link
                    key={group.href}
                    href={group.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between border-b border-line py-3.5"
                  >
                    <span>
                      <span className="block text-lg font-semibold tracking-[-0.01em]">{group.label}</span>
                      <span className="mt-0.5 block text-xs text-muted">{group.note}</span>
                    </span>
                    <ChevronRight size={18} className="text-muted" />
                  </Link>
                ))}
                <Link
                  href={STUDIO_HREF}
                  onClick={() => setMenuOpen(false)}
                  className="mt-4 flex items-center justify-between rounded-2xl bg-ink px-4 py-3.5 text-white"
                >
                  <span>
                    <span className="block text-[15px] font-semibold">Open the 3D Studio</span>
                    <span className="mt-0.5 block text-xs text-white/70">Recolor every part · share a design code</span>
                  </span>
                  <ChevronRight size={18} className="text-volt" />
                </Link>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link
                    href="/saved"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-semibold"
                  >
                    <Bookmark size={15} />
                    Saved ({savedCount})
                  </Link>
                  <Link
                    href="/cart"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-semibold"
                  >
                    <ShoppingBag size={15} />
                    Bag ({count})
                  </Link>
                </div>
              </nav>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
