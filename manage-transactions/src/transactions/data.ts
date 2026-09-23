export type TransactionId = string | number;

export type Transaction<Id extends TransactionId = number> = {
  id: Id;
  reconciliationName: string;
  type: string;
  sign: "DR" | "CR";
  amount: number;
  valueDate: string;
  ref1: string;
  ref2: string;
  ref3: string;
  ref4: string;
  exceptionStatus: string;
  assignedTeam: string;
};

export type SortKey = Exclude<keyof Transaction, "id"> | "original";
export type SortDirection = "asc" | "desc";
export type DateOperator = "is" | "gt" | "between" | "lt";

export type FilterState = {
  query: string;
  reconciliationName: string;
  type: string;
  sign: string;
  minAmount: string;
  maxAmount: string;
  valueDate: string;
  valueDateOperator: DateOperator;
  valueDateTo: string;
  reference: string;
  ref2: string;
  ref3: string;
  ref4: string;
  exceptionStatus: string;
  assignedTeam: string;
};

export type TransactionFilterOptions = {
  types: readonly string[];
  statuses: readonly string[];
  teams: readonly string[];
};

/** Derive choices from the complete authorised data set, not the filtered table. */
export function deriveTransactionFilterOptions(
  rows: readonly Transaction<TransactionId>[],
): TransactionFilterOptions {
  const unique = (values: string[]) =>
    [...new Set(values.filter((value) => value.trim()))].sort((a, b) =>
      a.localeCompare(b),
    );
  return {
    types: unique(rows.map((row) => row.type)),
    statuses: unique(rows.map((row) => row.exceptionStatus)),
    teams: unique(rows.map((row) => row.assignedTeam)),
  };
}

export const emptyFilters: FilterState = {
  query: "",
  reconciliationName: "",
  type: "",
  sign: "",
  minAmount: "",
  maxAmount: "",
  valueDate: "",
  valueDateOperator: "is",
  valueDateTo: "",
  reference: "",
  ref2: "",
  ref3: "",
  ref4: "",
  exceptionStatus: "",
  assignedTeam: "",
};

export const columns: {
  key: Exclude<SortKey, "original"> | "select";
  label: string;
}[] = [
  { key: "select", label: "" },
  { key: "reconciliationName", label: "Rec Name" },
  { key: "type", label: "Type" },
  { key: "sign", label: "sign" },
  { key: "amount", label: "Amount" },
  { key: "valueDate", label: "Value Date" },
  { key: "ref1", label: "Ref 1" },
  { key: "ref2", label: "Ref 2" },
  { key: "ref3", label: "Ref 3" },
  { key: "ref4", label: "Ref 4" },
  { key: "exceptionStatus", label: "Exception Status" },
  { key: "assignedTeam", label: "Assigned Team" },
];

// Shared choices are domain metadata, not inferred from the demo records.
export const transactionTypes = ["", "STATEMENT", "PAYMENT", "FEE", "REVERSAL"];
export const assignedTeams = [
  "Retail Reconciliations",
  "Treasury",
  "Reconciliation Ops",
  "Payments Ops",
  "Card Operations",
];
