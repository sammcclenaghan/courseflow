// What the calendar tests share: a term, a class to draw, and ways to read a rendered week back as a student (or a
// screen reader) meets it. Only *.test.tsx files import this; they run in jsdom, which lays nothing out, so "where a
// class is drawn" is read from the place the component gave it, against the hour labels drawn beside it.
import { cleanup, fireEvent, screen } from "@testing-library/preact";
import { afterEach } from "vitest";
import type { TermSections } from "../../catalog/terms.ts";
import { WEEKDAYS, type WeekEvent } from "../events.ts";
import type { Span } from "../weeks.ts";

// Vitest's globals are off, so Testing Library can't unmount between tests by itself.
afterEach(cleanup);

/** Fall 2026 as weeks.ts works it out: classes start on Wednesday the 9th, so week 0 is Sep 7 – 11. */
export const FALL: Span = {
  start: "2026-09-09",
  end: "2026-12-07",
  first: "2026-09-07",
  weeks: 14,
};

/** A class on the week: CSC 110's lecture A01, Monday 10:00–11:20, unless told otherwise. */
export const cls = (over: Partial<WeekEvent> = {}): WeekEvent => {
  const e = {
    day: 0,
    start: 600,
    end: 680,
    course: "CSC110",
    code: "CSC 110",
    type: "Lecture",
    section: "A01",
    tone: "event",
    preview: false,
    ...over,
  };
  return {
    key: `${e.course}-${e.type}-${e.day}-${e.start}-${e.end}`,
    ...e,
  };
};

const DAY = new RegExp(`, (${WEEKDAYS.join("|")}) `);

/** Every class on the week, as a button. */
export const classButtons = () =>
  screen
    .queryAllByRole("button")
    .filter((b) => DAY.test(b.getAttribute("aria-label") ?? ""));

/** Every class on the week by its accessible name, sorted: what a screen reader finds there. */
export const classes = () =>
  classButtons()
    .map((b) => b.getAttribute("aria-label") ?? "")
    .sort();

/** One class, by its accessible name. */
export const classNamed = (name: string) =>
  screen.getByRole("button", { name });

/** The hour labels down the side, as drawn: "8 AM", "9 AM", … */
const HOUR = /^\d+ (AM|PM)$/;
export const axis = () =>
  screen.queryAllByText(HOUR).map((el) => el.textContent ?? "");

const minutes = (label: string) => {
  const [hour, half] = label.split(" ");
  return ((+hour % 12) + (half === "PM" ? 12 : 0)) * 60;
};

/**
 * Where a class is drawn: the day column it sits in, and the minutes its top and bottom fall on against the hour
 * labels (each label one hour, the first at the top). Not from its name, so a class named for one time and drawn at
 * another is caught.
 */
export function drawn(button: HTMLElement) {
  // The week's grid holds the hour labels and, last, its five day columns; the class is somewhere inside one.
  const label = screen.getAllByText(HOUR)[0];
  let column = button;
  while (column.parentElement && !column.parentElement.contains(label))
    column = column.parentElement;
  const columns = [...(column.parentElement?.children ?? [])].slice(-5);
  const labels = axis();
  const first = minutes(labels[0]);
  const percent = (css: string) => +(/([\d.]+)%/.exec(css)?.[1] ?? Number.NaN);
  const at = (share: number) =>
    Math.round(first + (share / 100) * labels.length * 60);
  const top = percent(button.style.top);
  return {
    day: WEEKDAYS[columns.indexOf(column)],
    start: at(top),
    end: at(top + percent(button.style.height)),
  };
}

/** Whether a class can be pressed: in the tab order, and not announced as unavailable. */
export const live = (button: HTMLElement) =>
  button.tabIndex === 0 && button.getAttribute("aria-disabled") !== "true";

/**
 * A slice of UVic's real Fall 2026 (public/data/terms/202609.json, as catalog/terms.ts wrote it; days are Banner's,
 * 0 = Sunday). ASTR 102's lab B01 meets every Tuesday and once more on the evening of Sep 15; BME 320's lab B01
 * meets on four single Wednesdays and no others.
 */
const TERM = { startDate: "2026-09-09", endDate: "2026-12-07" };
const once = (date: string) => ({ startDate: date, endDate: date });
const real = { group: "1", delivery: "Face-to-face", campus: null };
export const FALL_SECTIONS: TermSections = {
  ASTR102: [
    {
      crn: "10177",
      number: "A01",
      type: "Lecture",
      ...real,
      meetings: [{ days: [1, 4], time: { start: 780, end: 860 }, ...TERM }],
    },
    {
      crn: "10178",
      number: "B01",
      type: "Lab",
      ...real,
      meetings: [
        { days: [2], time: { start: 750, end: 920 }, ...TERM },
        { days: [2], time: { start: 1230, end: 1400 }, ...once("2026-09-15") },
      ],
    },
  ],
  BME320: [
    {
      crn: "10421",
      number: "A01",
      type: "Lecture",
      ...real,
      meetings: [{ days: [2, 3, 5], time: { start: 630, end: 680 }, ...TERM }],
    },
    {
      crn: "10422",
      number: "B01",
      type: "Lab",
      ...real,
      meetings: ["2026-10-07", "2026-10-21", "2026-11-04", "2026-11-25"].map(
        (date) => ({
          days: [3],
          time: { start: 1080, end: 1160 },
          ...once(date),
        }),
      ),
    },
    {
      crn: "10425",
      number: "T01",
      type: "Tutorial",
      ...real,
      meetings: [{ days: [3], time: { start: 930, end: 980 }, ...TERM }],
    },
  ],
};

/** Opens a menu by its button's name ("Term") and gives its choices. */
export async function choices(name: string) {
  fireEvent.click(screen.getByRole("combobox", { name }));
  await screen.findByRole("listbox");
  return screen.getAllByRole("option");
}
/** Chooses as a keyboard does: jsdom has no pointer to press with. */
export function choose(option: HTMLElement) {
  option.focus();
  fireEvent.keyDown(option, { key: "Enter" });
  fireEvent.click(option);
}
