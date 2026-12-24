// @vitest-environment jsdom
// The whole way from a student's picks to the week on screen, on real sections: schedule.ts's blocks and week,
// events.ts's event, then each calendar. A wrong schedule is worse than no schedule.
import { render } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { event } from "../events.ts";
import { blocks, type Entry, hours, week as weekOf } from "../schedule.ts";
import { TONES } from "../tones.ts";
import { mondayOf, span as spanOf } from "../weeks.ts";
import { Calendar } from "./calendar.tsx";
import {
  axis,
  classes,
  classNamed,
  drawn,
  FALL,
  FALL_SECTIONS,
} from "./calendar-harness.ts";
import { PhoneCalendar } from "./phone-calendar.tsx";

// ASTR 102 with its lecture and lab B01; BME 320 with its lecture, lab B01 and tutorial.
const picks: Entry[] = [
  { code: "ASTR102", crns: ["10177", "10178"], color: 0 },
  { code: "BME320", crns: ["10421", "10422", "10425"], color: 1 },
];
const all = blocks(picks, FALL_SECTIONS);
const span = spanOf(FALL_SECTIONS);

/** What the app hands a calendar for one week of the term. */
function weekProps(week: number) {
  if (!span) throw new Error("the fixture has no meetings");
  return {
    span,
    week,
    setWeek: vi.fn(),
    hours: hours(all),
    events: weekOf(all, mondayOf(span, week)).map((card) =>
      event(card, TONES[card.block.color], false),
    ),
    edit: vi.fn(),
    adding: false,
    today: "2026-09-15",
  };
}

const wide = (week: number) => render(<Calendar {...weekProps(week)} />);
const phone = (week: number) =>
  render(
    <PhoneCalendar
      {...weekProps(week)}
      term="202609"
      terms={["202609"]}
      setTerm={vi.fn()}
      openSearch={vi.fn()}
      searching={false}
      trayOpen={false}
      search={null}
      list={null}
    />,
  );

const ASTR_LECTURE_MON = "ASTR 102 Lecture A01, Monday 1:00–2:20 PM";
const ASTR_LECTURE_THU = "ASTR 102 Lecture A01, Thursday 1:00–2:20 PM";
const ASTR_LAB = "ASTR 102 Lab B01, Tuesday 12:30–3:20 PM";
const ASTR_LAB_ONCE = "ASTR 102 Lab B01, Tuesday 8:30–11:20 PM";
const BME_LECTURES = [
  "BME 320 Lecture A01, Tuesday 10:30–11:20 AM",
  "BME 320 Lecture A01, Wednesday 10:30–11:20 AM",
  "BME 320 Lecture A01, Friday 10:30–11:20 AM",
];
const BME_LAB = "BME 320 Lab B01, Wednesday 6:00–7:20 PM";
const BME_TUTORIAL = "BME 320 Tutorial T01, Wednesday 3:30–4:20 PM";
const EVERY_WEEK = [
  ASTR_LECTURE_MON,
  ASTR_LECTURE_THU,
  ASTR_LAB,
  ...BME_LECTURES,
  BME_TUTORIAL,
];

it("works the term's weeks out from the sections", () => {
  expect(span).toEqual(FALL);
});

describe.each([
  ["wide", wide],
  ["phone", phone],
])("real picks on the %s calendar", (_, show) => {
  it("shows only Wednesday to Friday in the week classes start on a Wednesday", () => {
    show(0);
    expect(classes()).toEqual(
      [ASTR_LECTURE_THU, BME_LECTURES[1], BME_LECTURES[2], BME_TUTORIAL].sort(),
    );
  });

  it("shows a lab's one evening meeting in its week", () => {
    show(1);
    expect(classes()).toEqual([...EVERY_WEEK, ASTR_LAB_ONCE].sort());
    // On Tuesday the 15th, late that evening: the day runs on to hold it.
    expect(drawn(classNamed(ASTR_LAB_ONCE))).toEqual({
      day: "Tuesday",
      start: 1230,
      end: 1400,
    });
    expect(axis().at(-1)).toBe("11 PM");
  });

  it("and in no other week", () => {
    const { unmount } = show(2);
    expect(classes()).toEqual([...EVERY_WEEK].sort());
    unmount();
    show(0);
    expect(classes()).not.toContain(ASTR_LAB_ONCE);
  });

  it("shows a lab that meets on single dates in those weeks only", () => {
    // Oct 7, Oct 21, Nov 4 and Nov 25 are in weeks 5, 7, 9 and 12 (counted from 1).
    const withLab = Array.from({ length: FALL.weeks }, (_, week) => {
      const { unmount } = show(week);
      const there = classes().includes(BME_LAB);
      unmount();
      return there ? [week + 1] : [];
    }).flat();
    expect(withLab).toEqual([5, 7, 9, 12]);
  });

  it("draws every class where its name says it is", () => {
    show(4);
    expect(classes()).toEqual([...EVERY_WEEK, BME_LAB].sort());
    expect(
      Object.fromEntries(
        classes().map((name) => [name, drawn(classNamed(name))]),
      ),
    ).toEqual({
      [ASTR_LECTURE_MON]: { day: "Monday", start: 780, end: 860 },
      [ASTR_LECTURE_THU]: { day: "Thursday", start: 780, end: 860 },
      [ASTR_LAB]: { day: "Tuesday", start: 750, end: 920 },
      [BME_LECTURES[0]]: { day: "Tuesday", start: 630, end: 680 },
      [BME_LECTURES[1]]: { day: "Wednesday", start: 630, end: 680 },
      [BME_LECTURES[2]]: { day: "Friday", start: 630, end: 680 },
      [BME_TUTORIAL]: { day: "Wednesday", start: 930, end: 980 },
      [BME_LAB]: { day: "Wednesday", start: 1080, end: 1160 },
    });
  });

  it("shows the last week's classes only up to the last day of classes", () => {
    // Classes end on Monday, Dec 7.
    show(13);
    expect(classes()).toEqual([ASTR_LECTURE_MON]);
  });
});
