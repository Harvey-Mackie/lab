import type {
  FilterState,
  SortDirection,
  SortKey,
  Transaction,
  TransactionId,
} from "./data";
import { emptyFilters } from "./data.ts";

const normalize = (value: string) => value.trim().toLowerCase();
const contains = (value: string, filter: string) =>
  normalize(value).includes(normalize(filter));

/** Calendar-only comparison: never construct a Date or allow rolled-over dates. */
export function toIsoDate(value: string): string | null {
  const trimmed = value.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  const display = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (!iso && !display) return null;
  const year = Number(iso ? iso[1] : display![3]);
  const month = Number(iso ? iso[2] : display![2]);
  const day = Number(iso ? iso[3] : display![1]);
  if (year < 1 || month < 1 || month > 12) return null;
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [
    31,
    leapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  if (day < 1 || day > daysInMonth[month - 1]) return null;
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function getDateFilterError(filters: FilterState): string | null {
  const from = filters.valueDate.trim();
  const to = filters.valueDateTo.trim();
  if (filters.valueDateOperator === "between") {
    if (!from && !to) return null;
    if (!from || !to) return "Choose both a from date and a to date.";
    const fromIso = toIsoDate(from);
    const toIso = toIsoDate(to);
    if (!fromIso || !toIso) return "Enter valid calendar dates.";
    if (fromIso > toIso)
      return "The to date must be on or after the from date.";
  } else if (from && !toIsoDate(from)) {
    return "Enter a valid calendar date.";
  }
  return null;
}

function matchesDate(value: string, filters: FilterState): boolean {
  const from = toIsoDate(filters.valueDate);
  if (!from) return true;
  const date = toIsoDate(value);
  if (!date) return false;
  switch (filters.valueDateOperator) {
    case "gt":
      return date > from;
    case "lt":
      return date < from;
    case "between":
      return date >= from && date <= toIsoDate(filters.valueDateTo)!;
    default:
      return date === from;
  }
}

function displayedDate(value: string) {
  const iso = toIsoDate(value);
  return iso ? `${iso.slice(8)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : value;
}

export function getFilterChips(filters: FilterState): {
  key: keyof FilterState;
  label: string;
  value: string;
}[] {
  const labels: Partial<Record<keyof FilterState, string>> = {
    query: "Search",
    reconciliationName: "Rec name",
    type: "Type",
    sign: "Sign",
    minAmount: "Minimum amount",
    maxAmount: "Maximum amount",
    valueDate: "Value date",
    reference: "Reference 1",
    ref2: "Reference 2",
    ref3: "Reference 3",
    ref4: "Reference 4",
    exceptionStatus: "Exception status",
    assignedTeam: "Assigned team",
  };
  return (Object.keys(labels) as (keyof FilterState)[]).flatMap((key) => {
    let value = filters[key].trim();
    if (key === "valueDate") {
      const isRange = filters.valueDateOperator === "between";
      if (!value && !(isRange && filters.valueDateTo.trim())) return [];
      const date = displayedDate(value) || "…";
      value = isRange
        ? `Is between ${date} and ${displayedDate(filters.valueDateTo) || "…"}`
        : `${filters.valueDateOperator === "gt" ? "Is greater than" : filters.valueDateOperator === "lt" ? "Is less than" : "Is"} ${date}`;
    }
    if (!value) return [];
    const readable =
      value === "__unassigned__"
        ? "Unassigned"
        : value === "__blank__"
          ? "No exception"
          : value.replaceAll("_", " ");
    return [{ key, label: labels[key]!, value: readable }];
  });
}

export function clearFilter(
  filters: FilterState,
  key: keyof FilterState,
): FilterState {
  if (
    key === "valueDate" ||
    key === "valueDateOperator" ||
    key === "valueDateTo"
  ) {
    return {
      ...filters,
      valueDate: "",
      valueDateOperator: "is",
      valueDateTo: "",
    };
  }
  return { ...filters, [key]: emptyFilters[key] };
}

function amountBoundary(value: string) {
  const cleaned = value.trim();
  if (!cleaned) return undefined;
  const amount = Number(cleaned);
  return Number.isFinite(amount) ? Math.round(amount * 100) : undefined;
}

export function applyFilters<Row extends Transaction<TransactionId>>(
  items: readonly Row[],
  filters: FilterState,
  sortKey: SortKey,
  direction: SortDirection,
): Row[] {
  if (getDateFilterError(filters)) return [];
  const minimum = amountBoundary(filters.minAmount);
  const maximum = amountBoundary(filters.maxAmount);
  const result = items.filter((item) => {
    const pennies = Math.round(item.amount * 100);
    const searchableFields =
      Object.values(item).join(" ") + ` ${item.amount.toFixed(2)}`;
    return (
      contains(searchableFields, filters.query) &&
      contains(item.reconciliationName, filters.reconciliationName) &&
      (!filters.type || item.type === filters.type) &&
      (!filters.sign || item.sign === filters.sign) &&
      (minimum === undefined || pennies >= minimum) &&
      (maximum === undefined || pennies <= maximum) &&
      matchesDate(item.valueDate, filters) &&
      contains(item.ref1, filters.reference) &&
      contains(item.ref2, filters.ref2) &&
      contains(item.ref3, filters.ref3) &&
      contains(item.ref4, filters.ref4) &&
      (!filters.exceptionStatus ||
        (filters.exceptionStatus === "__blank__"
          ? !item.exceptionStatus
          : item.exceptionStatus === filters.exceptionStatus)) &&
      (filters.assignedTeam === "__unassigned__"
        ? !item.assignedTeam.trim()
        : contains(item.assignedTeam, filters.assignedTeam))
    );
  });

  if (sortKey === "original") return result;
  return result.sort((left, right) => {
    const comparison =
      sortKey === "amount"
        ? Math.round(left.amount * 100) - Math.round(right.amount * 100)
        : sortKey === "valueDate"
          ? (toIsoDate(left.valueDate) ?? "").localeCompare(
              toIsoDate(right.valueDate) ?? "",
            )
          : left[sortKey].localeCompare(right[sortKey], "en", {
              numeric: true,
              sensitivity: "base",
            });
    return comparison * (direction === "asc" ? 1 : -1);
  });
}

/** Returns signed safe-integer pennies, or NaN when an amount/total is unsupported. */
export function netTotal(items: readonly Transaction<TransactionId>[]): number {
  let sum = 0n;
  for (const item of items) {
    const pennies = Math.round(item.amount * 100);
    if (!Number.isSafeInteger(pennies)) return NaN;
    sum += BigInt(pennies) * (item.sign === "DR" ? -1n : 1n);
  }
  const limit = BigInt(Number.MAX_SAFE_INTEGER);
  return sum < -limit || sum > limit ? NaN : Number(sum);
}

/** Format integer pennies without first rounding a large value into major units. */
export function formatPennies(pennies: number): string {
  if (!Number.isSafeInteger(pennies))
    return "Unavailable (amount exceeds supported range)";
  const value = BigInt(pennies);
  const magnitude = value < 0n ? -value : value;
  return `${value < 0n ? "-" : ""}${(magnitude / 100n).toLocaleString("en-GB")}.${String(magnitude % 100n).padStart(2, "0")}`;
}
