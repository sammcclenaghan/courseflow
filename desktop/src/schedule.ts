// Section picking: which steps a course has, how classes share a day, and how times read in the sidebar.
import { COURSES } from './catalog.ts'
import { DAYS, range, slots, type Meeting } from './time.ts'

/** A course's section types in catalogue order: Lecture, then Lab, Tutorial… */
export const steps = (code: string) => [...new Set(COURSES[code].sections.map(s => s[0]))]
export const options = (code: string, type: string) => COURSES[code].sections.filter(s => s[0] === type)

export const overlaps = (a: Meeting[], b: Meeting[]) =>
  a.some(x => b.some(y => x.day === y.day && x.start < y.end && y.start < x.end))

/** Lays out one day's meetings: ones that overlap (chains included) share the day's width, each in its own lane. */
export function lanes<T extends { start: number; end: number }>(items: T[]): { e: T; lane: number; of: number }[] {
  const out: { e: T; lane: number; of: number }[] = []
  let group: typeof out = [], ends: number[] = [] // the run being laid out, and when each of its lanes is next free
  for (const e of [...items].sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (ends.every(end => end <= e.start)) group = [], ends = []
    const free = ends.findIndex(end => end <= e.start), lane = free < 0 ? ends.length : free
    ends[lane] = e.end
    group.push({ e, lane, of: 1 }); out.push(group.at(-1)!)
    for (const g of group) g.of = ends.length
  }
  return out
}

/** "Mon", "Mon & Thu", "Tue, Wed & Fri". */
export function days(ds: number[]) {
  const n = ds.map(d => DAYS[d])
  return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} & ${n.at(-1)}`
}

/** A section's times as sidebar lines: ["Mon & Thu · 10:00 – 11:20 AM"]. */
export function when(text: string) {
  const s = slots(text)
  return s.length ? s.map(x => `${days([...x.days])} · ${range(x.start, x.end)}`) : ['Time to be announced']
}

// ponytail: the catalogue has no enrolment numbers, so seats are made up from the CRN. Use real seats once the data has them.
export function seats(crn: string): { left?: number; waitlist?: number } {
  const n = +crn
  return n % 9 === 0 ? { waitlist: (n % 5) + 1 } : n % 4 === 0 ? { left: (n % 6) + 2 } : {}
}
