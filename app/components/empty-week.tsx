import { termName } from "../format.ts";
import { entries, failed, retry, term, termSections } from "../store.ts";
import "./empty-week.css";

// What the week says when there's nothing on it: one line and the one thing to do. A brand new student sees this
// first, so it's few, plain words. If the courses didn't load, it offers to try again instead.
export function EmptyWeek({ onFind }: { onFind: () => void }) {
  const name = term.value ? termName(term.value) : "";
  if (failed.value && !termSections.value)
    return (
      <div class="empty-week">
        <div class="empty-week-in" role="alert">
          <p>Couldn’t load {name || "the courses"}</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      </div>
    );
  if (!name || entries.value.length) return null;
  return (
    <div class="empty-week">
      <div class="empty-week-in">
        <p>No courses in {name} yet</p>
        <button type="button" onClick={onFind}>
          Find a course
        </button>
      </div>
    </div>
  );
}
