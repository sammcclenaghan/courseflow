import { describe, expect, it } from "vitest";
import type { Section, TermSections } from "../catalog/terms.ts";
import { mondayOf, span, startWeek } from "./weeks.ts";

const section = (startDate: string, endDate: string): Section => ({
  crn: "1",
  number: "A01",
  type: "Lecture",
  group: null,
  delivery: null,
  campus: null,
  meetings: [{ days: [1], time: { start: 600, end: 650 }, startDate, endDate }],
});
const many = (n: number, startDate: string, endDate: string) =>
  Array.from({ length: n }, () => section(startDate, endDate));

// Fall 2026 in miniature: nearly everything runs Sep 9 – Dec 7, labs start a week later and end the Friday
// before, and one practicum runs from August into January.
const fall: TermSections = {
  CSC225: many(180, "2026-09-09", "2026-12-07"),
  CHEM101: many(19, "2026-09-14", "2026-12-04"),
  EDCI787: [section("2026-08-22", "2027-01-29")],
};

describe("span", () => {
  it("takes a term's dates from when its sections meet, not its odd ones out", () => {
    expect(span(fall)).toEqual({
      start: "2026-09-09",
      end: "2026-12-07",
      first: "2026-09-07",
      weeks: 14,
    });
  });

  it("covers every session of a term split in two", () => {
    const summer: TermSections = {
      A: many(40, "2027-05-05", "2027-06-25"),
      B: many(30, "2027-07-05", "2027-07-30"),
      C: many(30, "2027-05-05", "2027-07-30"),
    };
    expect(span(summer)).toMatchObject({
      start: "2027-05-05",
      end: "2027-07-30",
      weeks: 13,
    });
  });

  it("has nothing to say about a term with no meetings", () => {
    expect(span({})).toBeNull();
    expect(span({ X: [{ ...section("", ""), meetings: [] }] })).toBeNull();
  });
});

describe("weeks", () => {
  const term = span(fall);
  if (!term) throw new Error("no span");

  it("counts weeks from the first Monday", () => {
    expect(mondayOf(term, 0)).toBe("2026-09-07");
    expect(mondayOf(term, 13)).toBe("2026-12-07");
  });

  it("opens on today's week during the term, weekends included", () => {
    expect(startWeek(term, "2026-09-08")).toBe(0);
    expect(startWeek(term, "2026-10-04")).toBe(3); // a Sunday
    expect(startWeek(term, "2026-12-13")).toBe(13);
  });

  it("opens on the first whole week of classes otherwise", () => {
    expect(startWeek(term, "2026-07-01")).toBe(1);
    expect(startWeek(term, "2026-12-24")).toBe(1);
    // A term that starts on a Monday has a whole first week.
    const monday = span({ A: many(5, "2027-01-04", "2027-04-02") });
    expect(monday && startWeek(monday, "2026-12-24")).toBe(0);
  });
});
