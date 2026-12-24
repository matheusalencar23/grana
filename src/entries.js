import { randomUUID } from "node:crypto";

export function createEntry(type, amountCents, category) {
    return {
        id: randomUUID(),
        type,
        amountCents,
        category,
        createdAt: new Date().toISOString() 
    };
}

export function calculateBalance(entries) {
    const totals = calculateTotals(entries);
    return totals.incomeCents - totals.expenseCents;
}

export function calculateTotals(entries) {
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
        expenseCents
    };
}

// Comparator: oldest first
export function compareByDate(a, b) {
  return Date.parse(a.createdAt) - Date.parse(b.createdAt);
}

export function compareByValue(a, b) {
  return b.amountCents - a.amountCents;
}