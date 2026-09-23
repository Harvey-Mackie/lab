import {
  columns as columnMetadata,
  type FilterState,
  type TransactionFilterOptions,
} from "./data";
import { DateFilter } from "./DateFilter";
import type { ColumnKey } from "./views";

export const filterKeyForColumn: Partial<Record<ColumnKey, keyof FilterState>> =
  {
    reconciliationName: "reconciliationName",
    type: "type",
    sign: "sign",
    valueDate: "valueDate",
    ref1: "reference",
    ref2: "ref2",
    ref3: "ref3",
    ref4: "ref4",
    exceptionStatus: "exceptionStatus",
    assignedTeam: "assignedTeam",
  };

export function ColumnFilter({
  column,
  filters,
  onChange,
  filterOptions,
}: {
  column: ColumnKey;
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  filterOptions?: TransactionFilterOptions;
}) {
  const set = (key: keyof FilterState, value: string) =>
    onChange({ ...filters, [key]: value });
  if (column === "valueDate")
    return <DateFilter filters={filters} onChange={onChange} compact />;
  if (column === "amount")
    return (
      <div className="column-amount-range">
        <input
          className="column-filter"
          type="number"
          min="0"
          step="0.01"
          aria-label="Minimum amount"
          placeholder="Min"
          value={filters.minAmount}
          onChange={(event) => set("minAmount", event.target.value)}
        />
        <input
          className="column-filter"
          type="number"
          min="0"
          step="0.01"
          aria-label="Maximum amount"
          placeholder="Max"
          value={filters.maxAmount}
          onChange={(event) => set("maxAmount", event.target.value)}
        />
      </div>
    );
  if (column === "sign")
    return (
      <select
        className="column-filter"
        aria-label="Filter sign"
        value={filters.sign}
        onChange={(event) => set("sign", event.target.value)}
      >
        <option value="">All</option>
        <option value="DR">DR</option>
        <option value="CR">CR</option>
      </select>
    );
  if (
    column === "type" ||
    column === "exceptionStatus" ||
    column === "assignedTeam"
  ) {
    const { values, label, all, special } = {
      type: {
        values: filterOptions?.types,
        label: "Type",
        all: "All types",
        special: null,
      },
      exceptionStatus: {
        values: filterOptions?.statuses,
        label: "Exception Status",
        all: "All statuses",
        special: { value: "__blank__", label: "No exception" },
      },
      assignedTeam: {
        values: filterOptions?.teams,
        label: "Assigned Team",
        all: "All teams",
        special: { value: "__unassigned__", label: "Unassigned" },
      },
    }[column];
    // Keep imported/current choices visible even when no supplied row matches them.
    const choices = [...new Set([...(values ?? []), filters[column]])].filter(
      (value) => value && value !== special?.value,
    );
    return (
      <select
        className="column-filter"
        aria-label={`Filter ${label}`}
        value={filters[column]}
        onChange={(event) => set(column, event.target.value)}
      >
        <option value="">{all}</option>
        {special && <option value={special.value}>{special.label}</option>}
        {choices.map((value) => (
          <option key={value} value={value}>
            {value.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    );
  }
  const key = filterKeyForColumn[column]!;
  const label = columnMetadata.find((entry) => entry.key === column)?.label;
  return (
    <input
      className="column-filter"
      type="text"
      aria-label={`Filter ${label}`}
      placeholder="Contains…"
      value={filters[key]}
      onChange={(event) => set(key, event.target.value)}
    />
  );
}
