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
});
