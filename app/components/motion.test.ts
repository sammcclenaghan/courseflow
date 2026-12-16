// The springs as CSS and as el.animate() timing, in plain Node: stub the one bit of DOM motion.ts reads on import.
import { beforeAll, describe, expect, it } from "vitest";

Object.assign(globalThis, { matchMedia: () => ({ matches: false }) });
let motion: typeof import("./motion.ts");
beforeAll(async () => {
  motion = await import("./motion.ts");
});

describe("splitGlide", () => {
  it("splits a spring's CSS into duration and easing", () => {
    expect(motion.splitGlide("600ms linear(0, 0.5, 1)")).toEqual([
      "600ms",
      "linear(0, 0.5, 1)",
    ]);
    expect(motion.splitGlide("0s")).toEqual(["0s", "linear"]);
  });
});

describe("timing", () => {
  it("runs a spring for as long as its CSS does, on the same curve", () => {
    const [time, easing] = motion.splitGlide(motion.glide(motion.ARRIVE));
    expect(motion.timing(motion.ARRIVE)).toEqual({
      duration: Number.parseFloat(time),
      easing,
    });
    expect(easing).toMatch(/^linear\(/);
  });
});
