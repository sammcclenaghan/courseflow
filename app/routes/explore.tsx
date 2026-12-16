import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Explore as Data } from "../../catalog/explore.ts";
import { bento } from "../bento.ts";
import { Bento } from "../components/bento.tsx";
import { loadExplore } from "../data.ts";
import { entries, term } from "../store.ts";

/** explore.json, once it's loaded. */
export function useExplore() {
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => {
    loadExplore()
      .then(setData)
      .catch(() => {}); // Explore is a nice-to-have: without it, search still works
  }, []);
  return data;
}

/** What a panel scrolls in: the desktop sidebar, or the phone's page. */
export const scroller = (el: Element | null) =>
  el?.closest<HTMLElement>(".sidebar, .page-scroll") ?? null;

// Where each panel was when one of its links was followed, by name, so coming back lands on the same spot.
const places = new Map<string, { scroll: number; href: string | null }>();

/**
 * Keeps a panel's place: put `ref` and `onClick` on its root; once `ready` (its content drawn), coming back restores
 * the scroll and focus on the link that was followed (routes/search.tsx does the same for results).
 */
export function usePlace(name: string, ready: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const place = places.get(name);
    const box = scroller(ref.current);
    if (!place || !ready || !box) return;
    places.delete(name);
    box.scrollTop = place.scroll;
    if (place.href)
      ref.current
        ?.querySelector<HTMLElement>(`a[href="${place.href}"]`)
        ?.focus({ preventScroll: true });
  }, [ready]);
  const onClick = (e: MouseEvent) => {
    const link = (e.target as Element).closest("a[href]");
    if (link)
      places.set(name, {
        scroll: scroller(ref.current)?.scrollTop ?? 0,
        href: link.getAttribute("href"),
      });
  };
  return { ref, onClick };
}

/** Today, "YYYY-MM-DD" in the student's own time zone, so the layout turns over at their midnight. */
const today = () => new Date().toLocaleDateString("en-CA");

// "/": the Explore home, what the panel shows before a search: the desktop sidebar under the search bar, and on a phone
// the search tray while the field is empty (routes/search.tsx). Lists and courses for the term being planned, laid
// out afresh each day.
export function Explore() {
  const data = useExplore();
  const lists = data?.terms[term.value];
  const place = usePlace("explore", lists?.length);
  if (!data || !lists?.length) return null;
  const { tiles, more } = bento(lists, `${today()} ${term.value}`);
  return (
    <div {...place}>
      <Bento
        tiles={tiles}
        more={more}
        courses={data.courses}
        mine={(code) => entries.value.some((e) => e.code === code)}
      />
    </div>
  );
}
