import { describe, expect, it } from "vitest";
import type { Meeting, Section, TermSections } from "../catalog/terms.ts";
import {
  add,
  addCourse,
  blocks,
  clashes,
  clashesOf,
  type Entry,
  easiest,
  fits,
  lowestSections,
  missingTypes,
  onWeek,
  registration,
  remove,
  rowChoice,
  rows,
  swap,
  withChoice,
  wouldClash,
} from "./schedule.ts";

const FALL = { startDate: "2026-09-09", endDate: "2026-12-07" };
const at = (days: number[], start: number, end: number, dates = FALL) => ({
  days,
  time: { start, end },
  ...dates,
});

const section = (
  number: string,
  type: string,
  meetings: Meeting[] = [],
  group: string | null = null,
): Section => ({
  crn: `${number}`,
  number,
  type,
  group,
  delivery: "Face-to-face",
  campus: null,
  meetings,
});

// CRNs are unique across a term, so each course's sections get their own.
const course = (code: string, list: Section[]) =>
  list.map((s) => ({ ...s, crn: `${code}-${s.number}` }));

// Fall 2026 as Banner has it (days from 0 = Sunday): SENG 265's lab B03
// clashes with STAT 260's lecture A02 on Tuesdays.
const sections: TermSections = {
  SENG265: course("SENG265", [
    section("A01", "Lecture", [at([1, 3, 4], 930, 980)]),
    section("B03", "Lab", [at([2], 720, 800)]),
    section("B04", "Lab", [at([3], 780, 860)]),
    section("B05", "Lab", [at([4], 690, 770)]),
  ]),
  STAT260: course("STAT260", [
    section("A01", "Lecture", [at([1, 3, 4], 930, 980)]),
    section("A02", "Lecture", [at([2, 3, 5], 750, 800)]),
  ]),
};
const ids = (code: string, numbers: string[]) =>
  sections[code].filter((s) => numbers.includes(s.number)).map((s) => s.crn);
const week: Entry[] = [
  { code: "SENG265", crns: ids("SENG265", ["A01", "B03"]), color: 0 },
  { code: "STAT260", crns: ids("STAT260", ["A02"]), color: 1 },
];

describe("add and remove", () => {
  it("adds a course once, on its lowest sections, in the first free colour", () => {
    const one = add([], "SENG265", sections.SENG265);
    expect(one).toEqual([
      { code: "SENG265", crns: ids("SENG265", ["A01", "B03"]), color: 0 },
    ]);
    expect(add(one, "SENG265", sections.SENG265)).toBe(one);
    const gap = remove(add(one, "STAT260", sections.STAT260), "SENG265");
    expect(add(gap, "SENG265", sections.SENG265).at(-1)?.color).toBe(0);
  });
});

describe("swap", () => {
  it("swaps one entry by identity and leaves the rest", () => {
    const a = { code: "CSC110", crns: ["1"], color: 0 };
    const b = { code: "MATH100", crns: ["2"], color: 1 };
    const a2 = { ...a, crns: ["3"] };
    expect(swap([a, b], a, a2)).toEqual([a2, b]);
    expect(swap([{ ...a }, b], a, a2)).toEqual([a, b]); // a copy isn't the entry
  });
});

describe("lowestSections", () => {
  it("keeps every pick in the lowest section's link group", () => {
    const linked = [
      section("A01", "Lecture", [], "2"),
      section("A02", "Lecture", [], "1"),
      section("T01", "Tutorial", [], "1"),
      section("T02", "Tutorial", [], "2"),
    ];
    expect(lowestSections(linked).map((s) => s.number)).toEqual(["A01", "T02"]);
  });
});

describe("clashes", () => {
  it("rebuilds a week's blocks when its sections reload, not before", () => {
    expect(blocks(week, sections)[0]).toBe(blocks(week, sections)[0]);
    const moved: TermSections = {
      ...sections,
      STAT260: course("STAT260", [
        section("A02", "Lecture", [at([2, 3, 5], 1000, 1050)]),
      ]),
    };
    expect(clashes(blocks(week, sections))).toHaveLength(1);
    expect(clashes(blocks(week, moved))).toEqual([]);
  });

  it("finds the Tuesday clash, to the minute", () => {
    const found = clashes(blocks(week, sections));
    expect(found).toHaveLength(1);
    const [c] = found;
    expect([c.a.code, c.b.code, c.day, c.start, c.end]).toEqual([
      "SENG265",
      "STAT260",
      2,
      750,
      800,
    ]);
  });

  it("lists a course's clashes once per pair of sections", () => {
    const thrice: TermSections = {
      A100: course("A100", [
        section("A01", "Lecture", [at([1, 3, 4], 600, 650)]),
      ]),
      B100: course("B100", [
        section("A02", "Lecture", [at([1, 3, 4], 600, 650)]),
      ]),
      C100: course("C100", [section("A03", "Lecture", [at([2], 600, 650)])]),
    };
    const all = clashes(
      blocks(
        [
          { code: "A100", crns: ["A100-A01"], color: 0 },
          { code: "B100", crns: ["B100-A02"], color: 1 },
          { code: "C100", crns: ["C100-A03"], color: 2 },
        ],
        thrice,
      ),
    );
    expect(all).toHaveLength(3);
    const ofB = clashesOf("B100", all);
    expect(ofB.map(({ mine, other }) => [mine.code, other.code])).toEqual([
      ["B100", "A100"],
    ]);
    expect(clashesOf("A100", all)[0].other.code).toBe("B100");
    expect(clashesOf("C100", all)).toEqual([]);
  });

  it("lets one class end as the next starts", () => {
    const touching: TermSections = {
      A100: course("A100", [section("A01", "Lecture", [at([1], 600, 620)])]),
      B100: course("B100", [section("A01", "Lecture", [at([1], 620, 670)])]),
    };
    const both = [
      { code: "A100", crns: ["A100-A01"], color: 0 },
      { code: "B100", crns: ["B100-A01"], color: 1 },
    ];
    expect(clashes(blocks(both, touching))).toEqual([]);
  });

  it("only counts dates both meetings share", () => {
    const halves: TermSections = {
      // First half of term, then a one-time Monday night in March.
      A100: course("A100", [
        section("A01", "Lecture", [
          at([1], 600, 680, { startDate: "2027-01-06", endDate: "2027-02-12" }),
        ]),
      ]),
      B100: course("B100", [
        section("A01", "Lecture", [
          at([1], 600, 680, { startDate: "2027-02-22", endDate: "2027-04-07" }),
        ]),
      ]),
      C100: course("C100", [
        section("B01", "Lab", [
          at([1], 630, 700, { startDate: "2027-03-22", endDate: "2027-03-22" }),
        ]),
      ]),
      // A Tuesday-only date range never meets on a Monday.
      D100: course("D100", [
        section("A01", "Lecture", [
          at([1, 2], 600, 680, {
            startDate: "2027-03-23",
            endDate: "2027-03-23",
          }),
        ]),
      ]),
    };
    const entries = ["A100", "B100", "C100", "D100"].map((code, color) => ({
      code,
      crns: [halves[code][0].crn],
      color,
    }));
    const found = clashes(blocks(entries, halves));
    expect(found.map((c) => [c.a.code, c.b.code, c.day])).toEqual([
      ["B100", "C100", 1],
    ]);
  });

  it("leaves TBA meetings off the week", () => {
    const online: TermSections = {
      A100: course("A100", [
        section("A01", "Lecture", [{ days: [], time: null, ...FALL }]),
      ]),
    };
    expect(
      blocks([{ code: "A100", crns: ["A100-A01"], color: 0 }], online),
    ).toEqual([]);
  });
});

describe("fits and easiest", () => {
  it("knows which classes clash", () => {
    expect(fits(week, sections, "SENG265", "Lab")).toBe(false);
    expect(fits(week, sections, "SENG265", "Lecture")).toBe(true);
  });

  it("moves the lab before the lecture, to the earliest free time", () => {
    const [c] = clashes(blocks(week, sections));
    const fix = easiest(week, sections, c);
    expect([fix?.code, fix?.section.number]).toEqual(["SENG265", "B05"]);
  });

  it("moves a lecture when no lab is free, and never into another clash", () => {
    const stuck = { ...sections, SENG265: sections.SENG265.slice(0, 2) };
    const [c] = clashes(blocks(week, stuck));
    // STAT 260 A01 would clash with SENG 265's lecture, so nothing fits.
    expect(easiest(week, stuck, c)).toBeUndefined();
    const free = {
      ...stuck,
      STAT260: [
        ...sections.STAT260,
        ...course("STAT260", [
          section("A03", "Lecture", [at([2, 3, 5], 510, 560)]),
        ]),
      ],
    };
    const fix = easiest(week, free, clashes(blocks(week, free))[0]);
    expect([fix?.code, fix?.section.number]).toEqual(["STAT260", "A03"]);
  });

  it("never offers a lecture that would drop the student's lab", () => {
    const linked: TermSections = {
      ...sections,
      SENG265: course("SENG265", [
        section("A01", "Lecture", [at([2], 750, 800)], "1"),
        section("A02", "Lecture", [at([4], 510, 560)], "2"),
        section("B01", "Lab", [at([5], 510, 560)], "1"),
        section("B02", "Lab", [at([5], 600, 650)], "2"),
      ]),
    };
    const entries = [
      { code: "SENG265", crns: ["SENG265-A01", "SENG265-B01"], color: 0 },
      week[1],
    ];
    const [c] = clashes(blocks(entries, linked));
    expect(c).toBeDefined();
    // A02 is free but goes with B02, so taking it would drop B01.
    const fix = easiest(entries, linked, c);
    expect([fix?.code, fix?.section.number]).toEqual(["STAT260", "A01"]);
  });
});

describe("rows", () => {
  it("puts sections that meet at the same times on one row", () => {
    const labs = [
      section("B01", "Lab", [at([1], 510, 680)]),
      section("B02", "Lab", [at([1], 510, 680)]),
      section("B03", "Lab", [at([1], 690, 860)]),
    ];
    expect(rows(labs, "Lab").map((r) => r.map((s) => s.number))).toEqual([
      ["B01", "B02"],
      ["B03"],
    ]);
  });

  it("keeps sections that meet on different dates apart", () => {
    // Alternate-week labs, like ECE 250's B01 and B02: each meeting is one date.
    const on = (date: string) =>
      at([2], 870, 1040, { startDate: date, endDate: date });
    const labs = [
      section("B01", "Lab", [on("2026-09-29"), on("2026-10-20")]),
      section("B02", "Lab", [on("2026-10-06"), on("2026-10-27")]),
    ];
    expect(rows(labs, "Lab").map((r) => r.map((s) => s.number))).toEqual([
      ["B01"],
      ["B02"],
    ]);
  });
});

describe("withChoice", () => {
  // CSC 110's shape: lectures and labs in two link groups.
  const csc110 = [
    section("A01", "Lecture", [], "1"),
    section("A16", "Lecture", [], "2"),
    section("B01", "Lab", [], "1"),
    section("B02", "Lab", [], "1"),
    section("B24", "Lab", [], "2"),
  ];
  const all = { CSC110: csc110 };
  const [, a16, , b02, b24] = csc110;
  const start = [{ code: "CSC110", crns: ["A01", "B01"], color: 0 }];
  const crns = (entries: Entry[]) => entries[0].crns.toSorted();

  it("replaces the pick of the chosen section's type", () => {
    expect(crns(withChoice(start, "CSC110", b02, all))).toEqual(["A01", "B02"]);
  });

  it("drops picks a new lecture doesn't go with, and refuses a lab that doesn't fit", () => {
    expect(crns(withChoice(start, "CSC110", a16, all))).toEqual(["A16"]);
    expect(withChoice(start, "CSC110", b24, all)).toEqual(start);
  });

  it("picks a row's section that goes with the lecture", () => {
    const [a01, , b01] = csc110;
    expect(rowChoice([b01, b02], [a01, b01], csc110)).toBe(b01);
    expect(rowChoice([b24, b02], [a01, b01], csc110)).toBe(b02);
    expect(rowChoice([b24], [a01, b01], csc110)).toBeUndefined();
    expect(rowChoice([a16], [a01, b01], csc110)).toBe(a16);
  });

  it("knows what's still missing", () => {
    expect(missingTypes([a16], csc110)).toEqual(["Lab"]);
    expect(missingTypes([a16, b24], csc110)).toEqual([]);
    expect(missingTypes([], csc110)).toEqual(["Lecture"]);
  });
});

describe("onWeek", () => {
  it("knows which sections the Mon–Fri week can show", () => {
    expect(onWeek(section("A01", "Lecture", [at([1, 3], 600, 650)]))).toBe(
      true,
    );
    const tba = { days: [], time: null, ...FALL };
    expect(onWeek(section("A01", "Lecture", [tba]))).toBe(false);
    expect(onWeek(section("A01", "Lecture", [at([6], 600, 650)]))).toBe(false);
    const day = { startDate: "2026-10-03", endDate: "2026-10-03" };
    expect(onWeek(section("B01", "Lab", [at([5], 600, 650, day)]))).toBe(false);
    expect(onWeek(section("A01", "Lecture", [tba, at([0, 2], 600, 650)]))).toBe(
      true,
    );
  });
});

describe("registration", () => {
  it("lists every picked CRN in order", () => {
    expect(registration(week, sections)).toEqual([
      { code: "SENG265", type: "Lecture", number: "A01", crn: "SENG265-A01" },
      { code: "SENG265", type: "Lab", number: "B03", crn: "SENG265-B03" },
      { code: "STAT260", type: "Lecture", number: "A02", crn: "STAT260-A02" },
    ]);
  });
});

describe("addCourse", () => {
  const stat = [week[1]]; // STAT 260 A02: Tue Wed Fri 12:30 – 1:20pm
  const crns = (entries: Entry[], code: string) =>
    entries
      .find((e) => e.code === code)
      ?.crns.map((crn) => crn.split("-")[1])
      .toSorted();

  it("skips a lab that would clash for the first one that fits", () => {
    // B03 (Tue) and B04 (Wed) meet with STAT 260 A02; B05 (Thu) is free.
    expect(crns(addCourse(stat, "SENG265", sections), "SENG265")).toEqual([
      "A01",
      "B05",
    ]);
  });

  it("tries the next lecture when the first can't fit", () => {
    const seng = [{ code: "SENG265", crns: ids("SENG265", ["A01"]), color: 0 }];
    // STAT 260 A01 meets with SENG 265's lecture; A02 doesn't.
    expect(crns(addCourse(seng, "STAT260", sections), "STAT260")).toEqual([
      "A02",
    ]);
  });

  it("falls back to the lowest sections when nothing fits", () => {
    const full = [
      { code: "SENG265", crns: ids("SENG265", ["A01"]), color: 0 },
      { code: "X", crns: ["X-A01"], color: 1 },
    ];
    const all = {
      ...sections,
      X: course("X", [section("A01", "Lecture", [at([2, 3, 5], 750, 800)])]),
    };
    const next = addCourse(full, "STAT260", all);
    expect(crns(next, "STAT260")).toEqual(["A01"]);
    expect(next.at(-1)?.color).toBe(2);
  });

  it("keeps a chosen section and fills in around it", () => {
    expect(
      crns(addCourse([], "SENG265", sections, sections.SENG265[3]), "SENG265"),
    ).toEqual(["A01", "B05"]);
  });

  it("follows a chosen lab's link group to its lecture", () => {
    const linked: TermSections = {
      C: course("C", [
        section("A01", "Lecture", [at([1], 510, 560)], "1"),
        section("A02", "Lecture", [at([2], 510, 560)], "2"),
        section("B01", "Lab", [at([3], 510, 560)], "1"),
        section("B02", "Lab", [at([4], 510, 560)], "2"),
      ]),
    };
    expect(crns(addCourse([], "C", linked, linked.C[3]), "C")).toEqual([
      "A02",
      "B02",
    ]);
    expect(crns(addCourse([], "C", linked), "C")).toEqual(["A01", "B01"]);
  });

  it("adds nothing twice, and nothing that isn't offered", () => {
    expect(addCourse(week, "SENG265", sections)).toBe(week);
    expect(addCourse(week, "NOPE100", sections)).toBe(week);
  });
});

describe("wouldClash", () => {
  const [a01, b03, b04, b05] = sections.SENG265;
  it("checks a section against the week, in place of its type's pick", () => {
    expect(wouldClash(week, sections, "SENG265", b03)).toBe(true);
    expect(wouldClash(week, sections, "SENG265", b04)).toBe(true);
    expect(wouldClash(week, sections, "SENG265", b05)).toBe(false);
    expect(wouldClash(week, sections, "SENG265", a01)).toBe(false);
  });
  it("checks a course not in the week on its own", () => {
    const stat = [week[1]];
    expect(wouldClash(stat, sections, "SENG265", b03)).toBe(true);
    expect(wouldClash(stat, sections, "SENG265", a01)).toBe(false);
    expect(wouldClash([], sections, "SENG265", b03)).toBe(false);
  });
});
