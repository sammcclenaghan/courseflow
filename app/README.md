# app/

The Preact app. The design lives in `uvic-course-planner/base` (TASTE.md, DESIGN.md, NOTES.md and the labs); this code
ports it. Read TASTE.md before changing how anything looks or moves.

## Map

| Module | What |
| --- | --- |
| `main.tsx` | Entry: fonts, tokens, `start()`, the router. |
| `shell.tsx` / `shell.css` | The frame. Wide (≥1000px): sidebar (wordmark, search bar, panel) beside the week. Narrow: the phone week full screen, the search bar docked at the bottom, and any other route as a full page over the week (`components/page.tsx`); on the search page the dock's field moves up under the title. |
| `routes/` | Panel content per route: `explore.tsx` (`/`; also `usePlace`, which keeps Explore's and a list's scroll and focus for when you come back), `search.tsx` (`/search`, results as you type), `course.tsx` (`/course/:code`, the course page and adding it), `list.tsx` (`/list/:id`, one of Explore's lists), `register.tsx` (`/register`: CRNs to copy, change or remove a course). |
| `search.ts` | Course search, pure and tested: `engine(index, extra?)` builds it, `search(engine, query, offered)` ranks codes (code prefix, then subject name, title, description; one typo forgiven). |
| `week-flow.tsx` | The week's trays on the store: `tapBlock` (clash or class tray), `openClass`, the dip and Done, `removeCourse` (undone through `store.undoable`; the course page's Remove uses it too, and its Add back is that undo), `undo` (lands what comes back), `landed`/`left` (courses blooming onto and fading off the week), `missing` types, and `WeekTrays`/`WeekNotice` for the shell to place. |
| `store.ts` | Signals: `term`, `terms`, `picks` (per term), `sections`; computed `entries`, `termSections`, `termSpan` (the term's real dates and weeks), `termBlocks`, `termClashes`; `draft(code)` (a course's entry, or a blank one to choose into), `place(entry, to?, from?)` (add, change, or move between terms), `drop(code)`, `setEntries()`; `offered(code)` with `loadEveryTerm()`, `loadTerm(code)`; `undoable()` and `notice` (the undo on offer); `failed`/`retry()` (data that didn't load); `saved` (storage works). Saved in localStorage under `courseflow:v1` (the shape the first site saved, so old plans open), kept in step across tabs. |
| `data.ts` | Lazy, cached fetches of `public/data`: `loadTerms`, `loadIndex`, `loadSearch` (subject names and description words), `loadSections(term)`, `loadCourse(code)` (fetched as a course link is pressed, so `peekCourse(code)` can draw its page whole on the tap), `loadExplore`. |
| `schedule.ts` | Every scheduling rule, pure and tested. Choosing: `steps` (the types to choose), `options` (the sections that go with the picks, link groups respected), `choose`/`withChoice`, `settle` (fills in what's no choice), `missingTypes`, `picked`. The schedule: `put`, `remove`, `freeColor`. Drawing: `blocks` (all term), `week(blocks, monday)` (what meets in one real week), `hours`, `onWeek`. Clashes (exact minutes and real dates): `clashes`, `clashesOf`, `wouldClash`, `fits`, `easiest`, `rows`. `registration` (the CRN list). |
| `announce.ts` | What screen readers hear when the week changes (adds, removes, clashes, a term switch), pure and tested. |
| `bento.ts` | Explore's layout, pure and tested: today's tiles (course tiles small / tall / feature, list folders) in grid order, seeded by date and term so it changes once a day. |
| `format.ts` | `termName`, `DAYS`, `column`, `days` ("Mon & Thu"), `clock` ("2:30"), `range` ("2:30 – 3:20 PM"), `weekLabel` ("Sep 28 – Oct 2"), `join`, `when` (a section's meetings as lines, with dates for one-time and part-term ones) and `NO_TIME`. |
| `dates.ts` | `YYYY-MM-DD` helpers: `dayNumber`, `addDays`, `monday`, `today`, `formatDate`. |
| `weeks.ts` | A term's teaching weeks from its own sections, pure and tested: `span(sections)` (first and last day of classes, week 0's Monday, how many weeks), `mondayOf`, `startWeek`. |
| `base.css` | Tokens: ground, three inks, font, press curve. |
| `components/` | The design system: `course-row`, `search-bar`, `week` (desktop, plus `COLORS`, `tint`, `weekEvents`, `land`), `phone-week`, `tray` (and `useSwap`, the slide and bloom between panels, which the desktop sidebar uses too), `page` (a phone's full pages, and `pageTurns`: the View Transitions crossfade between them, a tapped course row travelling into the course page's heading), `tray-views` (`ClashView`, `ClassView`, `DipBar`), `bento` (Explore's grid), `motion.ts` (springs), and the shell's own: `empty-week` (first run, and "Try again"), `start-over` (the plan's footer under Explore), `live` (the aria-live region). |

## Conventions

- **Data.** Course codes are stored as UVic writes them (`CSC225`, `ED-D101`); show them with `displayCode()` from
  `catalog/codes.ts`. Days are Banner's, 0 = Sunday; `column(day)` gives the week's column (0 = Monday). Times are
  minutes after midnight. Terms always carry their year: `termName("202701")` is "Spring 2027".
- **State.** Read signals in components (`entries.value`); change picks only through `setEntries(f(entries.value, …))`
  with a function from `schedule.ts`. Never put scheduling logic in a component: add it to `schedule.ts` with a test.
- **Clashes** come from `termClashes` (exact minutes and real dates, all term), never from blocks overlapping on
  screen: two classes can share a slot in one week's view and never meet (first half, second half).
- **Routes.** The week is never a route; `/week` redirects to `/`. Add a panel by adding a `<Route>` in `Panel`
  (`shell.tsx`) and a file in `routes/`. On a phone any route but `/` is a full page (title top left and ✕ top right;
  give a deeper page a `back` in `Phone` so ← shows top left instead). Small tasks on the week stay in trays.
- **Components.** One `.tsx` and one `.css` per component in `components/`, the CSS imported by the component. Plain
  CSS with the tokens in `base.css`, no Tailwind (it's installed, unused). A new value needs a reason (TASTE.md).
- **Motion.** Use the named springs in `components/motion.ts`: `ARRIVE` (everyday, what arrives), `LEAVE` (what leaves
  or slides, no bounce), `DELIGHT` (a clash fixed, a course landing), `TURN` (a phone's page changing, about a quarter
  second). Animate with `go()` and CSS transitions with `glide()`/`MOVE`, which both honour reduced motion; add a
  `prefers-reduced-motion` block for CSS transitions. Move things with transform and opacity only, so they run on the
  compositor: give `go()` a whole `transform` string (Motion runs `x`, `y` and `scale` in JS on the main thread), and
  move what's laid out with FLIP (measure once, `el.animate()` a translate with `timing()`), as the phone week's
  blocks do. A tray's height is the one layout animation left: a CSS transition, so it retargets from where it is.
- **Undo, not "are you sure?".** Wrap a change that loses work in `undoable("Week cleared", () => setEntries(…))`; the
  shell shows the Undo. Adds, removes and clashes are announced to screen readers for you (`announce.ts`).
- **Focus** uses `var(--focus)` (base.css), the muted-ink ring; `.sr-only` hides text from sight but not from screen
  readers.
- **Press states** on anything tappable: shrink to 0.98 (wide) or 0.94–0.96 (small) on `:active`, 200ms
  `var(--press-ease)` back.

## What the week shows

Nothing about a term is typed in by hand. Its weeks come from its sections (`weeks.ts`): the earliest start and
latest end that at least 1% of its meetings share, so a practicum that runs into the next term doesn't stretch it.
Week 0 is the Monday on or before the first day of classes; the week view opens on today's week during the term,
and otherwise on the first week that starts on a day of classes (`startWeek`), so planning ahead shows a whole week.

- **A week shows what really meets that week** (`week(blocks, monday)`): a class appears on a day only if that day's
  date is within the meeting's own dates. A lab on single dates shows in those weeks and no others, a first-half
  class stops when it ends, and week 0 of a term that starts on a Wednesday has no Monday or Tuesday classes.
- **Link groups**: `options()` only offers the labs and tutorials that go with the picked lecture, `steps()` only the
  types that lecture has, and choosing another lecture drops the picks that don't go with it (`missingTypes` says
  what to pick again). Nothing is ever chosen for the student except where there's one option (`settle`).
- **No set time**: a meeting without a time makes no block. A section with none at all gives `when()` no lines (say
  `NO_TIME`) and `onWeek()` false, as do weekend-only sections, so list those apart from the week.
- **Hours**: `hours(blocks)` is 8am to 8pm, or longer when a class runs later (many end at 9:20pm).
- **Saved picks that are gone**: `picked()` returns only sections still offered, so a stale CRN simply shows as a
  type in `missingTypes`, and a course with no sections this term has no steps at all.
- **Seats** aren't in the catalogue files: ask `seats.ts` by term and CRN, and expect "unknown".
- Not known from the data: reading break and holidays (a class still shows in those weeks), and meetings outside
  the term's weeks (a handful of practicums; `when()` gives their dates).

## Explore

Explore lives where the shell already puts the panel before a search, so there's no new place to learn: on a wide
screen the sidebar under the search bar (`/`, or `/search` with the field empty); on a phone, the search page that
opens when you tap the docked search, until you type. A folder opens `/list/:id` (a deeper page with ←; on a wide
screen the list has its own "← Explore"); a course opens `/course/:code`, and on a phone ← goes back to wherever it was opened from. The lists
come from `catalog/lists.ts` (rules and hand picks), built per term into `public/data/explore.json` by
`node catalog/explore.ts` (after `courses.ts` and `terms.ts`), which fails on a pick that breaks its rule.

## Still to build (TODOs in the code)

- One-time meetings (`once()`) stay off the week; `when()` names their dates, and Register lists their clashes.
- The real logo; the wordmark in `shell.tsx` is a placeholder.
