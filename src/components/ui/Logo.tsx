import Link from "next/link";
import { cn } from "@/lib/format";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={cn("h-9 w-9 shrink-0", className)} aria-hidden="true">
      <rect width="36" height="36" rx="11" fill="#111111" />
      <path d="M8.5 24.5 L17.2 10.5 H22.4 L13.7 24.5 Z" fill="#D7FF3F" />
      <path d="M17.6 24.5 L26.3 10.5 H31.5 L22.8 24.5 Z" fill="#FFFFFF" />
      <circle cx="27.6" cy="25.4" r="1.6" fill="#FFFFFF" opacity="0.55" />
    </svg>
  );
}

export function Logo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <Link
      href="/"
      aria-label="Stride Studio — home"
      className={cn("group inline-flex items-center gap-2.5 rounded-lg", className)}
    >
      <LogoMark className={cn("transition-transform duration-300 group-hover:-rotate-6", markClassName)} />
      <span className="flex flex-col leading-none">
        <span className="text-[17px] font-black tracking-[-0.045em]">STRIDE</span>
        <span className="mt-1 text-[8.5px] font-bold tracking-[0.36em] text-muted">STUDIO</span>
      </span>
    </Link>
  );
}
