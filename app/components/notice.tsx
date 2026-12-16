import { useEffect, useRef } from "preact/hooks";
import { dismiss, notice } from "../store.ts";
import { ARRIVE, glide, LEAVE } from "./motion.ts";
import "./notice.css";

const SHOW = 8000; // ms, paused while the pointer or focus is on it

// The undo for the latest change (store.undoable): a frosted pill floating over the week, "Week cleared  Undo".
// It rises on the everyday spring and sinks without a bounce, keeping its words as it goes.
export function Notice() {
  const n = notice.value;
  const shown = useRef(n);
  if (n) shown.current = n;
  const el = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hold = () => clearTimeout(timer.current);
  const wait = () => {
    hold();
    timer.current = setTimeout(dismiss, SHOW);
  };

  useEffect(() => {
    if (!n) return hold();
    wait();
    // What was pressed is often gone (Start over hides once the week is empty), so focus comes here, not to the top.
    if (document.activeElement === document.body)
      el.current?.querySelector("button")?.focus();
  }, [n]);

  return (
    <div
      ref={el}
      class="notice"
      data-open={!!n}
      inert={!n}
      style={{ "--move": glide(n ? ARRIVE : LEAVE) }}
      onPointerEnter={hold}
      onPointerLeave={wait}
      onFocusIn={hold}
      onFocusOut={wait}
    >
      <span>{shown.current?.text}</span>
      <button type="button" onClick={() => shown.current?.undo()}>
        Undo
      </button>
    </div>
  );
}
