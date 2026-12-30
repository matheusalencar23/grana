// Report calculations. No printing here.

import type { Entry, EntryType } from "./entries.ts";
import { byEntryType } from "./filters.ts";

interface CategoryTotal {
  cents: number;
  count: number;
}

interface ReportRow extends CategoryTotal {
  category: string;
  count: number; // from 0 to 1
}

export interface Report {
  rows: ReportRow[];
  totalCents: number;
  totalCounts: number;
}

const shareFormatter = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

// Formats 0.837 as "83,7%".
export function formatShare(share: number): string {
  return shareFormatter.format(share);
}

export function sumAmounts(entries: Entry[]): number {
  return entries.reduce((total, entry) => total + entry.amountCents, 0);
}

// Returns a Map such as "mercado" => { cents: 40040, count: 2 }.
export function totalsByCategory(entries: Entry[]): Map<string, CategoryTotal> {
  const totals = new Map<string, CategoryTotal>();
  for (const entry of entries) {
    const category = entry.category.toLowerCase();
    totals.set(category, {
      cents: (totals.get(category)?.cents ?? 0) + entry.amountCents,
      count: (totals.get(category)?.count ?? 0) + 1,
    });
  }
  return totals;
}

export function buildReport(entries: Entry[], entryType: EntryType = "gasto"): Report {
  const filteredEntries = entries.filter(byEntryType(entryType));
  const totalCents = sumAmounts(filteredEntries);
  const rows = [...totalsByCategory(filteredEntries)]
    .map(([category, { cents, count }]) => ({ category, cents, count, share: cents / totalCents }))
    .toSorted((a, b) => b.cents - a.cents);
  return { rows, totalCents, totalCounts: filteredEntries.length };
}

export function listCategories(entries: Entry[]): string[] {
  const names = new Set(entries.map((entry) => entry.category.toLowerCase()));
  return [...names].toSorted((a, b) => a.localeCompare(b, "pt-BR"));
}
