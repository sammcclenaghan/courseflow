// How the app writes terms, days and times. One place, so every screen says
// them the same way: Fall 2026, Mon, 8am, 2:30 – 3:20pm.
import type { Section } from "../catalog/terms.ts";
import { formatDate } from "./dates.ts";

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

/** Today's week column, or -1 at the weekend. */
export const todayColumn = () => column(new Date().getDay());

/** Banner days as students read them: [1, 3, 4] → "Mon Wed Thu". */
export const dayNames = (days: number[]) =>
  days
    .map((day) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day])
    .join(" ");

/** Words in a list: "Fall 2026", "Fall 2026 and Spring 2027", "A, B or C". */
export const join = (list: string[], word = "and") =>
  list.length < 2
    ? (list[0] ?? "")
    : `${list.slice(0, -1).join(", ")} ${word} ${list.at(-1)}`;

/** "am" or "pm": every time says which. */
export const half = (m: number) => (m < 720 ? "am" : "pm");

/** 570 → "9:30", 480 → "8": the clock without its half. */
export const time = (m: number) =>
  `${((Math.floor(m / 60) + 11) % 12) + 1}${m % 60 ? `:${String(m % 60).padStart(2, "0")}` : ""}`;

/** 870–920 → "2:30 – 3:20pm"; 690–860 → "11:30am – 2:20pm". */
export const span = (a: number, b: number) =>
  `${time(a)}${half(a) === half(b) ? "" : half(a)} – ${time(b)}${half(b)}`;

/**
 * When a section meets: "Tue 12 – 1:20pm", each timed meeting once, or "Time to be announced". Meetings on single
 * dates (alternate-week labs) say which: "Mon 2:30 – 5:20pm on Sep 28, Oct 19 and Nov 9".
 */
export const when = (section: Section) =>
  [
    ...Map.groupBy(
      section.meetings.filter((m) => m.time),
      (m) => m.time && `${dayNames(m.days)} ${span(m.time.start, m.time.end)}`,
    ),
  ]
    .map(([text, list]) =>
      list.every((m) => m.startDate === m.endDate)
        ? `${text} on ${join(list.map((m) => formatDate(m.startDate, false)))}`
        : text,
    )
    .join(", ") || "Time to be announced";
