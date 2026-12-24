import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import app from "./index.ts";

// A Banner row, cut down to what the worker reads.
const row = (crn: string, overrides = {}) => ({
  term: "202701",
  subjectCourse: "CSC225",
  courseReferenceNumber: crn,
  maximumEnrollment: 60,
  seatsAvailable: 27,
  waitCount: 0,
  waitCapacity: 25,
  crossListAvailable: null,
  ...overrides,
});

/** Stands in for Banner: a session, then the search answering with `rows`. */
function banner(rows: unknown[] | null, totalCount = rows?.length ?? 0) {
  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.includes("/term/search"))
      return new Response("{}", {
        headers: { "Set-Cookie": "JSESSIONID=abc; Path=/" },
      });
    expect(new Headers(init?.headers).get("Cookie")).toBe("JSESSIONID=abc");
    return Response.json({ totalCount, data: rows });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

beforeEach(() => {
  const kept = new Map<string, Response>();
  vi.stubGlobal("caches", {
    open: async () => ({
      match: async (key: string) => kept.get(key)?.clone(),
      put: async (key: string, response: Response) => kept.set(key, response),
    }),
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("GET /api/seats/:term/:course", () => {
  it("turns away anything that isn't a term and a course, without asking Banner", async () => {
    const fetch = banner([row("20744")]);
    for (const path of [
      "/api/seats/202703/CSC225",
      "/api/seats/2027010/CSC225",
      "/api/seats/202701/csc225",
      "/api/seats/202701/CSC",
      "/api/seats/202701/CSC225%26txt_term=202609",
    ]) {
      const response = await app.request(path);
      expect(response.status, path).toBe(400);
      expect(response.headers.get("Cache-Control")).toBeNull();
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it("answers with each section's seats by CRN, and when they were fetched", async () => {
    const fetch = banner([
      row("20744"),
      row("20745", { seatsAvailable: -3, waitCount: 4 }),
      row("20746", { seatsAvailable: 40, crossListAvailable: 0 }),
    ]);
    const before = Date.now();
    const response = await app.request("/api/seats/202701/CSC225");
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=60");
    const { fetchedAt, sections } = await response.json();
    expect(Date.parse(fetchedAt)).toBeGreaterThanOrEqual(before);
    expect(sections).toEqual({
      "20744": { seats: 27, capacity: 60, waitlist: 0, waitlistCapacity: 25 },
      // Over-enrolled is no seats, not minus three.
      "20745": { seats: 0, capacity: 60, waitlist: 4, waitlistCapacity: 25 },
      // The cross-listed room is full, whatever this section's own count says.
      "20746": { seats: 0, capacity: 60, waitlist: 0, waitlistCapacity: 25 },
    });
    expect(fetch.mock.calls[1][0]).toContain(
      "txt_term=202701&txt_subject=CSC&txt_courseNumber=225&",
    );
  });

  it("splits a hyphenated subject and a lettered number", async () => {
    const fetch = banner([row("20001", { subjectCourse: "ED-D101" })]);
    await app.request("/api/seats/202701/ED-D101");
    expect(fetch.mock.calls[1][0]).toContain(
      "txt_subject=ED-D&txt_courseNumber=101&",
    );
    await app.request("/api/seats/202701/SOCI100A");
    expect(fetch.mock.calls[3][0]).toContain(
      "txt_subject=SOCI&txt_courseNumber=100A&",
    );
  });

  it("asks Banner once while an answer is fresh, whatever the query string", async () => {
    const fetch = banner([row("20744")]);
    const first = await app.request("/api/seats/202701/CSC225");
    const second = await app.request("/api/seats/202701/CSC225?again=1");
    expect(fetch).toHaveBeenCalledTimes(2); // the session and the search
    expect(await second.json()).toEqual(await first.json());
  });

  it.each([
    [
      "Banner is down",
      () =>
        vi.stubGlobal("fetch", async () => new Response("", { status: 503 })),
    ],
    [
      "Banner can't be reached",
      () =>
        vi.stubGlobal("fetch", async () =>
          Promise.reject(new Error("timeout")),
        ),
    ],
    ["Banner finds no sections, as a lost session does", () => banner(null)],
    ["a page comes back short", () => banner([row("20744")], 2)],
    [
      "a row is another course's",
      () => banner([row("20744", { subjectCourse: "CSC226" })]),
    ],
    [
      "a row is another term's",
      () => banner([row("20744", { term: "202609" })]),
    ],
    [
      "a count is missing",
      () => banner([row("20744", { seatsAvailable: null })]),
    ],
    ["a CRN is misshapen", () => banner([row("2074")])],
  ])("answers unknown, never a number, when %s", async (_, upstream) => {
    upstream();
    const response = await app.request("/api/seats/202701/CSC225");
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "unknown" });
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=30");
  });
});
