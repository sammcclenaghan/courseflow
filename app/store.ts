// The app's state, as signals: the term being planned, each term's picks, and
// the loaded data. Picks and the term persist in localStorage. Call start()
// once, before the first render (main.tsx does).
import { computed, effect, signal } from "@preact/signals";
import type { TermSections } from "../catalog/terms.ts";
import { loadSections, loadTerms } from "./data.ts";
import { blocks, clashes, type Entry } from "./schedule.ts";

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
 * Replaces the current term's picks, e.g. setEntries(add(entries.value, …)).
 * Pass `code` to change another term's, as an undo made after a term switch does.
 */
export function setEntries(next: Entry[], code = term.value) {
  picks.value = { ...picks.value, [code]: next };
}

/** Loads a term's sections into `sections`, once; e.g. to say which terms offer a course. */
export function loadTerm(code: string) {
  if (!sections.peek()[code])
    loadSections(code).then((s) => {
      sections.value = { ...sections.value, [code]: s };
    });
}

export function start() {
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
  } catch {} // private modes can refuse storage; the plan just won't persist
  const saved = restore(text);
  picks.value = saved.picks;
  term.value = saved.term ?? "";

  // The latest term is the next one to register for, so it's where a new
  // student starts, and where anyone lands if their saved term is gone.
  loadTerms().then((list) => {
    terms.value = list;
    if (!list.includes(term.value)) term.value = list.at(-1) ?? "";
  });

  effect(() => {
    if (term.value) loadTerm(term.value);
  });

  effect(() => {
    const value = JSON.stringify({ term: term.value, picks: picks.value });
    try {
      localStorage.setItem(KEY, value);
    } catch {}
  });
}
