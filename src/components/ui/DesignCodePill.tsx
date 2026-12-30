"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyTextToClipboard } from "@/lib/clipboard";
import { cn } from "@/lib/format";

interface DesignCodePillProps {
  code: string;
  /** Smaller sizing used inside the bag drawer. */
  compact?: boolean;
  className?: string;
}

/**
 * Monospace STR-… code pill that truncates long codes to its available width and
 * offers one-click copy (with a brief Copied state) in the bag drawer and cart page.
 */
export function DesignCodePill({ code, compact = false, className }: DesignCodePillProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  async function handleCopy() {
    const ok = await copyTextToClipboard(code);
    if (!ok) return;
    setCopied(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <span
      title={code}
      className={cn(
        "inline-flex min-w-0 max-w-full items-center gap-1 rounded-md bg-chalk py-0.5 pl-2 pr-1 font-mono font-medium leading-relaxed text-ink-soft",
        compact ? "text-[10px]" : "text-[10.5px]",
        className,
      )}
    >
      <span className="min-w-0 truncate">{code}</span>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "Design code copied" : `Copy design code ${code}`}
        title={copied ? "Copied" : "Copy design code"}
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink active:scale-90",
          compact ? "h-5 w-5" : "h-5 w-5",
          copied && "text-emerald-700",
        )}
      >
        {copied ? (
          <Check size={11} strokeWidth={2.8} aria-hidden="true" />
        ) : (
          <Copy size={11} strokeWidth={2.2} aria-hidden="true" />
        )}
      </button>
    </span>
  );
}
