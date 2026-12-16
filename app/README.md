# app/

The Preact app. The design lives in `uvic-course-planner/base` (TASTE.md, DESIGN.md, NOTES.md and the labs); this code
ports it. Read TASTE.md before changing how anything looks or moves.

## Map

| Module | What |
| --- | --- |
| `main.tsx` | Entry: fonts, tokens, `start()`, the router. |
| `shell.tsx` / `shell.css` | The frame. Wide (≥1000px): sidebar (wordmark, search bar, panel) beside the week. Narrow: the phone week full screen, the search bar docked at the bottom, the panel in a tray above the dock. |
| `routes/` | Panel content per route: `explore.tsx` (`/`), `search.tsx` (`/search`, results as you type), `course.tsx` (`/course/:code`, the course page and adding it), `register.tsx` (`/register`: CRNs to copy, change or remove a course). |
| `search.ts` | Course search, pure and tested: `engine(index, extra?)` builds it, `search(engine, query, offered)` ranks codes (code prefix, then subject name, title, description; one typo forgiven). |
| `week-flow.tsx` | The week's trays on the store: `tapBlock` (clash or class tray), `openClass`, the dip and Done, `removeCourse`/`undoRemove`, `missing` types, and `WeekTrays`/`WeekNotice` for the shell to place. |
| `store.ts` | Signals: `term`, `terms`, `picks` (per term), `sections`, `query`; computed `entries`, `termSections`, `weekBlocks`, `weekClashes`; `setEntries()`, `loadTerm(code)`. Saved in localStorage under `courseflow:v1`. |
| `data.ts` | Lazy, cached fetches of `public/data`: `loadTerms`, `loadIndex`, `loadSearch` (subject names and description words), `loadSections(term)`, `loadCourse(code)`. |
| `schedule.ts` | Every scheduling rule, pure and tested: `add`, `addCourse` (on sections that fit), `remove`, `putBack` (undo a remove), `withChoice`, `rowChoice`, `wouldClash` (swap a section, link groups respected), `onWeek`, `blocks`, `clashes`, `fits`, `rows`, `easiest`, `missingTypes`, `registration` (the CRN list). |
| `format.ts` | `termName`, `DAYS`, `column`, `dayNames`, `time`/`half`/`span` ("2:30 – 3:20pm"). |
| `dates.ts` | `YYYY-MM-DD` helpers. |
| `base.css` | Tokens: ground, three inks, font, press curve. |
| `components/` | The design system: `course-row`, `search-bar`, `week` (desktop, plus `COLORS`, `tint`, `weekEvents`, `land`), `phone-week`, `tray`, `tray-views` (`ClashView`, `ClassView`, `DipBar`), `motion.ts` (springs). |

## Conventions

- **Data.** Course codes are stored as UVic writes them (`CSC225`, `ED-D101`); show them with `displayCode()` from
  `catalog/codes.ts`. Days are Banner's, 0 = Sunday; `column(day)` gives the week's column (0 = Monday). Times are
  minutes after midnight. Terms always carry their year: `termName("202701")` is "Spring 2027".
- **State.** Read signals in components (`entries.value`); change picks only through `setEntries(f(entries.value, …))`
  with a function from `schedule.ts`. Never put scheduling logic in a component: add it to `schedule.ts` with a test.
- **Clashes** come from `weekClashes` (exact minutes and real dates), never from blocks overlapping on screen.
  `weekEvents()` matches clashes to blocks by identity, so pass it `weekBlocks.value` and `weekClashes.value` together.
- **Routes.** The week is never a route; `/week` redirects to `/`. Add a panel by adding a `<Route>` in `Panel`
  (`shell.tsx`) and a file in `routes/`. On a phone any route but `/` opens the panel tray; set its `depth` so forward
  slides left and back slides right.
- **Components.** One `.tsx` and one `.css` per component in `components/`, the CSS imported by the component. Plain
  CSS with the tokens in `base.css`, no Tailwind (it's installed, unused). A new value needs a reason (TASTE.md).
- **Motion.** Use the named springs in `components/motion.ts`: `ARRIVE` (everyday, what arrives), `LEAVE` (what leaves
  or slides, no bounce), `DELIGHT` (a clash fixed, a course landing). Animate with `go()` and CSS transitions with
  `glide()`/`MOVE`, which both honour reduced motion; add a `prefers-reduced-motion` block for CSS transitions.
- **Press states** on anything tappable: shrink to 0.98 (wide) or 0.94–0.96 (small) on `:active`, 200ms
  `var(--press-ease)` back.

## Still to build (TODOs in the code)

- `TODO(explore)` the Explore home.
- The term switcher's saving UX, and one-time meetings (`once()`, off the typical week; Register says "not on the
  week" but not their date).
- The real logo; the wordmark in `shell.tsx` is a placeholder.
