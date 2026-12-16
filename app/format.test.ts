import { describe, expect, it } from "vitest";
import {
  column,
  dayNames,
  half,
  span,
  termName,
  time,
  when,
} from "./format.ts";

describe("format", () => {
  it("names terms with their year", () => {
    expect(termName("202609")).toBe("Fall 2026");
    expect(termName("202701")).toBe("Spring 2027");
    expect(termName("202705")).toBe("Summer 2027");
  });

  it("writes times the way students say them", () => {
    expect(`${time(480)}${half(480)}`).toBe("8am");
    expect(`${time(720)}${half(720)}`).toBe("12pm");
    expect(span(870, 920)).toBe("2:30 – 3:20pm");
    expect(span(690, 860)).toBe("11:30am – 2:20pm");
    expect(span(510, 560)).toBe("8:30 – 9:20am");
  });

  it("maps Banner's days onto the Monday-first week", () => {
    expect([0, 1, 5, 6].map(column)).toEqual([-1, 0, 4, -1]);
    expect(dayNames([1, 3, 4])).toBe("Mon Wed Thu");
  });
});

const section = (
  meetings: {
    days: number[];
    time: { start: number; end: number } | null;
    startDate: string;
    endDate: string;
  }[],
) => ({
  crn: "1",
  number: "B01",
  type: "Lab",
  group: null,
  delivery: null,
  campus: null,
  meetings,
});
const lab = (date: string) => ({
  days: [1],
  time: { start: 870, end: 1040 },
  startDate: date,
  endDate: date,
});

describe("when", () => {
  it("says each weekly meeting", () => {
    const fall = { startDate: "2026-09-09", endDate: "2026-12-07" };
    expect(
      when(
        section([
          { days: [1, 4], time: { start: 600, end: 680 }, ...fall },
          { days: [3], time: { start: 870, end: 920 }, ...fall },
        ]),
      ),
    ).toBe("Mon Thu 10 – 11:20am, Wed 2:30 – 3:20pm");
  });

  it("says the dates of meetings on single dates, once", () => {
    expect(
      when(section([lab("2026-09-28"), lab("2026-10-19"), lab("2026-11-09")])),
    ).toBe("Mon 2:30 – 5:20pm on Sep 28, Oct 19 and Nov 9");
  });

  it("says when there's no set time", () => {
    expect(
      when(
        section([
          {
            days: [],
            time: null,
            startDate: "2026-09-09",
            endDate: "2026-12-07",
          },
        ]),
      ),
    ).toBe("Time to be announced");
  });
});
