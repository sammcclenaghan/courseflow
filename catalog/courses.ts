import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { subject } from "./codes.ts";
import { type Requisite, requisites } from "./requisites.ts";
import { paragraphs } from "./text.ts";
import { STOP, words } from "./words.ts";

export type Course = {
  code: string;
  title: string;
  description: string[];
  units: string | null;
  hours: string | null;
  prerequisites: Requisite[];
  preOrCorequisites: Requisite[];
  corequisites: Requisite[];
  notes: string[];
};

/** public/data/courses/index.json: every course's [code, title], by code. */
export type CourseIndex = [code: string, title: string][];

/**
 * public/data/courses/search.json, what search needs beyond the index: each
 * subject's name ("CSC" → "Computer Science") and each course's description
 * words not already in its title, space-separated. Loaded after the index, so
 * codes and titles are searchable first.
 */
export type SearchWords = {
  subjects: Record<string, string>;
  words: Record<string, string>;
};

/** public/data/courses/<subject>.json: a subject's courses, by code. */
export type SubjectCourses = Record<string, Course>;

type RawCourse = {
  __catalogCourseId: string;
  title: string;
  description?: string;
  credits?:
    | { chosen: "fixed"; value?: string }
    | { chosen: "multiple"; value: string[] }
    | { chosen: "range"; value: { min: string; max: string } };
  hoursCatalogText?: string;
  /** "Computer Science (CSC)". */
  subjectCode?: { description?: string };
  preAndCorequisites?: string;
  preOrCorequisites?: string;
  corequisites?: string;
  supplementalNotes?: string;
  recommendations?: string;
  repeatableCatalogText?: string;
};

const raw: { courses: RawCourse[] } = JSON.parse(
  readFileSync("data/raw/courses.json", "utf8"),
);
const codes = new Set(raw.courses.map((course) => course.__catalogCourseId));
const courses: Course[] = raw.courses
  .map((course) => ({
    code: course.__catalogCourseId,
    title: course.title.trim(),
    description: paragraphs(course.description ?? ""),
    units: units(course.credits),
    hours: course.hoursCatalogText?.trim() || null,
    prerequisites: requisites(course.preAndCorequisites ?? "", codes),
    preOrCorequisites: requisites(course.preOrCorequisites ?? "", codes),
    corequisites: requisites(course.corequisites ?? "", codes),
    // A Set, since Kuali sometimes repeats the repeat rule among the notes.
    notes: [
      ...new Set([
        ...paragraphs(course.supplementalNotes ?? ""),
        ...paragraphs(course.recommendations ?? ""),
        ...(course.repeatableCatalogText?.trim()
          ? [course.repeatableCatalogText.trim()]
          : []),
      ]),
    ],
  }))
  .sort((a, b) => a.code.localeCompare(b.code));

// Every course's details together are 3MB, too much to load before a search.
// So the app loads a small index of codes and titles, and a course's details
// with the rest of its subject's when it's opened.
mkdirSync("public/data/courses", { recursive: true });
const index: CourseIndex = courses.map(({ code, title }) => [code, title]);
writeFileSync("public/data/courses/index.json", JSON.stringify(index));
const bySubject = Map.groupBy(courses, (course) => subject(course.code));
for (const [name, list] of bySubject) {
  const details: SubjectCourses = Object.fromEntries(
    list.map((course) => [course.code, course]),
  );
  writeFileSync(`public/data/courses/${name}.json`, JSON.stringify(details));
}
const search: SearchWords = { subjects: {}, words: {} };
for (const course of raw.courses) {
  const name = course.subjectCode?.description?.replace(/\s*\([^)]*\)$/, "");
  if (name) search.subjects[subject(course.__catalogCourseId)] = name;
}
for (const course of courses) {
  const title = new Set(words(course.title));
  search.words[course.code] = [...new Set(words(course.description.join(" ")))]
    .filter(
      (word) =>
        word.length > 2 &&
        !STOP.has(word) &&
        !title.has(word) &&
        !/^\d+$/.test(word),
    )
    .join(" ");
}
writeFileSync("public/data/courses/search.json", JSON.stringify(search));
console.log(`${courses.length} courses in ${bySubject.size} subjects`);

function units(credits: RawCourse["credits"]): string | null {
  switch (credits?.chosen) {
    case "fixed":
      return credits.value ?? null;
    case "multiple":
      return credits.value.join(" or ");
    case "range":
      return `${credits.value.min}–${credits.value.max}`;
    default:
      return null;
  }
}
