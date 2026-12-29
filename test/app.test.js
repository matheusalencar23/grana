import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, read, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const APP_FILE = join(import.meta.dirname, "..", "app.js");

let tempDir;
let dataFile;

beforeEach(() => {
  tempDir = mkdtempSync(join(tmpdir(), "grana-"));
  dataFile = join(tempDir, "data.json");
});

afterEach(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

function runApp(...args) {
  return spawnSync(process.execPath, [APP_FILE, ...args], {
    encoding: "utf8",
    env: { ...process.env, GRANA_FILE: dataFile },
  });
}

test("records entries and keeps the balance between runs", () => {
  runApp("receita", "100", "salário");
  const result = runApp("gasto", "45,90", "mercado");

  assert.equal(result.status, 0);
  assert.match(result.stdout, /Saldo: R\$\s54,10/);
});

const validCommands = [
  ["extrato", "--mes=11/2026", "--categoria=mercado", "--tipo=gasto", "--ordem=valor"],
  ["relatorio", "--tipo=receita", "--mes=11/2026"],
  ["categorias"],
  ["saldo"],
  ["ajuda"],
  ["--help"],
];

for (const args of validCommands) {
  test(`accepts: ${args.join(" ")}`, () => {
    const { status, stderr } = runApp(...args);
    assert.deepEqual({ status, stderr }, { status: 0, stderr: "" });
  });
}

const failures = [
  { args: ["gasto", "1.500", "aluguel"], status: 1, message: /Valor inválido: "1\.500"/ },
  { args: ["gasto", "10"], status: 1, message: /Informe a categoria/ },
  { args: ["extrato", "--ordem=x"], status: 1, message: /Ordem inválida/ },
  { args: ["saldo", "agora"], status: 2, message: /Argumentos demais/ },
  { args: ["relatorio", "--foo"], status: 2, message: /Opção inválida/ },
  { args: ["abacaxi"], status: 2, message: /Comando desconhecido/ },
];

for (const { args, status, message } of failures) {
  test(`fails with ${status}: ${args.join(" ")}`, () => {
    const result = runApp(...args);
    assert.equal(result.status, status);
    assert.match(result.stderr, message);
  });
}

for (const text of ["[{", "{}"]) {
  test(`reports a corrupted data file whithout changing it: ${text}`, () => {
    writeFileSync(dataFile, text);
    const result = runApp("gasto", "10", "mercado");

    assert.equal(result.status, 1);
    assert.match(result.stderr, /corrompido/);
    assert.equal(readFileSync(dataFile, "utf8"), text);
  });
}

const salary = {
  id: "aaaa1111",
  type: "receita",
  amountCents: 300000,
  category: "salário",
  createdAt: "2026-12-22T01:36:06.094Z",
};

const bakery = {
  id: "aaaa2222",
  type: "gasto",
  amountCents: 1200,
  category: "padaria",
  createdAt: "2026-12-22T01:36:27.247Z",
};

function writeEntries(entries) {
  writeFileSync(dataFile, JSON.stringify(entries));
}

function readEntries() {
  return JSON.parse(readFileSync(dataFile, "utf8"));
}

test("removes only the entry with the given id", () => {
  writeEntries([salary, bakery]);
  const { status, stderr } = runApp("remover", "aaaa2222");

  assert.deepEqual({ status, stderr }, { status: 0, stderr: "" });
  assert.deepEqual(readEntries(), [salary]);
});

const removeFailures = [
  { name: "a missing id", args: [], message: /Informe o id\./ },
  { name: "an unknown id", args: ["aaaa3333"], message: /Nenhum lançamento com o id "aaaa3333"/ },
  { name: "an ambiguous id", args: ["aaaa"], message: /serve para 2 lançamentos/ },
];

for (const { name, args, message } of removeFailures) {
  test(`remover refuses ${name} and keeps the file`, () => {
    writeEntries([salary, bakery]);
    const result = runApp("remover", ...args);

    assert.equal(result.status, 1);
    assert.match(result.stderr, message);
    assert.deepEqual(readEntries(), [salary, bakery]);
  });
}