import { useEffect, useState } from "preact/hooks";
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

/** Today, "YYYY-MM-DD" in the student's own time zone, so the layout turns over at their midnight. */
const today = () => new Date().toLocaleDateString("en-CA");

// "/": the Explore home, what the panel shows before a search: the desktop sidebar under the search bar, and on a phone
// the search tray while the field is empty (routes/search.tsx). Lists and courses for the term being planned, laid
// out afresh each day.
export function Explore() {
  const data = useExplore();
  const lists = data?.terms[term.value];
  if (!data || !lists?.length) return null;
  const { tiles, more } = bento(lists, `${today()} ${term.value}`);
  return (
    <Bento
      tiles={tiles}
      more={more}
      courses={data.courses}
      colorOf={(code) => entries.value.find((e) => e.code === code)?.color}
    />
  );
}
