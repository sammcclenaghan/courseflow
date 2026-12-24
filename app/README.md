# app/

The Preact app: a sidebar for finding courses and choosing sections beside the week's calendar; under 640px, the phone
layout (the calendar full screen, the course flow in a tray over it). How it looks and moves is defined by
[`GUI.md`](../GUI.md) and `gui/theme.css`; read GUI.md before changing any UI.

## Map

| Module | What |
| --- | --- |
| `main.tsx` | Entry: styles, render, and (dev only) the Tint theme editor from `gui/`. |
| `index.css` | Tailwind, the theme, and the app's own utilities: `event` (a class's colours), `event-text`, the tray, swap, pop and landing animations. |
| `app.tsx` | `App`: the state (term, week, each term's schedule, where the flow is, the preview, undo) and the flow's rules (`commit`, `goTo`, `back`, `move`, `remove`), laid out wide or phone. |
| `components/calendar.tsx` | `Calendar`: the wide week, with the week header and the Weeks popover. Plain props. |
| `components/phone-calendar.tsx` | `PhoneCalendar`: the phone week, swiped between weeks, with the Weeks tray (term and week) and the search page. Plain props. |
| `components/event.tsx` | `EventText` (a class's code, section and time) and `Landing` (the splash when a section lands), shared by both calendars. |
| `components/course-list.tsx` | `CourseList` (term select, search field, results; on a phone its `part`s are placed by the phone calendar) and `useHint`. |
| `components/tray.tsx` | `Tray`: the course page, then one page per section choice; on a phone, the tray's morph between them. |
| `components/round-button.tsx` | The round back / close button. |
| `components/ui/` | The theme's primitives, on Base UI: `badge`, `button`, `icon`, `input`, `popover`, `scroll-area`, `select`, `tooltip`. |
| `courses.ts` | The one door to the catalogue: `course`, `offered(term)`, `steps`, `options`, `many`. Today it reads `mock-catalog.ts`. |
| `mock-catalog.ts` | A baked sample of the catalogue (generated; not formatted or linted). Only `courses.ts` imports it. |
| `plan.ts` | The types (`Picks`, `Added`, `View`, `Open`), `put`, `meetingsOf`, and the `STARTING` schedule. |
| `blocks.ts` | The calendar's `Block`s: `blocks()` (one per meeting), `place()` (where each sits in its day), the 8 AM – 8 PM day. |
| `layout.ts` | Pure and tested: `lanes` and `stack` (how classes at the same time share a day), `overlaps`, `days`, `when`, `seats`. |
| `time.ts` | Pure and tested: `meetings` (a section's "when" as minutes), `range`, `slots`, `DAYS`. |
| `terms.ts` | `TERMS` (each term's first Monday and length), `mondayOf`, `weekLabel`, `thisWeek`. |
| `tones.ts` | `TONES` (course colours), `PREVIEW`, `freeTone`. |
| `cn.ts` | `cn()`: clsx + tailwind-merge, taught the theme's scales. |

Not yet wired to the UI, which still runs on the mock: `data.ts` (lazy fetches of `public/data`), `store.ts` (signals,
saved picks), `schedule.ts` (scheduling rules), `search.ts` (course search), `format.ts`, `dates.ts`, `announce.ts`.

## Conventions

- **React libraries on Preact.** Base UI and Phosphor are written for React; `vite.config.ts` aliases `react` and
  `react-dom` to `preact/compat` (and `tsconfig.json` does the same for types). App code imports from `preact`,
  `preact/hooks` and, for what only compat has, `preact/compat`. Events are the DOM's: `onInput`, `onDblClick`.
- **Styling.** Tailwind classes on the theme's tokens, merged with `cn()`. Never hard-code a colour, size or duration
  the theme has. Text that sits side by side (`{n} {unit}`) stays as separate nodes where it was: one string kerns
  differently.
- **The calendars take plain props** (`term`, `week`, `events`, …), so they can be rendered and tested alone.
- **The catalogue is read only through `courses.ts`.** It's synchronous today; when it becomes fetched per term, that
  file is where it changes.
- **Motion** comes from the theme's tokens and `index.css`'s utilities (`anim-swap`, `anim-morph`, `anim-tray`,
  `anim-land`, `ease-sheet`); reduced motion is handled there.
