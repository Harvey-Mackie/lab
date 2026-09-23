import { DateCondition } from "../components/DateCondition";
import type { FilterState } from "./data";
import { getDateFilterError, toIsoDate } from "./model";

export function DateFilter({
  filters,
  onChange,
  compact = false,
}: {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  compact?: boolean;
}) {
  return (
    <DateCondition
      label="Value date"
      appearance="filter"
      compact={compact}
      error={getDateFilterError(filters) ?? undefined}
      value={{
        operator: filters.valueDateOperator,
        from: toIsoDate(filters.valueDate) ?? "",
        to: toIsoDate(filters.valueDateTo) ?? "",
      }}
      onChange={({ operator, from, to }) =>
        onChange({
          ...filters,
          valueDateOperator: operator,
          valueDate: from,
          valueDateTo: to,
        })
      }
    />
  );
}
