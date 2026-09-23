# Plug in Manage Transactions — Option E

Use **`QueryTransactions` with the result of your existing `getTransactions(filters)` call**. It adapts the mapped response shown in `transactionQueryApi.ts` in the newly supplied `IMG_3212–3217` photographs. Keep your API client, query hook, page shell and permissions; there is no second fetch path or new backend dependency.

```tsx
import { QueryTransactions } from "@recs-ui/manage-transactions";
import "@recs-ui/manage-transactions/style.css";

// These values already belong to your page's getTransactions() hook.
<QueryTransactions
  key={workspaceKey}
  result={queryResult}
  loading={loading}
  error={errorMessage}
  onRetry={refetch}
/>;
```

`queryResult` is the mapped `TransactionQueryResult` or `null`, **not** the raw Axios response or raw column/value arrays. `workspaceKey` identifies the team/reconciliation/search context: changing it resets table settings as well as selection. `examples/QueryTransactionsHost.tsx` is the copyable, type-checked example; its props come from your existing hook, so no inaccessible host module is imported.

## Install or copy

Run `npm run package:transactions` in this sandbox. Transfer `artifacts/recs-ui-manage-transactions-0.1.0.tgz` through your approved work process, then:

```sh
npm install ./recs-ui-manage-transactions-0.1.0.tgz
```

Nothing is published. The package includes ES modules, declarations and editable TSX/CSS source; React 19 is its only runtime peer. Alternatively copy its `src` directory intact into your feature folder and import from `./src/portable`; source imports its own CSS. Do not copy the sandbox router, `App`, fixtures, prototypes or global `styles.css`. Check CSS bundling and native dialog/popover/ResizeObserver support in your enterprise browser.

## What is already mapped

The existing client returns `{ rows, continuationToken, hasMore, isPartial, partialMessage }`. `QueryTransactions` uses its mapped rows directly, with the following display conversion:

| Existing client field | Table field / handling |
| --- | --- |
| `id: string` | Preserved exactly as a result-local row identifier |
| `recId` | `reconciliationName` — the photographed client already maps backend `recName` here |
| `type` | Preserved; the client already translates `LEDGER → L`, `STATEMENT → S` |
| `sign` | Must be `DR` or `CR`; the client already translates `DEBIT` / `CREDIT` |
| `amount: string` | Validated decimal text converted to a non-negative number |
| `valueDate` | Optional calendar date, `YYYY-MM-DD` or `DD/MM/YYYY` |
| `ref1`…`ref4`, `exceptionStatus`, `assignedTeam` | Optional text becomes blank when absent; supplied text is retained |

Invalid/duplicate IDs, unsupported signs, ambiguous amounts, amounts with more than two decimal places, and non-calendar dates produce the error state rather than silently changing data. Type, status and team filter choices come from supplied rows, not fixed demo enums.

**Still check `transaction.types.ts` and a redacted real result before rollout.** The photographs establish the client mapping, not currency/amount units or the complete declared DTO. This table assumes non-negative major-unit amounts with a separate sign and two-decimal totals; do not aggregate incompatible currencies or silently round higher-precision amounts. Timestamps need a host-approved calendar-date conversion, not an implicit timezone guess.

The component currently displays 11 data columns. `reviewDate`, `lastComment` and process-related fields remain on your original host records; they are not displayed or discarded from those records. The photographs cut off the `processGroup` / `process` mapping lines, so no `category` / `subCategory` mapping has been invented.

## Result scope, selection and existing actions

The photographed client generates IDs with `String(offset + rowIndex + 1)`. **These are not backend transaction IDs.** Never send them to mutation APIs or treat them as stable across searches. `QueryTransactions` automatically clears selection when the result object changes. Keep the hook's result object stable between ordinary renders; provide a new object when replacing results. Changing `workspaceKey` also resets configuration.

Filtering, sorting, counts and selection cover only the supplied rows. Partial results remain visible with a warning and retry action. The client can return **`hasMore: false` with `isPartial: true`**; the wrapper preserves that distinction. It does not reimplement continuation paging or turn table filters into server queries.

For existing actions, `renderActions={({ selectedRows, clearSelection }) => …}` receives selected display rows, including selections hidden by filters. Resolve those IDs against **the same current result's original typed records**, then use the host's real business identifiers and existing permission/eligibility checks. The display model is not a mutation payload. If the current DTO has no actual business identifier, keep those actions unavailable until the host resolves one. `onOpenTransaction` also receives a result-local ID, not a server ID.

The host owns confirmations and writes; clear selection only after confirmed success. Loading/error states hide stale rows and actions. Partial-result action eligibility remains the host's decision. Mount outside an existing form because customization dialogs contain forms.

For another data source already shaped as display rows, use the lower-level `ManageTransactions` and `Transaction<Id>` exports; that path expects genuine stable unique IDs or an explicit `selectionScope` for result-local IDs.

## Defaults now; saved views later

Option E includes **Customize table**, icon-hidden filters, date comparisons, sorting, column visibility/order/resize, selection totals and settings import/export. Header-edge drag resizes; Choose columns uses accessible up/down controls for ordering, not header drag-and-drop.

With no `savedViews` prop, settings live only while mounted: no session badge, browser storage or account-persistence claim. `initialSettings` supplies a validated starting view once on mount. Otherwise all 11 columns are visible in their original order, with no filters. Reset restores these standard defaults.

When a real service exists, pass its library and explicit save callback:

```tsx
savedViews={{
  views: savedViewsFromYourService,
  onSave: async (view) => {
    await yourExistingViewService.save(view);
    await refreshSavedViews();
  },
}}
```

These service names are illustrative, not a backend contract. The host owns authentication, account scope, permissions and refreshing the library. A rejected save displays an error; an in-memory demo is not cross-device persistence.

Settings exports contain filters, sort, column order/visibility and optional widths (48–800 px), never transaction rows or selected IDs. **Filter values may be sensitive**: use approved sharing channels. Imports validate before applying, are limited to 256 KB / 100 views, and never automatically save to an account.

## Verify in the work app

1. Check the actual DTO, amount/currency units and date semantics against a redacted result; retain existing API validation and pagination.
2. Exercise complete/partial/error/loading/retry states, new-result selection clearing, workspace changes and permission-gated actions using actual business identifiers.
3. Test date boundaries, import/export/reset, keyboard dialogs/filters, resizing, ordering, zoom, sticky headers and contained horizontal scrolling in the real shell.
4. Test the optional saved-view service independently, including rejected saves and account changes.

Local checks: `npm test`, `npm run build`, `npm run package:transactions`. The destination repository, live API and internal libraries have not been tested from this sandbox.
