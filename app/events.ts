// What the calendars draw: one event per class meeting in the week on show, and where each sits in its day.
import type { CSSProperties } from "preact";
import { displayCode } from "../catalog/codes.ts";
import { range } from "./format.ts";
import { stack } from "./layout.ts";
import type { Block, Card, Clash } from "./schedule.ts";

export type WeekEvent = {
  key: string;
  /** The week's column: 0 = Monday … 4 = Friday. */
  day: number;
  /** Minutes after midnight. */
  start: number;
  end: number;
  /** The course as stored, "CSC225", and as shown, "CSC 225". */
  course: string;
  code: string;
  /** "Lecture", and the section's number, "A01". */
  type: string;
  section: string;
  /** The classes that colour it (tones.ts). */
  tone: string;
  /** A section being chosen, not on the schedule yet: drawn dashed, and not a button. */
  preview: boolean;
  /** Just landed: its place in the splash, numbered across the week. */
  pop?: number;
};

/** A class in the week as the calendars draw it. Keyed by its time, so another section at the same time is the same card. */
export const event = (
  { block, day, start, end }: Card,
  tone: string,
  preview: boolean,
): WeekEvent => ({
  key: `${block.code}-${block.section.type}-${day}-${start}-${end}`,
  day,
  start,
  end,
  course: block.code,
  code: displayCode(block.code),
  type: block.section.type,
  section: block.section.number,
  tone,
  preview,
});

/** The hours a calendar from `first` to `last` (minutes, on the hour) has a row for: 8, 9, … */
export const hourRows = ([first, last]: [number, number]) =>
  Array.from({ length: (last - first) / 60 }, (_, i) => first / 60 + i);
export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];
/** Calendar times are tight: "8:30–9:50 AM", "11:30 AM–12:50 PM". */
export const span = (start: number, end: number) =>
  range(start, end).replace(" – ", "–");

/**
 * What a section in a conflict meets, for the words said beside its Conflict mark: "MATH 100 Tutorial T01, Monday
 * 12:30–12:50 PM", after "Overlaps". The first time the two share; they may share more.
 */
export const overlapped = ({ clash, other }: { clash: Clash; other: Block }) =>
  `${displayCode(other.code)} ${other.section.type} ${other.section.number}, ${["Sunday", ...WEEKDAYS, "Saturday"][clash.day]} ${span(clash.start, clash.end)}`;

export type Place = CSSProperties & { top: string; height: string };

/**
 * Each day's events, placed on a day that runs from `first` to `last`: classes at the same time lie like cards,
 * later ones small and on top (layout.ts's stack).
 */
export function place(
  events: WeekEvent[],
  gap: number,
  lead: number,
  [first, last]: [number, number],
) {
  const at = (min: number) => `${((min - first) / (last - first)) * 100}%`;
  return WEEKDAYS.map((_, day) =>
    stack(
      events.filter((e) => e.day === day),
      lead,
    ).map(({ e, lane, left, text, right, small, alone }) => ({
      e,
      small,
      alone,
      style: {
        top: at(e.start),
        height: at(first + e.end - e.start),
        left: `calc(${gap}px + (100% - ${gap}px) * ${left})`,
        width: `calc((100% - ${gap}px) * ${right - left} - ${gap}px)`,
        ...(lane && { zIndex: lane, "--over": "1px" }),
      } as Place,
      text: `${((text - left) / (right - left)) * 100}%`, // of the card's own width
    })),
  );
}
