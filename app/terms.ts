// Each term's teaching weeks: the Monday of its first week, and how many weeks it runs.
// ponytail: approximate UVic dates, swap in the real academic calendar (reading breaks, exams) when there is one.
export const TERMS: Record<string, [firstMonday: string, weeks: number]> = {
  "Summer 2026": ["2026-05-04", 13],
  "Fall 2026": ["2026-09-07", 13],
  "Spring 2027": ["2027-01-04", 14],
};
export const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** The Monday of a term's week (0 is its first). */
export const mondayOf = (term: string, week: number) =>
  addDays(new Date(`${TERMS[term][0]}T00:00`), week * 7);
export const month = (d: Date) =>
  d.toLocaleDateString("en-US", { month: "short" });
/** "Sep 14 – 18", or "Sep 28 – Oct 2" across a month. */
export const weekLabel = (mon: Date) => {
  const fri = addDays(mon, 4);
  return `${month(mon)} ${mon.getDate()} – ${fri.getMonth() === mon.getMonth() ? "" : `${month(fri)} `}${fri.getDate()}`;
};
/** The week of the term holding today, or the nearest one when today is outside the term. */
export const thisWeek = (term: string, now = Date.now()) =>
  Math.min(
    TERMS[term][1] - 1,
    Math.max(0, Math.floor((now - mondayOf(term, 0).getTime()) / (7 * 864e5))),
  );
