import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { emptyFilters } from "./data.ts";
import { defaultColumns, type ViewSettings } from "./views.ts";

test("Option E renders standalone and exposes persistence only through the host adapter", async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    appType: "custom",
  });
  const settings: ViewSettings = {
    filters: { ...emptyFilters },
    sortKey: "original",
    sortDirection: "asc",
    columns: defaultColumns.map((column) => ({ ...column })),
  };
  let writes = 0;
  try {
    const { TableCustomization } = await server.ssrLoadModule(
      "/src/transactions/TableCustomization.tsx",
    );
    const props = {
      settings,
      onChange: () => {
        writes++;
      },
    };
    const withoutStorage = renderToStaticMarkup(
      createElement(TableCustomization, props),
    );
    assert.match(withoutStorage, /Customize table/);
    assert.match(withoutStorage, /Choose columns/);
    assert.match(withoutStorage, /Import settings/);
    assert.match(withoutStorage, /Export settings/);
    assert.doesNotMatch(
      withoutStorage,
      /Save as new view|Start with a saved view|This session|localStorage/,
    );
    const withHost = renderToStaticMarkup(
      createElement(TableCustomization, {
        ...props,
        savedViews: {
          views: [],
          onSave: () => {
            writes++;
          },
        },
      }),
    );
    assert.match(withHost, /Start with a saved view/);
    assert.match(withHost, /Save as new view/);
    assert.match(withHost, /aria-haspopup="dialog"/);
    const unavailable = renderToStaticMarkup(
      createElement(TableCustomization, { ...props, disabled: true }),
    );
    assert.match(unavailable, /class="table-customization" hidden=""/);
    assert.match(unavailable, /style="display:none"/);
    assert.match(unavailable, /class="secondary-button" disabled=""/);
    assert.equal(
      writes,
      0,
      "Rendering must not change settings or write to persistence",
    );
  } finally {
    await server.close();
  }
});
