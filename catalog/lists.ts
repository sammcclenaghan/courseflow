// The Explore home's lists: each a plain title, a line about it, a rule every
// course in it must meet, and the courses picked for it, by hand, for range.
// catalog/explore.ts checks every pick against its rule for each term and
// keeps those that hold. No list depends on seats, which change by the hour.
import type { Section } from "./terms.ts";

/** What a rule knows about a course. */
export type Facts = {
  code: string;
  title: string;
  subject: string;
  /** 100 for CSC110, 200 for ED-D219. */
  level: number;
  /**
   * No prerequisites, pre-or-corequisites or corequisites at all (so no year
   * standing either), and no note restricting who can register.
   */
  open: boolean;
};

export type List = {
  id: string;
  title: string;
  about: string;
  /** Whether a course belongs, given its sections in the term (none if it isn't offered). */
  rule: (course: Facts, sections: Section[]) => boolean;
  picks: string[];
};

/** Lecture-type sections, Banner's names for them. */
const LECTURE = new Set(["Lecture", "Lecture Topic"]);
const FRIDAY = 5; // Banner's days: 0 = Sunday
const EVENING = 17 * 60;

export const level = (code: string) => Number(code.match(/\d/)?.[0] ?? 0) * 100;

/** Notes that limit who can register, so a course with no prerequisites still isn't open to all. */
export const RESTRICTED =
  /restricted to|permission of|admission to|open only to|only open to|limited to students|by audition/i;

const offered = (sections: Section[]) => sections.length > 0;

/** Every section meets on set days, and none on a Friday. */
export const fridayFree = (sections: Section[]) =>
  offered(sections) &&
  sections.every(
    (s) =>
      s.meetings.length > 0 &&
      s.meetings.every((m) => m.days.length > 0 && !m.days.includes(FRIDAY)),
  );

/** A lecture section whose every meeting starts at 5pm or later. */
export const evening = (sections: Section[]) =>
  sections.some(
    (s) =>
      LECTURE.has(s.type) &&
      s.meetings.length > 0 &&
      s.meetings.every(
        (m) => m.days.length > 0 && m.time !== null && m.time.start >= EVENING,
      ),
  );

/** Every section is fully online. */
export const online = (sections: Section[]) =>
  offered(sections) && sections.every((s) => s.delivery === "Fully Online");

/** Every section is a lecture that meets once a week, in one block. */
export const onceAWeek = (sections: Section[]) =>
  offered(sections) &&
  sections.every(
    (s) =>
      LECTURE.has(s.type) &&
      s.meetings.length === 1 &&
      s.meetings[0].days.length === 1 &&
      s.meetings[0].time !== null,
  );

// Topics are for undergraduates: 500-level and up is graduate study.
const titled = (pattern: RegExp) => (c: Facts, sections: Section[]) =>
  c.level < 500 && offered(sections) && pattern.test(c.title);

export const LISTS: List[] = [
  {
    id: "first-year-open",
    title: "First year, no prerequisites",
    about: "100-level courses anyone can take.",
    rule: (c, s) => c.level === 100 && c.open && offered(s),
    picks: [
      "PHIL100",
      "ANTH100",
      "GEOG101A",
      "COM100",
      "EOS170",
      "WRIT100",
      "ECON104",
      "HINF130",
    ],
  },
  {
    id: "no-fridays",
    title: "No Friday classes",
    about: "First-year courses with no prerequisites, never on a Friday.",
    rule: (c, s) => c.level === 100 && c.open && fridayFree(s),
    picks: [
      "ASTR102",
      "PHIL103",
      "GEOG104",
      "HINF140",
      "MEDI100",
      "ENT100",
      "HSTR122",
      "THEA102",
      "MECH150",
      "HSTR131",
      "PSYC100A",
      "ENSH105",
    ],
  },
  {
    id: "evening",
    title: "Evening classes",
    about: "First- and second-year courses with a lecture at 5pm or later.",
    rule: (c, s) => c.level <= 200 && evening(s),
    picks: [
      "PSYC100A",
      "PHYS102A",
      "COM120",
      "COM250",
      "THEA150",
      "FA101",
      "ART155",
      "ATWP135",
      "PSYC100B",
      "ENT100",
      "PHYS111",
      "MECH150",
    ],
  },
  {
    id: "online",
    title: "Fully online",
    about: "First- and second-year courses where every section is online.",
    rule: (c, s) => c.level <= 200 && online(s),
    picks: [
      "CS101",
      "HSTR101G",
      "LING181",
      "PAAS254",
      "SOCI202",
      "HLTH252",
      "EDCI136",
      "CNPY277",
      "ANTH150",
      "AHVS120",
      "PHIL201",
      "CS102",
      "MUS107",
      "ED-D101",
      "GNDR200",
      "TCA210",
    ],
  },
  {
    id: "once-a-week",
    title: "Once a week",
    about: "No prerequisites, and every section meets one day a week.",
    rule: (c, s) => c.level <= 200 && c.open && onceAWeek(s),
    picks: [
      "SJS100",
      "WRIT109",
      "PAAS202",
      "PAAS252",
      "FRAN265",
      "CE200",
      "ENGR130",
      "SPAN185",
      "EPHE122",
      "ART103",
      "IS100",
    ],
  },
  {
    id: "second-year-open",
    title: "Second year, no prerequisites",
    about: "200-level courses anyone can take.",
    rule: (c, s) => c.level === 200 && c.open && offered(s),
    picks: [
      "PHIL201",
      "ANTH215",
      "LING274",
      "POLI240",
      "SOCI206",
      "ANTH251",
      "GRS250",
      "HSTR230A",
      "GRS200",
      "PHIL225",
      "HLTH251",
      "ES200",
    ],
  },
  {
    id: "languages",
    title: "Start a language from zero",
    about: "First courses in a language, with no prerequisites.",
    rule: (c, s) =>
      c.level === 100 &&
      c.open &&
      offered(s) &&
      /Beginn|Introductory|Sign Language I$/.test(c.title),
    picks: [
      "ASL100A",
      "SPAN100A",
      "ITAL100A",
      "GMST101",
      "SLST101",
      "PAAS136",
      "PAAS116",
      "LATI125",
      "PAAS138",
      "SLST111",
      "PAAS118",
      "GREE125",
    ],
  },
  {
    id: "ocean",
    title: "The ocean",
    about: "The sea, from biology to history to engineering.",
    rule: titled(/ocean|marine|\bsea\b|coast/i),
    picks: [
      "EOS110",
      "BIOL319",
      "EOS350",
      "ES345",
      "GEOG353",
      "MECH446",
      "IS100",
      "EOS311",
      "EOS314",
      "MRNE437",
      "EOS312",
      "BIOL466",
    ],
  },
  {
    id: "food",
    title: "Food",
    about: "What we eat, through history, culture, health and ecology.",
    rule: titled(/\bfood|nutrition/i),
    picks: ["HSTR101F", "ANTH202", "GNDR201", "EPHE155", "BIOL468", "EPHE455"],
  },
  {
    id: "film",
    title: "Film, across campus",
    about: "Film courses from different departments.",
    rule: titled(/\bfilm|cinema/i),
    picks: [
      "AHVS295A",
      "MUS109",
      "GRS204",
      "GNDR244",
      "SPAN185",
      "ANTH309",
      "ENSH326",
      "SLST450",
      "WRIT109",
      "AHVS295B",
      "AHVS370C",
      "AHVS370A",
      "GNDR340",
    ],
  },
  {
    id: "bc",
    title: "British Columbia",
    about: "The province's land, wildlife, history and art.",
    rule: titled(/British Columbia|Pacific Northwest/),
    picks: ["ES361", "GEOG309", "HSTR324B", "BIOL329", "AHVS385A", "GEOG438"],
  },
  {
    id: "climate",
    title: "Climate change, many ways in",
    about: "Climate from physics, policy, sociology and more.",
    rule: titled(/climate/i),
    picks: [
      "EOS130",
      "TCA210",
      "EOS365",
      "ER339",
      "SOCI437",
      "GEOG489",
      "PHYS433",
      "EOS220",
      "EOS261",
    ],
  },
  {
    id: "mind",
    title: "Mind and brain",
    about: "How minds work, from psychology, philosophy and biology.",
    rule: titled(/mind|brain|neuro/i),
    picks: ["PSYC251", "PHIL260", "BIOL367", "PSYC351C", "PHIL362", "PSYC351B"],
  },
  {
    id: "ancient",
    title: "The ancient and medieval world",
    about: "Greece, Rome, the Vikings and the Middle Ages.",
    rule: titled(
      /ancient|\bgreeks?\b|\bromans?\b|viking|middle ages|mythology/i,
    ),
    picks: [
      "GRS101",
      "GRS102",
      "GRS200",
      "PHIL207A",
      "MEDI200",
      "ANTH398",
      "GRS342",
      "GREE125",
      "GRS300",
      "GRS304",
      "LATI310",
      "GRS335",
      "MEDI100",
    ],
  },
  {
    id: "indigenous",
    title: "Indigenous perspectives",
    about: "First- and second-year courses across departments.",
    rule: (c, s) => c.level <= 200 && titled(/indigenous/i)(c, s),
    picks: [
      "IS101",
      "IS201",
      "HLTH253",
      "ENSH255",
      "POLI263",
      "ANTH201",
      "CYC250",
      "ED-D219",
      "IS100",
    ],
  },
  {
    id: "ethics",
    title: "Ethics, field by field",
    about: "Ethics in computing, medicine, business and more.",
    rule: titled(/ethic/i),
    picks: ["CSC120", "PHIL219", "PHIL331", "COM292", "ADMN422", "ER314"],
  },
  {
    id: "music",
    title: "Music anyone can take",
    about: "Listening, history, technology and choir, with no prerequisites.",
    rule: (c, s) =>
      c.subject === "MUS" && c.level <= 200 && c.open && offered(s),
    picks: [
      "MUS107",
      "MUS116",
      "MUS117",
      "MUS207",
      "MUS111",
      "MUS180E",
      "MUS109",
      "MUS105",
    ],
  },
];

/** A list shows in a term only with at least MIN of its picks, and at most MAX. */
export const MIN = 4;
export const MAX = 8;
