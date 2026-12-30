import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMonth } from "../src/dates.ts";
import { ValidationError } from "../src/errors.ts";

test("parseMonth converts mm/yyyy into an object { month, year } ", () => {
  assert.deepEqual(parseMonth("11/2026"), { month: 11, year: 2026 });
  assert.deepEqual(parseMonth("1/2026"), { month: 1, year: 2026 });
});

const invalidDates = [
  "13/2026",
  "0/2026",
  "11/1999",
  "11",
  "11/2026/1",
  "abc",
  "",
  "1e1/2026",
  "0x0B/2026",
  "011/2026",
];

for (const dateText of invalidDates) {
  test(`parseMonth rejects ${JSON.stringify(dateText)}`, () => {
    assert.throws(() => parseMonth(dateText), ValidationError);
  });
}
