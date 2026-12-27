import { afterEach, describe, expect, it, vi } from "vitest";
import { loadSeats } from "./seats.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const seats = {
  fetchedAt: "2027-01-04T17:00:00.000Z",
  sections: {
    "20744": { seats: 27, capacity: 60, waitlist: 0, waitlistCapacity: 25 },
  },
};
const answers = (status: number, body: unknown) => {
  const fetch = vi.fn(async (_path: string) => Response.json(body, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

describe("loadSeats", () => {
  it("asks once while the seats are fresh, and again after a minute", async () => {
    vi.useFakeTimers();
    const fetch = answers(200, seats);
    expect(await loadSeats("202701", "CSC225")).toEqual(seats);
    await loadSeats("202701", "CSC225");
    expect(fetch.mock.calls).toEqual([["/api/seats/202701/CSC225"]]);
    vi.advanceTimersByTime(60_000);
    await loadSeats("202701", "CSC225");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("doesn't keep a stale answer: newer numbers are on their way", async () => {
    const fetch = answers(200, { ...seats, stale: true });
    expect(await loadSeats("202701", "CSC226")).toEqual({
      ...seats,
      stale: true,
    });
    await loadSeats("202701", "CSC226");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("is unknown when the worker is, and asks again next time", async () => {
    const fetch = answers(502, { error: "unknown" });
    expect(await loadSeats("202701", "MATH100")).toBe("unknown");
    expect(await loadSeats("202701", "MATH100")).toBe("unknown");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("is unknown offline or when the answer isn't JSON", async () => {
    vi.stubGlobal("fetch", async () =>
      Promise.reject(new TypeError("offline")),
    );
    expect(await loadSeats("202701", "PHYS110")).toBe("unknown");
    vi.stubGlobal("fetch", async () => new Response("<!doctype html>"));
    expect(await loadSeats("202701", "PHYS110")).toBe("unknown");
  });
});
