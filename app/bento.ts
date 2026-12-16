// The Explore home's layout: a two-column magazine grid of course tiles in
// three sizes with list "folders" between them, then the lists that didn't
// fit. Pure, so it's tested in plain Node (bento.test.ts). The same seed always
// gives the same layout, so it changes once a day, never while you look.
import type { ExploreList } from "../catalog/explore.ts";

/**
 * In grid order, so CSS auto-placement puts each where it belongs:
 * small 1×1, tall 1×2, feature 2×2, wide 2×1 (columns × rows).
 */
export type Tile =
  | {
      kind: "course";
      size: "small" | "tall" | "feature";
      code: string;
      /** The list it's from: why it's here. */
      list: ExploreList;
    }
  | { kind: "list"; size: "small" | "wide"; list: ExploreList };

export const SPAN = {
  small: [1, 1],
  tall: [1, 2],
  feature: [2, 2],
  wide: [2, 1],
} as const;

const FOLDERS = 4;
const COURSES = 9;

/** A seeded random number generator (mulberry32 over a string hash), uniform in [0, 1). */
export function random(seed: string): () => number {
  let h = 1779033703;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 3432918353);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Today's tiles for a term's lists, and the lists left for the index under them. */
export function bento(
  lists: ExploreList[],
  seed: string,
): { tiles: Tile[]; more: ExploreList[] } {
  const rand = random(seed);
  const order = shuffle(lists, rand);
  const folders = order.slice(0, FOLDERS);
  const more = order.slice(FOLDERS);

  // One course from each list in turn, so the courses span topics.
  const courses: { code: string; list: ExploreList }[] = [];
  const pools = order.map((list) => shuffle(list.courses, rand));
  for (let round = 0; courses.length < COURSES && round < 8; round++)
    for (const [i, pool] of pools.entries()) {
      const code = pool[round];
      if (
        code &&
        !courses.some((c) => c.code === code) &&
        courses.length < COURSES
      )
        courses.push({ code, list: order[i] });
    }

  const tiles: Tile[] = [];
  const course = (size: "small" | "tall" | "feature") => {
    const next = courses.shift();
    if (next) tiles.push({ kind: "course", size, ...next });
  };
  const folder = (size: "small" | "wide") => {
    const list = folders.shift();
    if (list) tiles.push({ kind: "list", size, list });
  };

  // Blocks that each fill whole rows: a feature to open, then a folder every
  // other block, between tall-and-two-small and side-by-side pairs.
  if (courses.length >= 1) course("feature");
  while (courses.length >= 2) {
    const tall = rand() < 0.6 && courses.length >= 3;
    if (tall && rand() < 0.5) {
      course("tall");
      course("small");
      course("small");
    } else if (tall) {
      course("small");
      course("tall");
      course("small");
    } else {
      course("small");
      course("small");
    }
    if (!folders.length) continue;
    const [wide, first] = [rand() < 0.5, rand() < 0.5];
    if (wide || !courses.length) folder("wide");
    else if (first) {
      folder("small");
      course("small");
    } else {
      course("small");
      folder("small");
    }
  }
  // An odd course out pairs with a folder, or stands as a feature.
  if (courses.length && folders.length) {
    course("small");
    folder("small");
  } else if (courses.length) course("feature");
  // One folder can close the grid; two in a row would read as a list, so the rest join the index.
  if (tiles.at(-1)?.size !== "wide") folder("wide");
  return { tiles, more: [...folders, ...more] };
}
