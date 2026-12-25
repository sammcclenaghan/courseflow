// What the conflict tests share: a slice of UVic's real Fall 2026 with classes that meet at once, and schedules made
// of it. Only *.test.tsx files import this.
import type { Section, TermSections } from "../../catalog/terms.ts";
import { blocks, clashes, conflicts, type Entry } from "../schedule.ts";

const TERM = { startDate: "2026-09-09", endDate: "2026-12-07" };
const section = (
  crn: string,
  number: string,
  type: string,
  days: number[],
  start: number,
  end: number,
): Section => ({
  crn,
  number,
  type,
  group: "1",
  delivery: "Face-to-face",
  campus: null,
  meetings: [{ days, time: { start, end }, ...TERM }],
});

/**
 * Days are Banner's (1 = Monday). What meets at once:
 * - CSC 110's lab B01 (Tue 8:30–10:20) and its own lecture A01 (Tue, Wed, Fri 9:30–10:20); lab B13 (Thu) fits;
 * - PHYS 110's lecture A02 (Tue, Wed, Fri 9:30–10:20) and CSC 110's lecture A01, on all three days;
 * - PHYS 110's lab B06 (Mon 8:20–10:00) and MATH 100's tutorial T02 (Mon 8:30–9:20).
 */
export const SECTIONS: TermSections = {
  MATH100: [
    section("12030", "A01", "Lecture", [1, 4], 690, 770),
    section("12036", "T02", "Tutorial", [1], 510, 560),
    section("12037", "T03", "Tutorial", [5], 870, 920),
  ],
  PHYS110: [
    section("12807", "A01", "Lecture", [2, 3, 5], 630, 680),
    section("12808", "A02", "Lecture", [2, 3, 5], 570, 620),
    section("12814", "B05", "Lab", [1], 870, 1040),
    section("12815", "B06", "Lab", [1], 500, 600),
  ],
  CSC110: [
    section("10712", "A01", "Lecture", [2, 3, 5], 570, 620),
    section("10730", "B01", "Lab", [2], 510, 620),
    section("10742", "B13", "Lab", [4], 510, 620),
  ],
};

export const INDEX: [string, string][] = [
  ["CSC110", "Fundamentals of Programming I"],
  ["MATH100", "Calculus I"],
  ["PHYS110", "Introductory Physics I"],
];

export const MATH: Entry = {
  code: "MATH100",
  crns: ["12030", "12036"],
  color: 0,
};
export const PHYS: Entry = {
  code: "PHYS110",
  crns: ["12807", "12814"],
  color: 1,
};
/** CSC 110 with a lab that fits. */
export const CSC: Entry = {
  code: "CSC110",
  crns: ["10712", "10742"],
  color: 2,
};
/** CSC 110 with the lab that meets during its own lecture. */
export const CSC_OWN: Entry = { ...CSC, crns: ["10712", "10730"] };
/** PHYS 110 with the lecture that meets during CSC 110's. */
export const PHYS_CROSS: Entry = { ...PHYS, crns: ["12808", "12814"] };
/** PHYS 110 with the lab that meets during MATH 100's tutorial. */
export const PHYS_LAB: Entry = { ...PHYS, crns: ["12807", "12815"] };

/** A schedule's conflicts, as the store works them out. */
export const conflictsOf = (entries: Entry[]) =>
  conflicts(clashes(blocks(entries, SECTIONS)));
