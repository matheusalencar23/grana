// Grana: personal finance tracker for the terminal.
// Usage:
//   node app.js <gasto|receita> <amount> <category>
//   node app.js extrato
import { toCents, formatCents } from "./src/money.js";
import { loadEntries, saveEntries } from "./src/storage.js";
import { createEntry, calculateBalance, calculateTotals } from "./src/entries.js";

const ENTRY_TYPES = ["gasto", "receita"];

const command = process.argv[2];

if (ENTRY_TYPES.includes(command)) {
    recordEntry(command, process.argv[3], process.argv[4]);
} else if (command === "extrato") {
    printStatement();
} else {
    console.error(`Comando inválido: ${command}. Use "gasto", "receita" ou "extrato".`);
}

function recordEntry(type, amountText, category) {
    const amountCents = toCents(amountText);

    if (!Number.isFinite(amountCents) || amountCents <= 0) {
        console.error(`Valor inválido: "${amountText}". Exemplo: 45,90.`);
        return;
    }

    if (category === undefined) {
        console.error("Informe a categoria. Exemplo: node app.js gasto 45,90 mercado");
        return;
    }

    const entries = loadEntries();
    const entry = createEntry(type, amountCents, category);
    entries.push(entry);
    saveEntries(entries);

    const balanceCents = calculateBalance(entries);
    console.log(`Lançamento registrado: ${type} de ${formatCents(amountCents)} em ${category}`);
    console.log(`Saldo: ${formatCents(balanceCents)}`);
    if (balanceCents < 0) {
        console.warn("Atenção: seu saldo está negativo.");
    }
}

function printStatement() {
    const entries = loadEntries();
    if (entries.length === 0) {
        console.log("Nenhum lançamento ainda.");
        return;
    }

    for (const entry of entries) {
        const sign = entry.type === "gasto" ? "-" : "+";
        console.log(`${formatDate(entry.createdAt)}  ${sign} ${formatCents(entry.amountCents).padStart(12)} ${entry.category}`);
    }

    const totals = calculateTotals(entries);
    console.log(`Receitas: ${formatCents(totals.incomeCents)}`);
    console.log(`Gastos:   ${formatCents(totals.expenseCents)}`);
    console.log(`Saldo: ${formatCents(calculateBalance(entries))}`);
}

// Formats an ISO timestamp as "15/12/2026", in the local time zone.
function formatDate(isoText) {
    const date = new Date(isoText);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return `${day}/${month}/${date.getFullYear()}`;
}