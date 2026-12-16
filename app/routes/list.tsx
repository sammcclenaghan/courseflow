import { CourseRow } from "../components/course-row.tsx";
import { termName } from "../format.ts";
import { term } from "../store.ts";
import { BackLink } from "./course.tsx";
import { useExplore, usePlace } from "./explore.tsx";
import "./list.css";

// "/list/:id": one of Explore's lists, its courses as rows. On a phone the tray's ← steps back; on a wide screen the
// sidebar has no tray, so the list carries the course page's "← Explore".
export function ListPage({ id }: { id: string }) {
  const data = useExplore();
  const place = usePlace(`list ${id}`, data);
  if (!data) return null;
  const list = data.terms[term.value]?.find((l) => l.id === id);
  return (
    <div {...place}>
      <BackLink href="/" label="Explore" />
      <header class="tray-head">
        <b>{list?.title ?? "Not this term"}</b>
        <span>
          {list?.about ??
            `This list has no courses in ${termName(term.value)}. Try another term, or search.`}
        </span>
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
