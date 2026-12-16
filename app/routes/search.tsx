import { useEffect, useState } from "preact/hooks";
import type { CourseIndex } from "../../catalog/courses.ts";
import { CourseRow } from "../components/course-row.tsx";
import { loadIndex } from "../data.ts";
import { query } from "../store.ts";
import { Explore } from "./explore.tsx";

// Matches a course by title, or by code with spaces ignored ("csc225" and "CSC 225" find CSC225).
const matches = ([code, title]: CourseIndex[number], q: string) =>
  title.toLowerCase().includes(q) ||
  code.toLowerCase().includes(q.replaceAll(" ", ""));

// "/search": results for the search field's text, or Explore while it's empty.
// TODO(search): ranking (code prefix first), showing whether a course runs in the current term, an empty state,
// keyboard (↓ into the list, Enter opens), and windowing if long lists ever feel slow.
export function Search() {
  const [index, setIndex] = useState<CourseIndex>([]);
  useEffect(() => {
    loadIndex().then(setIndex);
  }, []);
  const q = query.value.trim().toLowerCase();
  if (!q) return <Explore />;
  return (
    <ul class="course-list">
      {index
        .filter((c) => matches(c, q))
        .slice(0, 50)
        .map(([code, title]) => (
          <CourseRow
            key={code}
            code={code}
            title={title}
            href={`/course/${code}`}
          />
        ))}
    </ul>
  );
}
