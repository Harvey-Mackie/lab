import {
  columns,
  emptyFilters,
  type FilterState,
  type SortDirection,
  type SortKey,
} from "./data.ts";
import { getDateFilterError, toIsoDate } from "./model.ts";

export type ColumnKey = Exclude<SortKey, "original">;
export type ColumnConfig = {
  key: ColumnKey;
  visible: boolean;
  width?: number;
}[];

export const MIN_COLUMN_WIDTH = 48;
export const MAX_COLUMN_WIDTH = 800;

export const defaultColumns: ColumnConfig = columns
  .filter(
    (column): column is { key: ColumnKey; label: string } =>
      column.key !== "select",
  )
  .map(({ key }) => ({ key, visible: true }));

export type ViewSettings = {
  filters: FilterState;
  sortKey: SortKey;
  sortDirection: SortDirection;
  columns: ColumnConfig;
};

export type SavedView = ViewSettings & { id: string; name: string };

const maxFileBytes = 256 * 1024;
const settingsKeys = ["filters", "sortKey", "sortDirection", "columns"];
const filterKeys = Object.keys(emptyFilters) as (keyof FilterState)[];
const columnKeys = defaultColumns.map(({ key }) => key);

function record(input: unknown, label: string): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error(`${label} must be an object.`);
  }
  return input as Record<string, unknown>;
}

function exactKeys(
  input: Record<string, unknown>,
  expected: string[],
  label: string,
  optional: string[] = [],
) {
  const unexpected = Object.keys(input).find(
    (key) => !expected.includes(key) && !optional.includes(key),
  );
  if (unexpected !== undefined) {
    throw new Error(`${label} contains an unsupported field: ${unexpected}.`);
  }
  const missing = expected.find((key) => !Object.hasOwn(input, key));
  if (missing !== undefined) throw new Error(`${label} is missing ${missing}.`);
}

function text(input: unknown, label: string, maximum: number): string {
  if (typeof input !== "string") throw new Error(`${label} must be text.`);
  if (input.length > maximum) {
    throw new Error(`${label} must be ${maximum} characters or fewer.`);
  }
  return input;
}

function oneOf<T extends string>(
  input: unknown,
  allowed: readonly T[],
  label: string,
): T {
  if (typeof input !== "string" || !allowed.includes(input as T)) {
    throw new Error(`${label} is not supported.`);
  }
  return input as T;
}

function amount(input: string, label: string): number | undefined {
  const trimmed = input.trim();
  if (!trimmed) return undefined;
  const value = Number(trimmed);
  if (
    !/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(trimmed) ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    throw new Error(`${label} must be a finite, non-negative number.`);
  }
  return value;
}

/** Validates and clones a complete view, including every column in its saved order. */
export function validateViewSettings(input: unknown): ViewSettings {
  const settings = record(input, "View settings");
  exactKeys(settings, settingsKeys, "View settings");
  const filterRecord = record(settings.filters, "Filters");
  exactKeys(filterRecord, filterKeys, "Filters");
  const filters = Object.fromEntries(
    filterKeys.map((key) => [
      key,
      text(filterRecord[key], `Filter ${key}`, 500),
    ]),
  ) as FilterState;
  filters.valueDateOperator = oneOf(
    filters.valueDateOperator,
    ["is", "gt", "between", "lt"],
    "Date operator",
  );
  oneOf(filters.sign, ["", "DR", "CR"], "Debit/credit filter");
  for (const boundary of [filters.valueDate, filters.valueDateTo]) {
    if (boundary && !toIsoDate(boundary))
      throw new Error(
        "Dates must be valid calendar dates in YYYY-MM-DD or DD/MM/YYYY format.",
      );
  }
  const dateError = getDateFilterError(filters);
  if (dateError) throw new Error(dateError);
  const minimum = amount(filters.minAmount, "Minimum amount");
  const maximum = amount(filters.maxAmount, "Maximum amount");
  if (minimum !== undefined && maximum !== undefined && minimum > maximum) {
    throw new Error(
      "Minimum amount must be less than or equal to maximum amount.",
    );
  }

  if (
    !Array.isArray(settings.columns) ||
    settings.columns.length !== columnKeys.length
  ) {
    throw new Error(
      "Column settings must include every transaction column exactly once.",
    );
  }
  const seen = new Set<ColumnKey>();
  const validatedColumns: ColumnConfig = settings.columns.map(
    (inputColumn, index) => {
      const label = `Column ${index + 1}`;
      const column = record(inputColumn, label);
      exactKeys(column, ["key", "visible"], label, ["width"]);
      const key = oneOf(column.key, columnKeys, `${label} key`);
      if (seen.has(key))
        throw new Error(`Column ${key} appears more than once.`);
      seen.add(key);
      if (typeof column.visible !== "boolean")
        throw new Error(`${label} visibility must be true or false.`);
      if (Object.hasOwn(column, "width")) {
        if (
          typeof column.width !== "number" ||
          !Number.isInteger(column.width) ||
          column.width < MIN_COLUMN_WIDTH ||
          column.width > MAX_COLUMN_WIDTH
        ) {
          throw new Error(
            `${label} width must be an integer between ${MIN_COLUMN_WIDTH} and ${MAX_COLUMN_WIDTH}.`,
          );
        }
        return { key, visible: column.visible, width: column.width };
      }
      return { key, visible: column.visible };
    },
  );
  if (!validatedColumns.some(({ visible }) => visible)) {
    throw new Error("A view must have at least one visible column.");
  }

  return {
    filters,
    sortKey: oneOf(
      settings.sortKey,
      ["original", ...columnKeys],
      "Sort column",
    ),
    sortDirection: oneOf(
      settings.sortDirection,
      ["asc", "desc"],
      "Sort direction",
    ),
    columns: validatedColumns,
  };
}

function validateViews(input: unknown): SavedView[] {
  if (!Array.isArray(input) || input.length > 100) {
    throw new Error("A view collection must contain no more than 100 views.");
  }
  const ids = new Set<string>();
  const names = new Set<string>();
  return input.map((inputView, index) => {
    const label = `View ${index + 1}`;
    const view = record(inputView, label);
    exactKeys(view, ["id", "name", ...settingsKeys], label);
    const id = text(view.id, `${label} ID`, 128).trim();
    const name = text(view.name, `${label} name`, 80).trim();
    if (!id || /[\u0000-\u001f\u007f]/.test(id))
      throw new Error(`${label} needs a valid ID.`);
    if (!name || /[\u0000-\u001f\u007f]/.test(name))
      throw new Error(
        `${label} needs a non-empty name without control characters.`,
      );
    if (ids.has(id)) throw new Error(`More than one view has the ID ${id}.`);
    if (names.has(name.toLowerCase()))
      throw new Error(
        `More than one view is named “${name}”. Use unique names.`,
      );
    ids.add(id);
    names.add(name.toLowerCase());
    const settings = validateViewSettings({
      filters: view.filters,
      sortKey: view.sortKey,
      sortDirection: view.sortDirection,
      columns: view.columns,
    });
    return { id, name, ...settings };
  });
}

/** Shareable configuration only: no transaction records or selected row IDs. */
export function serializeViews(views: SavedView[]): string {
  const payload = JSON.stringify(
    {
      schemaVersion: 1,
      kind: "transaction-views",
      views: validateViews(views),
    },
    null,
    2,
  );
  if (new TextEncoder().encode(payload).length > maxFileBytes) {
    throw new Error(
      "View files must be 256 KB or smaller. Export fewer views.",
    );
  }
  return payload;
}

/** Reject invalid files before the caller changes any saved or active view. */
export function parseViews(source: string): SavedView[] {
  if (new TextEncoder().encode(source).length > maxFileBytes) {
    throw new Error("View files must be 256 KB or smaller.");
  }
  let decoded: unknown;
  try {
    decoded = JSON.parse(source);
  } catch {
    throw new Error(
      "This file is not valid JSON. Choose a transaction views export.",
    );
  }
  const payload = record(decoded, "View file");
  exactKeys(payload, ["schemaVersion", "kind", "views"], "View file");
  if (payload.kind !== "transaction-views") {
    throw new Error("This is not a transaction views export.");
  }
  if (payload.schemaVersion !== 1) {
    throw new Error(
      "This view file version is not supported. Export it using this application version.",
    );
  }
  return validateViews(payload.views);
}

/** Safe during incomplete filter edits; column order is part of the view identity. */
export function settingsEqual(
  left: ViewSettings,
  right: ViewSettings,
): boolean {
  return (
    filterKeys.every((key) => left.filters[key] === right.filters[key]) &&
    left.sortKey === right.sortKey &&
    left.sortDirection === right.sortDirection &&
    left.columns.length === right.columns.length &&
    left.columns.every(
      (column, index) =>
        column.key === right.columns[index].key &&
        column.visible === right.columns[index].visible &&
        column.width === right.columns[index].width,
    )
  );
}
