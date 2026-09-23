# Phase 1 — discover, without changing application code

Start with [the agent instructions](../AGENT_START_HERE.md). Complete one numbered task per agent turn. Record facts in the local checkpoint.

## Task 1 — find the real files (read-only)

**Goal:** locate the existing implementation so later tasks use real paths and variable names.

**Edit:** no application files. Only the local checkpoint.

1. Identify the work-repo root and read its `AGENTS.md` plus instructions applying to the transactions directory. Do not assume this lab repo's conventions apply.
2. Inspect `git status --short`. Record unrelated changes; do not stash, reset or delete them.
3. Search with the existing IDE or `rg`:

   ```sh
   rg --files -g '*Transaction*' -g '*transaction*' -g 'AGENTS.md' -g 'package.json' -g '*lock*' -g 'tsconfig*.json'
   rg -n 'getTransactions|TransactionQueryResult|TransactionPage' src
   ```

4. Find the transaction page, query client, row type and the caller/hook holding query state. The photographs used names such as `TransactionPage.tsx`, `transactionQueryApi.ts` and `transaction.types.ts`; treat those as search hints, not guaranteed paths.
5. Find the current table renderer, action controls, page provider/layout and CSS/styled files.

**Check:** list each actual file path and one sentence describing its job. Name the actual variable that holds the mapped query result. If only a rows array is retained, say so.

**Stop if:** a file cannot be found or multiple candidate pages remain. Ask which route/page is intended. Do not invent a missing file or endpoint.

## Task 2 — record the baseline and compatibility (read-only)

**Goal:** know what already works and whether the component can compile in this app.

**Edit:** no application code or dependency files.

1. Read the host `package.json`, lockfile and relevant TS configuration. Use the host's existing package manager; do not run npm in a pnpm/yarn workspace just because this guide uses npm in the lab.
2. Find and run the existing typecheck, focused transaction tests and build scripts. Write the exact commands and results. A pre-existing failure must remain distinguishable from a new failure.
3. Check React. The tested component uses React 19; the compiled package declares `>=19.0.0 <20`. Do not upgrade the host framework as an integration shortcut.
4. Check that the host can import ordinary `.css` from TSX. Check its supported browsers for native `<dialog>`, Popover API, pointer events, ResizeObserver and BigInt.
5. Source files use modern TypeScript/JavaScript and some relative `.ts` imports. Record whether the host permits these. The lab build's Node/TypeScript/Vite versions are not instructions to replace the host toolchain.

**Check:** record an explicit compatible / incompatible / unverified result for React, CSS and browser support, plus the baseline commands.

**Stop if:** dependency policy, React version or browser support is incompatible. Describe the exact mismatch and ask for a choice; do not add a polyfill, new table library or framework upgrade silently.

## Task 3 — confirm the data contract (read-only)

**Goal:** verify the actual hook returns what `QueryTransactions` expects.

**Read:** host query client + DTO; lab `src/transactions/transaction-query-adapter.ts`.

1. Compare the host's mapped result with:

   ```ts
   {
     rows: Transaction[],
     continuationToken: string | null,
     hasMore: boolean,
     isPartial: boolean,
     partialMessage: string | null
   }
   ```

   This is the **return value of `getTransactions()`**, not an Axios response and not the backend's `{ columns, rows: unknown[][] }` representation.

2. Confirm the mapped row fields: `id`, `recId`, `type`, `sign`, `amount`, `valueDate`, `ref1`–`ref4`, `exceptionStatus`, `assignedTeam`. Optional display text may be absent. `recId` is used as the reconciliation-name display field because the photographed mapper maps `recName` to it.
3. Read actual value semantics. This adapter requires amount strings representing non-negative **major units**, at most two decimal places, with a separate `DR`/`CR` sign. It refuses negative, malformed, over-precise or unsafe values instead of changing them. Check currency compatibility before any total.
4. Dates must be calendar values (`YYYY-MM-DD` or `DD/MM/YYYY`), not timestamps. Do not use `slice(0, 10)` until the host's timezone/calendar contract is established.
5. Check ID creation. The photographed mapper uses `String(offset + rowIndex + 1)`. Record whether the current implementation still does. These IDs identify rows within one result, not business records across queries.
6. Identify any actual business identifier separately. If none is present, record **business actions blocked**; you can still integrate the read-only table.
7. Confirm incomplete-result behaviour. `hasMore: false` can coexist with `isPartial: true`. Do not equate “no continuation” with “complete”.

**Check:** record each match/difference and the source line/type supporting it. Use synthetic or approved redacted examples, never real customer data in the public lab.

**Stop if:** amounts, dates or identities differ. Ask one precise question. Do not force the host result through `as TransactionQueryResult`, convert unknown amounts to zero, or discard partial status.

**Next:** [Phase 2](02-COPY-AND-COMPILE.md).
