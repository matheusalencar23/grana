// Date helpers

import { ValidationError } from "./errors.js";

// Converts "11/2026" into { month: 11, year: 2026 }. Throws ValidationError if the format is invalid.
export function parseMonth(text) {
  const [month, year, ...extra] = text.split("/").map(Number);
  const isValidMonth = Number.isInteger(month) && month >= 1 && month <= 12;
  const isValidYear = Number.isInteger(year) && year >= 2000;
   if (!isValidMonth || !isValidYear || extra.length > 0) {
    throw new ValidationError(`Mês inválido: "${text}". Exemplo: --mes=11/2026`);
  }
  return { month, year };
}

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" });

// Formats an ISO timestamp as "15/12/2026", in the local time zone
export function formatDate(isoText) {
  return dateFormatter.format(new Date(isoText));
}