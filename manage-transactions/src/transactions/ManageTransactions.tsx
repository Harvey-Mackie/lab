import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import {
  emptyFilters,
  deriveTransactionFilterOptions,
  type Transaction,
  type TransactionId,
} from "./data";
import {
  applyFilters,
  clearFilter,
  getDateFilterError,
  getFilterChips,
  formatPennies,
  netTotal,
} from "./model";
import {
  defaultColumns,
  validateViewSettings,
  type ViewSettings,
} from "./views";
import { TransactionTable } from "./TransactionTable";
import {
  TableCustomization,
  type SavedViewsAdapter,
} from "./TableCustomization";
import "./manage-transactions.css";

export type ManageTransactionsProps<Id extends TransactionId = TransactionId> =
  {
    /** Complete authorised result set. Filtering and sorting run on these rows only. */
    rows: readonly Transaction<Id>[];
    loading?: boolean;
    error?: string;
    /** Keep incomplete results visible, with an explicit warning rather than full-result counts. */
    partialMessage?: string;
    /** Change this for a new result whose row IDs are only meaningful within that result. */
    selectionScope?: unknown;
    onRetry?: () => void;
    onOpenTransaction?: (id: Id) => void;
    /** Read once on mount; remount with a new key when changing workspaces. */
    initialSettings?: ViewSettings;
    /** Omit until the host has a real saved-views service. No implicit storage. */
    savedViews?: SavedViewsAdapter;
    /** The host owns permission checks, confirmations and transaction mutations. */
    renderActions?: (selection: {
      selectedRows: Transaction<Id>[];
      clearSelection: () => void;
    }) => ReactNode;
  };

/** Option E: a storage-free table module. The host owns data and business actions. */
export function ManageTransactions<Id extends TransactionId = TransactionId>({
  rows,
  loading = false,
  error,
  partialMessage,
  selectionScope,
  onRetry,
  onOpenTransaction,
  initialSettings,
  savedViews,
  renderActions,
}: ManageTransactionsProps<Id>) {
  const titleId = useId();
  const [view, setView] = useState<ViewSettings>(() =>
    initialSettings
      ? validateViewSettings(initialSettings)
      : {
          filters: { ...emptyFilters },
          sortKey: "original",
          sortDirection: "asc",
          columns: defaultColumns.map((column) => ({ ...column })),
        },
  );
  const [selection, setSelection] = useState(() => ({
    scope: selectionScope,
    ids: new Set<Id>(),
  }));
  const selectedIds =
    selection.scope === selectionScope ? selection.ids : new Set<Id>();
  function setSelectedIds(update: Set<Id> | ((current: Set<Id>) => Set<Id>)) {
    setSelection((current) => {
      const ids =
        current.scope === selectionScope ? current.ids : new Set<Id>();
      return {
        scope: selectionScope,
        ids: typeof update === "function" ? update(ids) : update,
      };
    });
  }
  const filterOptions = useMemo(
    () => deriveTransactionFilterOptions(rows),
    [rows],
  );
  const visible = useMemo(
    () => applyFilters(rows, view.filters, view.sortKey, view.sortDirection),
    [rows, view],
  );
  const visibleIds = new Set(visible.map((row) => row.id));
  const selected = rows.filter((row) => selectedIds.has(row.id));
  const hiddenCount = selected.filter((row) => !visibleIds.has(row.id)).length;
  const chips = getFilterChips(view.filters);
  const dateError = getDateFilterError(view.filters);

  useEffect(() => {
    const available = new Set(rows.map((row) => row.id));
    setSelectedIds((current) => {
      const next = loading
        ? new Set<Id>()
        : new Set([...current].filter((id) => available.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [rows, loading, selectionScope]);

  function toggleSelection(id: Id) {
    setSelectedIds((current) => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelectedIds((current) => {
      const next = new Set(current);
      const remove = visible.every((row) => current.has(row.id));
      visible.forEach((row) =>
        remove ? next.delete(row.id) : next.add(row.id),
      );
      return next;
    });
  }

  // ponytail: accept loaded rows and host actions; don't add another fetch or permissions layer.
  return (
    <section
      className="manage-transactions"
      aria-labelledby={titleId}
      aria-busy={loading && !error}
    >
      <header className="readonly-page-header">
        <h1 id={titleId}>Manage Transactions</h1>
        <TableCustomization
          settings={view}
          onChange={setView}
          savedViews={savedViews}
          disabled={loading || Boolean(error)}
        />
      </header>
      {error ? (
        <div className="readonly-state" role="alert">
          <strong>Transactions could not be loaded.</strong>
          <p>{error}</p>
          {onRetry ? (
            <button
              type="button"
              className="secondary-button"
              onClick={onRetry}
            >
              Try again
            </button>
          ) : null}
        </div>
      ) : loading ? (
        <p className="readonly-state" role="status">
          Loading transactions…
        </p>
      ) : (
        <>
          {partialMessage && (
            <div className="partial-result-warning" role="alert">
              <strong>Partial results</strong>
              <p>{partialMessage}</p>
              {onRetry && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={onRetry}
                >
                  Retry loading all transactions
                </button>
              )}
            </div>
          )}
          <div className="selection-bar">
            <div className="selection-summary" role="status">
              <strong>
                {selected.length} transactions selected · Net total:{" "}
                {formatPennies(netTotal(selected))}
              </strong>
              {hiddenCount > 0 ? (
                <span>
                  {hiddenCount} selected{" "}
                  {hiddenCount === 1 ? "row is" : "rows are"} hidden by filters.
                </span>
              ) : null}
            </div>
            {selected.length > 0 ? (
              <button type="button" onClick={() => setSelectedIds(new Set())}>
                Clear selection
              </button>
            ) : null}
            {renderActions?.({
              selectedRows: selected,
              clearSelection: () => setSelectedIds(new Set()),
            })}
          </div>
          <div className="table-panel">
            {dateError ? (
              <p className="filter-error" role="alert">
                {dateError}
              </p>
            ) : null}
            {rows.length === 0 ? (
              <p className="readonly-state">No transactions supplied.</p>
            ) : (
              <TransactionTable
                transactions={visible}
                selectedIds={selectedIds}
                onToggleSelection={toggleSelection}
                onToggleAll={toggleAll}
                filters={view.filters}
                filterOptions={filterOptions}
                onFiltersChange={(filters) =>
                  setView((current) => ({ ...current, filters }))
                }
                sortKey={view.sortKey}
                sortDirection={view.sortDirection}
                onSortKeyChange={(sortKey) =>
                  setView((current) => ({ ...current, sortKey }))
                }
                onSortDirectionChange={(sortDirection) =>
                  setView((current) => ({ ...current, sortDirection }))
                }
                columns={view.columns}
                onColumnsChange={(columns) =>
                  setView((current) => ({ ...current, columns }))
                }
                onOpenTransaction={onOpenTransaction}
              />
            )}
            {chips.length > 0 ? (
              <div className="baseline-filter-summary">
                <div className="filter-chips">
                  {chips.map((chip) => (
                    <button
                      type="button"
                      key={chip.key}
                      aria-label={`Remove ${chip.label} filter`}
                      onClick={() =>
                        setView((current) => ({
                          ...current,
                          filters: clearFilter(current.filters, chip.key),
                        }))
                      }
                    >
                      {chip.label}: {chip.value} ×
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setView((current) => ({
                      ...current,
                      filters: { ...emptyFilters },
                    }))
                  }
                >
                  Clear filters
                </button>
              </div>
            ) : null}
          </div>
          <footer className="readonly-footer" role="status">
            Showing {visible.length} of {rows.length} supplied transactions
            {partialMessage ? " · Partial results only" : ""}
          </footer>
        </>
      )}
    </section>
  );
}
