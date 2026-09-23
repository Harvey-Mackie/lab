import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Icon } from "./Icon";
import "./filter-popover.css";

export type FilterPopoverProps = {
  label: string;
  active: boolean;
  onClear: () => void;
  children: ReactNode;
};

/** Controlled filter content; the browser owns dismissal and one-popover-at-a-time. */
export function FilterPopover({
  label,
  active,
  onClear,
  children,
}: FilterPopoverProps) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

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
    // ponytail: native popovers handle Escape and outside clicks; only positioning is ours.
    const observer = new ResizeObserver(position);
    observer.observe(popover);
    return () => observer.disconnect();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const popover = panel.current;
    popover
      ?.querySelector<HTMLInputElement | HTMLSelectElement>("input, select")
      ?.focus({ preventScroll: true });
    const closeOnMove = (event: Event) => {
      if (event.target instanceof Node && popover?.contains(event.target))
        return;
      popover?.hidePopover();
    };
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
        className={`column-search-button ${active ? "is-active" : ""}`}
        popoverTarget={id}
        aria-controls={id}
        aria-expanded={open}
        aria-label={`Filter ${label}${active ? " (active)" : ""}`}
        title={`Filter ${label}${active ? " (active)" : ""}`}
      >
        <Icon name="filter" size={14} />
        {active ? (
          <span className="filter-active-dot" aria-hidden="true" />
        ) : null}
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        className="column-filter-popover"
        role="group"
        aria-label={`${label} filter`}
        onToggle={(event) => {
          if (event.target === event.currentTarget)
            setOpen(event.newState === "open");
        }}
      >
        {open ? (
          <>
            <strong>Filter {label}</strong>
            {children}
            <div className="column-filter-actions">
              <button type="button" onClick={onClear}>
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  panel.current?.hidePopover();
                  trigger.current?.focus();
                }}
              >
                Done
              </button>
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
