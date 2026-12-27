// Live seat counts from the worker (worker/index.ts), which asks Banner. Unlike
// the catalogue in data.ts these go stale, so they are kept for a minute, the
// same as the worker keeps them.
import type { CourseSeats, SectionSeats } from "../worker/seats.ts";

export type { CourseSeats, SectionSeats };

const FRESH = 60_000;
const cache = new Map<
  string,
  { at: number; seats: Promise<CourseSeats | "unknown"> }
>();

/**
 * A course's seats by CRN and when they were fetched, or "unknown" when they
 * can't be had: draw nothing then, never a guess. Never rejects. An unknown is
 * forgotten, so asking again tries again; so is a stale answer (see CourseSeats).
 */
export function loadSeats(
  term: string,
  course: string,
): Promise<CourseSeats | "unknown"> {
  const path = `/api/seats/${term}/${course}`;
  const kept = cache.get(path);
  if (kept && Date.now() - kept.at < FRESH) return kept.seats;

  const seats = fetch(path)
    .then(
      async (response): Promise<CourseSeats | "unknown"> =>
        response.ok ? await response.json() : "unknown",
    )
    .catch(() => "unknown" as const);
  const entry = { at: Date.now(), seats };
  cache.set(path, entry);
  seats.then((result) => {
    // Only a fresh answer is kept: an unknown is tried again, and a stale one has newer numbers coming behind it.
    if ((result === "unknown" || result.stale) && cache.get(path) === entry)
      cache.delete(path);
  });
  return seats;
}
