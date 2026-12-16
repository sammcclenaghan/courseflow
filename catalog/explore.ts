// Builds public/data/explore.json, the Explore home's lists, for each term
// with sections. Run after courses.ts and terms.ts. Fails on a pick that isn't
// in the catalogue or that meets its list's rule in no term, so a list never
// quietly shows a course it shouldn't.
import { readFileSync, writeFileSync } from "node:fs";
import { subject } from "./codes.ts";
import { type Facts, LISTS, level, MAX, MIN, RESTRICTED } from "./lists.ts";
import type { TermSections } from "./terms.ts";
import { paragraphs } from "./text.ts";

/** public/data/explore.json */
export type Explore = {
  /** Every listed course's title and the first sentence of its description. */
  courses: Record<string, { title: string; blurb: string }>;
  /** Each term's lists, holding only courses that meet the list's rule that term. */
  terms: Record<string, ExploreList[]>;
};
export type ExploreList = {
  id: string;
  title: string;
  about: string;
  courses: string[];
};

type RawCourse = {
  __catalogCourseId: string;
  title: string;
  description?: string;
  supplementalNotes?: string;
  preAndCorequisites?: string;
  preOrCorequisites?: string;
  corequisites?: string;
};

const raw: { courses: RawCourse[] } = JSON.parse(
  readFileSync("data/raw/courses.json", "utf8"),
);
const catalogue = new Map(raw.courses.map((c) => [c.__catalogCourseId, c]));
const terms: string[] = JSON.parse(
  readFileSync("public/data/terms.json", "utf8"),
);
const sections: Record<string, TermSections> = Object.fromEntries(
  terms.map((t) => [
    t,
    JSON.parse(readFileSync(`public/data/terms/${t}.json`, "utf8")),
  ]),
);

function facts(c: RawCourse): Facts {
  const code = c.__catalogCourseId;
  return {
    code,
    title: c.title.trim(),
    subject: subject(code),
    level: level(code),
    // The raw requisite HTML, not the parsed rules, so nothing that failed to
    // parse could pass for "no prerequisites".
    open:
      !c.preAndCorequisites?.trim() &&
      !c.preOrCorequisites?.trim() &&
      !c.corequisites?.trim() &&
      !RESTRICTED.test(c.supplementalNotes ?? ""),
  };
}

const errors: string[] = [];
const out: Explore = {
  courses: {},
  terms: Object.fromEntries(terms.map((t) => [t, []])),
};
for (const list of LISTS) {
  for (const code of list.picks) {
    const course = catalogue.get(code);
    if (!course) {
      errors.push(`${list.id}: ${code} isn't in the catalogue`);
      continue;
    }
    const f = facts(course);
    const holds = terms.filter((t) => list.rule(f, sections[t][code] ?? []));
    if (!holds.length) errors.push(`${list.id}: ${code} breaks the rule`);
    for (const t of holds) {
      const [first = ""] = paragraphs(course.description ?? "");
      out.courses[code] = {
        title: f.title,
        blurb: first.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? first,
      };
      let shown = out.terms[t].find((l) => l.id === list.id);
      if (!shown) {
        shown = {
          id: list.id,
          title: list.title,
          about: list.about,
          courses: [],
        };
        out.terms[t].push(shown);
      }
      shown.courses.push(code);
    }
  }
}
if (errors.length) throw new Error(errors.join("\n"));

for (const t of terms) {
  out.terms[t] = out.terms[t]
    .filter((l) => l.courses.length >= MIN)
    .map((l) => ({ ...l, courses: l.courses.slice(0, MAX) }));
  console.log(
    `${t}: ${out.terms[t].map((l) => `${l.id} ${l.courses.length}`).join(", ")}`,
  );
}
// Courses that ended up only in dropped lists aren't needed.
const kept = new Set(
  Object.values(out.terms).flatMap((lists) => lists.flatMap((l) => l.courses)),
);
for (const code of Object.keys(out.courses))
  if (!kept.has(code)) delete out.courses[code];
writeFileSync("public/data/explore.json", JSON.stringify(out));
