// Grana: personal finance tracker for the terminal.
// Usage: run "node app.js ajuda" (the help is generated from the command map).
import { toCents, formatCents } from "./src/money.js";
import { loadEntries, saveEntries } from "./src/storage.js";
import { createEntry, calculateBalance, calculateTotals } from "./src/entries.js";

const ExitCode = Object.freeze({ OK: 0, FAILURE: 1, USAGE: 2 });
const commands = {
  gasto: {
    usage: "gasto <valor> <categoria>",
    description: "registra um gasto",
    run: ([amountText, category]) => recordEntry("gasto", amountText, category),
    maxArgs: 2,
  },
  receita: {
    usage: "receita <valor> <categoria>",
    description: "registra uma receita",
    run: ([amountText, category]) => recordEntry("receita", amountText, category),
    maxArgs: 2,
  },
  extrato: {
    usage: "extrato",
    description: "lista os lançamentos e os totais",
    run: printStatement,
  },
  saldo: {
    usage: "saldo",
    description: "mostra o saldo atual",
    run: () => printBalance(loadEntries()),
  },
  remover: {
    usage: "remover <id>",
    description: "remove um lançamento pelo id do extrato",
    run: ([idText]) => removeEntry(idText),
    maxArgs: 1,
  },
  ajuda: {
    usage: "ajuda",
    description: "mostra esta ajuda",
    run: printHelp,
  },
};

const auxCommands = {
  "-h": "ajuda",
  "--help": "ajuda",
};

const [typedName = "ajuda", ...args] = process.argv.slice(2);
const commandName = Object.hasOwn(auxCommands, typedName) ? auxCommands[typedName] : typedName;

if (Object.hasOwn(commands, commandName)) {
  const command = commands[commandName];
  const maxArgs = command.maxArgs ?? 0;
  if (args.length > maxArgs) {
    console.error(`Argumentos demais para "${commandName}". Uso: node app.js ${command.usage}`);
    process.exitCode = ExitCode.USAGE;
  } else {
    process.exitCode = command.run(args) ?? ExitCode.OK;
  }
} else {
  console.error(`Comando desconhecido: "${commandName}".`);
  console.error('Use "node app.js ajuda" para ver os comandos.');
  process.exitCode = ExitCode.USAGE;
}

function recordEntry(type, amountText, category) {
  const amountCents = toCents(amountText);

  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    console.error(`Valor inválido: "${amountText}". Exemplo: 45,90`);
    return ExitCode.FAILURE;
  }

  const categoryName = category?.trim();
  if (!categoryName) {
    console.error("Informe a categoria. Exemplo: node app.js gasto 45,90 mercado");
    return ExitCode.FAILURE;
  }

  const entries = loadEntries();
  const entry = createEntry(type, amountCents, categoryName);
  entries.push(entry);
  saveEntries(entries);

  console.log(`Lançamento registrado: ${type} de ${formatCents(amountCents)} em ${categoryName}`);
  printBalance(entries);
}

function printStatement() {
  const entries = loadEntries();
  if (entries.length === 0) {
    console.log("Nenhum lançamento ainda.");
    return;
  }

  for (const entry of entries) {
    const sign = entry.type === "gasto" ? "-" : "+";
    console.log(`${entry.id.slice(0, 8)}  ${formatDate(entry.createdAt)}  ${sign} ${formatCents(entry.amountCents).padStart(12)}  ${entry.category}`);
  }

  const totals = calculateTotals(entries);
  console.log(`Receitas: ${formatCents(totals.incomeCents)}`);
  console.log(`Gastos:   ${formatCents(totals.expenseCents)}`);
  printBalance(entries);
}

function printBalance(entries) {
  const balanceCents = calculateBalance(entries);
  console.log(`Saldo: ${formatCents(balanceCents)}`);
  if (balanceCents < 0) {
    console.warn("Atenção: seu saldo está negativo.");
  }
}

function removeEntry(idText) {
  const idPrefix = idText?.trim().toLowerCase();
  if (!idPrefix) {
    console.error("Informe o id. Veja os ids no extrato: node app.js extrato");
    return ExitCode.FAILURE;
  }

  const entries = loadEntries();
  const matchIndexes = [];
  for (const [index, entry] of entries.entries()) {
    if (entry.id.startsWith(idPrefix)) {
      matchIndexes.push(index);
    }
  }

  if (matchIndexes.length === 0) {
    console.error(`Nenhum lançamento com o id "${idPrefix}".`);
    return ExitCode.FAILURE;
  }

  if (matchIndexes.length > 1) {
    console.error(`O id "${idPrefix}" serve para ${matchIndexes.length} lançamentos. Digite mais caracteres.`);
    return ExitCode.FAILURE;
  }

  const [removed] = entries.splice(matchIndexes[0], 1);
  saveEntries(entries);
  console.log(`Removido: ${removed.type} de ${formatCents(removed.amountCents)} em ${removed.category} (${formatDate(removed.createdAt)})`);
  printBalance(entries);
}

function printHelp() {
  console.log("Grana: controle financeiro no terminal\n");
  console.log("Uso: node app.js <comando> [argumentos]\n");
  for (const command of Object.values(commands)) {
    console.log(`  ${command.usage.padEnd(30)}${command.description}`);
  }

  console.log("\nAtalhos:");
  for (const [auxCommand, target] of Object.entries(auxCommands)) {
    console.log(`  ${auxCommand.padEnd(30)}o mesmo que "${target}"`);
  }
}

// Formats an ISO timestamp as "15/12/2026", in the local time zone.
function formatDate(isoText) {
  const date = new Date(isoText);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${date.getFullYear()}`;
}