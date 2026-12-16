import { describe, expect, it } from "vitest";
import {
  entries,
  held,
  notice,
  opened,
  picks,
  remember,
  restore,
  setEntries,
  term,
  toSave,
  undoable,
} from "./store.ts";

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

describe("undoable", () => {
  const csc = { code: "CSC225", crns: ["10780"], color: 0 };
  const math = { code: "MATH122", crns: ["20001"], color: 1 };

  it("puts the picks and the term back", () => {
    term.value = "202609";
    picks.value = { "202609": [csc, math], "202701": [math] };
    undoable("Week cleared", () => setEntries([]));
    expect(entries.value).toEqual([]);
    expect(notice.value?.text).toBe("Week cleared");

    term.value = "202701"; // looking at another term doesn't retire it
    notice.value?.undo();
    expect(term.value).toBe("202609");
    expect(entries.value).toEqual([csc, math]);
    expect(picks.value["202701"]).toEqual([math]);
    expect(notice.value).toBeNull();
  });

  it("retires once anything else changes the picks", () => {
    term.value = "202609";
    picks.value = { "202609": [csc] };
    undoable("Week cleared", () => setEntries([]));
    setEntries([math]);
    expect(notice.value).toBeNull();
  });
});

describe("remember", () => {
  it("keeps the panel a course was opened from, through linked courses", () => {
    remember("/list/mind");
    remember("/course/PSYC251");
    remember("/course/PSYC100A");
    remember("/register");
    expect(opened.from).toBe("/list/mind");
    remember("/search");
    expect(opened.from).toBe("/search");
  });
});

describe("toSave", () => {
  const csc = { code: "CSC225", crns: ["10780"], color: 0 };
  const preview = { ...csc, crns: ["10781"] };
  const math = { code: "MATH100", crns: ["21000"], color: 1 };

  it("saves a held course as it was in place of its preview", () => {
    term.value = "202701";
    picks.value = { "202701": [preview], "202609": [csc] };
    held.value = { term: "202701", from: csc, to: preview };
    expect(toSave.value.picks).toEqual({ "202701": [csc], "202609": [csc] });
    held.value = null;
    expect(toSave.value.picks["202701"]).toEqual([preview]);
  });

  it("saves everything else as it is, like a course another tab added", () => {
    term.value = "202701";
    held.value = { term: "202701", from: csc, to: preview };
    picks.value = { "202701": [preview, math] };
    expect(toSave.value.picks["202701"]).toEqual([csc, math]);
    // The other tab's picks replace the preview: they save as they came.
    picks.value = { "202701": [{ ...csc }, math] };
    expect(toSave.value.picks["202701"]).toEqual([csc, math]);
    held.value = null;
  });
});
