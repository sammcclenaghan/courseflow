// The static catalogue files catalog/*.ts build into public/data, fetched only
// when needed and then kept: a small index of every course up front, a term's
// sections when that term is shown, a subject's details when a course opens.
import { subject } from "../catalog/codes.ts";
import type {
  CourseIndex,
  SearchWords,
  SubjectCourses,
} from "../catalog/courses.ts";
import type { Explore } from "../catalog/explore.ts";
import type { TermSections } from "../catalog/terms.ts";

const cache = new Map<string, Promise<unknown>>();
const done = new Map<string, unknown>(); // what has arrived, for drawing at once

async function get(path: string) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}

/**
 * A data file, fetched once. A failed fetch is forgotten, so it can be retried.
 * A build also serves the catalogue under a name that changes with its content, which browsers keep for good
 * (vite.config.ts): that one is asked first. A tab opened before a deploy has a name that's gone, so it falls back to
 * the plain path.
 */
function json<T>(path: string): Promise<T> {
  let file = cache.get(path);
  if (!file) {
    const named: string | undefined = import.meta.env.VITE_DATA;
    file = named
      ? get(path.replace("/data", named)).catch(() => get(path))
      : get(path);
    file.then(
      (data) => done.set(path, data),
      () => cache.delete(path),
    );
    cache.set(path, file);
  }
  return file as Promise<T>;
}

/** The terms with sections, oldest first, like ["202609", "202701"]. */
export const loadTerms = () => json<string[]>("/data/terms.json");

/** Every course's [code, title], for search. About 60KB gzipped. */
export const loadIndex = () => json<CourseIndex>("/data/courses/index.json");

/** Subject names and description words, for search. About 290KB gzipped, so it follows the index. */
export const loadSearch = () => json<SearchWords>("/data/courses/search.json");

/** A term's sections, by course code. About 40KB gzipped. */
export const loadSections = (term: string) =>
  json<TermSections>(`/data/terms/${term}.json`);

const subjectFile = (code: string) => `/data/courses/${subject(code)}.json`;

/** A course's description, units and requisites, or undefined if unknown. */
export const loadCourse = async (code: string) =>
  (await json<SubjectCourses>(subjectFile(code)))[code];

/** A course already loaded, so its page draws whole on the tap: null if its subject has arrived without it, undefined
 * if its subject hasn't arrived yet. */
export const peekCourse = (code: string) => {
  const courses = done.get(subjectFile(code)) as SubjectCourses | undefined;
  return courses && (courses[code] ?? null);
};

/** The Explore home's lists for every term, with their courses' titles. About 10KB gzipped. */
export const loadExplore = () => json<Explore>("/data/explore.json");
