// The calendar's blocks: one per class meeting, and where each sits in its day.
import type { CSSProperties } from "preact";
import { course } from "./courses.ts";
import { stack } from "./layout.ts";
import type { Picks } from "./plan.ts";
import { DAYS, meetings, range } from "./time.ts";

export type Block = {
  key: string;
  day: number;
  start: number;
  end: number;
  course: string;
  code: string;
  type: string;
  section: string;
  tone: string;
  preview: boolean;
  /** Just landed: its place in the splash, numbered across the week. */
  pop?: number;
};

/** One block per meeting, keyed by its time, so another section at the same time is the same card; previews (sections being chosen) are dashed until they're added. */
export function blocks(
  code: string,
  picks: Picks,
  tone: string,
  preview: boolean,
): Block[] {
  return Object.values(picks).flatMap((s) =>
    meetings(s[3]).map((m) => ({
      ...m,
      key: `${code}-${s[0]}-${m.day}-${m.start}`,
      course: code,
      code: course(code).code,
      type: s[0],
      section: s[1],
      tone,
      preview,
    })),
  );
}

export const DAY = [8 * 60, 20 * 60]; // the calendar runs 8 AM – 8 PM
export const HOURS = Array.from(
  { length: (DAY[1] - DAY[0]) / 60 },
  (_, i) => DAY[0] / 60 + i,
);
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
/** Tighter still, inside a block: "2:30". */
export const clock = (min: number) =>
  `${((Math.floor(min / 60) + 11) % 12) + 1}:${String(min % 60).padStart(2, "0")}`;
const at = (min: number) => `${((min - DAY[0]) / (DAY[1] - DAY[0])) * 100}%`;

export type Place = CSSProperties & { top: string; height: string };

/** Each day's blocks, placed: classes at the same time lie like cards, later ones small and on top (layout.ts's stack). */
export function place(events: Block[], gap: number, first: number) {
  return DAYS.map((_, day) =>
    stack(
      events.filter((e) => e.day === day),
      first,
    ).map(({ e, lane, left, text, right, small, alone }) => ({
      e,
      small,
      alone,
      style: {
        top: at(e.start),
        height: at(DAY[0] + e.end - e.start),
        left: `calc(${gap}px + (100% - ${gap}px) * ${left})`,
        width: `calc((100% - ${gap}px) * ${right - left} - ${gap}px)`,
        ...(lane && { zIndex: lane, "--over": "1px" }),
      } as Place,
      text: `${((text - left) / (right - left)) * 100}%`, // of the card's own width
    })),
  );
}
