// Date helpers

// Converts "11/2026" into { month: 11, year: 2026 }. Returns null is invalid.
export function parseMonth(text) {
  const [month, year, ...extra] = text.split("/").map(Number);
  const isValidMonth = Number.isInteger(month) && month >= 1 && month <= 12;
  const isValidYear = Number.isInteger(year) && year >= 2000;
  return isValidMonth && isValidYear && extra.length === 0 ? { month, year } : null;
}

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" });

// Formats an ISO timestamp as "15/12/2026", in the local time zone
export function formatDate(isoText) {
  return dateFormatter.format(new Date(isoText));
}