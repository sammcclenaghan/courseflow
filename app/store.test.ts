import { describe, expect, it } from "vitest";
import {
  drop,
  entries,
  offered,
  picks,
  place,
  restore,
  sections,
  setEntries,
  term,
  terms,
} from "./store.ts";

describe("restore", () => {
  const entry = { code: "CSC225", crns: ["10780"], color: 0 };

  it("reads a saved plan, as the first site saved it too", () => {
    const text = JSON.stringify({
      term: "202701",
      picks: { "202701": [entry] },
    });
    expect(restore(text)).toEqual({
      term: "202701",
      picks: { "202701": [entry] },
    });
  });

  it("survives nothing, junk and the wrong shape", () => {
    const empty = { term: null, picks: {} };
    expect(restore(null)).toEqual(empty);
    expect(restore("{oops")).toEqual(empty);
    expect(restore("[1,2]")).toEqual(empty);
    expect(restore('{"term":"fall","picks":"no"}')).toEqual(empty);
  });

  it("drops only the broken parts", () => {
    const text = JSON.stringify({
      term: "202609",
      picks: {
        "202609": [entry, { code: "MATH122" }, { ...entry, color: 3 }, null],
        "2026": [entry],
      },
    });
    expect(restore(text)).toEqual({
      term: "202609",
      picks: { "202609": [entry] },
    });
  });
});

describe("setEntries", () => {
  it("changes the current term, or the term it's given", () => {
    const entry = { code: "CSC225", crns: ["10780"], color: 0 };
    term.value = "202701";
    setEntries([entry]);
    expect(entries.value).toEqual([entry]);
    setEntries([], "202609");
    expect(picks.value).toEqual({ "202701": [entry], "202609": [] });
  });
});

describe("place and drop", () => {
  const csc = { code: "CSC225", crns: ["10780"], color: 0 };
  const math = { code: "MATH122", crns: ["20001"], color: 1 };

  it("adds a course in the first free colour, and changes one in place", () => {
    term.value = "202609";
    picks.value = { "202609": [math] };
    place({ code: "CSC225", crns: ["10780"], color: 0 });
    expect(entries.value).toEqual([math, csc]);
    place({ code: "MATH122", crns: ["20002"], color: 5 });
    expect(entries.value).toEqual([{ ...math, crns: ["20002"] }, csc]);
  });

  it("moves a course to another term in its colour", () => {
    const phil = { code: "PHIL100", crns: ["30001"], color: 4 };
    term.value = "202701"; // the move's picker shows the term it's going to
    picks.value = { "202609": [csc, phil, math], "202701": [csc] };
    place({ ...phil, crns: ["40001"] }, "202701", "202609");
    expect(picks.value).toEqual({
      "202609": [csc, math],
      "202701": [csc, { ...phil, crns: ["40001"] }],
    });
  });

  it("gives a moved course a free colour when its own is taken", () => {
    picks.value = { "202609": [csc], "202701": [{ ...math, color: 0 }] };
    place({ ...csc, crns: ["50001"] }, "202701", "202609");
    expect(picks.value["202701"].at(-1)).toEqual({
      ...csc,
      crns: ["50001"],
      color: 1,
    });
  });

  it("removes a course", () => {
    term.value = "202609";
    picks.value = { "202609": [csc, math] };
    drop("CSC225");
    expect(entries.value).toEqual([math]);
  });
});

describe("offered", () => {
  it("names the loaded terms that have sections for a course", () => {
    terms.value = ["202609", "202701", "202705"];
    sections.value = {
      "202609": { CSC225: [] },
      "202701": {
        CSC225: [
          {
            crn: "1",
            number: "A01",
            type: "Lecture",
            group: null,
            delivery: null,
            campus: null,
            meetings: [],
          },
        ],
      },
    };
    expect(offered("CSC225")).toEqual(["202701"]);
    expect(offered("MATH122")).toEqual([]);
  });
});
