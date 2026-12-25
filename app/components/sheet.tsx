// A destination, not a side panel: a sheet that rises from the bottom over the whole app while the app behind steps
// back (smaller, dimmed, on black: index.css's "[data-sheet]" rules), so it's plain there's a week to go back to.
// Base UI's Dialog gives the focus trap, Escape, the backdrop press and the focus going back to what opened it.
import { Dialog } from "@base-ui/react/dialog";
import type { ComponentChildren } from "preact";
import { useRef } from "preact/hooks";
import { RoundButton } from "./round-button.tsx";
import { wrapTab } from "./wrap-tab.ts";

/** A drag puts the sheet away when it has gone this far down (px), or is let go moving this fast (px/ms). */
const AWAY = 140;
const FLICK = 0.6;

export function Sheet({
  open,
  onOpenChange,
  label,
  children,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  label: string;
  children: ComponentChildren;
}) {
  const popup = useRef<HTMLDivElement>(null);
  // The drag in progress: where the finger and the sheet started, and how fast it's going (px/ms).
  const drag = useRef<{
    y: number;
    base: number;
    at: number;
    v: number;
  } | null>(null);
  const offset = (y: number) =>
    drag.current ? Math.max(0, drag.current.base + y - drag.current.y) : 0;
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="anim-sheet-dim fixed inset-0 z-50 bg-scrim" />
        <Dialog.Popup
          ref={popup}
          data-sheet
          aria-label={label}
          onKeyDown={wrapTab}
          className="anim-sheet fixed inset-x-0 top-[calc(max(env(safe-area-inset-top),0.75rem)+1rem)] bottom-0 z-50 flex flex-col rounded-t-tray bg-card text-card-foreground shadow-ui-lg outline-none sm:top-[2.5rem]"
        >
          {/* The handle: drag it down to put the sheet away. It follows the finger, and catches a sheet in flight. */}
          {/* Only this strip drags: the content under it scrolls, and telling a scroll from a drag there is for later. */}
          <div
            aria-hidden="true"
            className="flex h-8 shrink-0 cursor-grab touch-none justify-center pt-2.5 active:cursor-grabbing sm:hidden"
            onPointerDown={(e) => {
              const el = popup.current;
              if (!el) return;
              const base =
                parseFloat(getComputedStyle(el).translate.split(" ")[1]) || 0;
              drag.current = { y: e.clientY, base, at: e.timeStamp, v: 0 };
              el.style.transition = "none";
              el.style.translate = `0 ${base}px`;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              const el = popup.current;
              if (!d || !el) return;
              const now = offset(e.clientY);
              const was = parseFloat(el.style.translate.split(" ")[1]) || 0;
              d.v = (now - was) / Math.max(1, e.timeStamp - d.at);
              d.at = e.timeStamp;
              el.style.translate = `0 ${now}px`;
              // The app behind comes forward as the sheet goes (index.css reads --sheet-away).
              const root = document.documentElement;
              root.dataset.sheetDrag = "";
              root.style.setProperty(
                "--sheet-away",
                String(Math.min(1, now / el.offsetHeight)),
              );
            }}
            onPointerUp={(e) => {
              const d = drag.current;
              const el = popup.current;
              if (!d || !el) return;
              const away = offset(e.clientY) > AWAY || d.v > FLICK;
              drag.current = null;
              delete document.documentElement.dataset.sheetDrag;
              document.documentElement.style.removeProperty("--sheet-away");
              el.style.transition = "";
              // Away: on to where the closing sheet ends, from where the finger left it. Else it springs home.
              el.style.translate = away ? "0 100%" : "";
              if (away) onOpenChange(false);
            }}
          >
            <span className="h-1 w-9 rounded-pill bg-foreground/15" />
          </div>
          <RoundButton
            icon="x"
            label="Close"
            className="absolute top-4 right-4 z-1 sm:top-6 sm:right-6"
            onClick={() => onOpenChange(false)}
          />
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
