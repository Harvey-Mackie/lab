import type { Transaction } from "./data.ts";
import { toIsoDate } from "./model.ts";

/** Mapped output of transactionQueryApi.getTransactions, NOT the raw columns/rows wire response.
 * Observed in IMG_3212–3217. Extra host fields remain on the original result.
 */
export type QueryTransaction = {
  id: string;
  recId?: string;
  type?: string;
  sign?: string;
  amount?: string;
  valueDate?: string;
  ref1?: string;
  ref2?: string;
  ref3?: string;
  ref4?: string;
  exceptionStatus?: string;
  assignedTeam?: string;
};

export type TransactionQueryResult = {
  rows: readonly QueryTransaction[];
  continuationToken: string | null;
  hasMore: boolean;
  isPartial: boolean;
  partialMessage: string | null;
};

function optionalText(value: unknown, field: string): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string")
    throw new Error(`Invalid transaction ${field}.`);
  return value;
}

/** No network or pagination here: keep the host's existing validated API client. */
export function adaptTransactionQueryResult(result: TransactionQueryResult): {
  rows: Transaction<string>[];
  partialMessage?: string;
} {
  if (
    !result ||
    !Array.isArray(result.rows) ||
    typeof result.isPartial !== "boolean" ||
    typeof result.hasMore !== "boolean"
  ) {
    throw new Error("Invalid transaction query result.");
  }
  const ids = new Set<string>();
  const rows = result.rows.map((row): Transaction<string> => {
    if (
      !row ||
      typeof row.id !== "string" ||
      !row.id.trim() ||
      ids.has(row.id)
    ) {
      throw new Error("Transaction rows require distinct, non-empty IDs.");
    }
    ids.add(row.id);
    if (row.sign !== "DR" && row.sign !== "CR")
      throw new Error("Unsupported transaction sign.");
    const amountText = optionalText(row.amount, "amount").trim();
    // Reject missing/ambiguous values instead of turning empty text into zero or rounding away precision.
    if (!/^\d+(?:\.\d{1,2})?$/.test(amountText))
      throw new Error(
        "Transaction amounts must be non-negative decimal strings with at most two decimal places.",
      );
    const amount = Number(amountText);
    if (
      !Number.isFinite(amount) ||
      !Number.isSafeInteger(Math.round(amount * 100))
    )
      throw new Error("Transaction amount is outside the supported range.");
    const [major, minor = ""] = amountText.split(".");
    const exactPennies = BigInt(major) * 100n + BigInt(minor.padEnd(2, "0"));
    if (
      BigInt(Math.round(amount * 100)) !== exactPennies ||
      amount.toFixed(2) !== `${BigInt(major)}.${minor.padEnd(2, "0")}`
    )
      throw new Error(
        "Transaction amount cannot be represented without losing penny precision.",
      );
    const valueDate = optionalText(row.valueDate, "valueDate");
    if (valueDate.trim() && !toIsoDate(valueDate))
      throw new Error(
        "Transaction valueDate must be a calendar date, not a timestamp.",
      );
    return {
      id: row.id,
      reconciliationName: optionalText(row.recId, "recId"),
      type: optionalText(row.type, "type"),
      sign: row.sign,
      amount,
      valueDate,
      ref1: optionalText(row.ref1, "ref1"),
      ref2: optionalText(row.ref2, "ref2"),
      ref3: optionalText(row.ref3, "ref3"),
      ref4: optionalText(row.ref4, "ref4"),
      exceptionStatus: optionalText(row.exceptionStatus, "exceptionStatus"),
      assignedTeam: optionalText(row.assignedTeam, "assignedTeam"),
    };
  });
  // The photographed API deliberately sets hasMore:false even when returning partial results.
  const partial = result.isPartial || result.hasMore;
  return {
    rows,
    partialMessage: partial
      ? optionalText(result.partialMessage, "partialMessage").trim() ||
        "Showing partial transaction results. Retry to load all transactions."
      : undefined,
  };
}
