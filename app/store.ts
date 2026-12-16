// The app's state, as signals: the term being planned, each term's picks, and
// the loaded data. Picks and the term persist in localStorage. Call start()
// once, before the first render (main.tsx does).
import { computed, effect, signal } from "@preact/signals";
import type { TermSections } from "../catalog/terms.ts";
import { loadSections, loadTerms } from "./data.ts";
import { blocks, clashes, type Entry, swap } from "./schedule.ts";

/** Bump the version when the saved shape changes, and read the old one in restore. */
const KEY = "courseflow:v1";
const TERM = /^\d{4}(01|05|09)$/;

type Saved = { term: string | null; picks: Record<string, Entry[]> };

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

const isEntry = (x: unknown): x is Entry =>
  isObject(x) &&
  typeof x.code === "string" &&
  Array.isArray(x.crns) &&
  x.crns.every((crn) => typeof crn === "string") &&
  Number.isInteger(x.color) &&
  (x.color as number) >= 0;

/**
 * What was saved, keeping only what's well formed: a bad or hand-edited value
 * loses the broken part, never the whole plan, and never throws.
 */
export function restore(text: string | null): Saved {
  let raw: unknown = null;
  try {
    raw = JSON.parse(text ?? "null");
  } catch {}
  const saved = isObject(raw) ? raw : {};
  const term =
    typeof saved.term === "string" && TERM.test(saved.term) ? saved.term : null;
  const picks: Record<string, Entry[]> = {};
  if (isObject(saved.picks))
    for (const [code, list] of Object.entries(saved.picks))
      if (TERM.test(code) && Array.isArray(list))
        picks[code] = list
          .filter(isEntry)
          .filter((e, i, all) => all.findIndex((f) => f.code === e.code) === i)
          .map(({ code, crns, color }) => ({ code, crns, color }));
  return { term, picks };
}

/** Terms with data, oldest first. */
export const terms = signal<string[]>([]);
/** The term being planned, like "202701". */
export const term = signal("");
/** Every term's picks, by term code. Change them with setEntries. */
export const picks = signal<Record<string, Entry[]>>({});
/** Each loaded term's sections. */
export const sections = signal<Record<string, TermSections>>({});
/** The search field's text. Not saved. */
export const query = signal("");
/** The panel a course page was opened from (search, Explore, a list), so its back goes there. Not saved. */
export const opened = { from: "/search" };
/** Notes a panel that links to courses as the one to go back to; a course's own prerequisite links keep the first. */
export function remember(path: string) {
  if (path === "/" || ["/search", "/list/"].some((p) => path.startsWith(p)))
    opened.from = path;
}

/** The current term's courses, in the order they were added. */
export const entries = computed(() => picks.value[term.value] ?? []);
/** The current term's sections, or undefined while they load. */
export const termSections = computed(() => sections.value[term.value]);
/** The current week's timed meetings and its clashes. */
export const weekBlocks = computed(() =>
  termSections.value ? blocks(entries.value, termSections.value) : [],
);
export const weekClashes = computed(() => clashes(weekBlocks.value));

/**
 * The preview showing in week-flow's tray: one course's entry as it was (`from`) and as previewed (`to`). Saved as it
 * was, so a tab closed mid-preview keeps nothing nobody pressed Done on, and everything else saves as it is.
 */
export const held = signal<{ term: string; from: Entry; to: Entry } | null>(
  null,
);
/** What goes into localStorage. */
export const toSave = computed(() => {
  const h = held.value;
  const list = h && picks.value[h.term];
  return {
    term: term.value,
    picks:
      h && list
        ? { ...picks.value, [h.term]: swap(list, h.to, h.from) }
        : picks.value,
  };
});

/**
 * Replaces the current term's picks, e.g. setEntries(add(entries.value, …)).
 * Pass `code` to change another term's, as an undo made after a term switch does.
 */
export function setEntries(next: Entry[], code = term.value) {
  picks.value = { ...picks.value, [code]: next };
}

/** A change that can be undone: what it was, and how things stood just after it. */
export type Undo = {
  text: string;
  /** The term it changed. */
  term: string;
  at: Record<string, Entry[]>;
  /** A course it took out, and where it was, so a list can offer the undo in its place. */
  removed?: { entry: Entry; index: number };
  undo: () => void;
};
const latest = signal<Undo | null>(null);
/** The undo to offer: the latest undoable change, while nothing else has changed the picks since. */
export const notice = computed(() =>
  latest.value?.at === picks.value ? latest.value : null,
);

/**
 * Makes a change to the picks that can be taken back, e.g.
 * undoable("Week cleared", () => setEntries([])). Undo puts every term's picks
 * back as they were, and the term too, so you see what came back. Any later
 * change to the picks retires the undo, so it never overwrites newer work.
 */
export function undoable(
  text: string,
  change: () => void,
  removed?: Undo["removed"],
) {
  const before = picks.value;
  const was = term.value;
  change();
  latest.value = {
    text,
    term: was,
    at: picks.value,
    removed,
    undo() {
      latest.value = null;
      term.value = was;
      picks.value = before;
    },
  };
}

/** A data file didn't load (offline, say): the week offers to try again. */
export const failed = signal(false);
/** Whether this device keeps the plan. Private modes can refuse storage. */
export const saved = signal(true);

/** Loads the terms and the current term's sections, again after a failure. */
export function retry() {
  failed.value = false;
  // The latest term is the next one to register for, so it's where a new
  // student starts, and where anyone lands if their saved term is gone.
  loadTerms().then(
    (list) => {
      terms.value = list;
      if (!list.includes(term.value)) term.value = list.at(-1) ?? "";
    },
    () => {
      failed.value = true;
    },
  );
  loadTerm(term.peek());
}

/** Loads a term's sections into `sections`, once; e.g. to say which terms offer a course. */
export function loadTerm(code: string) {
  if (code && !sections.peek()[code])
    loadSections(code).then(
      (s) => {
        sections.value = { ...sections.value, [code]: s };
      },
      () => {
        failed.value = true;
      },
    );
}

export function start() {
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
  } catch {} // private modes can refuse storage; the plan just won't persist
  const plan = restore(text);
  picks.value = plan.picks;
  term.value = plan.term ?? "";

  retry();
  effect(() => loadTerm(term.value));

  effect(() => {
    const value = JSON.stringify(toSave.value);
    try {
      localStorage.setItem(KEY, value);
      saved.value = true;
    } catch {
      saved.value = false;
    }
  });

  // Another tab changed the plan: take its picks, so neither tab saves over
  // the other's work. Equal picks are left alone, or the tabs would echo.
  addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    const next = restore(e.newValue).picks;
    if (JSON.stringify(next) !== JSON.stringify(picks.peek()))
      picks.value = next;
  });
}
