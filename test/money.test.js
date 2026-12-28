import { test } from "node:test";
import assert from "node:assert/strict";
import { toCents, formatCents } from "../src/money.js";
import { ValidationError } from "../src/errors.js";

test("toCents converts reais into integer cents", () => {
  assert.equal(toCents("45,90"), 4590);
  assert.equal(toCents("45.90"), 4590);
  assert.equal(toCents("45,9"), 4590);
  assert.equal(toCents("45"), 4500);
});

test("formatCents formats cents as Brazilian currency", () => {
  assert.equal(formatCents(4590), "R$\u00a045,90");
  assert.equal(formatCents(350000), "R$\u00a03.500,00");
  assert.equal(formatCents(-4590), "-R$\u00a045,90");
});

const invalidAmounts = ["", "abc", "1.500", "45,999", "1e3", "0x10", "-45,90", undefined];

for (const text of invalidAmounts) {
  test(`toCents rejects ${JSON.stringify(text)}`, () => {
    assert.throws(() => toCents(text), ValidationError);
  });
}

test("toCents tells a missing amount from an invalid one", () => {
  assert.throws(() => toCents(undefined), { message: "Informe o valor. Exemplo: 45,90" });
  assert.throws(() => toCents("abc"), { message: 'Valor inválido: "abc". Exemplo: 45,90' });
});