import assert from "node:assert/strict";
import { test } from "node:test";
import {
  adaptTransactionQueryResult,
  type TransactionQueryResult,
} from "./transaction-query-adapter.ts";

const result: TransactionQueryResult = {
  rows: [
    {
      id: "0001",
      recId: "Reconciliation A",
      type: "L",
      sign: "DR",
      amount: "120.30",
      valueDate: "23/09/2026",
      exceptionStatus: "AWAITING_ALLOCATION",
      assignedTeam: "Host team",
    },
  ],
  continuationToken: null,
  hasMore: false,
  isPartial: false,
  partialMessage: null,
};

test("adapts the photographed mapped API contract without mutating or coercing row IDs", () => {
  const before = JSON.stringify(result);
  const adapted = adaptTransactionQueryResult(result);
  assert.equal(adapted.rows[0].id, "0001");
  assert.equal(adapted.rows[0].reconciliationName, "Reconciliation A");
  assert.equal(adapted.rows[0].amount, 120.3);
  assert.equal(adapted.rows[0].type, "L");
  assert.equal(adapted.rows[0].ref1, "");
  assert.equal(adapted.rows[0].exceptionStatus, "AWAITING_ALLOCATION");
  assert.equal(adapted.partialMessage, undefined);
  assert.equal(JSON.stringify(result), before);
});

test("retains partial-result warning even when hasMore is false", () => {
  assert.equal(
    adaptTransactionQueryResult({
      ...result,
      isPartial: true,
      partialMessage: "Retry remaining results.",
    }).partialMessage,
    "Retry remaining results.",
  );
  assert.match(
    adaptTransactionQueryResult({ ...result, isPartial: true }).partialMessage!,
    /partial/,
  );
  assert.match(
    adaptTransactionQueryResult({ ...result, hasMore: true }).partialMessage!,
    /partial/,
  );
});

test("rejects malformed amounts, signs, dates and duplicate IDs before showing data", () => {
  for (const amount of [
    undefined,
    "",
    " ",
    "NaN",
    "Infinity",
    "-10",
    "1,000.00",
    "12.345",
    "9007199254740991",
    "90071992547409.90",
    "70368744177664.01",
  ]) {
    assert.throws(() =>
      adaptTransactionQueryResult({
        ...result,
        rows: [{ ...result.rows[0], amount }],
      }),
    );
  }
  assert.throws(
    () =>
      adaptTransactionQueryResult({
        ...result,
        rows: [{ ...result.rows[0], sign: "DEBIT" }],
      }),
    /sign/,
  );
  assert.throws(
    () =>
      adaptTransactionQueryResult({
        ...result,
        rows: [{ ...result.rows[0], valueDate: "2026-02-30" }],
      }),
    /calendar/,
  );
  assert.throws(
    () =>
      adaptTransactionQueryResult({
        ...result,
        rows: [{ ...result.rows[0], valueDate: "2026-09-23T00:00:00Z" }],
      }),
    /calendar/,
  );
  assert.throws(
    () =>
      adaptTransactionQueryResult({
        ...result,
        rows: [result.rows[0], result.rows[0]],
      }),
    /distinct/,
  );
});

test("missing optional display fields stay blank; original host metadata is not exported into rows", () => {
  const hostRow = {
    id: "1",
    sign: "CR",
    amount: "0.00",
    lastComment: "kept in host",
    processGroup: "host category",
  };
  const row = adaptTransactionQueryResult({ ...result, rows: [hostRow] })
    .rows[0];
  assert.equal(row.valueDate, "");
  assert.equal(row.reconciliationName, "");
  assert.equal(row.amount, 0);
  assert.ok(!Object.hasOwn(row, "lastComment"));
  assert.equal(hostRow.lastComment, "kept in host");
});
