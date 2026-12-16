import { describe, expect, it } from "vitest";
import { entries, picks, restore, setEntries, term } from "./store.ts";

describe("restore", () => {
  const entry = { code: "CSC225", crns: ["10780"], color: 0 };

  it("reads a saved plan", () => {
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
