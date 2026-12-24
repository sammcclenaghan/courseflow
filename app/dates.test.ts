import { describe, expect, it } from "vitest";
import { addDays, dayNumber, formatDate, monday, today } from "./dates.ts";

describe("dates", () => {
  it("counts days across months, years and daylight saving", () => {
    expect(dayNumber("1970-01-01")).toBe(0);
    expect(dayNumber("2026-11-02") - dayNumber("2026-10-30")).toBe(3);
    expect(dayNumber("2027-01-01") - dayNumber("2026-12-31")).toBe(1);
    expect(dayNumber("2027-03-19") - dayNumber("2027-03-12")).toBe(7);
  });

  it("finds a date's weekday", () => {
    expect((dayNumber("2027-03-22") + 4) % 7).toBe(1);
    expect((dayNumber("2027-03-28") + 4) % 7).toBe(0);
  });

  it("formats a date", () => {
    expect(formatDate("2027-03-22")).toBe("Mon, Mar 22");
  });
});

describe("weeks", () => {
  it("adds days across months and years", () => {
    expect(addDays("2026-09-28", 4)).toBe("2026-10-02");
    expect(addDays("2027-01-04", -7)).toBe("2026-12-28");
  });

  it("finds a week's Monday, from any of its days", () => {
    expect(monday("2026-09-09")).toBe("2026-09-07"); // a Wednesday
    expect(monday("2026-09-07")).toBe("2026-09-07");
    expect(monday("2026-09-13")).toBe("2026-09-07"); // the Sunday ends its week
  });

  it("reads today off the local clock", () => {
    expect(today(new Date(2026, 11, 24, 23, 30))).toBe("2026-12-24");
  });
});
