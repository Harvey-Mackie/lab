import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "../components/Icon";
import type { SavedView } from "./views";

/** Native popover with ordinary buttons: Tab, arrows, Enter and Escape work. */
export function SavedViewPicker({
  views,
  selectedId,
  label,
  onSelect,
}: {
  views: readonly SavedView[];
  selectedId?: string;
  label: string;
  onSelect: (view?: SavedView) => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const options = [undefined, ...views].filter((view) =>
    (view?.name ?? "Default")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  function close() {
    panel.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    if (!open || !panel.current || !trigger.current) return;
    const popover = panel.current;
    const button = trigger.current;
    function position() {
      const anchor = button.getBoundingClientRect();
      const bounds = popover.getBoundingClientRect();
      const below = anchor.bottom + 8;
      const top =
        below + bounds.height <= window.innerHeight - 8
          ? below
          : anchor.top - bounds.height - 8;
      popover.style.top = `${Math.max(8, Math.min(top, window.innerHeight - bounds.height - 8))}px`;
      popover.style.left = `${Math.max(8, Math.min(anchor.left, window.innerWidth - bounds.width - 8))}px`;
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(popover);
    return () => observer.disconnect();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    search.current?.focus({ preventScroll: true });
    const popover = panel.current;
    function closeOnMove(event: Event) {
      if (event.target instanceof Node && popover?.contains(event.target))
        return;
      popover?.hidePopover();
    }
    document.addEventListener("scroll", closeOnMove, true);
    window.addEventListener("resize", closeOnMove);
    return () => {
      document.removeEventListener("scroll", closeOnMove, true);
      window.removeEventListener("resize", closeOnMove);
    };
  }, [open]);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="table-view-picker-trigger"
        popoverTarget={id}
        aria-controls={id}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <span>View</span>
        <strong>{label}</strong>
        <Icon name="chevron" size={16} />
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        className="table-view-picker-popover"
        role="dialog"
        aria-label="Choose saved view"
        onToggle={(event) => {
          if (event.target !== event.currentTarget) return;
          const opening = event.newState === "open";
          if (opening) setQuery("");
          setOpen(opening);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            close();
          } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            const buttons = Array.from(
              panel.current!.querySelectorAll<HTMLButtonElement>(
                ".table-view-picker-option",
              ),
            );
            const index = buttons.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            if (event.target === search.current && event.key === "ArrowDown") {
              event.preventDefault();
              buttons[0]?.focus();
            } else if (index >= 0) {
              event.preventDefault();
              if (event.key === "ArrowUp" && index === 0)
                search.current?.focus();
              else
                buttons[index + (event.key === "ArrowDown" ? 1 : -1)]?.focus();
            }
          }
        }}
      >
        {open && (
          <>
            <label htmlFor={`${id}-search`}>Search views</label>
            <input
              ref={search}
              id={`${id}-search`}
              type="search"
              value={query}
              placeholder="Find a saved view…"
              autoComplete="off"
              onChange={(event) => setQuery(event.target.value)}
            />
            <div
              className="table-view-picker-results"
              role="group"
              aria-label="Available views"
            >
              {options.map((view) => (
                <button
                  key={view?.id ?? ""}
                  type="button"
                  className="table-view-picker-option"
                  aria-pressed={(view?.id ?? "") === selectedId}
                  onClick={() => {
                    onSelect(view);
                    close();
                  }}
                >
                  <span>{view?.name ?? "Default"}</span>
                  {(view?.id ?? "") === selectedId && (
                    <Icon name="check" size={16} />
                  )}
                </button>
              ))}
              {!options.length && <p role="status">No matching views.</p>}
            </div>
          </>
        )}
      </div>
    </>
  );
}
