// Grana: personal finance tracker for the terminal.
// Usage: run "node app.ts ajuda" (the help is generated from the command map).
import { toCents, formatCents } from "./src/money.ts";
import { loadEntries, saveEntries } from "./src/storage.ts";
import {
  createEntry,
  calculateBalance,
  calculateTotals,
  compareByDate,
  compareByValue,
  type Entry,
  type EntryType,
  isEntryType,
} from "./src/entries.ts";
import { parseMonth, formatDate } from "./src/dates.ts";
import { byCategory, byMonth, byEntryType, matchesAll, type Filter } from "./src/filters.ts";
import { readOption, hasUnknownOption } from "./src/options.ts";
import { buildReport, formatShare, listCategories } from "./src/reports.ts";
import { AppError, UsageError, ValidationError } from "./src/errors.ts";

const ExitCode = Object.freeze({ FAILURE: 1, USAGE: 2 });

interface Command {
  usage: string;
  description: string;
  maxArgs: number;
  run: (args: string[]) => void;
}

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
    maxArgs: 2,
  },
  categorias: {
    usage: "categorias",
    description: "lista as categorias já usadas",
    run: printCategories,
    maxArgs: 0,
  },
  saldo: {
    usage: "saldo",
    description: "mostra o saldo atual",
    run: () => printBalance(loadEntries()),
    maxArgs: 0,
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
    maxArgs: 0,
  },
} satisfies Record<string, Command>;

type CommandName = keyof typeof commands;

const auxCommands: Record<string, CommandName> = {
  "-h": "ajuda",
  "--help": "ajuda",
};

const sortOrders: Record<string, (a: Entry, b: Entry) => number> = {
  data: compareByDate,
  valor: compareByValue,
};

function isCommandName(name: string): name is CommandName {
  return Object.hasOwn(commands, name);
}

try {
  runCommand(process.argv.slice(2));
} catch (error) {
  if (!(error instanceof AppError)) throw error;
  console.error(error.message);
  if (process.env.GRANA_DEBUG) console.error(error);
  process.exitCode = error instanceof UsageError ? ExitCode.USAGE : ExitCode.FAILURE;
}

function runCommand([typedName = "ajuda", ...args]: string[]): void {
  const commandName = Object.hasOwn(auxCommands, typedName) ? auxCommands[typedName] : typedName;
  if (!commandName || !isCommandName(commandName)) {
    throw new UsageError(`Comando desconhecido: "${typedName}".\nUse "node app.ts ajuda" para ver os comandos.`);
  }

  const command = commands[commandName];
  if (args.length > command.maxArgs) {
    throw new UsageError(`Argumentos demais para "${commandName}". Uso: node app.ts ${command.usage}`);
  }

  command.run(args);
}

function recordEntry(type: EntryType, amountText: string | undefined, category: string | undefined): void {
  const entry = createEntry(type, toCents(amountText), category);
  const entries = [...loadEntries(), entry];
  saveEntries(entries);

  console.log(`Lançamento registrado: ${type} de ${formatCents(entry.amountCents)} em ${entry.category}`);
  printBalance(entries);
}

// Reads --tipo. Throws ValidationError if it is neither gasto nor receita.
function readEntryType(args: string[]): EntryType | undefined {
  const text = readOption(args, "tipo");
  if (text === undefined) return undefined;

  const type = text.trim().toLowerCase();
  if (!isEntryType(type)) {
    throw new ValidationError(`Tipo inválido: "${text}". Use gasto ou receita.`);
  }

  return type;
}

// Returns the list of filters, or Throws ValidationError if an option is invalid.
function buildFilters(args: string[]): Filter[] {
  const filters: Filter[] = [];
  const category = readOption(args, "categoria");
  if (category !== undefined) {
    filters.push(byCategory(category));
  }

  const monthText = readOption(args, "mes");
  if (monthText !== undefined) {
    filters.push(byMonth(parseMonth(monthText)));
  }

  const entryType = readEntryType(args);
  if (entryType !== undefined) {
    filters.push(byEntryType(entryType));
  }

  return filters;
}

function printStatement(args: string[]): void {
  if (hasUnknownOption(args, ["mes", "categoria", "tipo", "ordem"])) {
    throw new UsageError(`Opção inválida. Uso: node app.ts ${commands.extrato.usage}`);
  }

  const filters = buildFilters(args);

  const orderText = readOption(args, "ordem") ?? "data";
  const order = orderText.trim().toLowerCase();
  if (!Object.hasOwn(sortOrders, order)) {
    throw new ValidationError(`Ordem inválida: "${orderText}". Use ${Object.keys(sortOrders).join(" ou ")}.`);
  }

  const entries = loadEntries().filter(matchesAll(filters)).toSorted(sortOrders[order]);
  if (entries.length === 0) {
    console.log("Nenhum lançamento encontrado.");
    return;
  }

  for (const entry of entries) {
    const sign = entry.type === "gasto" ? "-" : "+";
    console.log(
      `${entry.id.slice(0, 8)}  ${formatDate(entry.createdAt)}  ${sign} ${formatCents(entry.amountCents).padStart(12)}  ${entry.category}`,
    );
  }

  const totals = calculateTotals(entries);
  console.log(`Receitas: ${formatCents(totals.incomeCents)}`);
  console.log(`Gastos:   ${formatCents(totals.expenseCents)}`);
  if (filters.length === 0) {
    printBalance(entries);
  }
}

function printReport(args: string[]): void {
  if (hasUnknownOption(args, ["mes", "tipo"])) {
    throw new UsageError(`Opção inválida. Uso: node app.ts ${commands.relatorio.usage}`);
  }

  const filters = buildFilters(args);
  const type = readEntryType(args) ?? "gasto";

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
    console.log(
      `${category.padEnd(width)}  ${String(count).padStart(3)}x  ${formatCents(cents).padStart(12)}  ${formatShare(share).padStart(6)}`,
    );
  }
  console.log(`${"Total".padEnd(width)}  ${String(totalCounts).padStart(3)}x  ${formatCents(totalCents).padStart(12)}`);
}

function printCategories(): void {
  for (const category of listCategories(loadEntries())) {
    console.log(category);
  }
}

function printBalance(entries: Entry[]): void {
  const balanceCents = calculateBalance(entries);
  console.log(`Saldo: ${formatCents(balanceCents)}`);
  if (balanceCents < 0) {
    console.warn("Atenção: seu saldo está negativo.");
  }
}

function removeEntry(idText: string | undefined): void {
  const idPrefix = idText?.trim().toLowerCase();
  if (!idPrefix) {
    throw new ValidationError("Informe o id. Veja os ids no extrato: node app.ts extrato");
  }

  const entries = loadEntries();
  const matches = entries.filter((entry) => entry.id.startsWith(idPrefix));
  const [removed] = matches;

  if (!removed) {
    throw new ValidationError(`Nenhum lançamento com o id "${idPrefix}".`);
  }

  if (matches.length > 1) {
    throw new ValidationError(`O id "${idPrefix}" serve para ${matches.length} lançamentos. Digite mais caracteres.`);
  }

  const remaining = entries.filter((entry) => entry !== removed);
  saveEntries(remaining);
  console.log(
    `Removido: ${removed.type} de ${formatCents(removed.amountCents)} em ${removed.category} (${formatDate(removed.createdAt)})`,
  );
  printBalance(remaining);
}

function printHelp(): void {
  console.log("Grana: controle financeiro no terminal\n");
  console.log("Uso: node app.ts <comando> [argumentos]\n");
  for (const command of Object.values(commands)) {
    console.log(`  ${command.usage}\n      ${command.description}`);
  }

  console.log("\nAtalhos:");
  for (const [auxCommand, target] of Object.entries(auxCommands)) {
    console.log(`  ${auxCommand.padEnd(10)}o mesmo que "${target}"`);
  }
}
