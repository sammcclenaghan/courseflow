# app/

The Preact app. The design lives in `uvic-course-planner/base` (TASTE.md, DESIGN.md, NOTES.md and the labs); this code
ports it. Read TASTE.md before changing how anything looks or moves.

## Map

| Module | What |
| --- | --- |
| `main.tsx` | Entry: fonts, tokens, `start()`, the router. |
| `shell.tsx` / `shell.css` | The frame. Wide (≥1000px): sidebar (wordmark, search bar, panel) beside the week. Narrow: the phone week full screen, the search bar docked at the bottom, the panel in a tray above the dock. |
| `routes/` | Panel content per route: `explore.tsx` (`/`), `search.tsx` (`/search`), `course.tsx` (`/course/:code`). |
| `store.ts` | Signals: `term`, `terms`, `picks` (per term), `sections`, `query`; computed `entries`, `termSections`, `weekBlocks`, `weekClashes`; `setEntries()`; `undoable()` and `notice` (the undo on offer); `failed`/`retry()` (data that didn't load); `saved` (storage works). Saved in localStorage under `courseflow:v1`, kept in step across tabs. |
| `announce.ts` | What screen readers hear when the week changes (adds, removes, clashes, a term switch), pure and tested. |
| `data.ts` | Lazy, cached fetches of `public/data`: `loadTerms`, `loadIndex`, `loadSections(term)`, `loadCourse(code)`. |
| `schedule.ts` | Every scheduling rule, pure and tested: `add`, `remove`, `withChoice` (swap a section, link groups respected), `blocks`, `clashes`, `fits`, `rows`, `easiest`, `missingTypes`, `registration` (the CRN list). |
| `format.ts` | `termName`, `DAYS`, `column`, `dayNames`, `time`/`half`/`span` ("2:30 – 3:20pm"). |
| `dates.ts` | `YYYY-MM-DD` helpers. |
| `base.css` | Tokens: ground, three inks, font, press curve. |
| `components/` | The design system: `course-row`, `search-bar`, `week` (desktop, plus `COLORS`, `tint`, `weekEvents`, `land`), `phone-week`, `tray`, `tray-views` (`ClashView`, `ClassView`, `DipBar`), `motion.ts` (springs), and the shell's own: `empty-week` (first run, and "Try again"), `start-over` (the plan's footer under Explore), `notice` (the Undo pill), `live` (the aria-live region). |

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
- **Undo, not "are you sure?".** Wrap a change that loses work in `undoable("Week cleared", () => setEntries(…))`; the
  shell shows the Undo. Adds, removes and clashes are announced to screen readers for you (`announce.ts`).
- **Focus** uses `var(--focus)` (base.css), the muted-ink ring; `.sr-only` hides text from sight but not from screen
  readers.
- **Press states** on anything tappable: shrink to 0.98 (wide) or 0.94–0.96 (small) on `:active`, 200ms
  `var(--press-ease)` back.

## Still to build (TODOs in the code)

- `TODO(search)` results ranking, offered-this-term, empty state, keyboard. `TODO(explore)` the Explore home.
- `TODO(course)` the course page and adding to the week (`add`, then `land(…, DELIGHT)`).
- `TODO(week)` the phone clash and class trays and the dip (port `phone-flow.jsx` onto `schedule.ts` and
  `tray-views.tsx`; the dock should hide while a week tray is open), and the desktop equivalent.
- Copying CRNs (`registration()`), Saturday and TBA sections (they're never on the
  Mon–Fri week; say so where they're picked), and one-time meetings (`once()`, off the typical week).
- The real logo; the wordmark in `shell.tsx` is a placeholder.
