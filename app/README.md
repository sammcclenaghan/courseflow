# app/

The Preact app: a sidebar for finding courses and choosing sections beside the week's calendar; under 640px, the phone
layout (the calendar full screen, the course flow in a tray over it). How it looks and moves is defined by
[`GUI.md`](../GUI.md) and `gui/theme.css`; read GUI.md before changing any UI.

## Map

| Module | What |
| --- | --- |
| `main.tsx` | Entry: styles, render, and (dev only) the Tint theme editor from `gui/`. |
| `index.css` | Tailwind, the theme, and the app's own utilities: `event` (a class's colours), `event-text`, the tray, swap, pop and landing animations. |
| `app.tsx` | `App`: where the flow is (`View`), the week on show, the preview and the landing pop, over the store's term and schedules; the flow's rules (`go`, `commit`, `move`, `remove`, `edit`); where focus goes as the flow's pages change, Esc and ⌘K; `Live` (what screen readers hear, from `announce.ts`) and `Pill` (Undo, Try again, storage refused); laid out wide or phone. |
| `components/calendar.tsx` | `Calendar`: the wide week, with the week header and the Weeks popover. Plain props (`CalendarProps`). |
| `components/phone-calendar.tsx` | `PhoneCalendar`: the phone week, swiped between weeks, with the Weeks tray (term and week), the search page and the way to the CRNs (marked while the schedule has a conflict). Plain props (`PhoneCalendarProps`). |
| `components/event.tsx` | `EventText` (a class's code, section and time) and `Landing` (the splash when a section lands), shared by both calendars. |
| `components/course-list.tsx` | `CourseList` (term select, search field, the term's courses a page at a time, loading and "Try again", each course on the schedule marked On schedule or Conflict; on a phone its `part`s are placed by the phone calendar). |
| `components/tray.tsx` | `Tray`: the course page, then one page per section choice, with live seats; on a phone, the tray's morph between them. `When` (a section's times as lines). A section that would meet another is marked Conflict. |
| `components/register.tsx` | `Register`: the term's courses with every picked section's CRN to copy (all, or one), what a course still needs, and the sections that aren't on the week (online, no set time, weekend). The gate: with a conflict or a section still to choose, Copy refuses and says why. Shown in a `Sheet`. |
| `components/sheet.tsx` | `Sheet`: a dialog that rises over the whole app while the app steps back; on a phone its handle drags it away. |
| `components/register-bar.tsx` | `RegisterBar`: the wide sidebar's way to Register, with a decorative fan of cards in the schedule's colours. |
| `components/status.tsx` | The status pills, `OnSchedule` and `Conflict`, and their round `Mark`. |
| `components/empty-week.tsx` | `EmptyWeek`: what a term with no courses says over the calendar, with the way to the search. |
| `components/round-button.tsx` | The round back / close button. |
| `components/ui/` | The theme's primitives, on Base UI: `badge`, `button`, `icon`, `input`, `popover`, `scroll-area`, `select`, `tooltip`. |
| `courses.ts` | The catalogue for the UI: `offered` (the term's courses), `find(query)` (through `search.ts`), `title`, `warmSearch`, and the hooks `useCourse` (description) and `useSeats`. |
| `plan.ts` | `View` and `Open`: the list, a course, a section choice (a draft `Entry` and the type being chosen). |
| `events.ts` | The calendars' `WeekEvent`: `event()` (from a `Card` of `schedule.ts`), `place()` (where each sits in its day, on the hours given), `hourRows`. |
| `layout.ts` | Pure and tested: `lanes` and `stack` (how classes at the same time share a day). |
| `tones.ts` | `TONES` (course colours, by an entry's `color`) and `PREVIEW`. |
| `cn.ts` | `cn()`: clsx + tailwind-merge, taught the theme's scales. |
| `store.ts` | Signals: `term`, `terms`, `picks` (per term), `sections`, `index`; computed `entries`, `termSections`, `termSpan` (the term's real dates and weeks), `termBlocks`, `termClashes`, `termConflicts` (what every Conflict mark and Register's gate read); `place(entry, to?, from?)` (add, change, or move between terms), `drop(code)`, `setEntries()`; `offered(code)` with `loadEveryTerm()`, `loadTerm(code)`; `undoable()` and `notice` (the undo on offer); `failed`/`retry()`; `saved` (storage works). Saved in localStorage under `courseflow:v1` (the shape the first site saved, so old plans open), kept in step across tabs. |
| `data.ts` | Lazy, cached fetches of `public/data`: `loadTerms`, `loadIndex`, `loadSearch`, `loadSections(term)`, `loadCourse(code)` / `peekCourse`, `loadExplore` (no screen uses it yet). |
| `seats.ts` | `loadSeats(term, course)`: live seats from the worker, or "unknown" (always, in local dev). |
| `schedule.ts` | Every scheduling rule, pure and tested. Choosing: `steps`, `options` (the sections that go with the picks, link groups respected), `choices` (the real choices), `nextStep`, `choose`/`withChoice`, `settle` (fills in what's no choice), `missingTypes`, `picked`. The schedule: `put`, `remove`, `freeColor`. Drawing: `blocks` (all term), `week(blocks, monday)` (what meets in one real week), `hours`, `onWeek`. Clashes (exact minutes and real dates): `clashes`, `clashesOf`, `conflicts` (the count and the marks, from one answer), `wouldClash`, `clashesWith` (what a section in the picker would meet), `fits`, `easiest`, `rows`. `registration` (the CRN list). |
| `weeks.ts` | A term's teaching weeks from its own sections, pure and tested: `span(sections)`, `mondayOf`, `startWeek`. |
| `search.ts` | Course search, pure and tested: `engine(index, extra?)`, `search(engine, query, offered)`. |
| `format.ts` | `termName`, `DAYS`, `column`, `days` ("Mon & Thu"), `clock` ("2:30"), `range` ("2:30 – 3:20 PM"), `weekLabel`, `join`, `aType`, `when` (a section's meetings as lines, with dates for one-time and part-term ones), `NO_TIME`/`noTime`. |
| `dates.ts` | `YYYY-MM-DD` helpers: `dayNumber`, `addDays`, `monday`, `today`, `formatDate`. |
| `announce.ts` | What screen readers hear when the schedule changes, pure and tested. |

## Conventions

- **React libraries on Preact.** Base UI is written for React; `vite.config.ts` aliases `react` and
  `react-dom` to `preact/compat` (and `tsconfig.json` does the same for types). App code imports from `preact`,
  `preact/hooks` and, for what only compat has, `preact/compat`. Events are the DOM's: `onInput`, `onDblClick`.
- **Styling.** Tailwind classes on the theme's tokens, merged with `cn()`. Never hard-code a colour, size or duration
  the theme has. Text that sits side by side (`{n} {unit}`) stays as separate nodes where it was: one string kerns
  differently.
- **The calendars take plain props** (`span`, `week`, `hours`, `events`, …, and `today` to pin the date), so they
  can be rendered and tested alone.
- **Tests.** Logic is tested in plain Node (`*.test.ts`). The calendars are tested as rendered, with Preact Testing
  Library in jsdom (`components/*.test.tsx`, each opening with `// @vitest-environment jsdom`), through what a
  student or a screen reader meets: roles, names, and where a class is drawn against the hour labels
  (`components/calendar-harness.ts`). jsdom lays nothing out, so sizes, stacking as seen, scrolling and motion are
  checked in a browser. `vitest.config.ts` says how Base UI is kept on Preact there.
- **Data.** Course codes are stored as UVic writes them (`CSC225`, `ED-D101`); show them with `displayCode()`. Terms
  are codes (`202609`); show them with `termName()`. Days are Banner's, 0 = Sunday; a calendar column is 0 = Monday.
  Times are minutes after midnight. Sections are `catalog/terms.ts`'s `Section`, never display strings.
- **State.** The schedule lives in `store.ts`; change it with `place`, `drop` or `setEntries`. A course being chosen
  is a draft `Entry` in the `View`, not on the schedule until it's complete. Scheduling logic goes in `schedule.ts`
  with a test, never in a component.
- **Focus** follows the flow: a page that opens takes it (the sidebar, or the phone's tray), and closing gives it
  back to what opened the flow (a class on the week, the CRNs button, the search field). `app.tsx` does this once.
- **Undo, not "are you sure?".** A change that loses work goes through `undoable()`; the pill offers the Undo.
- **Motion** comes from the theme's tokens and `index.css`'s utilities (`anim-swap`, `anim-morph`, `anim-tray`,
  `anim-land`, `anim-pill-timed`, `ease-sheet`); reduced motion is handled there.

## What the week shows

Nothing about a term is typed in by hand. Its weeks come from its sections (`weeks.ts`): the earliest start and
latest end that at least 1% of its meetings share, so a practicum that runs into the next term doesn't stretch it.
Week 0 is the Monday on or before the first day of classes; the week view opens on today's week during the term,
and otherwise on the first week that starts on a day of classes (`startWeek`), so planning ahead shows a whole week.

- **A week shows what really meets that week** (`week(blocks, monday)`): a class appears on a day only if that day's
  date is within the meeting's own dates. A lab on single dates shows in those weeks and no others, a first-half
  class stops when it ends, and week 0 of a term that starts on a Wednesday has no Monday or Tuesday classes.
- **Link groups**: `options()` only offers the labs and tutorials that go with the picked lecture, `steps()` only the
  types that lecture has, and choosing another lecture drops the picks that don't go with it (the flow asks for them
  again before anything is saved). Nothing is chosen for the student except where there's one option (`settle`).
- **No set time**: a meeting without a time makes no block. Such sections, and weekend ones, are on the CRN list
  (`register.tsx`), which is also where a course with nothing on the week is opened from.
- **Hours**: 8 AM to 8 PM, or longer when a class on the schedule (or a section of the course being chosen) runs
  later; the phone adds an hour above and runs to 10 PM at least.
- **Saved picks that are gone**: `picked()` returns only sections still offered, so a stale CRN shows on the CRN list
  as "Needs a lab", and a course with no sections this term as not offered.
- **Seats** come from `seats.ts` by term and course; "unknown" draws nothing. A waitlist shows first; a section with
  one can still be chosen.
- **Conflicts** aren't drawn on the week: classes at the same time lie side by side. A conflict is a pair of
  sections that ever meet at once (`conflicts()` in `schedule.ts`, exact to the minute and the date). Both sections
  say Conflict in the picker and in Register, their courses say it in the list, and Register won't copy the CRNs
  until there are none.
- Not known from the data: reading break and holidays (a class still shows in those weeks), and meetings outside
  the term's weeks (a handful of practicums; `when()` gives their dates).
