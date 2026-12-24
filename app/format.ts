// How the app writes terms, days, times and dates. One place, so every screen says
// them the same way: Fall 2026, Mon & Thu, 2:30 – 3:20 PM, Sep 14 – 18.
import type { Section } from "../catalog/terms.ts";
import { addDays, dayNumber, formatDate } from "./dates.ts";
import type { Span } from "./weeks.ts";

/** "202701" → "Spring 2027". Terms always carry their year. */
export function termName(code: string): string {
  const season = { "01": "Spring", "05": "Summer", "09": "Fall" }[
    code.slice(4)
  ];
  return `${season} ${code.slice(0, 4)}`;
}

/** The week's columns, Monday to Friday. */
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

/** A Banner day (0 = Sunday) as a week column (0 = Monday), or -1 at weekends. */
export const column = (day: number) => (day >= 1 && day <= 5 ? day - 1 : -1);

/** Words in a list: "Fall 2026", "Fall 2026 and Spring 2027", "Mon, Wed & Thu". */
export const join = (list: string[], word = "and") =>
  list.length < 2
    ? (list[0] ?? "")
    : `${list.slice(0, -1).join(", ")} ${word} ${list.at(-1)}`;

/** "a lab", "an individually supervised study". */
export const aType = (type: string) =>
  `${/^[aeiou]/i.test(type) ? "an" : "a"} ${type.toLowerCase()}`;

/** Banner days as students read them: [1] → "Mon", [1, 4] → "Mon & Thu", [2, 3, 5] → "Tue, Wed & Fri". */
export const days = (list: number[]) =>
  join(
    list.map((day) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day]),
    "&",
  );

/** 870 → "2:30", 480 → "8:00": the clock without AM or PM, as tight as a class on the week needs. */
export const clock = (m: number) =>
  `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")}`;

const half = (m: number) => (m < 720 ? "AM" : "PM");

/** 870–920 → "2:30 – 3:20 PM"; 690–860 → "11:30 AM – 2:20 PM". */
export const range = (a: number, b: number) =>
  `${clock(a)}${half(a) === half(b) ? "" : ` ${half(a)}`} – ${clock(b)} ${half(b)}`;

/** A week by its Monday: "Sep 14 – 18", or "Sep 28 – Oct 2" across a month. */
export function weekLabel(monday: string): string {
  const friday = addDays(monday, 4);
  const [month, day] = formatDate(friday, false).split(" ");
  const same = monday.slice(5, 7) === friday.slice(5, 7);
  return `${formatDate(monday, false)} – ${same ? day : `${month} ${day}`}`;
}

/** What to say for a section with no set time (when() gives no lines). */
export const NO_TIME = "Time to be announced";
/** The same for one section: an online class with no meetings has no time to announce. */
export const noTime = (section: Section) =>
  section.delivery?.includes("Online") ? "Online, no set time" : NO_TIME;

/** One line of when a section meets: "Mon & Thu" · "10:00 – 11:20 AM", and the dates when it isn't all term. */
export type When = { days: string; time: string; dates: string };

/** A meeting that starts this many days into the term, or ends this long before it's over, says its dates. */
const PART = 14;

/**
 * When a section meets, a line per time: its days, its time, and its dates when it doesn't meet all term. Meetings
 * on single dates (alternate-week labs) list them, "Sep 28, Oct 19 and Nov 9"; given the term's dates (weeks.ts),
 * a meeting for part of the term says which, "Sep 9 – Oct 20". Labs that start a week late are still all term.
 * No lines for a section with no set time: say NO_TIME.
 */
export function when(section: Section, term?: Span | null): When[] {
  const lines = new Map<string, When & { on: string[] }>();
  for (const m of section.meetings) {
    if (!m.time) continue;
    const once = m.startDate === m.endDate;
    const part =
      !once &&
      term &&
      (dayNumber(m.startDate) - dayNumber(term.start) >= PART ||
        dayNumber(term.end) - dayNumber(m.endDate) >= PART ||
        m.endDate < term.start ||
        m.startDate > term.end);
    const dates = part
      ? `${formatDate(m.startDate, false)} – ${formatDate(m.endDate, false)}`
      : "";
    const line = { days: days(m.days), time: range(m.time.start, m.time.end) };
    const key = `${line.days} ${line.time} ${once ? "once" : dates}`;
    const found = lines.get(key) ?? { ...line, dates, on: [] };
    if (once) found.on.push(m.startDate);
    lines.set(key, found);
  }
  return [...lines.values()].map(({ on, ...line }) => ({
    ...line,
    dates: on.length
      ? join(on.toSorted().map((date) => formatDate(date, false)))
      : line.dates,
  }));
}
