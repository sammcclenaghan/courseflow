import { afterEach, describe, expect, it, vi } from "vitest";
import { loadCourse, peekCourse } from "./data.ts";

afterEach(() => vi.unstubAllGlobals());

describe("peekCourse", () => {
  it("knows a course at once after its subject arrives", async () => {
    const csc = { CSC225: { title: "Algorithms and Data Structures I" } };
    vi.stubGlobal("fetch", async () => ({ ok: true, json: async () => csc }));
    expect(peekCourse("CSC225")).toBeUndefined();
    await loadCourse("CSC225");
    expect(peekCourse("CSC225")).toEqual(csc.CSC225);
    expect(peekCourse("CSC999")).toBeNull();
  });

  it("stays unknown when the subject fails, so it can be fetched again", async () => {
    vi.stubGlobal("fetch", async () => ({ ok: false, status: 503 }));
    await expect(loadCourse("MATH100")).rejects.toThrow();
    expect(peekCourse("MATH100")).toBeUndefined();
  });

  it("fetches a subject once however many of its courses are warmed", async () => {
    const fetch = vi.fn(async (_path: string) => ({
      ok: true,
      json: async () => ({}),
    }));
    vi.stubGlobal("fetch", fetch);
    await Promise.all(["PHYS110", "PHYS111", "PHYS120"].map(loadCourse));
    await loadCourse("ASTR101");
    expect(fetch.mock.calls.map(([path]) => path)).toEqual([
      "/data/courses/PHYS.json",
      "/data/courses/ASTR.json",
    ]);
  });
});
