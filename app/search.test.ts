import { describe, expect, test } from "vitest";
import type { CourseIndex, SearchWords } from "../catalog/courses.ts";
import { engine, search, typos } from "./search.ts";

const index: CourseIndex = [
  ["BIOL184", "Evolution and Biodiversity"],
  ["CSC110", "Fundamentals of Programming I"],
  ["CSC225", "Algorithms and Data Structures I"],
  ["CSC226", "Algorithms and Data Structures II"],
  ["CSC370", "Database Systems"],
  ["ED-D101", "Learning and Teaching"],
  ["EDUC300", "Psychology of Learning"],
  ["MATH100", "Calculus I"],
  ["MATH122", "Logic and Foundations"],
  ["PSYC100A", "Introductory Psychology I"],
  ["PSYC201", "Research Methods"],
  ["STAT260", "Introduction to Probability and Statistics I"],
];
const extra: SearchWords = {
  subjects: {
    BIOL: "Biology",
    CSC: "Computer Science",
    "ED-D": "Educational Psychology and Leadership Studies",
    EDUC: "Education",
    MATH: "Mathematics",
    PSYC: "Psychology",
    STAT: "Statistics",
  },
  words: {
    CSC225: "sorting searching graphs heaps",
    CSC370: "relational queries",
    MATH122: "proofs sets graphs structures",
    BIOL184: "genetics species",
  },
};
const all = engine(index, extra);
const find = (q: string, offered?: (code: string) => boolean) =>
  search(all, q, offered);

describe("codes", () => {
  test("in any form", () => {
    for (const q of ["csc225", "CSC 225", "Csc225", " csc  225 "])
      expect(find(q)[0]).toBe("CSC225");
  });
  test("a code's start finds the courses it starts, in code order", () => {
    expect(find("csc 2")).toEqual(["CSC225", "CSC226"]);
    expect(find("CSC").slice(0, 4)).toEqual([
      "CSC110",
      "CSC225",
      "CSC226",
      "CSC370",
    ]);
  });
  test("hyphenated subjects, with or without the hyphen", () => {
    expect(find("ED-D 101")[0]).toBe("ED-D101");
    expect(find("edd101")[0]).toBe("ED-D101");
  });
  test("letters after the number", () => {
    expect(find("psyc 100a")).toEqual(["PSYC100A"]);
  });
  test("a number alone", () => {
    expect(find("225")).toEqual(["CSC225"]);
  });
  test("a subject code with a title word", () => {
    expect(find("csc database")).toEqual(["CSC370"]);
  });
});

describe("words", () => {
  test("subject names find their courses", () => {
    expect(find("biology")).toEqual(["BIOL184"]);
    expect(find("statistics")[0]).toBe("STAT260");
  });
  test("a subject's code beats words elsewhere", () => {
    expect(find("math").slice(0, 2)).toEqual(["MATH100", "MATH122"]);
  });
  test("the start of a word, as it's typed", () => {
    expect(find("intro")).toEqual(["PSYC100A", "STAT260"]);
    expect(find("algo")).toEqual(["CSC225", "CSC226"]);
  });
  test("a subject's name brings its courses first, then other subjects with the word, then titles", () => {
    // PSYC is Psychology, title and all; ED-D's name has it; EDUC300's title does.
    expect(find("psychology")).toEqual([
      "PSYC100A",
      "PSYC201",
      "ED-D101",
      "EDUC300",
    ]);
  });
  test("description words count, after titles", () => {
    expect(find("relational")).toEqual(["CSC370"]);
    expect(find("structures")).toEqual(["CSC225", "CSC226", "MATH122"]);
  });
  test("equal matches go lower years first", () => {
    expect(find("graphs")).toEqual(["MATH122", "CSC225"]);
  });
  test("every word must be found", () => {
    expect(find("data structures ii")).toEqual(["CSC226"]);
    expect(find("database calculus")).toEqual([]);
  });
  test("small words are ignored unless they're all there is", () => {
    expect(find("intro to psychology")[0]).toBe("PSYC100A");
  });
  test("accents and capitals don't matter", () => {
    expect(find("ÁLGORITHMS")).toEqual(["CSC225", "CSC226"]);
  });
  test("nothing matches nonsense", () => {
    expect(find("zzzzqx")).toEqual([]);
    expect(find("")).toEqual([]);
    expect(find("   ")).toEqual([]);
  });
});

describe("typos", () => {
  test("one is forgiven, including a swap", () => {
    expect(find("pyschology")[0]).toBe("PSYC100A");
    expect(find("biolgy")).toEqual(["BIOL184"]);
    expect(find("algoritms")).toEqual(["CSC225", "CSC226"]);
  });
  test("only when nothing matches as typed", () => {
    // "sets" is a real word, so it isn't also read as a typo of "tests" or "seats".
    expect(find("sets")).toEqual(["MATH122"]);
  });
  test("short words must be exact", () => {
    expect(find("clc")).toEqual([]);
  });
  test("counts", () => {
    expect(typos("pyschology", "psychology", 1)).toBe(1);
    expect(typos("biolgy", "biology", 1)).toBe(1);
    expect(typos("abc", "xyz", 1)).toBe(2);
    expect(typos("same", "same", 0)).toBe(0);
  });
});

describe("ranking", () => {
  test("courses offered this term first among equal matches", () => {
    expect(find("algorithms", (c) => c === "CSC226")).toEqual([
      "CSC226",
      "CSC225",
    ]);
  });
  test("code matches stay in code order", () => {
    expect(find("csc 2", (c) => c === "CSC226")).toEqual(["CSC225", "CSC226"]);
  });
  test("works before subject names and descriptions load", () => {
    const bare = engine(index);
    expect(search(bare, "csc 225")[0]).toBe("CSC225");
    expect(search(bare, "probability")).toEqual(["STAT260"]);
    expect(search(bare, "relational")).toEqual([]);
  });
});
