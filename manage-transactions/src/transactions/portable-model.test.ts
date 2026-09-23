import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyFilters, type FilterState, type Transaction } from "./data.ts";
import {
  applyFilters,
  formatPennies,
  getDateFilterError,
  netTotal,
} from "./model.ts";

// Synthetic records only: these tests do not require screenshots or host data.
const rows: Transaction<string>[] = [
  {
    id: "synthetic-a",
    reconciliationName: "Example reconciliation",
    type: "L",
    sign: "DR",
    amount: 120.3,
    valueDate: "2026-09-10",
    ref1: "REFERENCE-ALPHA",
    ref2: "BATCH-ONE",
    ref3: "ACCOUNT-ONE",
    ref4: "DETAIL-ONE",
    exceptionStatus: "NEW",
    assignedTeam: "Example team",
  },
  {
    id: "synthetic-b",
    reconciliationName: "Example reconciliation",
    type: "S",
    sign: "CR",
    amount: 20.3,
    valueDate: "11/09/2026",
    ref1: "REFERENCE-ALPHA",
    ref2: "BATCH-TWO",
    ref3: "ACCOUNT-ONE",
    ref4: "DETAIL-TWO",
    exceptionStatus: "",
    assignedTeam: "",
  },
  {
    id: "synthetic-c",
    reconciliationName: "Another example reconciliation",
    type: "L",
    sign: "CR",
    amount: 3.05,
    valueDate: "2026-09-12",
    ref1: "REFERENCE-BETA",
    ref2: "BATCH-ONE",
    ref3: "ACCOUNT-TWO",
    ref4: "DETAIL-ONE",
    exceptionStatus: "PENDING_REVIEW",
    assignedTeam: "Example team",
  },
];

const idsFor = (changes: Partial<FilterState>) =>
  applyFilters(rows, { ...emptyFilters, ...changes }, "original", "asc").map(
    (row) => row.id,
  );

test("date greater-than and less-than exclude the boundary date", () => {
  assert.deepEqual(
    idsFor({ valueDateOperator: "gt", valueDate: "2026-09-11" }),
    ["synthetic-c"],
  );
  assert.deepEqual(
    idsFor({ valueDateOperator: "lt", valueDate: "11/09/2026" }),
    ["synthetic-a"],
  );
});

test("date between includes both endpoints and a single-day interval", () => {
  assert.deepEqual(
    idsFor({
      valueDateOperator: "between",
      valueDate: "2026-09-10",
      valueDateTo: "12/09/2026",
    }),
    ["synthetic-a", "synthetic-b", "synthetic-c"],
  );
  assert.deepEqual(
    idsFor({
      valueDateOperator: "between",
      valueDate: "2026-09-11",
      valueDateTo: "2026-09-11",
    }),
    ["synthetic-b"],
  );
});

test("incomplete and reversed intervals explain the problem and return no rows", () => {
  for (const dates of [
    { valueDate: "2026-09-10", valueDateTo: "" },
    { valueDate: "", valueDateTo: "2026-09-12" },
    { valueDate: "2026-09-12", valueDateTo: "2026-09-10" },
  ]) {
    const filters: FilterState = {
      ...emptyFilters,
      valueDateOperator: "between",
      ...dates,
    };
    assert.ok(getDateFilterError(filters));
    assert.deepEqual(applyFilters(rows, filters, "original", "asc"), []);
  }
  const inactive: FilterState = {
    ...emptyFilters,
    valueDateOperator: "between",
  };
  assert.equal(getDateFilterError(inactive), null);
  assert.deepEqual(applyFilters(rows, inactive, "original", "asc"), rows);
});

test("amount sorting is numeric and inclusive filters do not mutate the source", () => {
  const before = structuredClone(rows);
  const filters = { ...emptyFilters, minAmount: "20.30", maxAmount: "120.30" };
  const beforeFilters = { ...filters };
  assert.deepEqual(
    applyFilters(rows, filters, "amount", "asc").map((row) => row.id),
    ["synthetic-b", "synthetic-a"],
  );
  assert.deepEqual(
    applyFilters(rows, emptyFilters, "amount", "desc").map((row) => row.id),
    ["synthetic-a", "synthetic-b", "synthetic-c"],
  );
  assert.deepEqual(idsFor({ minAmount: "20.30", maxAmount: "20.30" }), [
    "synthetic-b",
  ]);
  assert.deepEqual(idsFor({ minAmount: "120.30", maxAmount: "20.30" }), []);
  assert.deepEqual(rows, before);
  assert.deepEqual(filters, beforeFilters);
});

test("selected debit and credit rows produce an exact -100.00 net total", () => {
  const selectedIds = new Set(["synthetic-a", "synthetic-b"]);
  const selectedRows = rows.filter((row) => selectedIds.has(row.id));
  assert.equal(selectedRows.length, 2);
  assert.equal(netTotal(selectedRows), -10000);
  assert.equal(formatPennies(netTotal(selectedRows)), "-100.00");
  assert.equal(formatPennies(netTotal([])), "0.00");
});

test("reference filters combine with AND and only search their own fields", () => {
  assert.deepEqual(idsFor({ reference: "reference-alpha" }), [
    "synthetic-a",
    "synthetic-b",
  ]);
  assert.deepEqual(
    idsFor({ reference: "reference-alpha", ref2: "batch-one" }),
    ["synthetic-a"],
  );
  assert.deepEqual(
    idsFor({
      reference: " reference-alpha ",
      ref2: "batch-one",
      ref3: "account-one",
      ref4: "detail-one",
    }),
    ["synthetic-a"],
  );
  assert.deepEqual(
    idsFor({ reference: "reference-alpha", ref3: "account-two" }),
    [],
  );
  assert.deepEqual(idsFor({ ref2: "REFERENCE-ALPHA" }), []);
  assert.deepEqual(idsFor({ ref3: "BATCH-ONE" }), []);
  assert.deepEqual(idsFor({ ref4: "ACCOUNT-ONE" }), []);
});
