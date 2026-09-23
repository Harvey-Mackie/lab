import { useRef, useState } from "react";

/** Pointer and keyboard resizing, independent of table/view storage. */
export function ColumnResizeHandle({
  label,
  width,
  minimum,
  maximum,
  onStart,
  onResize,
  onCancel,
  onReset,
}: {
  label: string;
  width: number;
  minimum: number;
  maximum: number;
  onStart: () => number;
  onResize: (width: number) => void;
  onCancel: () => void;
  onReset: () => void;
}) {
  const drag = useRef<{ x: number; width: number; pointer: number } | null>(
    null,
  );
  const [dragging, setDragging] = useState(false);
  const clamp = (value: number) =>
    Math.max(minimum, Math.min(maximum, Math.round(value)));
  function cancel() {
    if (!drag.current) return;
    drag.current = null;
    setDragging(false);
    onCancel();
  }
  return (
    <span
      role="separator"
      tabIndex={0}
      aria-label={`Resize ${label} column`}
      aria-orientation="vertical"
      aria-valuemin={minimum}
      aria-valuemax={maximum}
      aria-valuenow={Math.round(width)}
      aria-valuetext={`${Math.round(width)} pixels`}
      title="Drag to resize. Arrow keys adjust width. Double-click or Enter to reset."
      className={`column-resize-handle${dragging ? " is-resizing" : ""}`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.focus();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
          x: event.clientX,
          width: onStart(),
          pointer: event.pointerId,
        };
        setDragging(true);
      }}
      onPointerMove={(event) => {
        if (!drag.current || drag.current.pointer !== event.pointerId) return;
        event.preventDefault();
        onResize(clamp(drag.current.width + event.clientX - drag.current.x));
      }}
      onPointerUp={(event) => {
        if (!drag.current || drag.current.pointer !== event.pointerId) return;
        drag.current = null;
        setDragging(false);
        event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onReset();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          cancel();
          return;
        }
        if (event.key === "Enter") {
          event.preventDefault();
          onReset();
          return;
        }
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
          return;
        event.preventDefault();
        event.stopPropagation();
        const current = onStart();
        const step = event.shiftKey ? 40 : 10;
        onResize(
          clamp(
            event.key === "Home"
              ? minimum
              : event.key === "End"
                ? maximum
                : current + (event.key === "ArrowRight" ? step : -step),
          ),
        );
      }}
    />
  );
}
