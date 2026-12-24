import { Hono } from "hono";
import { fetchSeats, isCourse, isTerm } from "./seats.ts";

// Serves /api/*; wrangler serves every other path from the static build.
const app = new Hono();

// Seats move by the minute in registration season, so a minute is as long as
// an answer is kept; fetchedAt in the body says exactly how old it is.
const FRESH = "public, max-age=60";
// A failure is kept too, more briefly, so a struggling Banner isn't asked
// again by every student who opens the course.
const UNKNOWN = "public, max-age=30";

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
  const kept = await cache.match(key);
  if (kept) return kept;

  let response: Response;
  try {
    const seats = await fetchSeats(term, course);
    response = c.json(seats, 200, { "Cache-Control": FRESH });
  } catch (error) {
    console.error(`seats ${term} ${course}:`, error);
    response = c.json({ error: "unknown" }, 502, { "Cache-Control": UNKNOWN });
  }
  // An answer that can't be kept is still an answer.
  await cache.put(key, response.clone()).catch(() => {});
  return response;
});

export default app;
