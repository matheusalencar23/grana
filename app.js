// Grana: personal finance tracker for the terminal.
// Usage: node app.js <gasto|receita> <amount> <category>

const VALID_TYPES = ["gasto", "receita"];
const INITIAL_BALANCE_CENTS = 0;

const type = process.argv[2];
const amountText = process.argv[3];
const category = process.argv[4];

// Converts "45,90" into 4590. Money is always stored in integer cents.
function toCents(text) {
  if (typeof text !== "string") return NaN;
  const amount = Number(text.replace(",", "."));
  return Math.round(amount * 100);
}

// Formats 4590 as "R$ 45,90" and -4590 as "R$ -45,90".
function formatCents(cents) {
    const sign = cents < 0 ? "-" : "";
    const absolute = Math.abs(cents);
    const whole = Math.trunc(absolute / 100);
    const fraction = String(absolute % 100).padStart(2, "0");
    return `R$ ${sign}${whole},${fraction}`;
}

const amountCents = toCents(amountText);

if (!VALID_TYPES.includes(type)) {
    console.error(`Tipo inválido: "${type}". Use "gasto" ou "receita".`);
} else if (!Number.isFinite(amountCents) || amountCents <= 0) {
    console.error(`Valor inválido: "${amountText}". Exemplo: 45,90`);
} else if (category === undefined) {
    console.error("Informe a categoria. Exemplo: node app.js gasto 45,90 mercado");
}else {
    let balanceCents = INITIAL_BALANCE_CENTS;

    if (type === "gasto") {
        balanceCents -= amountCents;
    } else {
        balanceCents += amountCents;
    }

    console.log(`Lançamento registrado: ${type} de ${formatCents(amountCents)} em ${category}`);
    console.log(`Saldo: ${formatCents(balanceCents)}`);
}