// The tray's clamp, in plain Node: stub the one bit of DOM motion.ts reads on import.
import { beforeAll, describe, expect, it, vi } from "vitest";

Object.assign(globalThis, { matchMedia: () => ({ matches: false }) });
let trayHeight: typeof import("./tray.tsx").trayHeight;
beforeAll(async () => {
  ({ trayHeight } = await import("./tray.tsx"));
});

describe("trayHeight", () => {
  it("fits short content", () => {
    expect(trayHeight(200, 800, 60)).toBe(200);
  });
  it("stops at 62% of the screen", () => {
    expect(trayHeight(900, 800, 60)).toBe(496);
  });
  it("never runs above the room the keyboard and dock leave", () => {
    // a 664px screen, a 290px keyboard: bottom 8 + 290 + 44 + 8 + the tray's 8, and its 8px top gap
    expect(trayHeight(600, 664, 366)).toBe(298);
  });
  it("is never negative", () => {
    expect(trayHeight(600, 300, 400)).toBe(0);
  });
});

describe("useSwap", () => {
  it("starts every transform from an explicit value, never the copy's 'none' (which Motion reads as scale(0))", async () => {
    const { parseHTML } = await import("linkedom");
    const { document } = parseHTML("<!doctype html><html><body></body></html>");
    Object.assign(globalThis, { document });
    const motion = await import("./motion.ts");
    const calls: Record<string, unknown>[] = [];
    vi.spyOn(motion, "go").mockImplementation((_el, values) => {
      calls.push(values as Record<string, unknown>);
      return Promise.resolve() as unknown as ReturnType<typeof motion.go>;
    });
    const { h, render } = await import("preact");
    const { useRef } = await import("preact/hooks");
    const { useSwap } = await import("./tray.tsx");
    function Panel({ view, depth }: { view: string; depth: number }) {
      const ref = useRef<HTMLDivElement>(null);
      useSwap(ref, view, depth);
      return h("div", null, h("div", { ref }, view));
    }
    const root = document.createElement("div");
    document.body.append(root);
    render(h(Panel, { view: "a", depth: 0 }), root);
    render(h(Panel, { view: "b", depth: 1 }), root);
    render(h(Panel, { view: "a", depth: 0 }), root);
    expect(calls.length).toBe(4);
    for (const values of calls)
      if ("transform" in values) expect(values.transform).toBeInstanceOf(Array);
  });
});
