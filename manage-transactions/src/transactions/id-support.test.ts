import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyFilters, type Transaction, type TransactionId } from "./data.ts";
import { applyFilters, formatPennies, netTotal } from "./model.ts";

const first: Transaction<string> & { hostVersion: number } = {
  id: "00017",
  reconciliationName: "Host reconciliation",
  type: "PAYMENT",
  sign: "CR",
  amount: 12.34,
  valueDate: "2026-09-10",
  ref1: "HOST-17",
  ref2: "",
  ref3: "",
  ref4: "",
  exceptionStatus: "",
  assignedTeam: "",
  hostVersion: 3,
};

test("filtering and sorting preserve opaque string IDs, row identity and host fields", () => {
  const second = { ...first, id: "txn-uuid", amount: 1.23 };
  const rows = Object.freeze([first, second]);
  const sorted = applyFilters(rows, emptyFilters, "amount", "asc");
  assert.deepEqual(
    sorted.map((row) => row.id),
    ["txn-uuid", "00017"],
  );
  assert.equal(sorted[1], first);
  assert.equal(sorted[1].hostVersion, 3);
  assert.deepEqual(
    rows.map((row) => row.id),
    ["00017", "txn-uuid"],
  );
  assert.equal(
    applyFilters(
      rows,
      { ...emptyFilters, query: "00017" },
      "original",
      "asc",
    )[0],
    first,
  );
});

test("numeric fixture IDs remain distinct from string IDs without affecting monetary totals", () => {
  const rows: readonly Transaction<TransactionId>[] = Object.freeze([
    first,
    { ...first, id: 17, sign: "DR", amount: 1.23 },
    { ...first, id: "17", sign: "DR", amount: 2.34 },
  ]);
  const selectedIds = new Set(rows.map((row) => row.id));
  assert.equal(selectedIds.size, 3);
  assert.equal(netTotal(rows), 877);
  assert.deepEqual(
    applyFilters(rows, emptyFilters, "original", "asc").map((row) => row.id),
    ["00017", 17, "17"],
  );
});

test("penny formatting keeps exact minor units throughout the safe-integer range", () => {
  assert.equal(formatPennies(0), "0.00");
  assert.equal(formatPennies(-1), "-0.01");
  assert.equal(formatPennies(-1234), "-12.34");
  assert.equal(formatPennies(100001), "1,000.01");
  assert.equal(formatPennies(Number.MAX_SAFE_INTEGER), "90,071,992,547,409.91");
  assert.equal(
    formatPennies(-Number.MAX_SAFE_INTEGER),
    "-90,071,992,547,409.91",
  );
});

test("large intermediate totals cancel exactly without losing a penny", () => {
  const largeCredit: Transaction<string> = {
    ...first,
    amount: 50_000_000_000_000,
  };
  const largeDebit: Transaction<string> = { ...largeCredit, sign: "DR" };
  assert.equal(
    netTotal([
      largeCredit,
      largeCredit,
      { ...first, amount: 0.01 },
      largeDebit,
      largeDebit,
    ]),
    1,
  );
  assert.equal(
    netTotal([{ ...first, amount: Number.MAX_SAFE_INTEGER / 100 }]),
    Number.MAX_SAFE_INTEGER,
  );
});

test("unsafe row amounts and final totals report unavailable instead of rounding", () => {
  const largeCredit: Transaction<string> = {
    ...first,
    amount: 50_000_000_000_000,
  };
  const overflow = netTotal([largeCredit, largeCredit]);
  assert.ok(Number.isNaN(overflow));
  assert.ok(
    Number.isNaN(
      netTotal([
        { ...largeCredit, sign: "DR" },
        { ...largeCredit, sign: "DR" },
      ]),
    ),
  );
  for (const amount of [NaN, Infinity, -Infinity, 100_000_000_000_000])
    assert.ok(Number.isNaN(netTotal([{ ...first, amount }])));
  for (const pennies of [
    overflow,
    Infinity,
    -Infinity,
    1.5,
    Number.MAX_SAFE_INTEGER + 1,
  ])
    assert.equal(
      formatPennies(pennies),
      "Unavailable (amount exceeds supported range)",
    );
});
