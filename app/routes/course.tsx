import { useEffect, useState } from "preact/hooks";
import { displayCode } from "../../catalog/codes.ts";
import type { Course } from "../../catalog/courses.ts";
import { loadCourse } from "../data.ts";

// "/course/:code": a course, by its stored code ("CSC225").
// TODO(course): description, units, prerequisites (catalog/requisites.ts shapes), the current term's sections
// (store.termSections), and adding to the week: setEntries(add(entries.value, code, sections)) then land() the
// course on the week with the DELIGHT spring. A course not offered this term should say so, not fail.
export function CoursePage({ code }: { code: string }) {
  const [course, setCourse] = useState<Course | null | undefined>(undefined);
  useEffect(() => {
    setCourse(undefined);
    loadCourse(code)
      .then((c) => setCourse(c ?? null))
      .catch(() => setCourse(null));
  }, [code]);
  return (
    <header class="tray-head">
      <b>{displayCode(code)}</b>
      <span>{course?.title}</span>
    </header>
  );
}
