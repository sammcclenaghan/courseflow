// Which course row travels as a page turns, in plain Node: stub the one bit of DOM motion.ts reads on import.
import { beforeAll, describe, expect, it } from "vitest";

Object.assign(globalThis, { matchMedia: () => ({ matches: false }) });
let page: typeof import("./page.tsx");
beforeAll(async () => {
  page = await import("./page.tsx");
});

describe("travels", () => {
  it("takes the tapped row into a course page", () => {
    expect(page.travels("/search", "/course/CSC225")).toEqual({
      before: "CSC225",
      after: null,
    });
  });
  it("brings it back to its row", () => {
    expect(page.travels("/course/ED-D101", "/list/start")).toEqual({
      before: null,
      after: "ED-D101",
    });
  });
  it("lets a course page's own heading travel to the next course", () => {
    expect(page.travels("/course/CSC225", "/course/CSC226")).toEqual({
      before: "CSC226",
      after: null,
    });
  });
  it("has nothing to carry between other pages", () => {
    expect(page.travels("/", "/search")).toEqual({ before: null, after: null });
  });
});

describe("splitGlide", () => {
  it("splits a spring's CSS into duration and easing", () => {
    expect(page.splitGlide("600ms linear(0, 0.5, 1)")).toEqual([
      "600ms",
      "linear(0, 0.5, 1)",
    ]);
    expect(page.splitGlide("0s")).toEqual(["0s", "linear"]);
  });
});
