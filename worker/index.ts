import { type Context, Hono } from "hono";
import { type CourseSeats, fetchSeats, isCourse, isTerm } from "./seats.ts";

// Serves /api/*; wrangler serves every other path from the static build.
const app = new Hono();

// Seats move by the minute in registration season, so a minute is as long as
// an answer counts as fresh; fetchedAt in the body says exactly how old it is.
const FRESH = 60;
// Past fresh and up to ten minutes old, an answer is still given at once (and
// says it's stale) while Banner is asked again behind it: whoever looks at a
// course is what keeps it fresh for the next, and nobody waits on Banner for
// a course that's being looked at. Older than this is too old to show.
const STALE = 600;
// A failure is kept too, more briefly, so a struggling Banner isn't asked
// again by every student who opens the course.
const UNKNOWN = "public, max-age=30";
// A course being asked again, or one whose asking just failed: no other
// request starts on it until this time.
// ponytail: per isolate, so two isolates can each ask once; a marker in the
// cache if Banner ever sees doubles.
const busy = new Map<string, number>();
const HOLD = 30_000;

/** A course's seats by CRN (see CourseSeats), or 502 {"error":"unknown"}. */
app.get("/api/seats/:term/:course", async (c) => {
  const { term, course } = c.req.param();
  if (!isTerm(term) || !isCourse(course))
    return c.json({ error: "invalid" }, 400);

  // The edge's cache answers for everyone nearby, so Banner hears about a
  // course at most once a minute however many students look. The key drops
  // the query string, which could otherwise be varied to get past it.
  const cache = await caches.open("seats");
  const key = new URL(c.req.path, c.req.url).href;
  /** Asks Banner and keeps the answer for as long as it may be shown. */
  const ask = async () => {
    const seats = await fetchSeats(term, course);
    await cache
      .put(
        key,
        c.json(seats, 200, { "Cache-Control": `public, max-age=${STALE}` }),
      )
      .catch(() => {}); // an answer that can't be kept is still an answer
    return seats;
  };

  const kept = await cache.match(key);
  if (kept && !kept.ok) return kept; // a failure, still being kept
  if (kept) {
    const seats: CourseSeats = await kept.json();
    const age = (Date.now() - Date.parse(seats.fetchedAt)) / 1000;
    if (age < FRESH)
      return c.json(seats, 200, {
        "Cache-Control": `public, max-age=${Math.ceil(FRESH - age)}`,
      });
    if (age < STALE) {
      if ((busy.get(key) ?? 0) <= Date.now()) {
        busy.set(key, Date.now() + HOLD);
        const again = ask().then(
          () => busy.delete(key),
          (error) => console.error(`seats ${term} ${course}:`, error), // held: not asked again for a while
        );
        waitUntil(c, again);
      }
      return c.json({ ...seats, stale: true }, 200, {
        "Cache-Control": "no-store", // the next ask should get the new numbers
      });
    }
  }

  try {
    return c.json(await ask(), 200, {
      "Cache-Control": `public, max-age=${FRESH}`,
    });
  } catch (error) {
    console.error(`seats ${term} ${course}:`, error);
    const response = c.json({ error: "unknown" }, 502, {
      "Cache-Control": UNKNOWN,
    });
    await cache.put(key, response.clone()).catch(() => {});
    return response;
  }
});

/** Lets the work finish after the answer has gone; where there's no worker around the request (a test), it just runs. */
function waitUntil(c: Context, work: Promise<unknown>) {
  try {
    c.executionCtx.waitUntil(work);
  } catch {}
}

export default app;
