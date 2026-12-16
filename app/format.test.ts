import { describe, expect, it } from "vitest";
import { column, dayNames, half, span, termName, time } from "./format.ts";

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
