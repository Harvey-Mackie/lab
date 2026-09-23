# Manage Transactions — reusable Option E

Start with [AGENT_START_HERE.md](AGENT_START_HERE.md). It contains a paste-ready prompt and a small-step migration sequence for the agent on your work machine.

This directory is the portable React component, not the original prototype app. It contains source, tests, examples, build tools and integration instructions. It does **not** contain company screenshots, production records, credentials, the company API client, application routing or prototype pages.

The selected design keeps the table central and configuration behind **Customize table**. Filters are behind column icons. Columns can be resized, hidden and reordered with accessible chooser controls. Date filters support greater than, less than and inclusive between. Settings import/export works without a backend. Saved-view persistence is an optional host capability, not implemented account storage.

## Fastest transfer: copy the source

Copy **the 22 runtime files under this directory's `src/`**, preserving its three subdirectories, into a new feature subdirectory in the work repository. [FILE_MAP.md](docs/FILE_MAP.md) lists every runtime file. Keep the Node-runner `*.test.ts` files in the reference checkout initially if the work app uses a different test framework. The detailed guide first helps the work agent discover and confirm that destination. Do not copy this project's package manifest, lockfile, compiler settings or build tooling over the work repository's equivalents.

Import `QueryTransactions` from the copied `portable/index.ts` and pass the existing `getTransactions()` result. Keep the existing API, authentication, routing, permissions and business actions. Source imports its own component CSS.

```tsx
<QueryTransactions result={queryResult} loading={loading} error={errorMessage} onRetry={reload} />
```

Those variable names are illustrative. The work agent must find the actual values in the existing page; it must not invent a hook or endpoint.

## Build an installable package instead

These commands run **inside this lab directory**, not inside the work application:

```sh
npm ci
npm run typecheck
npm test
npm run package:transactions
npm run check:transactions-package
```

Output: `artifacts/recs-ui-manage-transactions-0.1.0.tgz`. Nothing is published. Building requires Node >=22.18 and approved dependency access. The component itself uses React 19 and native dialog/popover/ResizeObserver; the work app does not need Vite or this build-time TypeScript version just to use the component.

The source-copy approach does not require running these build commands on the work machine. Tests are also human-readable examples if the work agent cannot install dependencies.

## Read in this order

1. [Start prompt and checkpoints](AGENT_START_HERE.md)
2. [Discover the work application](docs/01-DISCOVER.md)
3. [Copy and compile the component](docs/02-COPY-AND-COMPILE.md)
4. [Connect the existing result safely](docs/03-CONNECT-DATA.md)
5. [Check UI, columns and existing actions](docs/04-INTEGRATE-AND-VERIFY.md)
6. [Optional saved views and final handoff](docs/05-SAVED-VIEWS-AND-FINISH.md)

Use the shorter [interface reference](docs/MANAGE_TRANSACTIONS_INTEGRATION.md) when you need prop/type details. [FILE_MAP.md](docs/FILE_MAP.md) identifies exactly which file does what. [PROGRESS_TEMPLATE.md](docs/PROGRESS_TEMPLATE.md) lets a small-context agent resume safely.

## Important limits

- This is an 11-data-column implementation. The photographed work page also has additional fields. Keep the old page available until missing columns/actions are reviewed; do not silently remove them.
- The photographed client generates result-local row IDs. They are **not** business identifiers for mutation APIs.
- Incomplete results can have `hasMore: false` and `isPartial: true`; the wrapper keeps the warning.
- Filtering and sorting run on supplied rows. There is no virtualization or table pagination. Measure representative result sizes in the work app before replacing its existing paging.
- No live company API, internal design-system integration, real colleague usability test or cross-device persistence is verified by this repository.
