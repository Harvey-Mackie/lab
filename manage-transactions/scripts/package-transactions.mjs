import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { execFileSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const output = resolve(root, "dist/manage-transactions");
const files = new Set();

// The ESM consumer imports style.css explicitly; declarations must not require CSS loaders.
function cleanDeclarationImports(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = resolve(directory, entry.name);
    if (entry.isDirectory()) cleanDeclarationImports(file);
    else if (entry.name.endsWith(".d.ts")) {
      const source = readFileSync(file, "utf8");
      writeFileSync(
        file,
        source.replace(/^import ["'][^"']+\.css["'];\r?\n/gm, ""),
      );
    }
  }
}
cleanDeclarationImports(resolve(output, "types"));

// ponytail: copy the actual import closure, not the app or an independently maintained file list.
function copyModule(file) {
  if (files.has(file)) return;
  if (!file.startsWith(`${root}/src/`))
    throw new Error(`Unexpected source path: ${file}`);
  files.add(file);
  const target = resolve(output, relative(root, file));
  mkdirSync(dirname(target), { recursive: true });
  cpSync(file, target);
  const source = readFileSync(file, "utf8");
  for (const [, dependency] of source.matchAll(
    /(?:from\s*|import\s*)["']([^"']+)["']/g,
  )) {
    if (!dependency.startsWith(".")) continue;
    const base = resolve(dirname(file), dependency);
    const next = [base, `${base}.ts`, `${base}.tsx`].find(existsSync);
    if (!next) throw new Error(`Unresolved import: ${dependency} in ${file}`);
    copyModule(next);
  }
}

copyModule(resolve(root, "src/portable/index.ts"));
cpSync(
  resolve(root, "docs/MANAGE_TRANSACTIONS_INTEGRATION.md"),
  resolve(output, "README.md"),
);
mkdirSync(resolve(output, "examples"), { recursive: true });
cpSync(
  resolve(root, "examples/ManageTransactionsHost.tsx"),
  resolve(output, "examples/ManageTransactionsHost.tsx"),
);
cpSync(
  resolve(root, "examples/QueryTransactionsHost.tsx"),
  resolve(output, "examples/QueryTransactionsHost.tsx"),
);
writeFileSync(
  resolve(output, "package.json"),
  JSON.stringify(
    {
      name: "@recs-ui/manage-transactions",
      version: "0.1.0",
      private: true,
      type: "module",
      description:
        "Portable Option E transactions UI; host-owned data, actions and optional saved views",
      main: "./transactions.js",
      types: "./types/portable/index.d.ts",
      exports: {
        ".": {
          types: "./types/portable/index.d.ts",
          import: "./transactions.js",
        },
        "./style.css": "./style.css",
      },
      sideEffects: ["**/*.css"],
      peerDependencies: { react: ">=19.0.0 <20" },
      files: [
        "transactions.js",
        "style.css",
        "types",
        "src",
        "examples",
        "README.md",
      ],
    },
    null,
    2,
  ) + "\n",
);
const artifacts = resolve(root, "artifacts");
mkdirSync(artifacts, { recursive: true });
execFileSync("npm", ["pack", output, "--pack-destination", artifacts], {
  cwd: root,
  stdio: "inherit",
});
console.log(`Portable component and ${files.size} source files: ${output}`);
