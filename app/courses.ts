// The one door to the catalogue. Everything the UI knows about a course comes through here.
// ponytail: a mock baked into the bundle (mock-catalog.ts), read synchronously. The real catalogue is fetched per term
// (data.ts): swap these bodies for it, and nothing else imports the mock.
import { type CatalogCourse, COURSES, type Section } from "./mock-catalog.ts";

export type { CatalogCourse, Section };

export const course = (code: string): CatalogCourse => COURSES[code];

/** The courses offered in a term as [key, course], in key order (`CSC225`, then `CSC226`…). */
export const offered = (term: string) =>
  Object.entries(COURSES)
    .filter(([, c]) => c.offered.includes(term))
    .sort(([a], [b]) => a.localeCompare(b));

/** A course's section types in catalogue order: Lecture, then Lab, Tutorial… */
export const steps = (code: string) => [
  ...new Set(COURSES[code].sections.map((s) => s[0])),
];
export const options = (code: string, type: string) =>
  COURSES[code].sections.filter((s) => s[0] === type);
/** Whether step i of a course is a real choice: more than one section to pick from. */
export const many = (code: string, i: number) =>
  options(code, steps(code)[i]).length > 1;
