// What's on a term's schedule, and where the sidebar's flow is.
import { options, type Section, steps } from "./courses.ts";
import { overlaps } from "./layout.ts";
import { meetings } from "./time.ts";

/** The section chosen for each of a course's types: { Lecture: […], Lab: […] }. */
export type Picks = Record<string, Section>;
export type Added = { code: string; picks: Picks; tone: number };
export type View =
  | { page: "list" }
  | { page: "course"; code: string }
  // from: the term a course is being moved out of
  | {
      page: "pick";
      code: string;
      step: number;
      picks: Picks;
      editing: boolean;
      from?: string;
    };
export type Open = Exclude<View, { page: "list" }>;

export const meetingsOf = (picks: Picks) =>
  Object.values(picks).flatMap((s) => meetings(s[3]));
/** The list with this course on it: in its own place if it's there already, since cards at the same time stack in this order. */
export const put = (list: Added[], entry: Added) =>
  list.some((a) => a.code === entry.code)
    ? list.map((a) => (a.code === entry.code ? entry : a))
    : [...list, entry];

/** A few courses already on the calendar, each section the first one that fits around the others. */
export const STARTING: Added[] = [];
for (const [code, tone] of [
  ["CSC225", 0],
  ["GRS200", 2],
  ["ASTR101", 1],
] as const) {
  const picks: Picks = {};
  for (const t of steps(code)) {
    const taken = [
      ...STARTING.flatMap((a) => meetingsOf(a.picks)),
      ...meetingsOf(picks),
    ];
    picks[t] =
      options(code, t).find((s) => !overlaps(meetings(s[3]), taken)) ??
      options(code, t)[0];
  }
  STARTING.push({ code, picks, tone });
}
