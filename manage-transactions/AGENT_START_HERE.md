# Start here — work-machine agent

## First, get the reference files onto the work machine

Use only a transfer method permitted by your employer. This is a public reference repository; never copy work source or data back into it.

1. Open a terminal in an approved parent directory **outside the work application's checkout**.
2. Confirm there is no existing folder called `lab-transactions-reference` there. If there is, inspect it rather than overwriting it.
3. If GitHub access is permitted, run:

   ```sh
   git clone --branch temp --single-branch https://github.com/Harvey-Mackie/lab.git lab-transactions-reference
   ```

4. Open `lab-transactions-reference/manage-transactions/AGENT_START_HERE.md`. Only the `manage-transactions/` directory is relevant; do not run or install the other lab projects.
5. Give the work agent the **absolute path** of that reference directory and the **absolute path** of your actual work application. Its implementation changes belong in the work application, not this reference checkout.

If cloning is blocked, obtain this directory through an approved download/transfer process. Do not bypass network or company policy. No installation is required just to read the guide or copy the runtime source.

## Copy this prompt into your work agent

```text
I want to integrate the reusable Manage Transactions Option E component into this work repository.
The reference implementation is in the manage-transactions directory of Harvey-Mackie/lab, branch temp.
Use the locally available copy of that directory; do not upload work source or data to the public lab repo.

Read AGENT_START_HERE.md and docs/01-DISCOVER.md in that directory.
Do Task 1 only. It is read-only. Do not implement later tasks yet.
Follow the work repository's AGENTS.md and existing conventions.
Tell me the real paths and commands you found, not assumed paths from the screenshots.
When done, update the local migration checkpoint and report the next task number.
If anything is missing or ambiguous, ask one specific question. Do not guess, cast types away,
upgrade dependencies, rewrite the API, or remove existing features to get a passing build.
```

After each successful task, send:

```text
Continue with the next numbered task only. Read the checkpoint first.
Make only that task's changes, run its check, and stop with a short result.
```

After the agent loses context or you switch models, send:

```text
Resume the Manage Transactions migration. Read AGENT_START_HERE.md,
the local migration checkpoint, and only the guide section for the next task.
Verify the checkpoint against the current files. Do not redo completed tasks.
Complete one task, run its checks, then update the checkpoint and stop.
```

## Outcome, not a redesign

Embed the existing Option E implementation in the work application's existing shell. Reuse its current transaction query flow. Keep the table central; keep filters behind column icons; put configuration behind **Customize table**. Use mount-local settings until there is a real saved-views service. Do not add a “This session” badge or promise account persistence.

The work machine has the authoritative application source. The lab component was checked separately, not against that application. The short interface reference is [here](docs/MANAGE_TRANSACTIONS_INTEGRATION.md); the numbered files below explain how to apply it safely.

## Work in small checkpoints

For every task:

1. Read its goal, exact file scope, instructions, check and stop condition.
2. Inspect the named files before changing them. Actual work-repo source wins over these examples.
3. Make the smallest change that completes this task. Do not bundle the next task into it.
4. Run the stated check using the work repository's existing tooling.
5. Update `migration-progress.local.md` from [the template](docs/PROGRESS_TEMPLATE.md), stored in the local lab copy or another approved local-only location. Do not commit work-system details to this public repository.
6. Reply using this format:

```text
Task completed: <number and title>
Changed: <file paths, or none>
Verified: <exact command/check and observed result>
Not verified: <anything still untested>
Blocked: <one concrete missing fact, or none>
Next task: <number>
```

If a check fails, keep the task marked incomplete. Record the actual error. Do not bypass it with `any`, `as unknown as`, `@ts-ignore`, unsafe default data or disabled tests. A pre-existing failing check is a baseline issue, not permission to repair unrelated work.

## Task index

| Task | Small outcome | Guide |
| --- | --- | --- |
| 1 | Find the actual work files and instructions | [01](docs/01-DISCOVER.md#task-1--find-the-real-files-read-only) |
| 2 | Record baseline and compatibility | [01](docs/01-DISCOVER.md#task-2--record-the-baseline-and-compatibility-read-only) |
| 3 | Confirm the real query result and identity | [01](docs/01-DISCOVER.md#task-3--confirm-the-data-contract-read-only) |
| 4 | Choose a new destination and copy source | [02](docs/02-COPY-AND-COMPILE.md#task-4--copy-the-module-without-replacing-host-files) |
| 5 | Compile an import without rendering | [02](docs/02-COPY-AND-COMPILE.md#task-5--prove-the-import-compiles) |
| 6 | Render one synthetic result in isolation | [02](docs/02-COPY-AND-COMPILE.md#task-6--render-a-synthetic-result-in-isolation) |
| 7 | Create a tiny host wrapper | [03](docs/03-CONNECT-DATA.md#task-7--create-the-host-wrapper) |
| 8 | Connect the existing query state | [03](docs/03-CONNECT-DATA.md#task-8--connect-the-existing-query-without-replacing-it) |
| 9 | Establish workspace and result identity | [03](docs/03-CONNECT-DATA.md#task-9--verify-identity-and-selection-reset) |
| 10 | Check loading, errors and partial results | [03](docs/03-CONNECT-DATA.md#task-10--verify-each-request-state) |
| 11 | Check filters, sorting and totals | [04](docs/04-INTEGRATE-AND-VERIFY.md#task-11--check-filters-sorting-and-totals) |
| 12 | Check columns, dialogs and layout | [04](docs/04-INTEGRATE-AND-VERIFY.md#task-12--check-columns-keyboard-and-layout) |
| 13 | Check settings transfer without storage | [04](docs/04-INTEGRATE-AND-VERIFY.md#task-13--check-import-export-and-defaults) |
| 14 | Account for existing columns and paging | [04](docs/04-INTEGRATE-AND-VERIFY.md#task-14--preserve-existing-features-and-measure-row-volume) |
| 15 | Wire permitted host actions, if safe | [04](docs/04-INTEGRATE-AND-VERIFY.md#task-15--connect-host-actions-only-after-identity-is-proven) |
| 16 | Leave persistence off, or use a real service | [05](docs/05-SAVED-VIEWS-AND-FINISH.md#task-16--decide-saved-view-capability) |
| 17 | Run work-repo acceptance checks | [05](docs/05-SAVED-VIEWS-AND-FINISH.md#task-17--run-final-acceptance-checks) |
| 18 | Explain the change and rollback | [05](docs/05-SAVED-VIEWS-AND-FINISH.md#task-18--leave-a-small-final-handoff) |

## Suggested skills — optional, never a prerequisite

If already available on the work machine, use `ponytail` for minimal changes, `codebase-design` for the host/component boundary, and the repository's normal testing/review skill. Do not install skills, plugins or dependencies simply because this guide mentions them. Every required action is explained here without depending on those skills.

## Non-negotiable boundaries

- Do not edit the company API client to make this component fit. Inspect it and adapt at the UI boundary only when the actual semantics are known.
- Do not replace host `package.json`, lockfiles, router, providers, authentication, permissions or compiler config with lab files.
- Do not introduce localStorage/sessionStorage persistence or an invented views endpoint.
- Do not send the photographed positional row IDs to business APIs.
- Do not quietly remove extra columns, existing actions or server pagination.
- Do not make live transaction changes during testing. Use approved local/test fixtures and existing test infrastructure.
- Do not copy private work code, screenshots, credentials, real rows or internal URLs into this public repository or model prompts without company approval.
- Do not commit, push or open a PR in the work repository until the user asks; implementation permission is not publishing permission.
