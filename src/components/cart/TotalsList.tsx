import type { CartTotals } from "@/lib/cart";
import { cn, formatINR } from "@/lib/format";

interface TotalsListProps {
  totals: CartTotals;
  compact?: boolean;
  className?: string;
}

/** Consistent money breakdown shared by the cart drawer, cart page and thank-you receipt. */
export function TotalsList({ totals, compact = false, className }: TotalsListProps) {
  const row = cn("flex items-center justify-between gap-3", compact ? "text-[13px]" : "text-sm");

  return (
    <dl className={cn(compact ? "space-y-2" : "space-y-3", className)}>
      <div className={row}>
        <dt className="text-muted">
          Subtotal · {totals.itemCount} {totals.itemCount === 1 ? "item" : "items"}
        </dt>
        <dd className="font-medium tabular-nums">{formatINR(totals.subtotal)}</dd>
      </div>

      {totals.discount > 0 && (
        <div className={cn(row, "text-ember")}>
          <dt className="font-medium">Discount{totals.coupon ? ` (${totals.coupon.code})` : ""}</dt>
          <dd className="font-semibold tabular-nums">−{formatINR(totals.discount)}</dd>
        </div>
      )}

      <div className={row}>
        <dt className="text-muted">Shipping</dt>
        <dd className="font-medium tabular-nums">
          {totals.itemCount === 0 ? (
            "—"
          ) : totals.shipping === 0 ? (
            <span className="font-semibold text-emerald-700">Free</span>
          ) : (
            formatINR(totals.shipping)
          )}
        </dd>
      </div>

      {totals.coupon?.kind === "free-shipping" && totals.itemCount > 0 && (
        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          FREESHIP applied — standard shipping is on us.
        </p>
      )}

      <div className={row}>
        <dt className="text-muted">Estimated tax (8%)</dt>
        <dd className="font-medium tabular-nums">{formatINR(totals.tax)}</dd>
      </div>

      <div
        className={cn(
          "flex items-center justify-between gap-3 border-t border-line font-semibold text-ink",
          compact ? "pt-3 text-[15px]" : "pt-4 text-lg",
        )}
      >
        <dt>Total</dt>
        <dd className="tabular-nums tracking-[-0.01em]">{formatINR(totals.total)}</dd>
      </div>
    </dl>
  );
}
