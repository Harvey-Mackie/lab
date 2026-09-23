import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "../components/Icon";
import { ColumnsDialog } from "./ColumnsDialog";
import { emptyFilters } from "./data";
import { SavedViewPicker } from "./SavedViewPicker";
import {
  defaultColumns,
  parseViews,
  serializeViews,
  settingsEqual,
  validateViewSettings,
  type SavedView,
  type ViewSettings,
} from "./views";
import "./table-customization.css";

/** The host owns persistence, identity and errors; no storage is used here. */
export type SavedViewsAdapter = {
  views: readonly SavedView[];
  onSave: (view: SavedView) => void | Promise<void>;
};

export type TableCustomizationProps = {
  settings: ViewSettings;
  onChange: (settings: ViewSettings) => void;
  savedViews?: SavedViewsAdapter;
  /** Hide controls while keeping the active saved-view identity across data refreshes. */
  disabled?: boolean;
};

const initialSettings = (): ViewSettings => ({
  filters: { ...emptyFilters },
  sortKey: "original",
  sortDirection: "asc",
  columns: defaultColumns.map((column) => ({ ...column })),
});
const settingsFor = (view: ViewSettings): ViewSettings =>
  validateViewSettings({
    filters: view.filters,
    sortKey: view.sortKey,
    sortDirection: view.sortDirection,
    columns: view.columns,
  });
const messageFor = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";

/** Option E: table configuration behind one button; persistence is opt-in. */
export function TableCustomization({
  settings,
  onChange,
  savedViews,
  disabled = false,
}: TableCustomizationProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const importRequest = useRef(0);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [active, setActive] = useState<{
    id?: string;
    name: string;
    settings: ViewSettings;
  }>();
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState<SavedView[]>([]);
  const [importId, setImportId] = useState("");
  const modified = !settingsEqual(
    settings,
    active?.settings ?? initialSettings(),
  );
  const canUpdate = Boolean(
    active?.id && savedViews?.views.some((view) => view.id === active.id),
  );

  useEffect(() => {
    if (!disabled) return;
    dialog.current
      ?.querySelector<HTMLElement>("[popover]:popover-open")
      ?.hidePopover();
    dialog.current?.close();
    setColumnsOpen(false);
  }, [disabled]);

  function apply(view?: SavedView) {
    if (disabled) return;
    try {
      const next = view ? settingsFor(view) : initialSettings();
      onChange(next);
      setActive(
        view ? { id: view.id, name: view.name, settings: next } : undefined,
      );
      setError("");
      setMessage(
        view ? `Applied “${view.name}”.` : "Default table settings restored.",
      );
    } catch (reason) {
      setError(messageFor(reason));
    }
  }

  async function save(update: boolean) {
    if (!savedViews || pending || disabled) return;
    setError("");
    setMessage("");
    try {
      const viewName = update ? active!.name : name.trim();
      if (
        savedViews.views.some(
          (view) =>
            view.name.toLowerCase() === viewName.toLowerCase() &&
            (!update || view.id !== active?.id),
        )
      ) {
        throw new Error(
          "A view already has that name. Choose a different name.",
        );
      }
      const view: SavedView = {
        ...settingsFor(settings),
        id: update ? active!.id! : crypto.randomUUID(),
        name: viewName,
      };
      // Reuse the import boundary validator for names and IDs, too.
      serializeViews([view]);
      setPending(true);
      await savedViews.onSave(view);
      setActive({ id: view.id, name: view.name, settings: settingsFor(view) });
      setSaveOpen(false);
      setMessage(`Saved “${view.name}”.`);
    } catch (reason) {
      setError(messageFor(reason));
    } finally {
      setPending(false);
    }
  }

  function exportSettings() {
    try {
      const payload = serializeViews([
        {
          ...settingsFor(settings),
          id: active?.id ?? "table-settings",
          name: active?.name ?? "Table settings",
        },
      ]);
      const url = URL.createObjectURL(
        new Blob([payload], { type: "application/json" }),
      );
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "transaction-view.json";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      setError("");
      setMessage(
        "Table settings exported. Filter values are included; transaction records are not.",
      );
    } catch (reason) {
      setError(messageFor(reason));
    }
  }

  async function readImport(file?: File) {
    const request = ++importRequest.current;
    setImported([]);
    setImportId("");
    setError("");
    setMessage("");
    setImporting(Boolean(file));
    if (!file) return;
    try {
      if (file.size > 256 * 1024)
        throw new Error("View files must be 256 KB or smaller.");
      const views = parseViews(await file.text());
      if (!views.length) throw new Error("This file contains no views.");
      if (request !== importRequest.current) return;
      setImported(views);
      // ponytail: a native select handles keyboard access and multi-view choice.
      setImportId(views.length === 1 ? views[0].id : "");
    } catch (reason) {
      if (request === importRequest.current) setError(messageFor(reason));
    } finally {
      if (request === importRequest.current) setImporting(false);
    }
  }

  return (
    <div
      className="table-customization"
      hidden={disabled}
      style={disabled ? { display: "none" } : undefined}
    >
      {savedViews && (
        <span className="table-customization-current">
          {active?.name ?? "Default"}
          {modified && <small>Changes not saved</small>}
        </span>
      )}
      <button
        type="button"
        className="secondary-button"
        disabled={disabled}
        onClick={() => {
          setError("");
          setMessage("");
          setSaveOpen(false);
          setImportOpen(false);
          importRequest.current++;
          setImporting(false);
          setImported([]);
          setImportId("");
          dialog.current?.showModal();
        }}
      >
        Customize table <span aria-hidden="true">☷</span>
      </button>
      <dialog
        ref={dialog}
        className="app-dialog table-customization-dialog"
        aria-labelledby={`${id}-title`}
        onCancel={(event) => {
          if (pending) event.preventDefault();
        }}
      >
        <header>
          <div>
            <h2 id={`${id}-title`}>Customize table</h2>
            <p>Set up the table for your work.</p>
          </div>
          <button
            type="button"
            className="icon-button"
            disabled={pending}
            aria-label="Close Customize table"
            onClick={() => dialog.current?.close()}
          >
            <Icon name="close" />
          </button>
        </header>
        {savedViews && (
          <section>
            <h3>Start with a saved view</h3>
            <fieldset
              disabled={pending}
              className="table-customization-fieldset"
            >
              <SavedViewPicker
                views={savedViews.views}
                selectedId={active ? active.id : ""}
                label={active?.name ?? "Default"}
                onSelect={apply}
              />
            </fieldset>
          </section>
        )}
        <section>
          <h3>Make it yours</h3>
          <div className="table-customization-option">
            <div>
              <strong>Columns</strong>
              <p>Choose which fields appear and their order.</p>
            </div>
            <button
              type="button"
              className="secondary-button"
              disabled={pending}
              onClick={() => setColumnsOpen(true)}
            >
              Choose columns
            </button>
          </div>
          <button
            type="button"
            className="text-button"
            disabled={pending}
            onClick={() => apply()}
          >
            Reset columns, filters and sort
          </button>
        </section>
        <section>
          <h3>{savedViews ? "Keep or share" : "Share settings"}</h3>
          <div className="table-customization-actions">
            {savedViews && (
              <button
                type="button"
                className="primary-button"
                disabled={pending}
                onClick={() => {
                  setSaveOpen(!saveOpen);
                  setName("");
                  setError("");
                }}
              >
                Save as new view
              </button>
            )}
            {savedViews && canUpdate && modified && (
              <button
                type="button"
                className="secondary-button"
                disabled={pending}
                onClick={() => void save(true)}
              >
                Update saved view
              </button>
            )}
            <button
              type="button"
              className="secondary-button"
              disabled={pending}
              onClick={exportSettings}
            >
              Export settings
            </button>
            <button
              type="button"
              className="secondary-button"
              disabled={pending}
              aria-expanded={importOpen}
              aria-controls={`${id}-import`}
              onClick={() => setImportOpen(!importOpen)}
            >
              Import settings
            </button>
          </div>
          <p className="table-customization-help">
            Shared settings include filter values, column order and widths, and
            sorting—not transaction records. Check filter values before sharing.
          </p>
          {savedViews && saveOpen && (
            <form
              className="table-customization-form"
              onSubmit={(event) => {
                event.preventDefault();
                void save(false);
              }}
            >
              <label htmlFor={`${id}-name`}>View name</label>
              <input
                id={`${id}-name`}
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                required
                disabled={pending}
                autoFocus
              />
              <div className="table-customization-actions">
                <button
                  type="submit"
                  className="primary-button"
                  disabled={pending || !name.trim()}
                >
                  {pending ? "Saving…" : "Save view"}
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  disabled={pending}
                  onClick={() => setSaveOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
          {importOpen && (
            <div className="table-customization-form" id={`${id}-import`}>
              <label htmlFor={`${id}-file`}>
                Choose a transaction views file
              </label>
              <input
                id={`${id}-file`}
                type="file"
                accept=".json,application/json"
                disabled={pending}
                onChange={(event) => void readImport(event.target.files?.[0])}
              />
              {importing && <p role="status">Reading settings…</p>}
              {!!imported.length && (
                <>
                  <label htmlFor={`${id}-import-view`}>View to apply</label>
                  <select
                    id={`${id}-import-view`}
                    value={importId}
                    onChange={(event) => setImportId(event.target.value)}
                    disabled={pending}
                  >
                    <option value="" disabled>
                      Choose a view…
                    </option>
                    {imported.map((view) => (
                      <option key={view.id} value={view.id}>
                        {view.name}
                      </option>
                    ))}
                  </select>
                  <p className="table-customization-help">
                    Applying replaces your current columns, filters and sort. It
                    does not add to your saved views.
                  </p>
                  <button
                    type="button"
                    className="primary-button"
                    disabled={!importId || pending}
                    onClick={() => {
                      const view = imported.find(
                        (candidate) => candidate.id === importId,
                      );
                      if (!view) return;
                      const next = settingsFor(view);
                      onChange(next);
                      setActive({ name: view.name, settings: next });
                      setImportOpen(false);
                      setError("");
                      setMessage(`Applied imported settings “${view.name}”.`);
                    }}
                  >
                    Apply imported settings
                  </button>
                </>
              )}
            </div>
          )}
        </section>
        {pending && <p role="status">Saving view…</p>}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="view-feedback">
            {message}
          </p>
        )}
        <footer>
          <button
            type="button"
            className="primary-button"
            disabled={pending}
            onClick={() => dialog.current?.close()}
          >
            Done
          </button>
        </footer>
      </dialog>
      {columnsOpen && (
        <ColumnsDialog
          columns={settings.columns}
          onApply={(columns) => onChange({ ...settings, columns })}
          onClose={() => setColumnsOpen(false)}
        />
      )}
    </div>
  );
}
