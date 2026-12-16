import { describe, expect, it } from "vitest";
import { announce, type Moment } from "./announce.ts";

const at = (
  codes: string[],
  clashes: string[] | null = [],
  missing: string[] | null = [],
): Moment => ({
  term: "202701",
  codes,
  clashes,
  missing,
});
const clash = "SENG 265 lab clashes with STAT 260";

describe("announce", () => {
  it("says what was added and removed", () => {
    expect(announce(at([]), at(["CSC225"]))).toBe("Added CSC 225.");
    expect(announce(at(["CSC225", "MATH122"]), at([]))).toBe(
      "Removed CSC 225 and MATH 122.",
    );
  });

  it("says a new clash, and when clashes are fixed", () => {
    expect(announce(at(["SENG265"]), at(["SENG265", "STAT260"], [clash]))).toBe(
      `Added STAT 260. ${clash}.`,
    );
    expect(announce(at(["A"], [clash]), at(["A"], []))).toBe("No clashes.");
    expect(announce(at(["A"], [clash, "x"]), at(["A"], ["x"]))).toBe(
      "1 clash left.",
    );
  });

  it("says when a course newly needs a lab or tutorial", () => {
    const need = "SOCI 100B needs a tutorial";
    expect(announce(at(["SOCI100B"]), at(["SOCI100B"], [], [need]))).toBe(
      `${need}.`,
    );
    expect(announce(at(["A"], [], [need]), at(["A"], [], [need]))).toBe("");
    expect(announce(at(["A"], [], null), at(["A"], [], [need]))).toBe("");
  });

  it("stays quiet while sections load, and when nothing changed", () => {
    expect(announce(at(["A"], null), at(["A"], [clash]))).toBe("");
    expect(announce(at(["A"]), at(["A"]))).toBe("");
  });

  it("names the term switched to and its courses", () => {
    const fall = {
      term: "202609",
      codes: ["CSC225"],
      clashes: [],
      missing: [],
    };
    expect(announce(fall, at([]))).toBe("Spring 2027. No courses yet.");
    expect(announce(at([]), fall)).toBe("Fall 2026. 1 course.");
    expect(announce({ ...fall, term: "" }, fall)).toBe("");
  });
});
