/** Formats integer cents as SGD, e.g. 250 -> "$2.50". */
export function formatCents(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

/** Parses a dollar-amount string (e.g. "2.5", "$2.50") into integer cents. Returns 0 for invalid input. */
export function parseDollarsToCents(value: string) {
  const cleaned = value.replace(/[^0-9.-]/g, "");
  const dollars = parseFloat(cleaned);
  if (!Number.isFinite(dollars)) return 0;
  return Math.round(dollars * 100);
}
