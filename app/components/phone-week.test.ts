// Where the phone week scrolls, in plain Node: stub the one bit of DOM motion.ts reads on import.
import { beforeAll, describe, expect, it } from "vitest";

Object.assign(globalThis, { matchMedia: () => ({ matches: false }) });
let pw: typeof import("./phone-week.tsx");
beforeAll(async () => {
  pw = await import("./phone-week.tsx");
});

describe("reveal", () => {
  it("opens on the first class, 12px clear", () => {
    expect(pw.reveal(36, 0, null, 510, false)).toBe(24);
    expect(pw.reveal(0, 0, null, 480, false)).toBe(0);
  });
  it("scrolls up to a class added above what's in sight", () => {
    // opened on a 10:30 class (scrolled to 132), then an 8:30 one arrives
    expect(pw.reveal(36, 132, 630, 510, false)).toBe(24);
  });
  it("stays put otherwise", () => {
    expect(pw.reveal(36, 132, 510, 510, false)).toBeNull(); // nothing new: the scroll is yours
    expect(pw.reveal(180, 132, 630, 600, false)).toBeNull(); // earlier, but already in sight
    expect(pw.reveal(36, 132, 630, 510, true)).toBeNull(); // a tray keeps its own class in sight
    expect(pw.reveal(300, 0, 510, 700, false)).toBeNull(); // the earliest went later
  });
});
