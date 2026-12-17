// Money helpers. Money is always stored in integer cents.

// Converts "45,90" into 4590. Money is always stored in integer cents.
export function toCents(text) {
    if (typeof text !== "string") return NaN;
    const amount = Number(text.replace(",", "."));
    return Math.round(amount * 100);
}

// Formats 4590 as "R$ 45,90" and -4590 as "R$ -45,90".
export function formatCents(cents) {
    const sign = cents < 0 ? "-" : "";
    const absolute = Math.abs(cents);
    const whole = Math.trunc(absolute / 100);
    const fraction = String(absolute % 100).padStart(2, "0");
    return `R$ ${sign}${whole},${fraction}`;
}