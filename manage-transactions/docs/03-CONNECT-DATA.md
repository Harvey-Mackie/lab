# Phase 3 — connect existing query state

Prerequisite: the isolated synthetic component renders. The original page and query client are still intact.

## Task 7 — create the host wrapper

**Goal:** one small boundary file that the existing page can render.

**Edit:** only the new `WorkManageTransactions.tsx` file from Task 5.

Replace the temporary re-export with the shape in `examples/QueryTransactionsHost.tsx`. Use the actual copied import path:

```tsx
import {
  QueryTransactions,
  type QueryTransactionsProps,
} from "./portable-manage-transactions/portable";

type Props = Pick<QueryTransactionsProps,
  "result" | "loading" | "error" | "onRetry"
> & { workspaceKey: string };

export function WorkManageTransactions({workspaceKey, ...props}: Props) {
  return <QueryTransactions key={workspaceKey} {...props} />;
}
```

This wrapper fetches nothing and persists nothing. Initially omit `renderActions`, `onOpenTransaction` and `savedViews`; those need separate checks. Do not use `examples/ManageTransactionsHost.tsx` for the photographed API's positional IDs: it illustrates a different, already-normalized data source with stable identities.

**Check:** host typecheck/build passes. The synthetic fixture still renders when supplied a stable `workspaceKey`.

**Stop if:** the actual host result cannot satisfy the wrapper type. Inspect the mismatch rather than casting it away. An approved narrow adapter is possible, but must follow real semantics, not guessed defaults.

## Task 8 — connect the existing query without replacing it

**Goal:** the new wrapper uses the same query result and state as the existing page.

**Edit:** the host transaction page or existing page composition file only. Do not edit its API client, authentication, paging loop or query hook.

1. Locate the existing mapped query result, loading flag, error handling and retry function recorded in Task 1.
2. Render the new wrapper in an approved local comparison area or behind an **existing** feature switch. Keep the old table available; do not render both with conflicting selection-driven business controls in the production path.
3. Pass the actual mapped `getTransactions()` result (`null` before any result). Never pass `response`, `response.data` containing raw column arrays, or only `result.rows` to `QueryTransactions`.
4. If the page currently keeps only the rows, preserve the complete mapped result in the existing state owner so partial metadata is not lost. Make this as a separate small reviewed change; do not invent `isPartial: false` to satisfy the prop type.
5. Pass the actual loading flag. Pass the app's approved display error string; do not cast an Error object to string or expose raw internal response details.
6. Pass a retry **function**, not its invocation. Example: `onRetry={reload}`; if existing reload needs arguments, use `onRetry={() => reload(existingCriteria)}`. Do not write `onRetry={reload()}`.
7. Inspect the Network panel in an approved test environment. This component should add no fetch of its own and should not duplicate the page's existing query calls.

**Check:** the old and new views use the same result, loading flag and row count. No new endpoint, request parameters or account permissions were introduced. Repeat the host typecheck.

**Stop if:** only one server page is available but the proposed UI is supposed to filter the full result. Record the paging contract and wait for a decision; do not present page-local filtering as whole-dataset filtering.

## Task 9 — verify identity and selection reset

**Goal:** selected rows must never silently refer to different transactions after a new query.

**Edit:** only the wrapper call's key/state wiring if needed.

1. Derive `workspaceKey` from existing account/team/reconciliation/committed-search identity. Use an existing stable primitive where available. If composition is needed, a stable serialization of actual identity values is suitable; record the fields used.
2. Keep the key constant on ordinary rerenders. Do not use random values, `Date.now()` or an object as a React key. Changing the key should mean entering a different workspace/search, not typing in an unrelated control.
3. Pass the existing stored result object directly. Do not use `result={{...queryResult}}` or remap it in JSX on every render: the component interprets a replacement result object as new rows and clears selection.
4. A completed replacement query must supply a new result object, even if it reuses generated row IDs such as `"1"`. Do not mutate the old result in place.

**Check using synthetic/test results:** select row `"1"`, rerender without replacing data (selection remains), then replace the result with a different row also called `"1"` (selection clears). Refresh through loading (selection clears). Change workspace (settings and selection reset).

**Stop if:** the host reuses positional IDs across results without an observable result replacement. Fix the state boundary with evidence; do not treat generated IDs as permanent business identifiers.

## Task 10 — verify each request state

**Goal:** incomplete data never looks complete, and errors never leave actionable stale rows.

**Edit:** host tests/stories only unless a real wiring bug is demonstrated.

Test one row in each state separately:

| Input/state | Expected visible outcome |
| --- | --- |
| `result=null`, `loading=true` | Loading message; no table or host actions |
| Complete result | Rows; ordinary supplied-row count |
| Complete result with `rows=[]` | Empty message; no invented fixture rows |
| Error plus previous result | Error message; no old table/actions; retry if supplied |
| Error and loading both set | Error takes priority |
| `isPartial=true`, `hasMore=false` | Rows stay visible **with Partial results warning** |
| `hasMore=true` | Also treated as incomplete |
| Retry callback | Existing host reload invoked; no second API implementation |
| New successful result | Warning follows new metadata; prior selection does not carry over |

Test malformed amount, invalid sign, duplicate IDs and a timestamp date in a synthetic result. The adapter must show its error state rather than silently coerce values. If the real API legitimately uses those representations, return to Task 3 and agree a precise adapter change.

**Check:** write down the observed state for every row of the matrix; add tests using the host's current framework where possible.

**Stop if:** partial metadata disappears or retry causes duplicate requests. Do not change the component to hide a genuine partial-result warning.

**Next:** [Phase 4](04-INTEGRATE-AND-VERIFY.md).
