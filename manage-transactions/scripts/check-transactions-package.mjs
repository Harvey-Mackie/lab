import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = resolve(import.meta.dirname, "..");
const archive = resolve(
  root,
  "artifacts/recs-ui-manage-transactions-0.1.0.tgz",
);
const consumer = mkdtempSync(join(tmpdir(), "transactions-consumer-"));
const modules = join(consumer, "node_modules");
mkdirSync(join(modules, "@recs-ui"), { recursive: true });
execFileSync("tar", ["-xzf", archive, "-C", consumer]);
symlinkSync(
  join(consumer, "package"),
  join(modules, "@recs-ui/manage-transactions"),
);
symlinkSync(resolve(root, "node_modules/react"), join(modules, "react"));
symlinkSync(resolve(root, "node_modules/@types"), join(modules, "@types"));
writeFileSync(join(consumer, "package.json"), '{"type":"module"}\n');
writeFileSync(
  join(consumer, "consumer.tsx"),
  `
import { QueryTransactions, ManageTransactions, type TransactionQueryResult, type Transaction } from "@recs-ui/manage-transactions";
const result: TransactionQueryResult = {rows:[{id:"1",amount:"12.34",sign:"CR",type:"L"}],continuationToken:null,hasMore:false,isPartial:false,partialMessage:null};
export const query = <QueryTransactions result={result} onOpenTransaction={(id: string) => void id} />;
const rows: Transaction<string>[] = [];
export const custom = <ManageTransactions rows={rows} renderActions={({selectedRows}) => <span>{selectedRows.length}</span>} />;
`,
);
execFileSync(
  resolve(root, "node_modules/.bin/tsc"),
  [
    "--noEmit",
    "--strict",
    "--skipLibCheck",
    "false",
    "--noUncheckedSideEffectImports",
    "--jsx",
    "react-jsx",
    "--module",
    "ESNext",
    "--moduleResolution",
    "Bundler",
    "--target",
    "ES2022",
    "--types",
    "react",
    "--lib",
    "ES2022,DOM,DOM.Iterable",
    join(consumer, "consumer.tsx"),
  ],
  { cwd: consumer, stdio: "inherit" },
);
const manifest = JSON.parse(
  readFileSync(join(consumer, "package/package.json"), "utf8"),
);
assert.deepEqual(manifest.peerDependencies, { react: ">=19.0.0 <20" });
const api = await import(
  pathToFileURL(join(consumer, "package/transactions.js")).href
);
const html = renderToStaticMarkup(
  createElement(api.QueryTransactions, {
    result: {
      rows: [
        {
          id: "1",
          amount: "12.34",
          sign: "CR",
          type: "L",
          recId: "Package smoke row",
        },
      ],
      continuationToken: null,
      hasMore: false,
      isPartial: true,
      partialMessage: "Package partial warning",
    },
  }),
);
assert.match(html, /Package smoke row/);
assert.match(html, /Package partial warning/);
assert.match(html, /Customize table/);
assert.doesNotMatch(html, /This session|Start with a saved view/);
const listing = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" });
assert.doesNotMatch(
  listing,
  /fixtures|prototype\/|references\/|App\.tsx|styles\.css|\.test\./,
);
console.log(
  `Package consumer type-check and server render passed: ${consumer}`,
);
