// The app's state, as signals: the term being planned, each term's schedule, and
// the loaded data. Schedules and the term persist in localStorage. Call start()
// once, before the first render (main.tsx does).
import { computed, effect, signal } from "@preact/signals";
import { displayCode } from "../catalog/codes.ts";
import type { CourseIndex } from "../catalog/courses.ts";
import type { TermSections } from "../catalog/terms.ts";
import { loadIndex, loadSections, loadTerms } from "./data.ts";
import { termName } from "./format.ts";
import {
  blocks,
  clashes,
  type Entry,
  freeColor,
  put,
  remove,
} from "./schedule.ts";
import { span } from "./weeks.ts";

/**
 * Bump the version when the saved shape changes, and read the old one in restore. Still v1: the new design keeps
 * the shape the first site saved (each term's courses as { code, crns, color }), so those plans open as they are.
 */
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
/** Every course's [code, title], in code order; empty until it loads. */
export const index = signal<CourseIndex>([]);
/** Each loaded term's sections. */
export const sections = signal<Record<string, TermSections>>({});
/** The current term's courses, in the order they were added. */
export const entries = computed(() => picks.value[term.value] ?? []);
/** The current term's sections, or undefined while they load. */
export const termSections = computed(() => sections.value[term.value]);
/** The current term's teaching dates and weeks, or null while its sections load (or if it has no meetings). */
export const termSpan = computed(() =>
  termSections.value ? span(termSections.value) : null,
);
/**
 * Every timed meeting of the current term's picks, all term long, and the clashes among them. For one week's
 * classes, pass the blocks to week() with that week's Monday (schedule.ts).
 */
export const termBlocks = computed(() =>
  termSections.value ? blocks(entries.value, termSections.value) : [],
);
export const termClashes = computed(() => clashes(termBlocks.value));

/**
 * The terms that offer a course, oldest first, among the terms whose sections have loaded: call loadEveryTerm()
 * when a course opens, and this fills in as they arrive.
 */
export const offered = (code: string) =>
  terms.value.filter((t) => sections.value[t]?.[code]?.length);

/** The course as it is on a term's schedule, or a blank one to choose sections into (see choose in schedule.ts). */
export const draft = (code: string, on = term.value): Entry =>
  picks.value[on]?.find((entry) => entry.code === code) ?? {
    code,
    crns: [],
    color: 0,
  };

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
  at: Record<string, Entry[]>;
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
 * back as they were, and shows the term `back` (the one on screen, unless told otherwise), so you see what came
 * back. Any later change to the picks retires the undo, so it never overwrites newer work.
 */
export function undoable(text: string, change: () => void, back = term.value) {
  const before = picks.value;
  change();
  latest.value = {
    text,
    at: picks.value,
    undo() {
      latest.value = null;
      term.value = back;
      picks.value = before;
    },
  };
}

/**
 * Puts a course with its chosen sections on a term's schedule: new at the end in the first free colour, or in its
 * own place and colour if it's there already (a changed section). Moving it `from` another term takes it off that
 * one in the same step, keeps its colour if that's free here, and can be undone (the undo shows `from` again).
 */
export function place(entry: Entry, to = term.value, from?: string) {
  const change = () => {
    const all = picks.value;
    const list = all[to] ?? [];
    const was = from
      ? all[from]?.find((e) => e.code === entry.code)
      : undefined;
    const color =
      list.find((e) => e.code === entry.code)?.color ??
      freeColor(list, was?.color);
    picks.value = {
      ...all,
      ...(from &&
        from !== to && { [from]: remove(all[from] ?? [], entry.code) }),
      [to]: put(list, { ...entry, color }),
    };
  };
  if (from && from !== to)
    undoable(
      `Moved ${displayCode(entry.code)} to ${termName(to)}`,
      change,
      from,
    );
  else change();
}

/** Takes a course off a term's schedule, with an undo that puts it back where it was. */
export function drop(code: string, from = term.value) {
  undoable(
    `Removed ${displayCode(code)}`,
    () => setEntries(remove(picks.value[from] ?? [], code), from),
    from,
  );
}

/** A data file didn't load (offline, say): the week offers to try again. */
export const failed = signal(false);
/** Whether this device keeps the plan. Private modes can refuse storage. */
export const saved = signal(true);

/** Loads the terms, the course index and the current term's sections, again after a failure. */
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
  loadIndex().then(
    (list) => {
      index.value = list;
    },
    () => {
      failed.value = true;
    },
  );
  loadTerm(term.peek());
}

/** Loads every term's sections, so offered() can say which terms have a course (about 40KB gzipped a term). */
export const loadEveryTerm = () => terms.peek().forEach(loadTerm);

/** Loads a term's sections into `sections`, once. */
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
    const value = JSON.stringify({ term: term.value, picks: picks.value });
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
