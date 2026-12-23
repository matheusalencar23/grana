// Money helpers. Money is always stored in integer cents.

// Converts "45,90" into 4590. Money is always stored in integer cents.
export function toCents(text) {
    if (typeof text !== "string") return NaN;
    const amount = Number(text.replace(",", "."));
    return Math.round(amount * 100);
}

const currencyFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
// Formats 350000 as "R$ 3.500,00" and -4590 as "-R$ 45,90".
export function formatCents(cents) {
  return currencyFormatter.format(cents / 100);
}