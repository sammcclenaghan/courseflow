// The week tray's preview, in plain Node: stub the bits of DOM week-flow touches, and catch its pagehide handler,
// which is close(false), what ✕, Escape and the scrim do.
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Section } from "../catalog/terms.ts";

const handlers: Record<string, () => void> = {};
Object.assign(globalThis, {
  addEventListener: (type: string, fn: () => void) => {
    handlers[type] = fn;
  },
  document: { activeElement: null, querySelectorAll: () => [] },
  HTMLElement: class {},
  requestAnimationFrame: () => 0,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
});

let wf: typeof import("./week-flow.tsx");
let st: typeof import("./store.ts");
let sc: typeof import("./schedule.ts");
beforeAll(async () => {
  st = await import("./store.ts");
  sc = await import("./schedule.ts");
  wf = await import("./week-flow.tsx");
});

const sec = (crn: string, number: string, start: number): Section => ({
  crn,
  number,
  type: "Lecture",
  group: null,
  delivery: null,
  campus: null,
  meetings: [
    {
      days: [1, 4],
      time: { start, end: start + 80 },
      startDate: "2027-01-05",
      endDate: "2027-04-05",
    },
  ],
});
const a01 = sec("20691", "A01", 600);
const a02 = sec("20692", "A02", 780);
const spring = { CSC110: [a01, a02], MATH100: [sec("21000", "A01", 900)] };
const close = () => handlers.pagehide();
const codes = () => st.entries.value.map((e) => e.code);
const crns = () => st.entries.value.find((e) => e.code === "CSC110")?.crns;

beforeEach(() => {
  st.sections.value = { "202701": spring, "202609": {} };
  st.term.value = "202701";
  st.picks.value = {
    "202701": [{ code: "CSC110", crns: ["20691"], color: 0 }],
  };
});

describe("the week tray's preview", () => {
  it("comes off on close, and is never saved", () => {
    wf.openClass("CSC110", "Lecture");
    wf.choose("CSC110", a02);
    expect(crns()).toEqual(["20692"]);
    expect(st.toSave.value.picks["202701"][0].crns).toEqual(["20691"]);
    close();
    expect(crns()).toEqual(["20691"]);
  });

  it("never writes one term's week into another", () => {
    wf.openClass("CSC110", "Lecture");
    wf.choose("CSC110", a02);
    st.term.value = "202609";
    expect(wf.flow.value).toBeNull(); // a term switch closes the tray
    close();
    expect(st.picks.value["202609"] ?? []).toEqual([]);
    expect(st.picks.value["202701"][0].crns).toEqual(["20691"]);
  });

  it("keeps a course added while the tray was open", () => {
    wf.openClass("CSC110", "Lecture");
    wf.choose("CSC110", a02);
    st.setEntries(sc.addCourse(st.entries.value, "MATH100", spring));
    expect(st.toSave.value.picks["202701"].map((e) => e.code)).toEqual([
      "CSC110",
      "MATH100",
    ]);
    close();
    expect(codes()).toEqual(["CSC110", "MATH100"]);
    expect(crns()).toEqual(["20691"]);
  });

  it("gives way to another tab's picks", () => {
    wf.openClass("CSC110", "Lecture");
    wf.choose("CSC110", a02);
    // The storage event: the other tab saw the week as it was, and added MATH100.
    st.picks.value = {
      "202701": [
        { code: "CSC110", crns: ["20691"], color: 0 },
        { code: "MATH100", crns: ["21000"], color: 1 },
      ],
    };
    expect(wf.flow.value?.dip).toBeNull(); // the tray comes back up, nothing previewing
    close();
    expect(codes()).toEqual(["CSC110", "MATH100"]);
    expect(crns()).toEqual(["20691"]);
  });
});
