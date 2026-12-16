// What a screen reader hears when the week changes: one short sentence for
// each add, remove, clash and term switch, worked out from how the week stood
// before and after, so every flow gets it without announcing anything itself.
import { displayCode } from "../catalog/codes.ts";
import { termName } from "./format.ts";

/** The week at one moment. `clashes` is null while the term's sections load. */
export type Moment = {
  term: string;
  codes: string[];
  clashes: string[] | null;
};

const and = new Intl.ListFormat("en", { type: "conjunction" });
const courses = (n: number) =>
  n === 0 ? "No courses yet" : n === 1 ? "1 course" : `${n} courses`;
const list = (codes: string[]) => and.format(codes.map(displayCode));
const not = (them: string[]) => (x: string) => !them.includes(x);

/** What changed from `was` to `now`, in plain words, or "" when nothing worth saying did. */
export function announce(was: Moment, now: Moment): string {
  if (was.term !== now.term)
    return was.term && now.term
      ? `${termName(now.term)}. ${courses(now.codes.length)}.`
      : ""; // the first term, as the app opens, goes unsaid
  const said: string[] = [];
  const added = now.codes.filter(not(was.codes));
  const removed = was.codes.filter(not(now.codes));
  if (added.length) said.push(`Added ${list(added)}.`);
  if (removed.length) said.push(`Removed ${list(removed)}.`);
  if (was.clashes && now.clashes) {
    const fresh = now.clashes.filter(not(was.clashes));
    for (const clash of fresh) said.push(`${clash}.`);
    if (!fresh.length && now.clashes.length < was.clashes.length)
      said.push(
        now.clashes.length === 0
          ? "No clashes."
          : `${now.clashes.length} ${now.clashes.length === 1 ? "clash" : "clashes"} left.`,
      );
  }
  return said.join(" ");
}
