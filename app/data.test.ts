import { afterEach, describe, expect, it, vi } from "vitest";
import { loadCourse, peekCourse } from "./data.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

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

  it("asks for a build's named copy, and for the plain file when that name is gone", async () => {
    vi.stubEnv("VITE_DATA", "/assets/data/abc123");
    const fetch = vi.fn(async (path: string) =>
      path.startsWith("/assets/")
        ? // What the host answers for a file that isn't there: the app's page.
          { ok: true, json: async () => JSON.parse("<!doctype html>") }
        : { ok: true, json: async () => ({ CHEM101: { title: "Chemistry" } }) },
    );
    vi.stubGlobal("fetch", fetch);
    expect(await loadCourse("CHEM101")).toEqual({ title: "Chemistry" });
    expect(fetch.mock.calls.map(([path]) => path)).toEqual([
      "/assets/data/abc123/courses/CHEM.json",
      "/data/courses/CHEM.json",
    ]);
  });
});
