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
| `store.ts` | Signals: `term`, `terms`, `picks` (per term), `sections`, `query`; computed `entries`, `termSections`, `weekBlocks`, `weekClashes`; `setEntries()`, `loadTerm(code)`; `undoable()` and `notice` (the undo on offer); `failed`/`retry()` (data that didn't load); `saved` (storage works). Saved in localStorage under `courseflow:v1`, kept in step across tabs. |
| `data.ts` | Lazy, cached fetches of `public/data`: `loadTerms`, `loadIndex`, `loadSearch` (subject names and description words), `loadSections(term)`, `loadCourse(code)` (fetched as a course link is pressed, so `peekCourse(code)` can draw its page whole on the tap), `loadExplore`. |
| `schedule.ts` | Every scheduling rule, pure and tested: `add`, `addCourse` (on sections that fit), `remove`, `swap` (one course's entry, as a preview goes on and off), `withChoice`, `rowChoice`, `wouldClash` (swap a section, link groups respected), `onWeek`, `blocks`, `clashes`, `fits`, `rows`, `easiest`, `missingTypes`, `registration` (the CRN list). |
| `announce.ts` | What screen readers hear when the week changes (adds, removes, clashes, a term switch), pure and tested. |
| `bento.ts` | Explore's layout, pure and tested: today's tiles (course tiles small / tall / feature, list folders) in grid order, seeded by date and term so it changes once a day. |
| `format.ts` | `termName`, `DAYS`, `column`, `dayNames`, `time`/`half`/`span` ("2:30 – 3:20pm"), `join` ("A, B and C"), `when` (a section's meetings, with dates for one-time ones). |
| `dates.ts` | `YYYY-MM-DD` helpers. |
| `base.css` | Tokens: ground, three inks, font, press curve. |
| `components/` | The design system: `course-row`, `search-bar`, `week` (desktop, plus `COLORS`, `tint`, `weekEvents`, `land`), `phone-week`, `tray` (and `useSwap`, the slide and bloom between panels, which the desktop sidebar uses too), `page` (a phone's full pages, and `pageTurns`: the View Transitions crossfade between them, a tapped course row travelling into the course page's heading), `tray-views` (`ClashView`, `ClassView`, `DipBar`), `bento` (Explore's grid), `motion.ts` (springs), and the shell's own: `empty-week` (first run, and "Try again"), `start-over` (the plan's footer under Explore), `live` (the aria-live region). |

## Conventions

- **Data.** Course codes are stored as UVic writes them (`CSC225`, `ED-D101`); show them with `displayCode()` from
  `catalog/codes.ts`. Days are Banner's, 0 = Sunday; `column(day)` gives the week's column (0 = Monday). Times are
  minutes after midnight. Terms always carry their year: `termName("202701")` is "Spring 2027".
- **State.** Read signals in components (`entries.value`); change picks only through `setEntries(f(entries.value, …))`
  with a function from `schedule.ts`. Never put scheduling logic in a component: add it to `schedule.ts` with a test.
- **Clashes** come from `weekClashes` (exact minutes and real dates), never from blocks overlapping on screen.
  `weekEvents()` matches clashes to blocks by identity, so pass it `weekBlocks.value` and `weekClashes.value` together.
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
