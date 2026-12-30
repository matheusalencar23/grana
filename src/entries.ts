import { randomUUID } from "node:crypto";
import { ValidationError } from "./errors.ts";

export type EntryType = "gasto" | "receita";

export interface Entry {
  id: string;
  type: EntryType;
  amountCents: number;
  category: string;
  createdAt: string; // ISO 8601, UTC
}

export function createEntry(type: EntryType, amountCents: number, category: string | undefined): Entry {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    throw new ValidationError("O valor deve ser maior que zero e menor que 90 trilhões.");
  }

  const categoryName = category?.trim();
  if (!categoryName) {
    throw new ValidationError("Informe a categoria. Exemplo: node app.js gasto 45,90 mercado");
  }

  return {
    id: randomUUID(),
    type,
    amountCents,
    category: categoryName,
    createdAt: new Date().toISOString(),
  };
}

export function calculateBalance(entries: Entry[]): number {
  const totals = calculateTotals(entries);
  return totals.incomeCents - totals.expenseCents;
}

export function calculateTotals(entries: Entry[]) {
  let incomeCents = 0;
  let expenseCents = 0;
  for (const entry of entries) {
    if (entry.type === "gasto") {
      expenseCents += entry.amountCents;
    } else {
      incomeCents += entry.amountCents;
    }
  }

  return {
    incomeCents,
    expenseCents,
  };
}

// Comparator: oldest first
export function compareByDate(a: Entry, b: Entry): number {
  return Date.parse(a.createdAt) - Date.parse(b.createdAt);
}

export function compareByValue(a: Entry, b: Entry): number {
  return b.amountCents - a.amountCents;
}
