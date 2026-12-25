// A student's schedule for one term, as plain data: which sections they picked for each course, what there is to
// choose, where those meet in a real week, and what clashes. No signals or DOM here, so every rule is tested in
// plain Node (schedule.test.ts). Days are Banner's, 0 = Sunday … 6 = Saturday; times are minutes after midnight.
import type { Section, TermSections } from "../catalog/terms.ts";
import { dayNumber } from "./dates.ts";

/**
 * A course on a term's schedule: its picked sections' CRNs and its calendar colour (the UI's palette, taken modulo
 * its length). A course still being chosen is an Entry too, one that isn't on the schedule yet: start from
 * `{ code, crns: [], color }` and choose() into it. Entries are never changed in place.
 */
export type Entry = { code: string; crns: string[]; color: number };

/** One timed meeting of a picked section: a block on the week. */
export type Block = {
  code: string;
  color: number;
  section: Section;
  days: number[];
  start: number;
  end: number;
  startDate: string;
  endDate: string;
};

/** Two blocks that meet at once on at least one real date. */
export type Clash = {
  a: Block;
  b: Block;
  day: number;
  start: number;
  end: number;
};

/**
 * A course's leading type, the type of its first section (almost always
 * Lecture). Its link group decides which other sections go with it.
 */
export const lead = (sections: Section[]): string | undefined =>
  sections[0]?.type;

const goesWith = (section: Section, lecture: Section) =>
  !section.group || section.group === lecture.group;

/** The lowest colour no course on the schedule has, or `keep` (a moved course's own) while it's free. */
export function freeColor(entries: Entry[], keep?: number) {
  const taken = (color: number) => entries.some((e) => e.color === color);
  if (keep !== undefined && !taken(keep)) return keep;
  let color = 0;
  while (taken(color)) color++;
  return color;
}

/**
 * A schedule with this entry on it: in its own place if its course is there already (classes at the same time
 * stack in this order), or else at the end.
 */
export const put = (entries: Entry[], entry: Entry) =>
  entries.some((e) => e.code === entry.code)
    ? entries.map((e) => (e.code === entry.code ? entry : e))
    : [...entries, entry];

export const remove = (entries: Entry[], code: string) =>
  entries.filter((entry) => entry.code !== code);

/** An entry's sections that are still offered, in section order. */
export const picked = ({ code, crns }: Entry, sections: TermSections) =>
  (sections[code] ?? []).filter((section) => crns.includes(section.crn));

/** Any lecture can be chosen; anything else must go with the lecture. */
export function canChoose(
  choice: Section,
  picks: Section[],
  sections: Section[],
): boolean {
  if (choice.type === lead(sections)) return true;
  const lecture = picks.find((pick) => pick.type === lead(sections));
  return lecture !== undefined && goesWith(choice, lecture);
}

/**
 * The types to choose for a course, the leading one first: every type its sections have, or once a lecture is
 * picked, only the types that go with it (one lecture can come with a lab where another has a tutorial).
 */
export function steps(sections: Section[], picks: Section[] = []): string[] {
  const lecture = picks.find((pick) => pick.type === lead(sections));
  return [
    ...new Set(
      sections
        .filter((s) => !lecture || goesWith(s, lecture))
        .map((s) => s.type),
    ),
  ];
}

/**
 * The sections of one type that can be chosen with these picks, in section order: any lecture, and only the labs
 * and tutorials in the picked lecture's link group (none until a lecture is picked).
 */
export const options = (sections: Section[], type: string, picks: Section[]) =>
  sections.filter((s) => s.type === type && canChoose(s, picks, sections));

/**
 * An entry after choosing a section: it replaces the pick of its type. A new
 * lecture keeps the picks that still go with it and drops the rest, to be
 * picked again, so nothing is ever chosen for you. A choice that can't be
 * made leaves the entry as it was.
 */
export function choose(
  entry: Entry,
  choice: Section,
  sections: Section[],
): Entry {
  const picks = sections.filter((s) => entry.crns.includes(s.crn));
  if (!canChoose(choice, picks, sections)) return entry;
  const kept = picks.filter(
    (pick) =>
      pick.type !== choice.type &&
      (choice.type !== lead(sections) || goesWith(pick, choice)),
  );
  return { ...entry, crns: [...kept, choice].map((s) => s.crn) };
}

/** A schedule after choosing a section for one of its courses, as choose() does. */
export const withChoice = (
  entries: Entry[],
  code: string,
  choice: Section,
  sections: TermSections,
): Entry[] =>
  entries.map((entry) =>
    entry.code === code ? choose(entry, choice, sections[code] ?? []) : entry,
  );

/**
 * An entry with every type that has only one section to choose filled in, since that's no choice: what's still
 * missing afterwards (missingTypes) is what the student has to pick.
 */
export function settle(entry: Entry, sections: Section[]): Entry {
  for (;;) {
    const picks = sections.filter((s) => entry.crns.includes(s.crn));
    const only = missingTypes(picks, sections)
      .map((type) => options(sections, type, picks))
      .find((list) => list.length === 1);
    if (!only) return entry;
    entry = choose(entry, only[0], sections);
  }
}

/**
 * The types that are a real choice, in order: the ones with more than one section to choose from. Before a lecture
 * is picked its labs and tutorials aren't known, so every type with more than one section counts.
 */
export function choices(sections: Section[], picks: Section[]): string[] {
  const lecture = picks.some((pick) => pick.type === lead(sections));
  return steps(sections, picks).filter(
    (type) =>
      (lecture
        ? options(sections, type, picks)
        : sections.filter((s) => s.type === type)
      ).length > 1,
  );
}

/**
 * Where the choosing goes once `type` is chosen (or where it starts, with no `type`): the next real choice, or
 * undefined when the entry is complete and can go on the schedule. Changing one section (`editing`) asks only for
 * what the change left missing, like the lab of a new lecture. Give it a settled entry (settle()).
 */
export function nextStep(
  entry: Entry,
  sections: Section[],
  type?: string,
  editing = false,
): string | undefined {
  const picks = sections.filter((s) => entry.crns.includes(s.crn));
  const real = choices(sections, picks);
  const next = editing
    ? undefined
    : real[type === undefined ? 0 : real.indexOf(type) + 1 || real.length];
  return next ?? missingTypes(picks, sections)[0];
}

/** The types the lecture's group has that nothing is picked for yet. */
export function missingTypes(picks: Section[], sections: Section[]): string[] {
  const leading = lead(sections);
  if (leading === undefined) return []; // a course that's no longer offered has nothing to pick
  const lecture = picks.find((pick) => pick.type === leading);
  if (!lecture) return [leading];
  const needed = sections
    .filter((section) => goesWith(section, lecture))
    .map((section) => section.type);
  return [...new Set(needed)].filter(
    (type) => !picks.some((pick) => pick.type === type),
  );
}

/** Each entry's blocks, for the sections they came from: entries never change, so a trial week rebuilds only the one it changed. */
const built = new WeakMap<Entry, { sections: TermSections; blocks: Block[] }>();

/** Every timed meeting of a week's picked sections. TBA meetings have none. */
export function blocks(entries: Entry[], sections: TermSections): Block[] {
  return entries.flatMap((entry) => {
    const hit = built.get(entry);
    if (hit?.sections === sections) return hit.blocks;
    const list = picked(entry, sections).flatMap((section) =>
      section.meetings.flatMap(({ days, time, startDate, endDate }) =>
        time
          ? [
              {
                code: entry.code,
                color: entry.color,
                section,
                days,
                ...time,
                startDate,
                endDate,
              },
            ]
          : [],
      ),
    );
    built.set(entry, { sections, blocks: list });
    return list;
  });
}

/**
 * Whether a section ever shows on the Mon–Fri week: it has a timed weekday meeting. TBA, online-only and
 * weekend-only sections don't, so the app has to list them apart from the week (when() says what they are).
 */
export const onWeek = (section: Section) =>
  section.meetings.some((m) => m.time && m.days.some((d) => d >= 1 && d <= 5));

/** One class on one day of a real week: what the week view draws. */
export type Card = {
  block: Block;
  /** The week's column: 0 = Monday … 4 = Friday. */
  day: number;
  start: number;
  end: number;
};

/**
 * What really meets in the week that starts on `monday` ("YYYY-MM-DD"): each block on each of its weekdays whose
 * date that week is within the meeting's own dates. So a class on a single date shows in its week only, a
 * first-half class stops when it ends, and a term that starts on a Wednesday has no Monday classes in its first
 * week. Weekend meetings aren't on the Mon–Fri week (see onWeek).
 */
export function week(all: Block[], monday: string): Card[] {
  const first = dayNumber(monday);
  return all.flatMap((block) => {
    const from = dayNumber(block.startDate) - first;
    const to = dayNumber(block.endDate) - first;
    return block.days.flatMap((d) =>
      d >= 1 && d <= 5 && d - 1 >= from && d - 1 <= to
        ? [{ block, day: d - 1, start: block.start, end: block.end }]
        : [],
    );
  });
}

/**
 * The hours the week view needs for these blocks, as [first, last] minutes on the hour: 8am to 8pm, or longer when
 * a class starts earlier or ends later (evening classes run to 10pm), so no class is ever cut off.
 */
export function hours(all: Block[]): [number, number] {
  const first = Math.min(8 * 60, ...all.map((b) => b.start));
  const last = Math.max(20 * 60, ...all.map((b) => b.end));
  return [Math.floor(first / 60) * 60, Math.ceil(last / 60) * 60];
}

/** Whether both blocks' date ranges hold a real date that falls on `day`: the first such date is on or before the last shared one. */
function shareDate(a: Block, b: Block, day: number) {
  const from = dayNumber(a.startDate > b.startDate ? a.startDate : b.startDate);
  const to = dayNumber(a.endDate < b.endDate ? a.endDate : b.endDate);
  return from + ((day - ((from + 4) % 7) + 7) % 7) <= to;
}

/** Whether two blocks could clash: different sections at overlapping times. Cheap, so it goes before any date. */
const overlap = (a: Block, b: Block) =>
  a.section.crn !== b.section.crn && a.start < b.end && b.start < a.end;

/** Whether overlapping blocks both meet on `day`, on a real date. */
const meetOn = (a: Block, b: Block, day: number) =>
  b.days.includes(day) && shareDate(a, b, day);

/**
 * Every pair of blocks that meet at the same time on a real date. Exact to the
 * minute: a class ending at 10:20 fits one starting at 10:20. A first-half
 * class and a second-half class on the same slot don't clash.
 */
export function clashes(all: Block[]): Clash[] {
  const found: Clash[] = [];
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      if (!overlap(a, b)) continue;
      for (const day of a.days)
        if (meetOn(a, b, day))
          found.push({
            a,
            b,
            day,
            start: Math.max(a.start, b.start),
            end: Math.min(a.end, b.end),
          });
    }
  return found;
}

/**
 * Whether any block `mine` picks out clashes with another: what clashes() would find for them, without pairing up
 * the rest of the week, so trying many sections stays cheap.
 */
function touches(all: Block[], mine: (block: Block) => boolean) {
  return all.some(
    (a) =>
      mine(a) &&
      all.some(
        (b) => b !== a && overlap(a, b) && a.days.some((d) => meetOn(a, b, d)),
      ),
  );
}

/**
 * A course's clashes from `all`, once per pair of sections however many days they meet: `mine` is the course's
 * block, `other` what it meets against. Register lists them so a clash never reaches UVic unseen.
 */
export function clashesOf(code: string, all: Clash[]) {
  const seen = new Set<string>();
  return all.flatMap((clash) =>
    [
      [clash.a, clash.b],
      [clash.b, clash.a],
    ].flatMap(([mine, other]) => {
      const key = `${mine.section.crn} ${other.section.crn}`;
      if (mine.code !== code || seen.has(key)) return [];
      seen.add(key);
      return [{ clash, mine, other }];
    }),
  );
}

/** Whether a course's picked section of `type` clashes with nothing. */
export function fits(
  entries: Entry[],
  sections: TermSections,
  code: string,
  type: string,
): boolean {
  return !touches(
    blocks(entries, sections),
    (block) => block.code === code && block.section.type === type,
  );
}

/**
 * A course's sections of one type, one row per time: sections that meet at
 * exactly the same times on the same dates share a row, in section order.
 * Alternate-week labs meet on different dates, so each is its own choice.
 */
export function rows(sections: Section[], type: string): Section[][] {
  const slot = (s: Section) =>
    JSON.stringify(
      s.meetings.map(({ days, time, startDate, endDate }) => [
        days,
        time,
        startDate,
        endDate,
      ]),
    );
  return [
    ...Map.groupBy(
      sections.filter((s) => s.type === type),
      slot,
    ).values(),
  ];
}

/** Monday-first: Monday 0 … Sunday 6, so a week sorts the way it reads. */
const weekOrder = (day: number) => (day + 6) % 7;

/**
 * The easiest fix for a clash: another section of either class that clashes
 * with nothing. A lab or tutorial comes before a lecture (one class moves, not
 * three, and its lab picks stay), then the earliest in the week. Only sections
 * that keep every other pick and have a set time count, so the fix is one
 * honest move. Undefined when nothing fits.
 */
export function easiest(
  entries: Entry[],
  sections: TermSections,
  clash: Clash,
): { code: string; section: Section } | undefined {
  const candidates = [clash.a, clash.b].flatMap(({ code, section: now }) => {
    const entry = entries.find((e) => e.code === code);
    if (!entry) return [];
    const picks = picked(entry, sections);
    return rows(sections[code], now.type).flatMap((row) => {
      if (row.some((s) => entry.crns.includes(s.crn))) return [];
      const section = row.find((s) => canChoose(s, picks, sections[code]));
      const first = section?.meetings.find((m) => m.time);
      if (!section || !first?.time) return [];
      const next = withChoice(entries, code, section, sections);
      const kept = next.find((e) => e.code === code)?.crns.length;
      if (kept !== entry.crns.length) return [];
      if (!fits(next, sections, code, now.type)) return [];
      return [
        {
          code,
          section,
          isLead: section.type === lead(sections[code]),
          day: Math.min(...first.days.map(weekOrder)),
          start: first.time.start,
        },
      ];
    });
  });
  candidates.sort(
    (x, y) =>
      Number(x.isLead) - Number(y.isLead) || x.day - y.day || x.start - y.start,
  );
  const best = candidates[0];
  return best && { code: best.code, section: best.section };
}

/** What to type into UVic's registration: each picked section's CRN, in order. */
export function registration(entries: Entry[], sections: TermSections) {
  return entries.flatMap((entry) =>
    picked(entry, sections).map((section) => ({
      code: entry.code,
      type: section.type,
      number: section.number,
      crn: section.crn,
    })),
  );
}

/**
 * The week with `section` picked: chosen in place of its type's pick if the course is in the week (as withChoice()
 * would), or on its own if not.
 */
const tried = (
  entries: Entry[],
  sections: TermSections,
  code: string,
  section: Section,
): Entry[] =>
  entries.some((entry) => entry.code === code)
    ? withChoice(entries, code, section, sections)
    : [...entries, { code, crns: [section.crn], color: freeColor(entries) }];

/** Whether picking `section` would put it in a clash, in the week tried() makes of it. */
export function wouldClash(
  entries: Entry[],
  sections: TermSections,
  code: string,
  section: Section,
): boolean {
  return touches(
    blocks(tried(entries, sections, code, section), sections),
    (block) => block.section.crn === section.crn,
  );
}

/**
 * What picking `section` would put it in a clash with, once per section it would meet: wouldClash() with the
 * reasons, for a picker to mark the section and say why. A course still being chosen counts with what it has so
 * far if it's among `entries` (put() it there).
 */
export function clashesWith(
  entries: Entry[],
  sections: TermSections,
  code: string,
  section: Section,
) {
  const all = clashes(
    blocks(tried(entries, sections, code, section), sections),
  );
  return clashesOf(code, all).filter((c) => c.mine.section.crn === section.crn);
}

/**
 * A schedule's conflicts, as the app counts and marks them. Everything that says "conflict" reads this one answer,
 * so the count, the marks and what stops registration can't disagree:
 * - one conflict is a pair of sections that ever meet at once, however many days they share: `count` of them;
 * - both sections of a pair are in it, so each is marked: `of` has what a section (by CRN) meets;
 * - a course is marked when any of its sections is: `courses`.
 * So one conflict marks two sections, in one course (a lecture and its own lab) or in two.
 */
export function conflicts(all: Clash[]) {
  const courses = new Set(all.flatMap((clash) => [clash.a.code, clash.b.code]));
  const sides = [...courses].flatMap((code) => clashesOf(code, all));
  return {
    count: sides.length / 2, // each pair is listed from both of its sections
    courses,
    of: Map.groupBy(sides, (side) => side.mine.section.crn),
  };
}
