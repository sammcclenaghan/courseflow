import { signal } from "@preact/signals";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "preact/hooks";
import { useLocation } from "preact-iso";
import { CourseRow } from "../components/course-row.tsx";
import { loadCourse, loadIndex, loadSearch } from "../data.ts";
import { type Engine, engine, search } from "../search.ts";
import { query, termSections } from "../store.ts";
import { Explore, scroller } from "./explore.tsx";
import "./search.css";

const PAGE = 50; // rows at a time; more on request, so a one-letter search stays quick to draw

// The search index, built once: codes and titles first, then again with subject names and descriptions.
const index = signal<{ engine: Engine; titles: Map<string, string> } | null>(
  null,
);
const failed = signal(false);
let loading = false;
function load() {
  if (loading || index.value) return;
  loading = true;
  failed.value = false;
  loadIndex()
    .then((courses) => {
      const titles = new Map(courses);
      index.value = { engine: engine(courses), titles };
      // Without these, codes and titles still work, so a failure here just leaves them out.
      loadSearch()
        .then((extra) => {
          index.value = { engine: engine(courses, extra), titles };
        })
        .catch(() => {});
    })
    .catch(() => {
      failed.value = true;
    })
    .finally(() => {
      loading = false;
    });
}

/** Course titles by code, once the index has loaded. */
export const titles = () => {
  load();
  return index.value?.titles;
};

// Where the list was when a course opened, so coming back lands on the same row.
let place: { query: string; code: string; scroll: number } | null = null;

// "/search": results for the search field's text, or Explore while it's empty. ↓ or Enter in the field moves into
// the list, ↑ ↓ move along it, ↑ from the top goes back to the field. Enter on an exact code opens it.
export function Search() {
  const { route } = useLocation();
  const list = useRef<HTMLDivElement>(null);
  const q = query.value.trim();
  const ready = index.value;
  const sections = termSections.value;
  const found = useMemo(
    () =>
      ready && q ? search(ready.engine, q, (code) => !!sections?.[code]) : [],
    [ready, q, sections],
  );
  const [shown, setShown] = useState(PAGE);
  // Opening search means typing is next: build the index once the page has turned (~0.3s), so the first letter never
  // waits on the 1MB of search words. A letter typed sooner builds it at once.
  useEffect(() => {
    const later = setTimeout(load, 400);
    return () => clearTimeout(later);
  }, []);
  useEffect(() => {
    if (q) load();
  }, [q]);
  // Once typing pauses, fetch the subjects of the first rows, so the course you tap draws whole on the tap.
  useEffect(() => {
    const later = setTimeout(() => {
      for (const code of found.slice(0, 8)) loadCourse(code).catch(() => {});
    }, 500);
    return () => clearTimeout(later);
  }, [found]);
  useEffect(() => setShown(PAGE), [q]);

  const rows = () => [
    ...(list.current?.querySelectorAll<HTMLElement>(".course-row") ?? []),
  ];

  // Back from a course: the same scroll, and focus on the row that was opened.
  useLayoutEffect(() => {
    if (!place || place.query !== q || !ready) return;
    const row = rows().find((r) => r.dataset.code === place?.code);
    const box = scroller(list.current);
    if (box) box.scrollTop = place.scroll;
    row?.focus({ preventScroll: true });
    place = null;
  }, [ready]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const field = e.target as HTMLElement;
      if (!field.matches?.('input[type="search"]')) return;
      if (e.key === "ArrowDown" || (e.key === "Enter" && found.length)) {
        e.preventDefault();
        const exact =
          e.key === "Enter" &&
          found[0]?.toLowerCase().replace("-", "") ===
            q.toLowerCase().replace(/[\s-]/g, "");
        if (exact) open(found[0]);
        else rows()[0]?.focus();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  const open = (code: string) => {
    remember(code);
    route(`/course/${code}`);
  };
  const remember = (code: string) => {
    place = { query: q, code, scroll: scroller(list.current)?.scrollTop ?? 0 };
  };

  const arrows = (e: KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const all = rows();
    const i = all.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    e.preventDefault();
    const next = all[i + (e.key === "ArrowDown" ? 1 : -1)];
    if (next) next.focus();
    else if (e.key === "ArrowUp")
      document.querySelector<HTMLElement>('input[type="search"]')?.focus();
  };

  if (!q) return <Explore />;
  if (failed.value)
    return (
      <div class="search-note">
        <p>Courses didn't load.</p>
        <button type="button" class="search-more" onClick={load}>
          Try again
        </button>
      </div>
    );
  // The first letter fetches the index: Explore stays until results can replace it, never an empty page between.
  if (!ready) return <Explore />;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: arrow keys move between the links inside
    <div ref={list} onKeyDown={arrows}>
      <p class="sr-only" aria-live="polite">
        {found.length === 1 ? "1 course" : `${found.length} courses`}
      </p>
      {found.length ? (
        <>
          <ul class="course-list">
            {found.slice(0, shown).map((code) => (
              <CourseRow
                key={code}
                code={code}
                title={ready.titles.get(code) ?? ""}
                href={`/course/${code}`}
                onClick={() => remember(code)}
              />
            ))}
          </ul>
          {found.length > shown && (
            <button
              type="button"
              class="search-more"
              onClick={() => setShown(shown + PAGE)}
            >
              Show more
            </button>
          )}
        </>
      ) : (
        <div class="search-note">
          <p>Nothing found for “{q}”</p>
          <p class="search-nudge">
            Try a course code like CSC 225, or a subject like biology.
          </p>
        </div>
      )}
    </div>
  );
}
