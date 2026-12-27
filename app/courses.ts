// The one door to the catalogue for the UI: which courses a term offers, finding them, and a course's details and
// seats as they arrive. The data itself is fetched by data.ts and seats.ts and kept in store.ts.
import { computed, signal } from "@preact/signals";
import { useEffect, useState } from "preact/hooks";
import type { Course } from "../catalog/courses.ts";
import { loadCourse, loadSearch, peekCourse } from "./data.ts";
import { type Engine, engine, search } from "./search.ts";
import { type CourseSeats, loadSeats } from "./seats.ts";
import { index, termSections } from "./store.ts";

const titles = computed(() => new Map(index.value));
/** A course's title, or "" until the index has loaded (or for a course the catalogue has dropped). */
export const title = (code: string) => titles.value.get(code) ?? "";

/** The current term's courses as [code, title], in code order. */
export const offered = computed(() => {
  const sections = termSections.value;
  return sections ? index.value.filter(([code]) => sections[code]) : [];
});

// Subject names and description words are 216KB compressed, so they load after the first screen: once the page is idle
// (main.tsx), or when the search field is first used if that comes sooner or the first try failed.
const words = signal<Parameters<typeof engine>[1]>(undefined);
let asked = false;
export function warmSearch() {
  if (asked) return;
  asked = true;
  loadSearch().then(
    (extra) => {
      words.value = extra;
      // Build the index now, in a turn of its own: left to the first letter typed, that letter waits on it (over
      // 100ms on a phone).
      setTimeout(() => searcher.peek());
    },
    () => {
      asked = false; // titles and codes still search; try again on the next focus
    },
  );
}
const searcher = computed<Engine>(() => engine(index.value, words.value));

/** The current term's courses for what's typed, best first; all of them for nothing typed. */
export function find(query: string): [code: string, title: string][] {
  if (!query.trim()) return offered.value;
  const sections = termSections.value ?? {};
  return search(searcher.value, query, () => true).flatMap((code) =>
    sections[code] ? [[code, title(code)] as [string, string]] : [],
  );
}

/** A course's description and the rest: undefined while it loads, null if the catalogue doesn't have it. */
export function useCourse(code: string): Course | null | undefined {
  const [, arrived] = useState(0);
  useEffect(() => {
    let live = true;
    if (peekCourse(code) === undefined)
      loadCourse(code).then(
        () => live && arrived((n) => n + 1),
        () => {}, // the page still works without its description
      );
    return () => {
      live = false;
    };
  }, [code]);
  return peekCourse(code);
}

/**
 * A course's live seats by CRN, or undefined while they load and when they can't be had: draw nothing then. Asked again
 * each minute the page is in view and whenever it comes back into view, so a tray left open never shows old numbers as
 * current; seats.ts keeps an answer for that minute, so this is one request a minute at most.
 */
export function useSeats(term: string, code: string): CourseSeats | undefined {
  const [seats, setSeats] = useState<{ key: string; seats: CourseSeats }>();
  const key = `${term} ${code}`;
  useEffect(() => {
    let live = true;
    let soon: ReturnType<typeof setTimeout> | undefined;
    const ask = () => {
      if (document.hidden) return;
      loadSeats(term, code).then((found) => {
        // Unknown now: the numbers from before are of no known age, so they go.
        if (!live) return;
        setSeats(found === "unknown" ? undefined : { key, seats: found });
        // Stale numbers came at once, with newer ones on their way: fetch those, once. If they're stale again (Banner
        // is slow, or down), the minute's turn is soon enough.
        const stale = found !== "unknown" && found.stale === true;
        if (stale && !soon) soon = setTimeout(ask, 5_000);
        else soon = undefined;
      });
    };
    ask();
    const again = setInterval(ask, 60_000);
    document.addEventListener("visibilitychange", ask);
    return () => {
      live = false;
      clearTimeout(soon);
      clearInterval(again);
      document.removeEventListener("visibilitychange", ask);
    };
  }, [term, code, key]);
  return seats?.key === key ? seats.seats : undefined;
}
