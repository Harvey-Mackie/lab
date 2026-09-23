import {
  ManageTransactions,
  type ManageTransactionsProps,
  type TransactionId,
} from "../src/portable";

// A compiled host integration example, not an invented getTransactionsAPI response.
// Pass the existing page's mapped rows/loading/error/refetch values into this component.
export function ManageTransactionsHost<Id extends TransactionId>({
  canReview,
  onReview,
  ...tableProps
}: ManageTransactionsProps<Id> & {
  canReview: boolean;
  onReview: (ids: Id[]) => void;
}) {
  return (
    <ManageTransactions
      {...tableProps}
      renderActions={({ selectedRows }) =>
        canReview ? (
          <button
            type="button"
            className="secondary-button"
            disabled={selectedRows.length === 0}
            onClick={() => onReview(selectedRows.map(({ id }) => id))}
          >
            Review selected
          </button>
        ) : null
      }
    />
  );
}
