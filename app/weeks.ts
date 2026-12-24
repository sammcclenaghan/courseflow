// A term's teaching weeks, worked out from when its sections really meet, so no term's dates are ever typed in by
// hand: a new term in terms.json gets its weeks from its own data. Pure and tested (weeks.test.ts).
import type { TermSections } from "../catalog/terms.ts";
import { addDays, dayNumber, monday } from "./dates.ts";

/** A term's teaching dates, and the weeks (Monday to Friday) that hold them. */
export type Span = {
  /** The first and last day of classes. */
  start: string;
  end: string;
  /** The Monday of week 0, on or before `start`. */
  first: string;
  /** How many weeks the week view can show: week 0 holds `start`, the last holds `end`. */
  weeks: number;
};

/** A date only counts as the term's start or end when at least this share of meetings share it. */
const SHARE = 0.01;

const spans = new WeakMap<TermSections, Span | null>();

/**
 * A term's teaching dates: the earliest start and the latest end that a real share of its meetings have. Most
 * meetings share the term's own dates (and a summer term's sessions each have plenty), while the odd practicum
 * that starts in August or runs into the next term doesn't stretch the term. Null for a term with no meetings.
 */
export function span(sections: TermSections): Span | null {
  let found = spans.get(sections);
  if (found !== undefined) return found;
  const starts = new Map<string, number>();
  const ends = new Map<string, number>();
  let count = 0;
  for (const list of Object.values(sections))
    for (const section of list)
      for (const { startDate, endDate } of section.meetings) {
        starts.set(startDate, (starts.get(startDate) ?? 0) + 1);
        ends.set(endDate, (ends.get(endDate) ?? 0) + 1);
        count++;
      }
  const common = (dates: Map<string, number>) =>
    [...dates]
      .flatMap(([date, n]) => (n >= count * SHARE ? [date] : []))
      .sort();
  const start = common(starts)[0];
  const end = common(ends).at(-1);
  found = null;
  if (start && end && start <= end) {
    const first = monday(start);
    const weeks = (dayNumber(monday(end)) - dayNumber(first)) / 7 + 1;
    found = { start, end, first, weeks };
  }
  spans.set(sections, found);
  return found;
}

/** The Monday of a term's week, counting from 0. */
export const mondayOf = (term: Span, week: number) =>
  addDays(term.first, week * 7);

/**
 * The week to show first: the one holding `date` (today) while the term is on. Otherwise the first week that
 * starts on a day of classes, since a term that begins on a Wednesday has no Monday or Tuesday classes in week 0,
 * and a student planning ahead should see a whole week.
 */
export function startWeek(term: Span, date: string): number {
  if (date >= term.first && date < mondayOf(term, term.weeks))
    return Math.floor((dayNumber(date) - dayNumber(term.first)) / 7);
  return term.first < term.start && term.weeks > 1 ? 1 : 0;
}
