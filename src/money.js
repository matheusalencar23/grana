// Money helpers. Money is always stored in integer cents.

// Digits, optionally followed by a comma or dot and one or two decimals.
const AMOUNT_PATTERN = /^\d+([.,]\d{1,2})?$/;

// Converts "45,90" into 4590. Returns NaN if the format is invalid.
export function toCents(text) {
  if (typeof text !== "string") return NaN;
  const trimmed = text.trim();
  if (!AMOUNT_PATTERN.test(trimmed)) return NaN;
  const amount = Number(trimmed.replace(",", "."));
  return Math.round(amount * 100);
}

const currencyFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
// Formats 350000 as "R$ 3.500,00" and -4590 as "-R$ 45,90".
export function formatCents(cents) {
  return currencyFormatter.format(cents / 100);
}