# Phase 2 — copy, compile, then render synthetic data

Prerequisite: Tasks 1–3 are recorded. Default to **source copy** for an agent that needs to inspect and adapt files. Do not install both source and the compiled package.

## Task 4 — copy the module without replacing host files

**Goal:** add an isolated feature directory, with zero changes to the existing page.

**Edit:** only a new destination directory approved by the work-repo conventions.

1. Pick a new directory under the existing transactions feature. Example only: `src/components/transactions/portable-manage-transactions/`. If it exists, inspect it and stop before overwriting anything.
2. Copy the **runtime contents** of the lab's `manage-transactions/src/` into that directory, preserving relative paths; use the exact 22-file list in Step 4. Do not flatten the folders or rename individual source files during this step.
3. The result should be:

   ```text
   portable-manage-transactions/
     portable/index.ts
     components/DateCondition.tsx, FilterPopover.tsx, Icon.tsx, ...
     transactions/QueryTransactions.tsx, ManageTransactions.tsx, ...
   ```

   Do not accidentally create `portable-manage-transactions/src/src/`.

4. Copy the 22 runtime files listed in [FILE_MAP.md](FILE_MAP.md). The lab `src/transactions/*.test.ts` files use Node's test runner; keep those tests in the lab copy initially if the host's test runner differs. They are not component runtime dependencies. Port relevant assertions into the existing host test framework later.
5. Do **not** copy lab `package.json`, lockfile, TS configs, scripts, `node_modules`, `dist`, screenshots, prototype code or root/global CSS into the work app.

**Check:** compare the destination's runtime filenames against the file map. Confirm public entry `portable/index.ts`, three folders and five component CSS files exist. Run `git diff --stat` / `git status --short` in the work repo: only the intended new feature files should be yours.

**Stop if:** copying would overwrite existing files or private work policies prohibit the transfer. Ask for an approved destination/process. Do not change the work application's dependency manifest.

## Task 5 — prove the import compiles

**Goal:** resolve the module before connecting any API data.

**Edit:** one small new wrapper file adjacent to the copied module; no existing page yet.

1. Create `WorkManageTransactions.tsx` next to the copied directory. Start with a tiny re-export so there is no unused local import:

   ```tsx
   export { QueryTransactions as WorkManageTransactions }
     from "./portable-manage-transactions/portable";
   ```

   Adjust only the relative directory to the path recorded in Task 4.

2. Run the **host's** typecheck and build commands from Task 2. Source imports its own CSS; do not add the sandbox global stylesheet.
3. If the only new failure concerns relative imports ending in `.ts`, either use an already-supported host compiler option or remove the `.ts` suffix from relative imports **inside the copied module only** where the host resolver supports extensionless imports. Confirm by rebuilding. Do not replace the entire TS config or loosen strictness.
4. If the host disallows raw CSS imports by design, stop to agree a scoped styling adaptation. Do not remove styling or rewrite all internal UI primitives to silence the build.

**Check:** an actual successful host typecheck/build, with no API calls and no UI behaviour change.

**Stop if:** React, CSS, module resolution or browser compatibility requires a broader change than a local import adaptation. Record the exact compiler error and ask.

### Alternative only when approved: install the built package

Build the archive in the lab copy, or receive an approved built archive. Install it using the work repository's existing package manager and local-package convention. Do not fetch an unrelated package with a similar name from a registry. Import:

```tsx
import { QueryTransactions } from "@recs-ui/manage-transactions";
import "@recs-ui/manage-transactions/style.css";
```

The explicit CSS import is required for the compiled package. Do not also copy the source. The package still requires compatible React and enterprise browsers; compiling does not polyfill browser APIs.

## Task 6 — render a synthetic result in isolation

**Goal:** prove the UI works before diagnosing real-data differences.

**Edit:** one existing local story/test fixture or a user-approved development-only preview. Do not add a production route just for this test.

Use the actual wrapper import and this deliberately synthetic result:

```tsx
const result = {
  rows: [{
    id: "1",
    recId: "Synthetic reconciliation",
    type: "L",
    sign: "DR",
    amount: "120.30",
    valueDate: "2026-09-10",
    ref1: "SYNTHETIC-001",
  }],
  continuationToken: null,
  hasMore: false,
  isPartial: false,
  partialMessage: null,
};

<WorkManageTransactions result={result} />;
```

Keep `result` stable (module constant or fixture state), not reconstructed on every render. Omitted text fields are intentional. Do not send this fixture through a live API.

**Check:** exactly one row shows `120.30`, `DR`, `L` and the synthetic reference. **Customize table** opens. There is no saved-view library, “This session” label or browser persistence. Selecting the row shows `-120.30`. The console has no new errors.

**Stop if:** the component cannot render this result. Fix the local import/style/runtime issue before touching the real API client.

**Next:** [Phase 3](03-CONNECT-DATA.md).
