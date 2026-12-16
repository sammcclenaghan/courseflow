// Which course row travels as a page turns, in plain Node: stub the one bit of DOM motion.ts reads on import.
import { options } from "preact";
import { beforeAll, describe, expect, it, vi } from "vitest";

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

describe("pageTurns", () => {
  it("finishes a turn when a finger lands mid-turn, and only then", async () => {
    const heard: Record<string, () => void> = {};
    const skipTransition = vi.fn();
    let done = () => {};
    Object.assign(globalThis, {
      location: { pathname: "/" },
      addEventListener: (type: string, f: () => void) => {
        heard[type] = f;
      },
      document: {
        documentElement: { style: { setProperty() {} } },
        querySelector: () => null,
        startViewTransition: (update: () => void) => {
          update();
          const finished = new Promise<void>((r) => {
            done = r;
          });
          return { skipTransition, finished };
        },
      },
    });
    page.pageTurns(() => true);
    location.pathname = "/search";
    options.debounceRendering?.(() => {});
    await Promise.resolve(); // the turn starts on a microtask
    heard.pointerdown();
    expect(skipTransition).toHaveBeenCalledOnce();
    done();
    await new Promise((r) => setTimeout(r));
    heard.pointerdown();
    expect(skipTransition).toHaveBeenCalledOnce();
  });
});
