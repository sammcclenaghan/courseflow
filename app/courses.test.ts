import { expect, test } from "vitest";
import { many, offered, options, steps } from "./courses.ts";

test("a course's steps are its section types, in catalogue order", () => {
  expect(steps("CSC110")).toEqual(["Lecture", "Lab"]);
  expect(options("CSC110", "Lab").every((s) => s[0] === "Lab")).toBe(true);
  expect(many("CSC110", 1)).toBe(options("CSC110", "Lab").length > 1);
});

test("offered lists a term's courses in key order", () => {
  const keys = offered("Fall 2026").map(([k]) => k);
  expect(keys).toContain("CSC225");
  expect(keys).toEqual([...keys].sort((a, b) => a.localeCompare(b)));
  expect(offered("Fall 1900")).toEqual([]);
});
