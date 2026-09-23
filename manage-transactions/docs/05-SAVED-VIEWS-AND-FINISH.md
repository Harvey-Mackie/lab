# Phase 5 — persistence choice and honest completion

## Task 16 — decide saved-view capability

**Goal:** deliver the current backend-free version; enable the future version only if a real service exists.

**Default action:** omit `savedViews`. No code change is needed. Users can still configure columns, resize, reorder, filter, sort and manually transfer settings. Configuration lasts while the component is mounted. There is no “This session” label.

**Check:** there is no saved-view search or Save as new/Update UI, no localStorage/sessionStorage write and no new network endpoint. This is the intended initial state, not an incomplete API integration.

### Optional later task — only with an existing approved service

1. Locate the actual view-service types, authenticated account scope, ownership rules and save/update operation. Do not invent their names or implementation from the illustrative code below.
2. Extend Task 7's wrapper `Pick<QueryTransactionsProps, ...>` with `"savedViews"`; its existing `{...props}` forwards this. Pass `savedViews={{ views, onSave }}` from the host. `views` contains actual `SavedView` settings. `onSave(view)` must complete only after the real service succeeds and must reject on failure.
3. Refresh the library or update the host's `views` state after success. The component does not load the library for you. Confirm the actual service can preserve the component's view ID or agree a specific adapter; do not assume its ID behaviour.
4. Remount/reset the workspace when the account changes. Do not retain another account's library or selection.
5. Check searchable saved views, explicit Save as new, Update, rejected saves, unavailable service, duplicate names and refresh. A mock callback proves UI behaviour only, not cross-device persistence.

**Stop if:** the backend is absent. Do not create browser storage, a fake endpoint or a simulated success to make the future controls appear finished.

## Task 17 — run final acceptance checks

**Goal:** verify the work integration, not just the original lab component.

**Edit:** tests and any last demonstrated small fixes; do not widen scope.

1. Rerun the work-repo typecheck, focused transaction tests and build recorded in Task 2. Compare results with the baseline. Preserve unrelated failures separately.
2. Recheck complete/empty/loading/error/retry/partial states and fresh-result selection reset in the real shell.
3. Recheck icon filters, date boundaries, amount totals, column visibility/order/resize/reset, keyboard dialogs, import/export, sticky headers, contained scrolling and zoom.
4. Recheck the Task 14 feature inventory and representative row-volume measurements. Do not omit this because the small synthetic fixture was fast.
5. If host actions were wired, run the identity/permission tests from Task 15. Otherwise explicitly report them as not connected.
6. Confirm there are no demo records in a production path, no duplicate query calls, no added secrets/private exports, no new implicit persistence and no accidental provider/router changes.
7. Review only your intended diff. A useful check is `git diff --check`, followed by the actual changed-file list. Untracked new files must also be reviewed; a blank diff does not mean there are no changes.

**Check:** every required item has an observed result or an explicit blocker. “The code looks right” and “the lab tests passed” are not work-repo verification.

**Stop if:** any required behaviour is missing or performance is unsuitable. Leave the old implementation available. Ask for the next scoped change instead of declaring migration complete.

## Task 18 — leave a small final handoff

**Goal:** make the integration easy to review and reverse.

Report:

```text
Implemented:
- Actual new module directory and wrapper path.
- Actual host page/hook connection (no endpoint changes).
- Which existing columns/actions/paging remain or were approved for change.
- Saved-view mode: omitted / real service integrated.

Verified:
- Exact commands and results.
- Manual scenarios, browser/zoom and row-volume measurements.

Not verified / blocked:
- Each remaining issue, with the specific missing fact or approval.

Rollback:
- Restore the previous page composition or existing feature-switch value.
- Remove only this integration's import/call site after reviewing overlapping edits.
- The old API client, providers and business services remain unchanged.

Publishing:
- No commit/push/PR in the work repository unless separately requested.
```

Do not use `git reset --hard`, `git clean` or bulk checkout commands as a rollback recipe. They may discard unrelated work. Keep the checkpoint current until the user accepts the result.

The public lab repository is a **one-way source reference**. Do not push private work code, checkpoint paths, screenshots, internal URLs or records back into it.
