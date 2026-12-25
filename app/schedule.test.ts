import { describe, expect, it } from "vitest";
import type { Meeting, Section, TermSections } from "../catalog/terms.ts";
import {
  blocks,
  choices,
  choose,
  clashes,
  clashesOf,
  clashesWith,
  conflicts,
  type Entry,
  easiest,
  fits,
  freeColor,
  hours,
  missingTypes,
  nextStep,
  onWeek,
  options,
  put,
  registration,
  remove,
  rows,
  settle,
  steps,
  week as weekOf,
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

describe("put and remove", () => {
  const seng = week[0];
  it("adds a course at the end, and changes one in its own place", () => {
    const changed = { ...seng, crns: ids("SENG265", ["A01", "B05"]) };
    expect(put(week, changed)).toEqual([changed, week[1]]);
    expect(put([week[1]], seng)).toEqual([week[1], seng]);
    expect(remove(week, "SENG265")).toEqual([week[1]]);
  });

  it("gives a course the first free colour, or its own while that's free", () => {
    expect(freeColor([])).toBe(0);
    expect(freeColor(week)).toBe(2);
    expect(freeColor(remove(week, "SENG265"))).toBe(0);
    expect(freeColor(week, 5)).toBe(5); // moved from another term in colour 5
    expect(freeColor(week, 1)).toBe(2); // …but STAT 260 has colour 1 here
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

  it("knows what's still missing", () => {
    expect(missingTypes([a16], csc110)).toEqual(["Lab"]);
    expect(missingTypes([a16, b24], csc110)).toEqual([]);
    expect(missingTypes([], csc110)).toEqual(["Lecture"]);
    expect(missingTypes([], [])).toEqual([]); // no longer offered
  });

  it("offers any lecture, and only the labs that go with the one picked", () => {
    const [a01, , b01] = csc110;
    const numbers = (list: Section[]) => list.map((s) => s.number);
    expect(numbers(options(csc110, "Lecture", []))).toEqual(["A01", "A16"]);
    expect(numbers(options(csc110, "Lab", []))).toEqual([]);
    expect(numbers(options(csc110, "Lab", [a01]))).toEqual(["B01", "B02"]);
    expect(numbers(options(csc110, "Lab", [a16, b01]))).toEqual(["B24"]);
    expect(numbers(options(csc110, "Lecture", [a01, b01]))).toEqual([
      "A01",
      "A16",
    ]);
  });

  it("builds a course up from nothing, one choice at a time", () => {
    const draft = { code: "CSC110", crns: [], color: 3 };
    expect(choose(draft, b24, csc110)).toBe(draft); // no lecture yet
    const lecture = choose(draft, a16, csc110);
    expect(choose(lecture, b24, csc110)).toEqual({
      code: "CSC110",
      crns: ["A16", "B24"],
      color: 3,
    });
  });

  it("fills in what's no choice, and stops at what is", () => {
    const draft = { code: "CSC110", crns: [], color: 0 };
    expect(settle(draft, csc110)).toBe(draft); // two lectures
    // A16 has one lab; A01 has two.
    expect(settle(choose(draft, a16, csc110), csc110).crns).toEqual([
      "A16",
      "B24",
    ]);
    expect(settle(choose(draft, csc110[0], csc110), csc110).crns).toEqual([
      "A01",
    ]);
    const single = [section("A01", "Lecture"), section("T01", "Tutorial")];
    expect(settle({ code: "X", crns: [], color: 0 }, single).crns).toEqual([
      "A01",
      "T01",
    ]);
    expect(settle(draft, [])).toBe(draft);
  });

  it("walks the real choices, then says the course is ready", () => {
    const draft = { code: "CSC110", crns: [], color: 0 };
    const [a01, , b01] = csc110;
    expect(choices(csc110, [])).toEqual(["Lecture", "Lab"]);
    expect(choices(csc110, [a01])).toEqual(["Lecture", "Lab"]);
    expect(choices(csc110, [a16])).toEqual(["Lecture"]); // A16 has one lab
    expect(nextStep(draft, csc110)).toBe("Lecture");
    const one = settle(choose(draft, a01, csc110), csc110);
    expect(nextStep(one, csc110, "Lecture")).toBe("Lab");
    const two = choose(one, b01, csc110);
    expect(nextStep(two, csc110, "Lab")).toBeUndefined();
    // Back at the lecture with the lab still picked, the lab is asked again.
    expect(nextStep(two, csc110, "Lecture")).toBe("Lab");
    // The other lecture's only lab is filled in: nothing left to choose.
    const other = settle(choose(two, a16, csc110), csc110);
    expect(nextStep(other, csc110, "Lecture")).toBeUndefined();
  });

  it("asks only for what a changed section left missing", () => {
    const on = { code: "CSC110", crns: ["A16", "B24"], color: 0 };
    const [a01, , , b02] = csc110;
    expect(
      nextStep(choose(on, b24, csc110), csc110, "Lab", true),
    ).toBeUndefined();
    const lecture = settle(choose(on, a01, csc110), csc110);
    expect(nextStep(lecture, csc110, "Lecture", true)).toBe("Lab");
    expect(
      nextStep(choose(lecture, b02, csc110), csc110, "Lab", true),
    ).toBeUndefined();
    expect(nextStep({ code: "X", crns: [], color: 0 }, [])).toBeUndefined();
  });

  it("lists the types to choose, by the lecture picked", () => {
    // MECH 580's shape: one lecture comes with a lab, the other with a tutorial.
    const mixed = [
      section("A01", "Lecture Topic", [], "1"),
      section("A02", "Lecture Topic", [], "2"),
      section("B01", "Lab", [], "1"),
      section("T01", "Tutorial", [], "2"),
    ];
    expect(steps(mixed)).toEqual(["Lecture Topic", "Lab", "Tutorial"]);
    expect(steps(mixed, [mixed[0]])).toEqual(["Lecture Topic", "Lab"]);
    expect(steps(mixed, [mixed[1]])).toEqual(["Lecture Topic", "Tutorial"]);
    expect(steps([])).toEqual([]);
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
    const day = { startDate: "2026-10-02", endDate: "2026-10-02" };
    expect(onWeek(section("B01", "Lab", [at([5], 600, 650, day)]))).toBe(true);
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

describe("week", () => {
  const on = (date: string) => ({ startDate: date, endDate: date });
  const term: TermSections = {
    // Classes start on Wednesday, Sep 9.
    A100: course("A100", [
      section("A01", "Lecture", [at([1, 3, 4], 600, 650)]),
    ]),
    // A lab every other Monday, each meeting its own date.
    B100: course("B100", [
      section("B01", "Lab", [
        at([1], 870, 1040, on("2026-09-28")),
        at([1], 870, 1040, on("2026-10-19")),
      ]),
    ]),
    // The first half of term, and a Saturday field trip.
    C100: course("C100", [
      section("A01", "Lecture", [
        at([2, 6], 510, 590, {
          startDate: "2026-09-09",
          endDate: "2026-10-20",
        }),
      ]),
    ]),
  };
  const all = blocks(
    ["A100", "B100", "C100"].map((code, color) => ({
      code,
      crns: [term[code][0].crn],
      color,
    })),
    term,
  );
  const shown = (monday: string) =>
    weekOf(all, monday).map((c) => `${c.block.code} ${c.day} ${c.start}`);

  it("starts each class on its first real date", () => {
    // Sep 7 and 8 are before classes start; C100's Tuesday is too.
    expect(shown("2026-09-07")).toEqual(["A100 2 600", "A100 3 600"]);
    expect(shown("2026-09-14")).toEqual([
      "A100 0 600",
      "A100 2 600",
      "A100 3 600",
      "C100 1 510",
    ]);
  });

  it("shows a class on single dates in those weeks only", () => {
    expect(shown("2026-09-21")).not.toContain("B100 0 870");
    expect(shown("2026-09-28")).toContain("B100 0 870");
    expect(shown("2026-10-05")).not.toContain("B100 0 870");
    expect(shown("2026-10-19")).toContain("B100 0 870");
  });

  it("stops a class on its last date, and has no weekend", () => {
    expect(shown("2026-10-19")).toContain("C100 1 510"); // Tuesday, Oct 20
    expect(shown("2026-10-26")).toEqual([
      "A100 0 600",
      "A100 2 600",
      "A100 3 600",
    ]);
    expect(shown("2026-12-07")).toEqual(["A100 0 600"]); // the last Monday
    expect(shown("2026-12-14")).toEqual([]);
  });
});

describe("hours", () => {
  it("runs 8am to 8pm, or as late and early as the classes do", () => {
    expect(hours([])).toEqual([480, 1200]);
    expect(hours(blocks(week, sections))).toEqual([480, 1200]);
    const evening: TermSections = {
      A100: course("A100", [section("A01", "Lecture", [at([1], 450, 530)])]),
      B100: course("B100", [section("A01", "Lecture", [at([3], 1110, 1280)])]),
    };
    const late = blocks(
      [
        { code: "A100", crns: ["A100-A01"], color: 0 },
        { code: "B100", crns: ["B100-A01"], color: 1 },
      ],
      evening,
    );
    expect(hours(late)).toEqual([420, 1320]); // 7:30am – 9:20pm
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

describe("clashesWith", () => {
  const [a01, b03, , b05] = sections.SENG265;
  const [, a02] = sections.STAT260;
  const met = (list: ReturnType<typeof clashesWith>) =>
    list.map((c) => `${c.mine.section.crn} meets ${c.other.section.crn}`);
  it("says what a section would meet, and nothing for one that fits", () => {
    expect(met(clashesWith(week, sections, "SENG265", b03))).toEqual([
      "SENG265-B03 meets STAT260-A02",
    ]);
    expect(clashesWith(week, sections, "SENG265", b05)).toEqual([]);
    expect(clashesWith(week, sections, "SENG265", a01)).toEqual([]);
  });
  it("agrees with wouldClash for every section of the term", () => {
    for (const [code, list] of Object.entries(sections))
      for (const s of list)
        expect(clashesWith(week, sections, code, s).length > 0).toBe(
          wouldClash(week, sections, code, s),
        );
  });
  it("tries a lab against the lecture of the course still being chosen", () => {
    // A lab during its own course's lecture: nothing else is on the week.
    const own: TermSections = {
      CSC110: course("CSC110", [
        section("A01", "Lecture", [at([2, 3, 5], 570, 620)]),
        section("B01", "Lab", [at([2], 510, 620)]),
        section("B13", "Lab", [at([4], 510, 620)]),
      ]),
    };
    const [lecture, b01, b13] = own.CSC110;
    const choosing = { code: "CSC110", crns: [lecture.crn], color: 0 };
    expect(met(clashesWith([choosing], own, "CSC110", b01))).toEqual([
      "CSC110-B01 meets CSC110-A01",
    ]);
    expect(clashesWith([choosing], own, "CSC110", b13)).toEqual([]);
    // Left out of the week, the lecture isn't there to meet.
    expect(clashesWith([], own, "CSC110", b01)).toEqual([]);
  });
  it("lists a section it would meet once, however many days they share", () => {
    const stat = [{ ...week[1], crns: ids("STAT260", ["A01"]) }];
    // SENG 265's lecture and STAT 260's A01 share Monday, Wednesday and Thursday.
    expect(met(clashesWith(stat, sections, "SENG265", a01))).toEqual([
      "SENG265-A01 meets STAT260-A01",
    ]);
    expect(clashesWith(stat, sections, "STAT260", a02)).toEqual([]);
  });
});

describe("conflicts", () => {
  const of = (entries: Entry[]) =>
    conflicts(clashes(blocks(entries, sections)));
  const marked = (c: ReturnType<typeof conflicts>) => [...c.of.keys()].sort();
  it("finds none in a week that fits", () => {
    const c = of([
      { ...week[0], crns: ids("SENG265", ["A01", "B05"]) },
      week[1],
    ]);
    expect(c.count).toBe(0);
    expect(c.courses.size).toBe(0);
    expect(c.of.size).toBe(0);
  });
  it("counts one for two sections that meet, and marks both and their courses", () => {
    const c = of(week);
    expect(c.count).toBe(1);
    expect(marked(c)).toEqual(["SENG265-B03", "STAT260-A02"]);
    expect([...c.courses].sort()).toEqual(["SENG265", "STAT260"]);
    expect(c.of.get("SENG265-B03")?.map((s) => s.other.section.crn)).toEqual([
      "STAT260-A02",
    ]);
  });
  it("counts a pair once, however many days it shares", () => {
    const c = of([week[0], { ...week[1], crns: ids("STAT260", ["A01"]) }]);
    expect(
      clashes(
        blocks(
          [week[0], { ...week[1], crns: ids("STAT260", ["A01"]) }],
          sections,
        ),
      ),
    ).toHaveLength(3);
    expect(c.count).toBe(1);
    expect(marked(c)).toEqual(["SENG265-A01", "STAT260-A01"]);
  });
  it("counts each pair when a section meets two others", () => {
    // A third course whose lecture meets SENG 265's lab B03 as well.
    const more: TermSections = {
      ...sections,
      MATH101: course("MATH101", [
        section("A01", "Lecture", [at([2], 700, 745)]),
      ]),
    };
    const c = conflicts(
      clashes(
        blocks(
          [...week, { code: "MATH101", crns: ["MATH101-A01"], color: 2 }],
          more,
        ),
      ),
    );
    // B03 (Tue 12:00–1:20) meets MATH 101 (Tue 11:40–12:25) and STAT 260 (Tue 12:30–1:20), which miss each other.
    expect(c.count).toBe(2);
    expect(marked(c)).toEqual(["MATH101-A01", "SENG265-B03", "STAT260-A02"]);
    expect(c.of.get("SENG265-B03")).toHaveLength(2);
    expect([...c.courses].sort()).toEqual(["MATH101", "SENG265", "STAT260"]);
  });
  it("counts a lecture and its own lab as one conflict in one course", () => {
    const own: TermSections = {
      CSC110: course("CSC110", [
        section("A01", "Lecture", [at([2, 3, 5], 570, 620)]),
        section("B01", "Lab", [at([2], 510, 620)]),
      ]),
    };
    const c = conflicts(
      clashes(
        blocks(
          [{ code: "CSC110", crns: ["CSC110-A01", "CSC110-B01"], color: 0 }],
          own,
        ),
      ),
    );
    expect(c.count).toBe(1);
    expect(marked(c)).toEqual(["CSC110-A01", "CSC110-B01"]);
    expect([...c.courses]).toEqual(["CSC110"]);
  });
});
