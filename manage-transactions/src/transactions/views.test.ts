import { test } from "node:test";
import assert from "node:assert/strict";
import {
  deriveTransactionFilterOptions,
  emptyFilters,
  type Transaction,
} from "./data.ts";
import {
  defaultColumns,
  MAX_COLUMN_WIDTH,
  MIN_COLUMN_WIDTH,
  parseViews,
  serializeViews,
  settingsEqual,
  validateViewSettings,
  type SavedView,
} from "./views.ts";

function view(): SavedView {
  return {
    id: "view-1",
    name: "September exceptions",
    filters: {
      ...emptyFilters,
      valueDateOperator: "between",
      valueDate: "2026-09-08",
      valueDateTo: "2026-09-10",
      exceptionStatus: "IN_PROGRESS",
    },
    sortKey: "amount",
    sortDirection: "desc",
    columns: defaultColumns.map((column) => ({ ...column })),
  };
}

function file(views: unknown = [view()]) {
  return { schemaVersion: 1, kind: "transaction-views", views };
}

test("views round-trip filters, date operators, column visibility and order, and sorting without transaction data", () => {
  const source = view();
  source.columns.reverse();
  source.columns[2].visible = false;
  const serialized = serializeViews([source]);
  const parsed = parseViews(serialized);
  assert.deepEqual(parsed, [source]);
  assert.notEqual(parsed[0].columns, source.columns);
  assert.deepEqual(Object.keys(JSON.parse(serialized)), [
    "schemaVersion",
    "kind",
    "views",
  ]);
  assert.deepEqual(Object.keys(parsed[0]), [
    "id",
    "name",
    "filters",
    "sortKey",
    "sortDirection",
    "columns",
  ]);
  assert.equal(serialized.includes('"transactions"'), false);
  assert.equal(serialized.includes('"selected"'), false);
});

test("existing version 1 views without column widths remain unchanged", () => {
  const source = view();
  const parsed = parseViews(JSON.stringify(file([source])));
  const exported = JSON.parse(serializeViews(parsed));
  assert.equal(exported.schemaVersion, 1);
  assert.deepEqual(exported.views, [source]);
  assert.equal(
    parsed[0].columns.some((column) => Object.hasOwn(column, "width")),
    false,
  );
});

test("column widths round-trip at both boundaries, including hidden columns", () => {
  const source = view();
  source.columns[0].width = MIN_COLUMN_WIDTH;
  source.columns[1].width = MAX_COLUMN_WIDTH;
  source.columns[1].visible = false;
  source.columns[2].width = 173;
  const parsed = parseViews(serializeViews([source]));
  assert.deepEqual(parsed, [source]);
  assert.notEqual(parsed[0].columns[0], source.columns[0]);
  parsed[0].columns[0].width = 200;
  assert.equal(source.columns[0].width, MIN_COLUMN_WIDTH);
});

test("rejects invalid widths and unknown column fields without loosening required fields", () => {
  const { id: _id, name: _name, ...settings } = view();
  for (const width of [
    MIN_COLUMN_WIDTH - 1,
    MAX_COLUMN_WIDTH + 1,
    100.5,
    NaN,
    Infinity,
    -Infinity,
    "120",
    null,
    true,
    {},
    undefined,
  ]) {
    assert.throws(
      () =>
        validateViewSettings({
          ...settings,
          columns: [
            { ...settings.columns[0], width },
            ...settings.columns.slice(1),
          ],
        }),
      /width must be an integer between 48 and 800/,
    );
  }
  assert.throws(
    () =>
      parseViews(
        JSON.stringify(
          file([
            {
              ...view(),
              columns: [
                { ...settings.columns[0], width: 160, units: "px" },
                ...settings.columns.slice(1),
              ],
            },
          ]),
        ),
      ),
    /unsupported field: units/,
  );
  assert.throws(
    () =>
      validateViewSettings({
        ...settings,
        columns: [
          { key: settings.columns[0].key, width: 160 },
          ...settings.columns.slice(1),
        ],
      }),
    /missing visible/,
  );
});

test("changing only a column width changes settings identity", () => {
  const first = view();
  const second = view();
  second.columns[0].width = 180;
  assert.equal(settingsEqual(first, second), false);
  first.columns[0].width = 180;
  assert.equal(settingsEqual(first, second), true);
  second.columns[0].width = 181;
  assert.equal(settingsEqual(first, second), false);
  delete first.columns[0].width;
  delete second.columns[0].width;
  assert.equal(settingsEqual(first, second), true);
});

test("settings identity accounts for order, visibility, filters and sort, without throwing on incomplete live dates", () => {
  const first = view();
  const second = view();
  assert.equal(settingsEqual(first, second), true);
  second.columns.reverse();
  assert.equal(settingsEqual(first, second), false);
  second.columns.reverse();
  second.columns[0].visible = false;
  assert.equal(settingsEqual(first, second), false);
  second.columns[0].visible = true;
  second.filters.valueDateTo = "";
  assert.equal(settingsEqual(first, second), false);
  second.filters.valueDateTo = first.filters.valueDateTo;
  second.sortDirection = "asc";
  assert.equal(settingsEqual(first, second), false);
});

test("rejects malformed files, incompatible schema, unknown fields and transaction row exports", () => {
  assert.throws(() => parseViews("{ broken"), /not valid JSON/);
  assert.throws(() => parseViews("null"), /must be an object/);
  assert.throws(
    () => parseViews(JSON.stringify({ ...file(), schemaVersion: 2 })),
    /version is not supported/,
  );
  assert.throws(
    () => parseViews(JSON.stringify({ ...file(), kind: "transactions" })),
    /not a transaction views export/,
  );
  assert.throws(
    () => parseViews(JSON.stringify({ ...file(), rows: [] })),
    /unsupported field: rows/,
  );
  assert.throws(
    () => parseViews(JSON.stringify(file([{ ...view(), selected: [1] }]))),
    /unsupported field: selected/,
  );
});

test("rejects missing, unknown, duplicate and all-hidden columns", () => {
  const source = view();
  for (const columns of [
    [],
    source.columns.slice(1),
    [{ key: "secret", visible: true }, ...source.columns.slice(1)],
    [source.columns[1], ...source.columns.slice(1)],
    source.columns.map((column) => ({ ...column, visible: false })),
    source.columns.map((column) => ({ ...column, visible: "yes" })),
  ]) {
    assert.throws(
      () => parseViews(JSON.stringify(file([{ ...source, columns }]))),
      /[Cc]olumn|visibility|visible/,
    );
  }
});

test("names and IDs are required and must be unique; names compare without case or outer whitespace", () => {
  assert.throws(
    () => parseViews(JSON.stringify(file([{ ...view(), name: " " }]))),
    /non-empty name/,
  );
  assert.throws(
    () => parseViews(JSON.stringify(file([{ ...view(), id: "" }]))),
    /valid ID/,
  );
  assert.throws(
    () =>
      parseViews(
        JSON.stringify(file([view(), { ...view(), name: "Different" }])),
      ),
    /same|ID/,
  );
  assert.throws(
    () =>
      parseViews(
        JSON.stringify(
          file([
            view(),
            { ...view(), id: "view-2", name: "  SEPTEMBER EXCEPTIONS  " },
          ]),
        ),
      ),
    /unique names/,
  );
  assert.throws(
    () =>
      parseViews(JSON.stringify(file([{ ...view(), name: "x".repeat(81) }]))),
    /80 characters/,
  );
  assert.throws(
    () =>
      parseViews(JSON.stringify(file([{ ...view(), name: "Line\nbreak" }]))),
    /control characters/,
  );
  assert.equal(
    parseViews(JSON.stringify(file([{ ...view(), name: "  Trim me  " }])))[0]
      .name,
    "Trim me",
  );
});

test("rejects invalid dates, incomplete and reversed ranges, and unknown date operators", () => {
  const source = view();
  for (const changes of [
    { valueDate: "2026-02-30" },
    { valueDateTo: "" },
    { valueDate: "2026-09-11" },
    { valueDateOperator: "afterish" },
    { valueDateTo: "tomorrow" },
    { valueDateOperator: "gt", valueDateTo: "tomorrow" },
  ]) {
    assert.throws(() =>
      parseViews(
        JSON.stringify(
          file([{ ...source, filters: { ...source.filters, ...changes } }]),
        ),
      ),
    );
  }
  for (const operator of ["is", "gt", "lt"] as const) {
    const single = {
      ...source,
      filters: {
        ...source.filters,
        valueDateOperator: operator,
        valueDateTo: "",
      },
    };
    assert.deepEqual(parseViews(serializeViews([single])), [single]);
  }
});

test("rejects unsupported sort/sign, missing filters, oversized text and invalid amount ranges", () => {
  assert.throws(
    () => parseViews(JSON.stringify(file([{ ...view(), sortKey: "id" }]))),
    /Sort column/,
  );
  assert.throws(
    () =>
      parseViews(JSON.stringify(file([{ ...view(), sortDirection: "down" }]))),
    /Sort direction/,
  );
  const source = view();
  for (const changes of [
    { sign: "debit" },
    { type: "x".repeat(501) },
    { exceptionStatus: false },
    { exceptionStatus: "x".repeat(501) },
    { query: "x".repeat(501) },
    { minAmount: "NaN" },
    { minAmount: "-1" },
    { maxAmount: "Infinity" },
    { minAmount: "100", maxAmount: "20" },
    { maxAmount: "0xff" },
    { query: false },
    { unrecognized: "value" },
  ]) {
    assert.throws(() =>
      parseViews(
        JSON.stringify(
          file([{ ...source, filters: { ...source.filters, ...changes } }]),
        ),
      ),
    );
  }
  assert.throws(
    () => parseViews(JSON.stringify(file([{ ...source, filters: {} }]))),
    /missing/,
  );
});

test("host-defined types, statuses and teams round-trip without a sandbox enum whitelist", () => {
  for (const type of ["L", "S", "HOST_TYPE"]) {
    const source = view();
    source.filters.type = type;
    source.filters.exceptionStatus = "AWAITING_APPROVAL";
    source.filters.assignedTeam = "Host team";
    assert.deepEqual(parseViews(serializeViews([source])), [source]);
  }
});

test("filter choices derive only from real supplied rows, with unique non-empty values", () => {
  const row: Transaction<string> = {
    id: "host-1",
    reconciliationName: "Host reconciliation",
    type: "L",
    sign: "DR",
    amount: 1,
    valueDate: "2026-09-23",
    ref1: "",
    ref2: "",
    ref3: "",
    ref4: "",
    exceptionStatus: "AWAITING_APPROVAL",
    assignedTeam: "Host team",
  };
  assert.deepEqual(
    deriveTransactionFilterOptions([
      row,
      {
        ...row,
        id: "host-2",
        type: "S",
        exceptionStatus: "",
        assignedTeam: "",
      },
      { ...row, id: "host-3", assignedTeam: "   " },
    ]),
    {
      types: ["L", "S"],
      statuses: ["AWAITING_APPROVAL"],
      teams: ["Host team"],
    },
  );
  assert.deepEqual(deriveTransactionFilterOptions([]), {
    types: [],
    statuses: [],
    teams: [],
  });
});

test("enforces view count and byte limits before importing or exporting", () => {
  const many = Array.from({ length: 101 }, (_, index) => ({
    ...view(),
    id: `id-${index}`,
    name: `View ${index}`,
  }));
  assert.throws(() => parseViews(JSON.stringify(file(many))), /100 views/);
  assert.throws(() => serializeViews(many), /100 views/);
  assert.throws(() => parseViews(" ".repeat(256 * 1024 + 1)), /256 KB/);
  assert.throws(() => parseViews("🌍".repeat(65537)), /256 KB/);
  assert.deepEqual(parseViews(serializeViews([])), []);
});

test("validation produces a detached full settings snapshot and rejects extra state", () => {
  const source = view();
  source.columns[0].width = 180;
  const { id: _id, name: _name, ...settings } = source;
  const result = validateViewSettings(settings);
  assert.deepEqual(result, settings);
  assert.notEqual(result.filters, settings.filters);
  assert.notEqual(result.columns, settings.columns);
  result.columns[0].visible = false;
  result.columns[0].width = 220;
  assert.equal(settings.columns[0].visible, true);
  assert.equal(settings.columns[0].width, 180);
  assert.throws(
    () => validateViewSettings({ ...settings, transactionRows: [] }),
    /unsupported field/,
  );
});
