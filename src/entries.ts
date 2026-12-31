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

export function isEntryType(value: unknown): value is EntryType {
  return value === "gasto" || value === "receita";
}

// Checks data that comes from outside the program, such as the JSON file.
export function isEntry(value: unknown): value is Entry {
  if (typeof value !== "object" || value === null) return false;
  const entry: Partial<Record<keyof Entry, unknown>> = value;
  return (
    typeof entry.id === "string" &&
    isEntryType(entry.type) &&
    typeof entry.amountCents === "number" &&
    Number.isSafeInteger(entry.amountCents) &&
    entry.amountCents > 0 &&
    typeof entry.category === "string" &&
    typeof entry.createdAt === "string" &&
    !Number.isNaN(Date.parse(entry.createdAt))
  );
}

export function createEntry(type: EntryType, amountCents: number, category: string | undefined): Entry {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    throw new ValidationError("O valor deve ser maior que zero e menor que 90 trilhões.");
  }

  const categoryName = category?.trim();
  if (!categoryName) {
    throw new ValidationError("Informe a categoria. Exemplo: node app.ts gasto 45,90 mercado");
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
