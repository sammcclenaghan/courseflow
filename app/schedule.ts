// A student's week for one term, as plain data: which sections they picked for
// each course, where those meet, what clashes and how to fix it. No signals or
// DOM here, so every rule is tested in plain Node (schedule.test.ts). Days are
// Banner's, 0 = Sunday … 6 = Saturday; times are minutes after midnight.
import type { Section, TermSections } from "../catalog/terms.ts";
import { dayNumber } from "./dates.ts";

/** A course in a week: its picked sections' CRNs and its calendar colour. */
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
export const lead = (sections: Section[]) => sections[0].type;

const goesWith = (section: Section, lecture: Section) =>
  !section.group || section.group === lecture.group;

/** The lowest section of each type that goes with the lowest one overall. */
export function lowestSections(sections: Section[]): Section[] {
  const picks = new Map<string, Section>();
  for (const section of sections)
    if (goesWith(section, sections[0]) && !picks.has(section.type))
      picks.set(section.type, section);
  return [...picks.values()];
}

/** A week with a course added, on its lowest sections and the first free colour. */
export function add(
  entries: Entry[],
  code: string,
  sections: Section[],
): Entry[] {
  if (entries.some((entry) => entry.code === code) || !sections.length)
    return entries;
  const crns = lowestSections(sections).map((section) => section.crn);
  return [...entries, { code, crns, color: freeColor(entries) }];
}

/** The lowest colour no course in the week has. */
function freeColor(entries: Entry[]) {
  const taken = (color: number) => entries.some((e) => e.color === color);
  let color = 0;
  while (taken(color)) color++;
  return color;
}

export const remove = (entries: Entry[], code: string) =>
  entries.filter((entry) => entry.code !== code);

/**
 * A week with the entry `from` (by identity) swapped for `to`, the rest as they are: how a preview goes on and comes
 * off one course without touching anything else changed meanwhile. A week without `from` stays as it is.
 */
export const swap = (entries: Entry[], from: Entry, to: Entry) =>
  entries.map((entry) => (entry === from ? to : entry));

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
 * A week after choosing a section: it replaces the pick of its type. A new
 * lecture keeps the picks that still go with it and drops the rest, to be
 * picked again, so nothing is ever chosen for you. A choice that can't be
 * made leaves the week as it was.
 */
export function withChoice(
  entries: Entry[],
  code: string,
  choice: Section,
  sections: TermSections,
): Entry[] {
  return entries.map((entry) => {
    if (entry.code !== code) return entry;
    const picks = picked(entry, sections);
    if (!canChoose(choice, picks, sections[code])) return entry;
    const kept = picks.filter(
      (pick) =>
        pick.type !== choice.type &&
        (choice.type !== lead(sections[code]) || goesWith(pick, choice)),
    );
    return { ...entry, crns: [...kept, choice].map((s) => s.crn) };
  });
}

/**
 * The section to pick from a row of same-time sections: the one already
 * picked, or else the first that goes with the picks. Undefined when none
 * can be chosen (a lab of another lecture's group).
 */
export const rowChoice = (row: Section[], picks: Section[], all: Section[]) =>
  row.find((s) => picks.some((pick) => pick.crn === s.crn)) ??
  row.find((s) => canChoose(s, picks, all));

/** The types the lecture's group has that nothing is picked for yet. */
export function missingTypes(picks: Section[], sections: Section[]): string[] {
  const lecture = picks.find((pick) => pick.type === lead(sections));
  if (!lecture) return [lead(sections)];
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
 * Whether a section shows on the Mon–Fri week: it has a timed weekday meeting
 * that repeats. TBA, online-only, weekend and one-day sections don't, so the
 * app lists them elsewhere.
 */
export const onWeek = (section: Section) =>
  section.meetings.some(
    (m) =>
      m.time &&
      m.startDate !== m.endDate &&
      m.days.some((d) => d >= 1 && d <= 5),
  );

/** Whether a block meets on just one date, like a single evening lab. */
export const once = (block: Block) => block.startDate === block.endDate;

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

/** Whether a week is free of clashes involving `code`. */
const clear = (entries: Entry[], sections: TermSections, code: string) =>
  !touches(blocks(entries, sections), (block) => block.code === code);

/**
 * A week with a course added on sections that fit it: the first lecture (in section order) whose link group can be
 * filled, type by type, with sections that clash with nothing, each type's first that fits. When nothing fits,
 * the lowest sections, as add() picks them. With a `choice`, that section stays and the rest are filled around it.
 */
export function addCourse(
  entries: Entry[],
  code: string,
  sections: TermSections,
  choice?: Section,
): Entry[] {
  const list = sections[code] ?? [];
  if (entries.some((entry) => entry.code === code) || !list.length)
    return entries;
  const color = freeColor(entries);
  const leading = lead(list);
  const lectures = list.filter(
    (s) =>
      s.type === leading &&
      (!choice ||
        (choice.type === leading ? s === choice : goesWith(choice, s))),
  );
  const fill = (lecture: Section, fit: boolean) => {
    const picks = choice && choice !== lecture ? [lecture, choice] : [lecture];
    const week = () => [
      ...entries,
      { code, crns: picks.map((p) => p.crn), color },
    ];
    const types = new Set(
      list.filter((s) => goesWith(s, lecture)).map((s) => s.type),
    );
    for (const type of types) {
      if (picks.some((p) => p.type === type)) continue;
      const options = list.filter(
        (s) => s.type === type && goesWith(s, lecture),
      );
      const pick = fit
        ? options.find((s) => {
            picks.push(s);
            const ok = clear(week(), sections, code);
            picks.pop();
            return ok;
          })
        : options[0];
      if (!pick) return undefined;
      picks.push(pick);
    }
    return !fit || clear(week(), sections, code) ? week() : undefined;
  };
  for (const lecture of lectures) {
    const next = fill(lecture, true);
    if (next) return next;
  }
  return (lectures[0] && fill(lectures[0], false)) || entries;
}

/**
 * Whether picking `section` would put it in a clash: chosen in place of its type's pick if the course is in the
 * week (as withChoice() would), or on its own if not.
 */
export function wouldClash(
  entries: Entry[],
  sections: TermSections,
  code: string,
  section: Section,
): boolean {
  const trial = entries.some((entry) => entry.code === code)
    ? withChoice(entries, code, section, sections)
    : [...entries, { code, crns: [section.crn], color: freeColor(entries) }];
  return touches(
    blocks(trial, sections),
    (block) => block.section.crn === section.crn,
  );
}
