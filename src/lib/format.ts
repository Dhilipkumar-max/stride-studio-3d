/** Fixed conversion rate used to translate the USD-priced asset pack into INR. */
export const USD_TO_INR = 80;

/** Converts a USD catalogue amount into a clean, whole-rupee INR amount. */
export function usdToInr(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * USD_TO_INR);
}

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Centralised INR formatter: en-IN grouping with the ₹ symbol, rounded to whole rupees. */
export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return INR_FORMATTER.format(safe);
}

const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** Formats an ISO timestamp (or epoch millis) deterministically in UTC-safe en-US style. */
export function formatDate(value: string | number, withTime = false): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return (withTime ? DATE_TIME_FORMATTER : DATE_FORMATTER).format(date);
}

/** Joins class names, skipping falsy values. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/** Clamps a number between min and max. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
