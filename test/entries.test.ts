import test from "node:test";
import { isEntry, type Entry } from "../src/entries.ts";
import assert from "node:assert/strict";

const valid: Entry = {
  id: "aaaa1111",
  type: "gasto",
  amountCents: 4590,
  category: "mercado",
  createdAt: "2026-12-22T01:36:06.094Z",
};

test("isEntry accepts a valid entry", () => {
  assert.equal(isEntry(valid), true);
});

const invalidValues: unknown[] = [
  null,
  "gasto",
  {},
  { ...valid, id: 1 },
  { ...valid, type: "abacaxi" },
  { ...valid, amountCents: "4590" },
  { ...valid, amountCents: 45.9 },
  { ...valid, amountCents: 0 },
  { ...valid, category: undefined },
  { ...valid, createdAt: "ontem" },
];

for (const value of invalidValues) {
  test(`isEntry rejects ${JSON.stringify(value)}`, () => {
    assert.equal(isEntry(value), false);
  });
}
