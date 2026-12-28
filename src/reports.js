// Report calculations. No printing here.

import { byEntryType } from "./filters.js";

const shareFormatter = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

// Formats 0.837 as "83.7%".
export function formatShare(share) {
  return shareFormatter.format(share);
}

export function sumAmounts(entries) {
  return entries.reduce((total, entry) => total + entry.amountCents, 0);
}

// Returns a Map such as "mercado" => 40040.
export function totalsByCategory(entries) {
  const totals = new Map();
  for (const entry of entries) {
    const category = entry.category.toLowerCase();
    totals.set(category, (totals.get(category) ?? 0) + entry.amountCents);
  }
  return totals;
}

export function buildExpenseReport(entries) {
  const expenses = entries.filter(byEntryType("gasto"));
  const totalCents = sumAmounts(expenses);
  const rows = [...totalsByCategory(expenses)]
    .map(([category, cents]) => ({ category, cents, share: cents / totalCents }))
    .toSorted((a, b) => b.cents - a.cents);
  return { rows, totalCents };
}

export function listCategories(entries) {
  const names = new Set(entries.map((entry) => entry.category.toLowerCase()));
  return [...names].toSorted((a, b) => a.localeCompare(b, "pt-BR"));
}