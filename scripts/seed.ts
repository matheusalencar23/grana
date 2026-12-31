// Fills an empty data file with sample entries from two months.
import { createEntry, type EntryType } from "../src/entries.ts";
import { loadEntries, saveEntries } from "../src/storage.ts";

const samples: [string, EntryType, number, string][] = [
  ["2026-12-05T09:00", "receita", 350000, "salário"],
  ["2026-12-10T18:30", "gasto", 21050, "mercado"],
  ["2026-11-05T09:00", "receita", 350000, "salário"],
  ["2026-11-12T19:15", "gasto", 18990, "Mercado"],
  ["2026-11-30T23:30", "gasto", 3200, "transporte"],
  ["2026-12-15T12:40", "gasto", 4590, "lazer"],
];

const entries = samples.map(([localTime, type, amountCents, category]) => ({
  ...createEntry(type, amountCents, category),
  createdAt: new Date(localTime).toISOString(),
}));

if (loadEntries().length > 0) {
  console.error("O arquivo de dados já tem lançamentos. Nada foi alterado.");
  process.exitCode = 1;
} else {
  saveEntries(entries);
  console.log(`${entries.length} lançamentos de exemplo criados.`);
}
