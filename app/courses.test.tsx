// @vitest-environment jsdom
// useSeats: a tray left open, or a tab left in the background, never shows seats of unknown age as current.
import { act, cleanup, renderHook } from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSeats } from "./courses.ts";

const seats = (n: number) => ({
  fetchedAt: "2027-01-04T17:00:00.000Z",
  sections: {
    "20744": { seats: n, capacity: 60, waitlist: 0, waitlistCapacity: 25 },
  },
});
let hidden = false;
const show = (visible: boolean) => {
  hidden = !visible;
  document.dispatchEvent(new Event("visibilitychange"));
};
/** Lets time pass, the answers arrive and the hook draw them. */
const pass = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
const settle = () => pass(0);

beforeEach(() => {
  vi.useFakeTimers();
  hidden = false;
  vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("useSeats", () => {
  it("asks again each minute, and drops the numbers when they can no longer be had", async () => {
    let answer: () => Response = () => Response.json(seats(27));
    const fetch = vi.fn(async () => answer());
    vi.stubGlobal("fetch", fetch);
    const { result } = renderHook(() => useSeats("202701", "CSC225"));
    expect(result.current).toBeUndefined();
    await settle();
    expect(result.current).toEqual(seats(27));

    answer = () => Response.json(seats(3));
    await pass(60_000);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(result.current).toEqual(seats(3));

    answer = () => new Response(null, { status: 502 });
    await pass(60_000);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(result.current).toBe("unknown");
  });

  it("fetches the newer numbers a few seconds after stale ones, once, then waits its minute", async () => {
    let answer: unknown = { ...seats(27), stale: true };
    const fetch = vi.fn(async () => Response.json(answer));
    vi.stubGlobal("fetch", fetch);
    const { result } = renderHook(() => useSeats("202701", "PHYS111"));
    await settle();
    expect(result.current).toEqual({ ...seats(27), stale: true });

    // Banner hasn't answered the worker yet: stale again, and it isn't asked a third time.
    await pass(5_000);
    expect(fetch).toHaveBeenCalledTimes(2);
    await pass(20_000);
    expect(fetch).toHaveBeenCalledTimes(2);

    // The minute's turn: stale still, so newer ones are fetched a few seconds on, and arrive.
    await pass(35_000);
    expect(fetch).toHaveBeenCalledTimes(3);
    answer = seats(3);
    await pass(5_000);
    expect(fetch).toHaveBeenCalledTimes(4);
    expect(result.current).toEqual(seats(3));
  });

  it("doesn't ask while the page is hidden, and asks as it comes back", async () => {
    const fetch = vi.fn(async () => Response.json(seats(27)));
    vi.stubGlobal("fetch", fetch);
    const { result, unmount } = renderHook(() => useSeats("202701", "MATH101"));
    await settle();
    expect(fetch).toHaveBeenCalledTimes(1);

    show(false);
    await pass(300_000);
    expect(fetch).toHaveBeenCalledTimes(1);

    show(true);
    await settle();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(result.current).toEqual(seats(27));

    unmount();
    await pass(300_000);
    show(true);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
