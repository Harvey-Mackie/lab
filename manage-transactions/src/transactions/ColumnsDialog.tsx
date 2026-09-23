import { useEffect, useRef, useState } from "react";
import { Icon } from "../components/Icon";
import { columns as columnMetadata } from "./data";
import { defaultColumns, type ColumnConfig } from "./views";

const labelFor = (key: string) =>
  columnMetadata.find((column) => column.key === key)?.label ?? key;

export type ColumnsDialogProps = {
  columns: ColumnConfig;
  onApply: (columns: ColumnConfig) => void;
  onClose: () => void;
};

/** Mount to open; cancelling discards the local draft without changing columns. */
export function ColumnsDialog({
  columns,
  onApply,
  onClose,
}: ColumnsDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(columns);
  const visibleCount = draft.filter((column) => column.visible).length;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function moveColumn(index: number, offset: number) {
    setDraft((current) => {
      const next = [...current];
      [next[index], next[index + offset]] = [next[index + offset], next[index]];
      return next;
    });
  }

  return (
    <dialog
      ref={dialog}
      className="app-dialog columns-dialog"
      aria-label="Choose columns"
      onClose={(event) => {
        // Strict Mode may reopen before the cleanup's close event is delivered.
        if (!event.currentTarget.open) onClose();
      }}
    >
      <header>
        <h2>Choose columns</h2>
        <button
          type="button"
          className="icon-button"
          onClick={() => dialog.current?.close()}
          aria-label="Close Choose columns"
        >
          <Icon name="close" />
        </button>
      </header>
      <p>
        Choose the fields to display and their order. Row selection always stays
        first.
      </p>
      <ol className="column-picker">
        {draft.map((column, index) => (
          <li key={column.key}>
            <label>
              <input
                type="checkbox"
                checked={column.visible}
                disabled={column.visible && visibleCount === 1}
                onChange={(event) => {
                  const visible = event.target.checked;
                  setDraft((current) =>
                    current.map((item) =>
                      item.key === column.key ? { ...item, visible } : item,
                    ),
                  );
                }}
              />
              <span>{labelFor(column.key)}</span>
            </label>
            <div>
              <button
                type="button"
                aria-label={`Move ${labelFor(column.key)} up`}
                disabled={index === 0}
                onClick={() => moveColumn(index, -1)}
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`Move ${labelFor(column.key)} down`}
                disabled={index === draft.length - 1}
                onClick={() => moveColumn(index, 1)}
              >
                ↓
              </button>
            </div>
          </li>
        ))}
      </ol>
      <p className="filter-help">
        Filters and sorting still apply to hidden columns. Choose Apply columns
        to use these settings.
      </p>
      <footer>
        <button
          type="button"
          className="text-button"
          onClick={() => setDraft(defaultColumns)}
        >
          Restore all columns
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() => dialog.current?.close()}
        >
          Cancel
        </button>
        <button
          type="button"
          className="primary-button"
          onClick={() => {
            onApply(draft);
            dialog.current?.close();
          }}
        >
          Apply columns
        </button>
      </footer>
    </dialog>
  );
}
