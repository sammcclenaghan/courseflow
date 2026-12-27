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

  describe("once an answer is over a minute old", () => {
    /** A worker's execution context: what it's given to finish after the answer has gone. */
    const context = () => {
      const work: Promise<unknown>[] = [];
      return {
        work,
        waitUntil: (p: Promise<unknown>) => void work.push(p),
        passThroughOnException() {},
        props: {},
      };
    };
    const ask = (course: string, ctx = context()) =>
      app.request(`/api/seats/202701/${course}`, undefined, {}, ctx);
    const at = (time: string) => vi.setSystemTime(new Date(time));
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it("gives the old numbers at once, marked stale and not to be kept, and asks Banner behind them", async () => {
      at("2027-01-04T17:00:00Z");
      banner([row("20744", { subjectCourse: "CSC226" })]);
      const first = await (await ask("CSC226")).json();

      at("2027-01-04T17:03:00Z");
      const fetch = banner([
        row("20744", { subjectCourse: "CSC226", seatsAvailable: 5 }),
      ]);
      const ctx = context();
      const stale = await ask("CSC226", ctx);
      expect(stale.headers.get("Cache-Control")).toBe("no-store");
      expect(await stale.json()).toEqual({ ...first, stale: true });
      await Promise.all(ctx.work);
      expect(fetch).toHaveBeenCalledTimes(2);

      // The next to look gets what was fetched behind the last.
      const fresh = await ask("CSC226");
      expect(fresh.headers.get("Cache-Control")).toBe("public, max-age=60");
      expect(await fresh.json()).toEqual({
        fetchedAt: "2027-01-04T17:03:00.000Z",
        sections: {
          "20744": {
            seats: 5,
            capacity: 60,
            waitlist: 0,
            waitlistCapacity: 25,
          },
        },
      });
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it("says how much longer a fresh answer is fresh", async () => {
      at("2027-01-04T17:00:00Z");
      banner([row("20744", { subjectCourse: "CSC227" })]);
      await ask("CSC227");
      at("2027-01-04T17:00:45Z");
      expect((await ask("CSC227")).headers.get("Cache-Control")).toBe(
        "public, max-age=15",
      );
    });

    it("asks Banner once however many look while it's being asked", async () => {
      at("2027-01-04T17:00:00Z");
      banner([row("20744", { subjectCourse: "CSC228" })]);
      await ask("CSC228");
      at("2027-01-04T17:02:00Z");
      const fetch = banner([row("20744", { subjectCourse: "CSC228" })]);
      const ctx = context();
      const all = await Promise.all([
        ask("CSC228", ctx),
        ask("CSC228", ctx),
        ask("CSC228", ctx),
      ]);
      await Promise.all(ctx.work);
      expect(all.map((r) => r.status)).toEqual([200, 200, 200]);
      expect(fetch).toHaveBeenCalledTimes(2); // one session, one search
    });

    it("keeps giving the old numbers when Banner fails behind them, and leaves Banner alone for a while", async () => {
      at("2027-01-04T17:00:00Z");
      banner([row("20744", { subjectCourse: "CSC229" })]);
      const first = await (await ask("CSC229")).json();
      at("2027-01-04T17:02:00Z");
      const down = vi.fn(async () => new Response("", { status: 503 }));
      vi.stubGlobal("fetch", down);
      const ctx = context();
      expect(await (await ask("CSC229", ctx)).json()).toEqual({
        ...first,
        stale: true,
      });
      await Promise.all(ctx.work);
      at("2027-01-04T17:02:10Z");
      expect((await ask("CSC229", ctx)).status).toBe(200);
      await Promise.all(ctx.work);
      expect(down).toHaveBeenCalledTimes(1);
      // Half a minute on, it's tried again.
      at("2027-01-04T17:02:31Z");
      await ask("CSC229", ctx);
      await Promise.all(ctx.work);
      expect(down).toHaveBeenCalledTimes(2);
    });

    it("waits for Banner when the old numbers are over ten minutes old", async () => {
      at("2027-01-04T17:00:00Z");
      banner([row("20744", { subjectCourse: "CSC230" })]);
      await ask("CSC230");
      at("2027-01-04T17:10:00Z");
      const fetch = banner([
        row("20744", { subjectCourse: "CSC230", seatsAvailable: 1 }),
      ]);
      const late = await ask("CSC230");
      expect(fetch).toHaveBeenCalledTimes(2);
      const body = await late.json();
      expect(body.stale).toBeUndefined();
      expect(body.fetchedAt).toBe("2027-01-04T17:10:00.000Z");
      expect(body.sections["20744"].seats).toBe(1);
    });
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
