// Money helpers. Money is always stored in integer cents.

import { ValidationError } from "./errors.ts";

// Digits, optionally followed by a comma or dot and one or two decimals.
const AMOUNT_PATTERN = /^\d+([.,]\d{1,2})?$/;

// Converts "45,90" into 4590. Throws ValidationError if the format is invalid.
export function toCents(text: string | undefined): number {
  const trimmed = text?.trim();
  if (!trimmed) {
    throw new ValidationError("Informe o valor. Exemplo: 45,90");
  }

  if (!AMOUNT_PATTERN.test(trimmed)) {
    throw new ValidationError(`Valor inválido: "${text}". Exemplo: 45,90`);
  }

  const amount = Number(trimmed.replace(",", "."));
  return Math.round(amount * 100);
}

const currencyFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
// Formats 350000 as "R$ 3.500,00" and -4590 as "-R$ 45,90".
export function formatCents(cents: number): string {
  return currencyFormatter.format(cents / 100);
}
