import { describe, expect, it } from "vitest";
import { dayNumber, formatDate } from "./dates.ts";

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
