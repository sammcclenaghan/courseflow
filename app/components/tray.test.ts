// The tray's clamp, in plain Node: stub the one bit of DOM motion.ts reads on import.
import { beforeAll, describe, expect, it } from "vitest";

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
