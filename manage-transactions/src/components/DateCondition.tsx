import { useId } from "react";
import "./date-condition.css";

export type DateConditionValue = {
  operator: "is" | "gt" | "between" | "lt";
  from: string;
  to: string;
};

export type DateConditionProps = {
  value: DateConditionValue;
  onChange: (value: DateConditionValue) => void;
  label: string;
  error?: string;
  legacy?: boolean;
  compact?: boolean;
  appearance?: "search" | "filter";
  searchField?: string;
};

// ponytail: controlled native dates; validation and date normalization stay with the caller.
export function DateCondition({
  value,
  onChange,
  label,
  error,
  legacy = false,
  compact = false,
  appearance = "search",
  searchField,
}: DateConditionProps) {
  const id = useId();
  const between = value.operator === "between";
  const filter = appearance === "filter";
  const useCheckbox = legacy && (value.operator === "is" || between);
  const Group = filter ? "div" : "fieldset";
  const fieldClass = filter ? "stacked-field" : "search-field";
  const help = filter
    ? {
        is: "Matches the selected date exactly.",
        gt: "Greater than excludes the selected date.",
        between: "Between includes both dates.",
        lt: "Less than excludes the selected date.",
      }[value.operator]
    : {
        is: "Leave blank for any date.",
        gt: "After this date, excluding the date itself.",
        between: "Both dates are included.",
        lt: "Before this date, excluding the date itself.",
      }[value.operator];
  const setOperator = (operator: DateConditionValue["operator"]) =>
    onChange({
      ...value,
      operator,
      to: operator === "between" ? value.to : "",
    });

  return (
    <Group
      className={`date-condition ${filter ? "date-filter" : "search-date-group"}${compact ? " date-filter--compact" : ""}`}
    >
      {!filter && <legend>{label}</legend>}
      {!useCheckbox && (
        <label className={`date-condition-field ${fieldClass}`}>
          <span>{filter ? "Date condition" : "Condition"}</span>
          <select
            aria-label={filter ? "Date condition" : `${label} condition`}
            value={value.operator}
            onChange={(e) =>
              setOperator(e.target.value as DateConditionValue["operator"])
            }
          >
            <option value="is">Is</option>
            <option value="gt">Is greater than</option>
            <option value="between">Is between</option>
            <option value="lt">Is less than</option>
          </select>
        </label>
      )}
      <div
        className={`date-condition-inputs ${filter ? `date-filter-inputs${between ? " amount-pair" : ""}` : "search-date-inputs"}`}
      >
        {(["from", ...(between ? ["to"] : [])] as ("from" | "to")[]).map(
          (endpoint) => {
            const text =
              endpoint === "to"
                ? "To date"
                : between
                  ? "From date"
                  : filter
                    ? label
                    : useCheckbox
                      ? "Select date"
                      : "Date";
            return (
              <label
                className={`date-condition-field ${fieldClass}`}
                key={endpoint}
              >
                <span>{text}</span>
                <input
                  type="date"
                  data-search-field={
                    endpoint === "from" ? searchField : undefined
                  }
                  aria-label={
                    filter ? text : `${label}${between ? ` ${endpoint}` : ""}`
                  }
                  aria-invalid={!!error}
                  aria-describedby={`${id}-help${error ? ` ${id}-error` : ""}`}
                  value={value[endpoint]}
                  min="0001-01-01"
                  max="9999-12-31"
                  onChange={(e) =>
                    onChange({ ...value, [endpoint]: e.target.value })
                  }
                />
              </label>
            );
          },
        )}
      </div>
      {useCheckbox && (
        <label className="date-condition-checkbox search-checkbox">
          <input
            type="checkbox"
            checked={between}
            aria-label={`${label}: enable From and To Date`}
            onChange={(e) =>
              onChange({
                ...value,
                operator: e.target.checked ? "between" : "is",
                to: "",
              })
            }
          />
          Enable From and To Date
        </label>
      )}
      <small
        id={`${id}-help`}
        className={`date-condition-help ${filter ? "filter-help date-filter-help" : "search-help"}`}
      >
        {help}
      </small>
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className={`date-condition-error ${filter ? "filter-error" : "search-field-error"}`}
        >
          {error}
        </p>
      )}
    </Group>
  );
}
