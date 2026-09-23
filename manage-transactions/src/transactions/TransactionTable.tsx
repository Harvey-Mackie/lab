import { useEffect, useRef, useState } from "react";
import { ColumnResizeHandle } from "../components/ColumnResizeHandle";
import { FilterPopover } from "../components/FilterPopover";
import { Icon } from "../components/Icon";
import { ColumnFilter, filterKeyForColumn } from "./ColumnFilter";
import {
  columns as columnMetadata,
  deriveTransactionFilterOptions,
  type FilterState,
  type SortDirection,
  type SortKey,
  type Transaction,
  type TransactionId,
  type TransactionFilterOptions,
} from "./data";
import {
  defaultColumns,
  MIN_COLUMN_WIDTH,
  MAX_COLUMN_WIDTH,
  type ColumnConfig,
  type ColumnKey,
} from "./views";
import "./column-sizing.css";

export type TransactionTableProps<Id extends TransactionId = number> = {
  transactions: readonly Transaction<Id>[];
  selectedIds: Set<Id>;
  onToggleSelection: (id: Id) => void;
  onToggleAll: () => void;
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  filterOptions?: TransactionFilterOptions;
  sortKey: SortKey;
  sortDirection: SortDirection;
  onSortKeyChange: (key: SortKey) => void;
  onSortDirectionChange: (direction: SortDirection) => void;
  inline?: boolean;
  columns?: ColumnConfig;
  onColumnsChange?: (columns: ColumnConfig) => void;
  onOpenTransaction?: (id: Id) => void;
};

const columnWidths: Record<ColumnKey, number> = {
  reconciliationName: 130,
  type: 65,
  sign: 55,
  amount: 83,
  valueDate: 100,
  ref1: 140,
  ref2: 85,
  ref3: 85,
  ref4: 85,
  exceptionStatus: 135,
  assignedTeam: 115,
};

const inlineColumnWidths: Record<ColumnKey, number> = {
  reconciliationName: 175,
  type: 130,
  sign: 85,
  amount: 160,
  valueDate: 215,
  ref1: 155,
  ref2: 130,
  ref3: 130,
  ref4: 130,
  exceptionStatus: 170,
  assignedTeam: 170,
};

export function TransactionTable<Id extends TransactionId = number>({
  transactions,
  selectedIds,
  onToggleSelection,
  onToggleAll,
  filters,
  onFiltersChange,
  filterOptions,
  sortKey,
  sortDirection,
  onSortKeyChange,
  onSortDirectionChange,
  inline = false,
  columns: columnConfig = defaultColumns,
  onColumnsChange,
  onOpenTransaction,
}: TransactionTableProps<Id>) {
  const options = filterOptions ?? deriveTransactionFilterOptions(transactions);
  const selectAll = useRef<HTMLInputElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [localSizing, setLocalSizing] = useState<{
    source: ColumnConfig;
    widths: Partial<Record<ColumnKey, number>>;
  }>({ source: columnConfig, widths: {} });
  const beforeResize = useRef<ColumnConfig>(columnConfig);
  const resizingColumns = useRef<ColumnConfig>(columnConfig);
  const effectiveColumns = onColumnsChange
    ? columnConfig
    : columnConfig.map((column) => ({
        ...column,
        ...(localSizing.source === columnConfig &&
        localSizing.widths[column.key] !== undefined
          ? { width: localSizing.widths[column.key] }
          : {}),
      }));
  const defaults = inline ? inlineColumnWidths : columnWidths;
  const visibleConfig = effectiveColumns.filter((column) => column.visible);
  const hasCustomWidths = visibleConfig.some(
    (column) => column.width !== undefined,
  );
  const baseWidth = visibleConfig.reduce(
    (total, column) => total + defaults[column.key],
    0,
  );
  const scale = hasCustomWidths
    ? 1
    : Math.max(1, (containerWidth - 35) / baseWidth);
  const widths = Object.fromEntries(
    visibleConfig.map((column) => [
      column.key,
      column.width ??
        Math.min(MAX_COLUMN_WIDTH, Math.round(defaults[column.key] * scale)),
    ]),
  ) as Record<ColumnKey, number>;
  const tableWidth =
    35 + visibleConfig.reduce((total, column) => total + widths[column.key], 0);

  useEffect(() => {
    const element = scroll.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setContainerWidth(element.clientWidth),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function applyColumns(next: ColumnConfig) {
    if (onColumnsChange) onColumnsChange(next);
    else
      setLocalSizing({
        source: columnConfig,
        widths: Object.fromEntries(
          next
            .filter((column) => column.width !== undefined)
            .map((column) => [column.key, column.width]),
        ),
      });
  }
  function startResize(key: ColumnKey) {
    beforeResize.current = effectiveColumns;
    resizingColumns.current = effectiveColumns.map((column) =>
      column.visible ? { ...column, width: widths[column.key] } : column,
    );
    return widths[key];
  }
  function resize(key: ColumnKey, width: number) {
    applyColumns(
      resizingColumns.current.map((column) =>
        column.key === key ? { ...column, width } : column,
      ),
    );
  }
  function resetWidth(key: ColumnKey) {
    applyColumns(
      effectiveColumns.map((column) => {
        if (column.key !== key) return column;
        const { width: _width, ...rest } = column;
        return onColumnsChange ? rest : { ...rest, width: defaults[key] };
      }),
    );
  }
  const checkedCount = transactions.filter((transaction) =>
    selectedIds.has(transaction.id),
  ).length;
  const allChecked =
    transactions.length > 0 && checkedCount === transactions.length;
  const visibleColumns = columnConfig
    .filter((column) => column.visible)
    .map((column) => ({
      key: column.key,
      label:
        columnMetadata.find((entry) => entry.key === column.key)?.label ??
        column.key,
    }));

  useEffect(() => {
    if (selectAll.current)
      selectAll.current.indeterminate = checkedCount > 0 && !allChecked;
  }, [checkedCount, allChecked]);
  const toggleSort = (key: ColumnKey) => {
    onSortKeyChange(key);
    onSortDirectionChange(
      sortKey === key && sortDirection === "asc" ? "desc" : "asc",
    );
  };
  const clearColumn = (column: ColumnKey) => {
    onFiltersChange(
      column === "amount"
        ? { ...filters, minAmount: "", maxAmount: "" }
        : column === "valueDate"
          ? {
              ...filters,
              valueDate: "",
              valueDateTo: "",
              valueDateOperator: "is",
            }
          : { ...filters, [filterKeyForColumn[column]!]: "" },
    );
  };

  const renderCell = (transaction: Transaction<Id>, column: ColumnKey) => {
    if (column === "amount") return transaction.amount.toFixed(2);
    if (column === "ref1" && onOpenTransaction)
      return (
        <button
          type="button"
          className="transaction-reference"
          onClick={() => onOpenTransaction(transaction.id)}
        >
          {transaction.ref1}
        </button>
      );
    if (column === "exceptionStatus")
      return transaction.exceptionStatus ? (
        <span
          className={`status status--${transaction.exceptionStatus.toLowerCase()}`}
        >
          {transaction.exceptionStatus}
        </span>
      ) : null;
    return transaction[column];
  };

  return (
    <div className="table-scroll" ref={scroll}>
      <table
        className={`transaction-table transaction-table--resizable ${inline ? "transaction-table--inline" : ""} ${visibleColumns.length < defaultColumns.length ? "transaction-table--custom-columns" : ""}`}
        aria-label="Transactions"
        style={{
          width: tableWidth,
          minWidth: tableWidth,
          tableLayout: "fixed",
        }}
      >
        <colgroup>
          <col style={{ width: 35 }} />
          {visibleColumns.map((column) => (
            <col key={column.key} style={{ width: widths[column.key] }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th className="col-select" scope="col">
              <input
                ref={selectAll}
                type="checkbox"
                checked={allChecked}
                disabled={!transactions.length}
                onChange={onToggleAll}
                aria-label="Select all visible transactions"
              />
            </th>
            {visibleColumns.map((column) => {
              const columnKey = column.key;
              const filtered =
                columnKey === "amount"
                  ? Boolean(filters.minAmount || filters.maxAmount)
                  : columnKey === "valueDate"
                    ? Boolean(filters.valueDate || filters.valueDateTo)
                    : Boolean(filters[filterKeyForColumn[columnKey]!]);
              return (
                <th
                  key={columnKey}
                  className={`col-${columnKey}`}
                  style={{ width: "auto", minWidth: 0 }}
                  scope="col"
                  aria-sort={
                    sortKey === columnKey
                      ? sortDirection === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <button
                    type="button"
                    className="column-heading"
                    onClick={() => toggleSort(columnKey)}
                    aria-label={`Sort by ${column.label}`}
                  >
                    <span className="column-heading-label" title={column.label}>
                      {column.label}
                    </span>
                    <span
                      className={`sort-indicator ${sortKey === columnKey ? "is-active" : ""}`}
                      aria-hidden="true"
                    >
                      {sortKey === columnKey
                        ? sortDirection === "asc"
                          ? "↑"
                          : "↓"
                        : "↕"}
                    </span>
                  </button>
                  {inline ? (
                    <ColumnFilter
                      column={columnKey}
                      filters={filters}
                      onChange={onFiltersChange}
                      filterOptions={options}
                    />
                  ) : (
                    <FilterPopover
                      label={column.label}
                      active={filtered}
                      onClear={() => clearColumn(columnKey)}
                    >
                      <ColumnFilter
                        column={columnKey}
                        filters={filters}
                        onChange={onFiltersChange}
                        filterOptions={options}
                      />
                    </FilterPopover>
                  )}
                  <ColumnResizeHandle
                    label={column.label}
                    width={widths[columnKey]}
                    minimum={MIN_COLUMN_WIDTH}
                    maximum={MAX_COLUMN_WIDTH}
                    onStart={() => startResize(columnKey)}
                    onResize={(width) => resize(columnKey, width)}
                    onCancel={() => applyColumns(beforeResize.current)}
                    onReset={() => resetWidth(columnKey)}
                  />
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr
              key={`${typeof transaction.id}:${transaction.id}`}
              className={selectedIds.has(transaction.id) ? "is-selected" : ""}
            >
              <td className="cell-select">
                <input
                  type="checkbox"
                  checked={selectedIds.has(transaction.id)}
                  onChange={() => onToggleSelection(transaction.id)}
                  aria-label={`Select transaction ${transaction.id}`}
                />
              </td>
              {visibleColumns.map((column) => (
                <td
                  key={column.key}
                  className={`cell-${column.key}${column.key === "reconciliationName" ? " strong-cell" : ""}`}
                >
                  <span
                    className="table-cell-content"
                    title={
                      column.key === "amount"
                        ? transaction.amount.toFixed(2)
                        : transaction[column.key]
                    }
                  >
                    {renderCell(transaction, column.key)}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!transactions.length && (
        <div className="empty-state">
          <Icon name="search" size={20} />
          <strong>No transactions found</strong>
          <span>Try removing one or more filters.</span>
        </div>
      )}
    </div>
  );
}
