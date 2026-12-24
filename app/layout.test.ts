import { expect, test } from "vitest";
import { days, lanes, overlaps, stack, when } from "./layout.ts";

const m = (day: number, start: number, end: number) => ({ day, start, end });
const r = (start: number, end: number) => ({ start, end });
const laid = (...items: ReturnType<typeof r>[]) =>
  lanes(items).map((x) => [x.lane, x.of]);
const cards = (...items: ReturnType<typeof r>[]) =>
  stack(items, 0.5).map((x) => [x.left, x.text, x.right, x.small]);

test("days and when read as sidebar lines", () => {
  expect(days([0])).toBe("Mon");
  expect(days([0, 3])).toBe("Mon & Thu");
  expect(days([1, 2, 4])).toBe("Tue, Wed & Fri");
  expect(when("Tue Wed Fri 9:30 – 10:20am")).toEqual([
    "Tue, Wed & Fri · 9:30 – 10:20 AM",
  ]);
  expect(when("Time to be announced")).toEqual(["Time to be announced"]);
});

test("overlaps: same day, sharing a minute", () => {
  expect(overlaps([m(0, 600, 680)], [m(0, 680, 730)])).toBe(false); // back to back is fine
  expect(overlaps([m(0, 600, 680)], [m(0, 670, 730)])).toBe(true);
  expect(overlaps([m(0, 600, 680)], [m(1, 600, 680)])).toBe(false);
});

test("lanes: meetings that overlap each get their own", () => {
  expect(laid(r(600, 680), r(680, 730))).toEqual([
    [0, 1],
    [0, 1],
  ]); // back to back: each has the whole width
  // a chain shares, and reuses a freed lane
  expect(laid(r(700, 800), r(600, 650), r(640, 710), r(900, 950))).toEqual([
    [0, 2],
    [1, 2],
    [0, 2],
    [0, 1],
  ]);
  expect(laid(r(600, 700), r(600, 700), r(600, 700))).toEqual([
    [0, 3],
    [1, 3],
    [2, 3],
  ]);
});

test("stack: classes at the same time lie like cards", () => {
  expect(cards(r(600, 680))).toEqual([[0, 1, 1, false]]); // alone: the whole day
  // same time: the first tucks under and keeps its time, the second is small
  expect(cards(r(690, 740), r(690, 740))).toEqual([
    [0, 0.5, 0.7, false],
    [0.5, 1, 1, true],
  ]);
  // starts well after: the first keeps the whole day
  expect(cards(r(600, 740), r(690, 740))).toEqual([
    [0, 1, 1, false],
    [0.5, 1, 1, false],
  ]);
  expect(cards(r(690, 740), r(690, 740), r(690, 740)).map((c) => c[3])).toEqual(
    [false, true, true],
  );
  // the second's time isn't the first's
  expect(cards(r(630, 740), r(690, 740), r(690, 740)).map((c) => c[3])).toEqual(
    [false, false, true],
  );
});
