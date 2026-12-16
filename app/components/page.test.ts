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

describe("pageTurns", () => {
  // A stubbed page that turns from / to /search: what it heard, and the turn's skip and finish.
  async function turn(tap?: object) {
    const heard: Record<string, (e: object) => void> = {};
    const skipTransition = vi.fn();
    let done = () => {};
    Object.assign(globalThis, {
      location: { pathname: "/" },
      addEventListener: (type: string, f: (e: object) => void) => {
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
    if (tap) heard.pointerdown(tap); // the tap that turns the page
    location.pathname = "/search";
    options.debounceRendering?.(() => {});
    await Promise.resolve(); // the turn starts on a microtask
    return { tap: heard.pointerdown, skipTransition, done: () => done() };
  }

  it("finishes a turn when a finger lands mid-turn, and only then", async () => {
    const { tap, skipTransition, done } = await turn();
    tap({ clientX: 100, clientY: 600 });
    expect(skipTransition).toHaveBeenCalledOnce();
    done();
    await new Promise((r) => setTimeout(r));
    tap({ clientX: 300, clientY: 100 });
    expect(skipTransition).toHaveBeenCalledOnce();
  });

  it("lets a double-tap's second tap fall on nothing, not on the new page", async () => {
    const { tap, skipTransition } = await turn({ clientX: 120, clientY: 158 });
    const preventDefault = vi.fn();
    tap({ clientX: 126, clientY: 162, preventDefault });
    expect(skipTransition).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
    tap({ clientX: 120, clientY: 600 });
    expect(skipTransition).toHaveBeenCalledOnce();
  });
});
