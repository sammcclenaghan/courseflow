// Course search, pure and tested (search.test.ts): codes in any form ("csc225", "CSC 225", "csc 2"), title words,
// subject names ("psychology", "math") and description words, forgiving of a small typo. Best first: a code that
// starts with what was typed, then title words, then subject names, then descriptions.
import { subject } from "../catalog/codes.ts";
import type { CourseIndex, SearchWords } from "../catalog/courses.ts";
import { STOP, words } from "../catalog/words.ts";

/** How much a word counts where it's found: title, subject (name, code, number), description. */
const WEIGHT = [3, 2, 1];
/** A code that starts with the query outranks any number of words. */
const CODE = 100;
const EXACT_CODE = 50;
/** Every word in a subject's name ("psych", "comp sci"): those courses come next, the whole name more so. */
const SUBJECT = 50;
const WHOLE_SUBJECT = 25;

export type Engine = {
  codes: string[];
  /** Each code lowercased without its hyphen: "edd101". */
  keys: string[];
  /** Each word → the courses it's in, per field (title, subject, description), by index. */
  vocab: Map<string, number[][]>;
  /** How many words each course's subject name has. */
  names: number[];
  /** Each course's number, 100 for "PSYC100A": first-year courses first among equals. */
  levels: number[];
};

/** The search index for every course. `extra` adds subject names and descriptions once they've loaded. */
export function engine(index: CourseIndex, extra?: SearchWords): Engine {
  const vocab = new Map<string, number[][]>();
  const put = (word: string, field: number, doc: number) => {
    let found = vocab.get(word);
    if (!found) {
      found = [[], [], []];
      vocab.set(word, found);
    }
    // Courses go in in order, so a repeat is always the last one.
    if (found[field].at(-1) !== doc) found[field].push(doc);
  };
  index.forEach(([code, title], doc) => {
    const subj = subject(code);
    for (const word of words(title)) put(word, 0, doc);
    for (const word of words(
      `${subj} ${code.slice(subj.length)} ${extra?.subjects[subj] ?? ""}`,
    ))
      put(word, 1, doc);
    for (const word of (extra?.words[code] ?? "").split(" "))
      if (word) put(word, 2, doc);
  });
  return {
    codes: index.map(([code]) => code),
    keys: index.map(([code]) => key(code)),
    vocab,
    names: index.map(
      ([code]) => words(extra?.subjects[subject(code)] ?? "").length,
    ),
    levels: index.map(([code]) =>
      Number.parseInt(code.slice(subject(code).length), 10),
    ),
  };
}

const key = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Optimal string alignment distance, a typo count where swapping two letters is one: "pyschology" is 1 from
 * "psychology". Gives up past `max`.
 */
export function typos(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d = Math.min(d, before[j - 2] + 1);
      row.push(d);
      best = Math.min(best, d);
    }
    if (best > max) return max + 1;
    before = last;
    last = row;
  }
  return last[b.length];
}

/**
 * How well a typed word matches each indexed word, 0 to 1: itself 1, the start of a longer word 0.8 ("intro" for
 * "introduction"). Only when nothing matches either way, a word or word start one typo away (two from 8 letters)
 * counts 0.5, so a typo is forgiven without blurring good searches.
 */
function matches(vocab: Engine["vocab"], typed: string) {
  const found: [string, number][] = [];
  for (const word of vocab.keys())
    if (word === typed) found.push([word, 1]);
    else if (word.startsWith(typed)) found.push([word, 0.8]);
  if (found.length || typed.length < 4) return found;
  const max = typed.length < 8 ? 1 : 2;
  for (const word of vocab.keys())
    for (let n = typed.length - max; n <= typed.length + max; n++)
      if (n <= word.length && typos(typed, word.slice(0, n), max) <= max) {
        found.push([word, 0.5]);
        break;
      }
  return found;
}

/**
 * Courses for a query, best first, as stored codes. Every word must be found somewhere. Courses that match equally
 * go those `offered` this term first, then lower years first, then by code; code matches simply go in code order.
 */
export function search(
  engine: Engine,
  query: string,
  offered: (code: string) => boolean = () => false,
): string[] {
  const scores = new Map<number, number>();

  const typed = key(query);
  if (/^[a-z]{1,5}\d{0,3}[a-z]?$/.test(typed))
    engine.keys.forEach((k, doc) => {
      if (k.startsWith(typed))
        scores.set(doc, CODE + (k === typed ? EXACT_CODE : 0));
    });

  const all = words(query);
  const meaningful = all.filter((word) => !STOP.has(word));
  const list = meaningful.length ? meaningful : all;
  let text: Map<number, number> | undefined;
  // Courses where every word so far is in the subject's name.
  let named: Set<number> | undefined;
  for (const word of list) {
    // A word's score in a course: its best match in each field, weighted and added up.
    const best = new Map<number, number[]>();
    for (const [found, quality] of matches(engine.vocab, word))
      engine.vocab.get(found)?.forEach((docs, field) => {
        for (const doc of docs) {
          const fields = best.get(doc) ?? [0, 0, 0];
          fields[field] = Math.max(fields[field], quality);
          best.set(doc, fields);
        }
      });
    const next = new Map<number, number>();
    const nextNamed = new Set<number>();
    for (const [doc, fields] of best)
      if (!text || text.has(doc)) {
        next.set(
          doc,
          (text?.get(doc) ?? 0) +
            fields.reduce((sum, q, field) => sum + q * WEIGHT[field], 0),
        );
        if (fields[1] && (!named || named.has(doc))) nextNamed.add(doc);
      }
    text = next;
    named = nextNamed;
    if (!text.size) break;
  }
  // A code match keeps code order, so words don't add to it.
  for (const [doc, score] of text ?? [])
    if (!scores.has(doc))
      scores.set(
        doc,
        score +
          (named?.has(doc)
            ? SUBJECT + (list.length >= engine.names[doc] ? WHOLE_SUBJECT : 0)
            : 0),
      );

  const { codes, levels } = engine;
  const tie = (a: number, b: number) =>
    Number(offered(codes[b])) - Number(offered(codes[a])) ||
    levels[a] - levels[b];
  return [...scores]
    .sort(([a, x], [b, y]) => y - x || (x < CODE ? tie(a, b) : 0) || a - b)
    .map(([doc]) => codes[doc]);
}
