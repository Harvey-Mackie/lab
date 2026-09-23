# Phase 4 — verify behaviour and preserve the existing product

Prerequisite: existing query data and all request states work. These tasks do not authorise any live transaction mutation.

## Task 11 — check filters, sorting and totals

**Goal:** prove the same controls mean the same thing in the host app.

**Edit:** local tests/stories only, unless a demonstrated defect needs a narrowly scoped fix.

1. Use three synthetic rows dated `2026-09-10`, `2026-09-11`, `2026-09-12`.
2. Open the **Value Date** column's filter icon. Greater than 11 September must show only the 12th; less than the 11th must show only the 10th; between the 10th and 12th must include all three. Equal start/end includes that one day.
3. An incomplete or reversed interval must show a validation message and no apparently unfiltered results. Clear the date filter and confirm every associated boundary/operator resets.
4. Filter Type with actual `L` and `S` rows. Both options must remain available after choosing one, because choices are derived from the full supplied array. Legitimate unfamiliar status/team strings should also appear.
5. Combine Ref 1 and Ref 2 filters. Both must match (AND), and each searches its own field.
6. Sort amounts `2.00`, `10.00`, `100.00`: ascending is numeric, not alphabetical. Sort calendar dates across a month boundary. Check the original result array was not reordered in place.
7. Select `120.30` DR and `20.30` CR. Net total must be `-100.00`. Filter one selected row out; the UI must warn that a selection is hidden. Clear selection and confirm zero.

**Check:** port assertions from `src/transactions/portable-model.test.ts`, `id-support.test.ts` and `transaction-query-adapter.test.ts` into the host's normal runner if needed. Do not add Node's test runner to the host merely to copy these files unchanged.

**Stop if:** money signs/units/currencies or date semantics differ from the agreed contract. Do not round or reinterpret production data to fit a test.

## Task 12 — check columns, keyboard and layout

**Goal:** Option E remains usable inside the real page shell.

**Edit:** scoped local layout styles only if measurements prove a problem.

1. Open **Customize table → Choose columns**. Hide Ref 4 and apply; it disappears. Reopen, change a checkbox then Cancel; the table must not change.
2. Move Amount up with the chooser arrow and apply; header/cell order must move together. Try hiding the last remaining visible data column; the UI must prevent it. Row selection stays first.
3. Drag the Amount header edge. Its header/body widths stay aligned. Keyboard-focus the resize handle: arrows resize, Shift+arrows take larger steps, Enter or double-click resets width. Resizing must not sort or select rows.
4. Open filters with the keyboard, edit a field, close with Escape and verify focus return. Test the native customization/columns dialogs with Tab, Escape, Cancel and Apply.
5. Test all columns, the longest allowed labels and the host's normal zoom plus 200% zoom. The page should remain within the viewport while `.table-scroll` owns horizontal overflow. Scroll down inside the table and confirm headers stay sticky.
6. If the host grid/flex parent expands the page, inspect its measured widths. A `min-width: 0` on the relevant host flex/grid item may be the small fix. Do not apply `overflow-x: hidden` to the whole page, because it hides inaccessible content.

**Check:** record actual viewport width, document width, scroll-container client/scroll widths, browser and zoom. The document should not grow just because the table has more columns. Record any keyboard failure specifically.

**Stop if:** company browser policy prevents the native controls or the design system requires a larger conversion. Ask for the approved alternative rather than adding unreviewed dependencies.

## Task 13 — check import, export and defaults

**Goal:** configuration works without pretending the account stores it.

**Edit:** tests/fixtures only. Leave `savedViews` omitted.

1. Change a date filter, sort, column order, visibility and width. Export settings from **Customize table**.
2. Inspect the generated JSON using synthetic filters. It should contain a versioned settings collection: filters, sort, columns and optional widths. It must not contain transaction records or selected row IDs.
3. Reset columns/filters/sort, then import that file. Confirm the exact settings return only after **Apply imported settings**. Import must not create an account-saved view.
4. For a multi-view export, choose which view to apply; do not silently use the first. Check a malformed JSON file, invalid date, repeated column, all-hidden columns and a file larger than 256 KB are rejected without changing current settings.
5. Reload/remount the component. With no saved-views service, default settings return (or the host's explicit `initialSettings`). No storage should be introduced to make this test look persistent.
6. Note that `initialSettings` is read once on mount. The Reset action restores standard defaults: all 11 data columns, original order and no filters. It does not reset back to arbitrary custom initial settings. If the host genuinely needs custom defaults, extend Task 7's wrapper `Pick` with `"initialSettings"` and pass an approved settings object; otherwise leave it omitted.

**Check:** consult `views.test.ts` for schema limits and invalid examples. Inspect the exported file before sharing: filter text itself may contain sensitive information even though rows are absent.

**Stop if:** company policy prohibits manual configuration export/import. Ask whether these controls should be hidden by an approved capability change. Do not send exported filters outside approved channels.

## Task 14 — preserve existing features and measure row volume

**Goal:** prevent a “successful” UI swap that loses existing work features.

**Edit:** no deletion of the old implementation yet.

1. Compare the old and new pages field by field. The portable module has 11 data columns. The photographs also showed review date, last comment and category/subcategory on the old page. Find their real source and record whether they remain required.
2. Compare every action, navigation link, permission rule, currency display, paging control and empty/error state. Create a local list: preserved / intentionally deferred with approval / missing.
3. Keep the old table accessible in the approved comparison/feature-switch flow until that list is accepted. Do not infer that missing fields are unimportant because they were outside the original screenshot viewport.
4. Measure the actual normal and high-end result sizes using approved synthetic data or test infrastructure. The photographed client requests 500 rows per page and has a 100-page cap; potentially large accumulated arrays are possible.
5. This module renders all supplied rows and has no virtualization/table pagination. Measure opening, filtering, sorting and resizing at representative sizes. Do not claim it is suitable for 50,000 rows without evidence.
6. If existing server/client paging is needed, retain it until an approved integration decision. Simply slicing rows before passing them changes filtering/count/selection scope; that is not an equivalent performance fix.

**Check:** obtain an explicit decision for missing columns/actions and record performance measurements. Only then consider making the new table the normal page.

**Stop if:** a required column, business action or paging capability is missing. Ask whether to extend the module or defer replacement. This guide does not grant permission to remove existing features.

## Task 15 — connect host actions only after identity is proven

**Goal:** reuse existing host actions without treating display rows as mutation payloads.

**Edit:** host wrapper/action composition only; keep business services, permissions and confirmations intact.

1. Initially leave actions unwired. Find the original action's expected input, permission check, eligibility check, confirmation and success/failure handling.
2. Establish the actual backend business identifier on the **original host record**. Photographed `id: String(offset + rowIndex + 1)` is not that identifier.
3. If a safe identifier exists, extend Task 7's wrapper `Pick<QueryTransactionsProps, ...>` with `"renderActions"` (and `"onOpenTransaction"` only if needed). The existing `{...props}` forwards these; do not create a second wrapper or fetch flow. Use `renderActions={({selectedRows, clearSelection}) => ...}` to render the existing action component. Resolve selected display IDs against the **same current result's original records**, then pass the real identifier to the existing action flow.
4. Remember `selectedRows` includes selections hidden by filters. Preserve or add the host's existing explicit handling of this situation; do not silently act on a different subset.
5. Clear selection only after confirmed success. Keep selection and show the existing error on failure. The component hides actions during loading/error; eligibility on partial results remains a host decision that must be explicit.
6. `onOpenTransaction` also receives the result-local display ID. Resolve it to the original current record before navigating if the details route needs a business ID.

**Check:** use mocked services to verify real business IDs, denied permissions, ineligible rows, cancellation, failure, success, hidden selections and result replacement. Do not execute a live mutation as the test.

**Stop if:** the current result has no provable business identifier. Keep the new component read-only and ask for the correct record/key mapping. Never send the display ID or entire display row to an API simply because TypeScript can be made to accept it.

**Next:** [Phase 5](05-SAVED-VIEWS-AND-FINISH.md).
