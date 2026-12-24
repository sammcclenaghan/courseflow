import { expect, test } from "vitest";
import { length, meetings, range, slots } from "./time.ts";

test("meetings reads a section's days and times", () => {
  expect(meetings("Mon Wed 2:30 – 3:20pm")).toEqual([
    { day: 0, start: 870, end: 920 },
    { day: 2, start: 870, end: 920 },
  ]);
  expect(meetings("Tue 6 – 8:50pm")).toEqual([
    { day: 1, start: 1080, end: 1250 },
  ]);
  expect(meetings("Mon 11:30am – 2:20pm")).toEqual([
    { day: 0, start: 690, end: 860 },
  ]);
});

test("a start with no am or pm takes the end's, unless that puts it after the end", () => {
  expect(meetings("Fri 11:30 – 12:20pm")).toEqual([
    { day: 4, start: 690, end: 740 },
  ]);
  expect(meetings("Tue 12 – 1:20pm")).toEqual([
    { day: 1, start: 720, end: 800 },
  ]);
});

test("one-off meetings and unannounced times give nothing", () => {
  expect(meetings("Mon 3:30 – 6:20pm, Mon 8:30 – 11:20pm on Sep 21")).toEqual([
    { day: 0, start: 930, end: 1100 },
  ]);
  expect(meetings("Time to be announced")).toEqual([]);
});

test("range and length read the way the calendar writes them", () => {
  expect(range(870, 920)).toBe("2:30 – 3:20 PM");
  expect(range(690, 740)).toBe("11:30 AM – 12:20 PM");
  expect(range(690, 860)).toBe("11:30 AM – 2:20 PM");
  expect(length(50)).toBe("50 min");
  expect(length(170)).toBe("2 hr 50 min");
  expect(length(120)).toBe("2 hr");
});

test("slots groups a section's meetings by time", () => {
  expect(
    slots("Mon Thu 2:30 – 3:20pm, Tue 1:30 – 2:20pm").map((s) => [
      s.start,
      [...s.days],
    ]),
  ).toEqual([
    [870, [0, 3]],
    [810, [1]],
  ]);
});
