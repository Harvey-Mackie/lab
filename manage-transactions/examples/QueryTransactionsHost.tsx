import {
  QueryTransactions,
  type QueryTransactionsProps,
} from "../src/portable";

type QueryTransactionsHostProps = Pick<
  QueryTransactionsProps,
  "result" | "loading" | "error" | "onRetry"
> & {
  workspaceKey: string;
};

/** Pass the existing getTransactions() hook's result and request state here.
 * Keep fetching, authorisation and business actions in the host application.
 */
export function QueryTransactionsHost({
  workspaceKey,
  result,
  loading,
  error,
  onRetry,
}: QueryTransactionsHostProps) {
  return (
    <QueryTransactions
      key={workspaceKey}
      result={result}
      loading={loading}
      error={error}
      onRetry={onRetry}
    />
  );
}
