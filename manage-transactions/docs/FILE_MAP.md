# Exact source map

The runtime module is 22 files. Preserve this layout when copying; all paths below are relative to this directory's parent (`manage-transactions/`). Tests are separate from those 22 runtime files.

```text
src/
├── portable/
│   └── index.ts
├── components/
│   ├── ColumnResizeHandle.tsx
│   ├── DateCondition.tsx
│   ├── FilterPopover.tsx
│   ├── Icon.tsx
│   ├── date-condition.css
│   └── filter-popover.css
└── transactions/
    ├── QueryTransactions.tsx
    ├── transaction-query-adapter.ts
    ├── ManageTransactions.tsx
    ├── TransactionTable.tsx
    ├── TableCustomization.tsx
    ├── SavedViewPicker.tsx
    ├── ColumnsDialog.tsx
    ├── ColumnFilter.tsx
    ├── DateFilter.tsx
    ├── data.ts
    ├── model.ts
    ├── views.ts
    ├── column-sizing.css
    ├── manage-transactions.css
    └── table-customization.css
```

## Read only what the current task needs

| File | Purpose | When to inspect |
| --- | --- | --- |
| `portable/index.ts` | Public components/types/settings helpers | Import/compile step |
| `transactions/QueryTransactions.tsx` | Accepts mapped query result, forwards safe UI state | Host wrapper / result lifecycle |
| `transactions/transaction-query-adapter.ts` | Converts string amounts and display fields; retains partial status; validates values | DTO comparison; actual mapping differences |
| `transactions/ManageTransactions.tsx` | Table state, selection, totals, host action slot | Workspace identity / action integration |
| `transactions/TransactionTable.tsx` | Controlled table, icon filters, sort and resize | Table layout or interaction defect |
| `transactions/TableCustomization.tsx` | Option E dialog, settings transfer and optional save callback | Configuration / optional future views |
| `transactions/SavedViewPicker.tsx` | Searchable saved-view popover | Future saved-view UI only |
| `transactions/ColumnsDialog.tsx` | Draft visibility/order; apply/cancel | Column chooser behaviour |
| `transactions/ColumnFilter.tsx` | Type/status/team/text/amount column controls | Filter choices or inputs |
| `transactions/DateFilter.tsx` | Connects date condition control to table filters | Date-control integration |
| `transactions/data.ts` | Display types, metadata, data-derived choices | Domain fields and dropdown inputs |
| `transactions/model.ts` | Pure filtering/sorting, calendar rules, exact totals | Behaviour tests; not API fetching |
| `transactions/views.ts` | View schema, limits, validation and import/export | Settings transfer contract |
| `components/ColumnResizeHandle.tsx` | Pointer/keyboard resize control | Resize defect |
| `components/DateCondition.tsx` | Native calendar inputs and comparison operator | Date-control accessibility |
| `components/FilterPopover.tsx` | Native icon-triggered filter popover | Focus/dismissal/positioning |
| `components/Icon.tsx` | Small local SVG icons | No company icon dependency needed |
| Five `.css` files above | Scoped table/control styling | Host CSS integration; never copy a global app reset |

## Useful tests, not runtime files

- `portable-model.test.ts`: synthetic dates, amounts, reference filtering and totals.
- `transaction-query-adapter.test.ts`: mapped result, partial metadata and invalid data.
- `id-support.test.ts`: opaque IDs, exact penny formatting and safe ranges.
- `views.test.ts`: validated settings and invalid imports.
- `table-customization.test.ts`: provider-free rendering and optional saved-view capability.

These use Node's test runner (plus Vite/React server rendering for the UI test). Reuse their test cases in the host's installed testing framework rather than replacing that framework.

## First-use interface

Use `QueryTransactions` for the photographed mapped API. Its only required prop is `result` (complete result object or `null`). `loading`, `error` and `onRetry` expose existing request state. `workspaceKey` belongs to the small host wrapper example and is passed as React's `key`, not as a prop on `QueryTransactions` itself.

Do not edit files marked “future saved-view UI only” during the initial source-copy/API integration. Do not add new abstractions just because all these files exist: they already form one public component.
