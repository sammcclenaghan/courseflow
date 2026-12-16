import { describe, expect, it } from "vitest";
import {
  evening,
  fridayFree,
  LISTS,
  level,
  onceAWeek,
  online,
  RESTRICTED,
} from "./lists.ts";
import type { Meeting, Section } from "./terms.ts";

const meeting = (days: number[], start: number | null): Meeting => ({
  days,
  time: start === null ? null : { start, end: start + 80 },
  startDate: "2027-01-05",
  endDate: "2027-04-05",
});
const section = (
  meetings: Meeting[],
  type = "Lecture",
  delivery = "Face-to-face",
): Section => ({
  crn: "1",
  number: "A01",
  type,
  group: null,
  delivery,
  campus: null,
  meetings,
});

describe("list rules", () => {
  it("reads a course's level from its first digit", () => {
    expect(level("CSC110")).toBe(100);
    expect(level("ED-D219")).toBe(200);
    expect(level("PHYS433")).toBe(400);
  });

  it("no Friday classes: every section meets on set days, none a Friday", () => {
    const monWed = section([meeting([1, 3], 600)]);
    expect(fridayFree([monWed])).toBe(true);
    expect(fridayFree([monWed, section([meeting([5], 600)], "Lab")])).toBe(
      false,
    );
    expect(fridayFree([section([meeting([], null)])])).toBe(false); // days to be announced
    expect(fridayFree([section([])])).toBe(false);
    expect(fridayFree([])).toBe(false); // not offered
  });

  it("evening: a lecture whose every meeting starts at 5pm or later", () => {
    expect(evening([section([meeting([2], 17 * 60)])])).toBe(true);
    expect(evening([section([meeting([2], 17 * 60 - 30)])])).toBe(false);
    expect(evening([section([meeting([2], 18 * 60)], "Lab")])).toBe(false);
    expect(evening([section([meeting([2], 18 * 60), meeting([4], 600)])])).toBe(
      false,
    );
    expect(evening([section([meeting([2], null)])])).toBe(false);
  });

  it("fully online: every section", () => {
    const web = section([], "Lecture", "Fully Online");
    expect(online([web])).toBe(true);
    expect(online([web, section([meeting([1], 600)])])).toBe(false);
    expect(online([])).toBe(false);
  });

  it("once a week: every section a lecture with one timed meeting on one day", () => {
    expect(onceAWeek([section([meeting([3], 840)])])).toBe(true);
    expect(onceAWeek([section([meeting([1, 3], 840)])])).toBe(false);
    expect(onceAWeek([section([meeting([3], 840), meeting([4], 840)])])).toBe(
      false,
    );
    expect(
      onceAWeek([
        section([meeting([3], 840)]),
        section([meeting([3], 900)], "Lab"),
      ]),
    ).toBe(false);
    expect(onceAWeek([section([meeting([3], null)])])).toBe(false);
  });

  it("catches notes that restrict who can register", () => {
    expect(
      RESTRICTED.test(
        "Permission of the Humanities Faculty required for admission.",
      ),
    ).toBe(true);
    expect(
      RESTRICTED.test("Enrolment is restricted to students in BCom."),
    ).toBe(true);
    expect(
      RESTRICTED.test(
        "Credit will be granted for only one of HUMA 180 or HUMA 295.",
      ),
    ).toBe(false);
  });

  it("titles are plain sentence case and ids unique", () => {
    expect(new Set(LISTS.map((l) => l.id)).size).toBe(LISTS.length);
    for (const { title } of LISTS) {
      expect(title[0]).toBe(title[0].toUpperCase());
      expect(title).not.toMatch(/[!?]/);
    }
  });
});
