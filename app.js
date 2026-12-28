// Grana: personal finance tracker for the terminal.
// Usage: run "node app.js ajuda" (the help is generated from the command map).
import { toCents, formatCents } from "./src/money.js";
import { loadEntries, saveEntries } from "./src/storage.js";
import { createEntry, calculateBalance, calculateTotals, compareByDate, compareByValue } from "./src/entries.js";
import { parseMonth, formatDate } from "./src/dates.js";
import { byCategory, byMonth, byEntryType, matchesAll } from "./src/filters.js";
import { readOption, hasUnknownOption } from "./src/options.js";
import { buildReport, formatShare, listCategories } from "./src/reports.js";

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
    usage: "extrato [--mes=<mm/aaaa>] [--categoria=<nome>] [--tipo=<gasto|receita>] [--ordem=<data|valor>]",
    description: "lista os lançamentos e os totais",
    run: printStatement,
    maxArgs: 4,
  },
  relatorio: {
    usage: "relatorio [--mes=<mm/aaaa>] [--tipo=<gasto|receita>]",
    description: "mostra os gastos ou as receitas por categoria",
    run: printReport,
    maxArgs: 2
  },
  categorias: {
    usage: "categorias",
    description: "lista as categorias já usadas",
    run: printCategories,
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

const sortOrders = {
  data: compareByDate,
  valor: compareByValue,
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

// Returns the list of filters, or null if an option is invalid.
function buildFilters(args) {
  const filters = [];
  const category = readOption(args, "categoria");
  if (category !== undefined) {
    filters.push(byCategory(category));
  }

  const monthText = readOption(args, "mes");
  if (monthText !== undefined) {
    const month = parseMonth(monthText);
    if (month === null) {
      console.error(`Mês inválido: "${monthText}". Exemplo: --mes=11/2026`);
      return null;
    }
    filters.push(byMonth(month));
  }

  const entryTypeText = readOption(args, "tipo");
  const entryType = entryTypeText?.trim().toLowerCase();
  if (entryType !== undefined) {
    if (entryType !== "gasto" && entryType !== "receita") {
      console.error(`Tipo inválido: "${entryTypeText}". Use gasto ou receita.`);
      return null;
    }
    filters.push(byEntryType(entryType));
  }

  return filters;
}

function printStatement(args) {
  if (hasUnknownOption(args, ["mes", "categoria", "tipo", "ordem"])) {
    console.error(`Opção inválida. Uso: node app.js ${commands.extrato.usage}`);
    return ExitCode.USAGE;
  }

  const filters = buildFilters(args);
  if (filters === null) return ExitCode.FAILURE;

  const orderText = readOption(args, "ordem") ?? "data";
  const order = orderText.trim().toLowerCase();
  if (!Object.hasOwn(sortOrders, order)) {
    console.error(`Ordem inválida: "${orderText}". Use ${Object.keys(sortOrders).join(" ou ")}.`);
    return ExitCode.FAILURE;
  }
  
  const entries = loadEntries()
    .filter(matchesAll(filters))
    .toSorted(sortOrders[order]);
  if (entries.length === 0) {
    console.log("Nenhum lançamento encontrado.");
    return;
  }

  for (const entry of entries) {
    const sign = entry.type === "gasto" ? "-" : "+";
    console.log(`${entry.id.slice(0, 8)}  ${formatDate(entry.createdAt)}  ${sign} ${formatCents(entry.amountCents).padStart(12)}  ${entry.category}`);
  }

  const totals = calculateTotals(entries);
  console.log(`Receitas: ${formatCents(totals.incomeCents)}`);
  console.log(`Gastos:   ${formatCents(totals.expenseCents)}`);
  if (filters.length === 0) {
    printBalance(entries);
  }
}

function printReport(args) {
  if (hasUnknownOption(args, ["mes", "tipo"])) {
    console.error(`Opção inválida. Uso: node app.js ${commands.relatorio.usage}`);
    return ExitCode.USAGE;
  }

  const filters = buildFilters(args);
  if (filters === null) return ExitCode.FAILURE;

  const typeText = readOption(args, "tipo") ?? "gasto";
  const type = typeText.trim().toLowerCase();

  const entries = loadEntries().filter(matchesAll(filters));
  const { rows, totalCents, totalCounts } = buildReport(entries, type);
  if (rows.length === 0) {
    console.log("Nenhum lançamento encontrado.");
    return;
  }

  const width = Math.max("Total".length, ...rows.map((row) => row.category.length));
  const title = type === "gasto" ? "Gastos" : "Receitas";
  console.log(`${title} por categoria\n`);
  for (const { category, cents, count, share } of rows) {
    console.log(`${category.padEnd(width)}  ${String(count).padStart(3)}x  ${formatCents(cents).padStart(12)}  ${formatShare(share).padStart(6)}`);
  }
  console.log(`${"Total".padEnd(width)}  ${totalCounts}x  ${formatCents(totalCents).padStart(12)}`);

}

function printCategories() {
  for (const category of listCategories(loadEntries())) {
    console.log(category);
  }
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
  const matches = entries.filter((entry) => entry.id.startsWith(idPrefix));

  if (matches.length === 0) {
    console.error(`Nenhum lançamento com o id "${idPrefix}".`);
    return ExitCode.FAILURE;
  }

  if (matches.length > 1) {
    console.error(`O id "${idPrefix}" serve para ${matches.length} lançamentos. Digite mais caracteres.`);
    return ExitCode.FAILURE;
  }

  const [removed] = matches;
  const remaining = entries.filter((entry) => entry !== removed);
  saveEntries(remaining);
  console.log(`Removido: ${removed.type} de ${formatCents(removed.amountCents)} em ${removed.category} (${formatDate(removed.createdAt)})`);
  printBalance(remaining);
}

function printHelp() {
  console.log("Grana: controle financeiro no terminal\n");
  console.log("Uso: node app.js <comando> [argumentos]\n");
  for (const command of Object.values(commands)) {
    console.log(`  ${command.usage}\n      ${command.description}`);
  }

  console.log("\nAtalhos:");
  for (const [auxCommand, target] of Object.entries(auxCommands)) {
    console.log(`  ${auxCommand.padEnd(10)}o mesmo que "${target}"`);
  }
}