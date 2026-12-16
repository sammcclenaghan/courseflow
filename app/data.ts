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

/** A data file, fetched once. A failed fetch is forgotten, so it can be retried. */
function json<T>(path: string): Promise<T> {
  let file = cache.get(path);
  if (!file) {
    file = fetch(path).then((response) => {
      if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
      return response.json();
    });
    file.catch(() => cache.delete(path));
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

/** A course's description, units and requisites, or undefined if unknown. */
export const loadCourse = async (code: string) =>
  (await json<SubjectCourses>(`/data/courses/${subject(code)}.json`))[code];

/** The Explore home's lists for every term, with their courses' titles. About 10KB gzipped. */
export const loadExplore = () => json<Explore>("/data/explore.json");
