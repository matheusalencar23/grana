// Date helpers

import { ValidationError } from "./errors.ts";

export interface YearMonth {
  month: number;
  year: number;
}

// One or two digits, a slash and a four-digit year.
const MONTH_PATTERN = /^\d{1,2}\/\d{4}$/;

// Converts "11/2026" into { month: 11, year: 2026 }. Throws ValidationError if the format is invalid.
export function parseMonth(text: string): YearMonth {
  const trimmed = text.trim();
  const [month, year] = trimmed.split("/").map(Number);

  if (!MONTH_PATTERN.test(trimmed) || !month || !year || month > 12 || year < 2000) {
    throw new ValidationError(`Mês inválido: "${text}". Exemplo: --mes=11/2026`);
  }

  return { month, year };
}

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" });

// Formats an ISO timestamp as "15/12/2026", in the local time zone
export function formatDate(isoText: string): string {
  return dateFormatter.format(new Date(isoText));
}
