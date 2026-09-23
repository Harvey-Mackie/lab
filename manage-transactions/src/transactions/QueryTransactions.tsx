import { useMemo } from "react";
import {
  ManageTransactions,
  type ManageTransactionsProps,
} from "./ManageTransactions";
import {
  adaptTransactionQueryResult,
  type TransactionQueryResult,
} from "./transaction-query-adapter";

export type QueryTransactionsProps = Omit<
  ManageTransactionsProps<string>,
  "rows" | "partialMessage" | "selectionScope"
> & {
  result: TransactionQueryResult | null;
};

/** Plug in the existing getTransactions() result; fetching and all account concerns stay in the host. */
export function QueryTransactions({
  result,
  error,
  ...props
}: QueryTransactionsProps) {
  const mapped = useMemo<
    Pick<ManageTransactionsProps<string>, "rows" | "error" | "partialMessage">
  >(() => {
    try {
      return result ? adaptTransactionQueryResult(result) : { rows: [] };
    } catch (cause) {
      return {
        rows: [],
        error:
          cause instanceof Error ? cause.message : "Invalid transaction data.",
      };
    }
  }, [result]);
  return (
    <ManageTransactions
      {...props}
      {...mapped}
      error={error || mapped.error}
      selectionScope={result}
    />
  );
}
