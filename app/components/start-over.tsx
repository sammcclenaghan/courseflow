import { termName } from "../format.ts";
import { entries, saved, setEntries, term, undoable } from "../store.ts";
import { left } from "../week-flow.tsx";
import "./start-over.css";

// The plan's quiet footer, under Explore once the week has courses: that it's kept on this device, and a way to clear
// the term's week, with an undo rather than an "are you sure?".
export function StartOver({ onClear }: { onClear?: () => void }) {
  if (!entries.value.length) return null;
  return (
    <footer class="start-over">
      <span>
        {saved.value ? "Saved on this device" : "This browser won't save it"}
      </span>
      <button
        type="button"
        aria-label={`Start over: clear your ${termName(term.value)} week`}
        onClick={() => {
          left(entries.value.map((e) => e.code));
          undoable("Week cleared", () => setEntries([]));
          onClear?.();
        }}
      >
        Start over
      </button>
    </footer>
  );
}
