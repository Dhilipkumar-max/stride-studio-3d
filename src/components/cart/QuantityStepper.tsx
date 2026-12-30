"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/format";

interface QuantityStepperProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  label?: string;
  compact?: boolean;
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 10,
  label = "Quantity",
  compact = false,
}: QuantityStepperProps) {
  const button =
    "flex h-full w-8 items-center justify-center text-ink transition-colors hover:bg-chalk disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border border-line bg-white",
        compact ? "h-8" : "h-10",
      )}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        className={cn(button, "rounded-l-full")}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Decrease ${label.toLowerCase()}`}
      >
        <Minus size={compact ? 13 : 15} strokeWidth={2.2} />
      </button>
      <span
        className={cn("min-w-7 text-center font-semibold tabular-nums", compact ? "text-[13px]" : "text-sm")}
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        className={cn(button, "rounded-r-full")}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Increase ${label.toLowerCase()}`}
      >
        <Plus size={compact ? 13 : 15} strokeWidth={2.2} />
      </button>
    </div>
  );
}
