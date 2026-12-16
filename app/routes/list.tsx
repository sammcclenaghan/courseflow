import { useLocation } from "preact-iso";
import { CourseRow } from "../components/course-row.tsx";
import { termName } from "../format.ts";
import { term } from "../store.ts";
import { useExplore, usePlace } from "./explore.tsx";
import "./list.css";

// "/list/:id": one of Explore's lists, its courses as rows. On a phone the tray's ← steps back; on a wide screen the
// sidebar has no tray, so the list carries its own.
export function ListPage({ id }: { id: string }) {
  const { route } = useLocation();
  const data = useExplore();
  const place = usePlace(`list ${id}`, data);
  if (!data) return null;
  const list = data.terms[term.value]?.find((l) => l.id === id);
  return (
    <div {...place}>
      <header class="tray-head list-head">
        <b>{list?.title ?? "Not this term"}</b>
        <span>
          {list?.about ??
            `This list has no courses in ${termName(term.value)}. Try another term, or search.`}
        </span>
        <button
          type="button"
          class="tray-close list-back"
          data-back="true"
          aria-label="Back"
          onClick={() => route("/")}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M10.5 6h-9m4-4.25L1.5 6l4 4.25" />
          </svg>
        </button>
      </header>
      {list && (
        <ul class="course-list list-courses">
          {list.courses.map((code) => (
            <CourseRow
              key={code}
              code={code}
              title={data.courses[code]?.title ?? ""}
              href={`/course/${code}`}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
