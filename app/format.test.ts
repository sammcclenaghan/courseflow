import { describe, expect, it } from "vitest";
import {
  aType,
  clock,
  column,
  days,
  NO_TIME,
  noTime,
  range,
  termName,
  weekLabel,
  when,
} from "./format.ts";

describe("format", () => {
  it("names terms with their year", () => {
    expect(termName("202609")).toBe("Fall 2026");
    expect(termName("202701")).toBe("Spring 2027");
    expect(termName("202705")).toBe("Summer 2027");
  });

  it("writes times the way the week does", () => {
    expect(clock(480)).toBe("8:00");
    expect(clock(870)).toBe("2:30");
    expect(clock(720)).toBe("12:00");
    expect(range(870, 920)).toBe("2:30 – 3:20 PM");
    expect(range(690, 860)).toBe("11:30 AM – 2:20 PM");
    expect(range(690, 740)).toBe("11:30 AM – 12:20 PM");
    expect(range(510, 560)).toBe("8:30 – 9:20 AM");
  });

  it("names a week by its Monday and Friday", () => {
    expect(weekLabel("2026-09-14")).toBe("Sep 14 – 18");
    expect(weekLabel("2026-09-28")).toBe("Sep 28 – Oct 2");
    expect(weekLabel("2026-12-28")).toBe("Dec 28 – Jan 1");
  });

  it("maps Banner's days onto the Monday-first week", () => {
    expect([0, 1, 5, 6].map(column)).toEqual([-1, 0, 4, -1]);
    expect(days([1])).toBe("Mon");
    expect(days([1, 4])).toBe("Mon & Thu");
    expect(days([2, 3, 5])).toBe("Tue, Wed & Fri");
    expect(days([6])).toBe("Sat");
    expect([aType("Lab"), aType("Individually Supervised Study")]).toEqual([
      "a lab",
      "an individually supervised study",
    ]);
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
  const fall = { startDate: "2026-09-09", endDate: "2026-12-07" };
  const term = {
    start: "2026-09-09",
    end: "2026-12-07",
    first: "2026-09-07",
    weeks: 14,
  };

  it("says each weekly meeting on its own line", () => {
    expect(
      when(
        section([
          { days: [1, 4], time: { start: 600, end: 680 }, ...fall },
          { days: [3], time: { start: 870, end: 920 }, ...fall },
        ]),
        term,
      ),
    ).toEqual([
      { days: "Mon & Thu", time: "10:00 – 11:20 AM", dates: "" },
      { days: "Wed", time: "2:30 – 3:20 PM", dates: "" },
    ]);
  });

  it("says the dates of meetings on single dates, once, in order", () => {
    expect(
      when(section([lab("2026-10-19"), lab("2026-09-28"), lab("2026-11-09")])),
    ).toEqual([
      {
        days: "Mon",
        time: "2:30 – 5:20 PM",
        dates: "Sep 28, Oct 19 and Nov 9",
      },
    ]);
  });

  it("says the dates of a class that meets for part of the term", () => {
    const time = { start: 600, end: 680 };
    const halves = section([
      { days: [2], time, startDate: "2026-09-09", endDate: "2026-10-20" },
      { days: [2], time, startDate: "2026-10-27", endDate: "2026-12-07" },
    ]);
    expect(when(halves, term).map((line) => line.dates)).toEqual([
      "Sep 9 – Oct 20",
      "Oct 27 – Dec 7",
    ]);
    // Without the term's dates there's nothing to compare with: one line.
    expect(when(halves)).toHaveLength(1);
  });

  it("treats a lab that starts a week late and ends a few days early as all term", () => {
    const late = { startDate: "2026-09-14", endDate: "2026-12-04" };
    expect(
      when(
        section([{ days: [5], time: { start: 510, end: 680 }, ...late }]),
        term,
      ),
    ).toEqual([{ days: "Fri", time: "8:30 – 11:20 AM", dates: "" }]);
  });

  it("has no lines when there's no set time", () => {
    expect(when(section([{ days: [], time: null, ...fall }]), term)).toEqual(
      [],
    );
    expect(when(section([]))).toEqual([]);
    expect(NO_TIME).toBe("Time to be announced");
    expect(noTime(section([]))).toBe(NO_TIME);
    expect(noTime({ ...section([]), delivery: "Fully Online" })).toBe(
      "Online, no set time",
    );
  });
});
