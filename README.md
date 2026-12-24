# CourseFlow

A course scheduler for the University of Victoria. Search the catalog, compare sections with live enrollment counts, and build a conflict-free timetable. Live at **[courseflow.smccl.ca](https://courseflow.smccl.ca)**.

<p align="center">
  <img src=".github/screenshot.png" alt="CourseFlow scheduler — timetable with live section enrollment" width="90%" />
</p>

Fourth iteration of the project: it started as a Go CLI scraper, grew into a Go + React + MySQL app on a VPS, and was rewritten for Cloudflare's edge to run entirely on the free tier.

## Stack

- Preact, Base UI (on preact/compat) and Tailwind; Hono on Cloudflare Workers
- Course data as static JSON; D1 only for saved schedules
- Biome, TypeScript, Vitest

## Layout

- `catalog/`: Node scripts that fetch UVic's data into `data/raw` and build `public/data`: `courses/index.json` (every
  course's code and title, for search), `courses/<subject>.json` (details), `terms/<term>.json` (sections) and
  `terms.json`. Both folders are gitignored.
- `app/`: the Preact app; see [app/README.md](app/README.md).
- `GUI.md` and `gui/`: the design language and its theme (`gui/theme.css`, the tokens every component uses). Read
  GUI.md before changing how anything looks.
- `worker/`: the Hono API.
- `base/`: the design system's labs, where the look was worked out.

## Development

In this project, we use [nub](https://github.com/nubjs/nub?og), and no that's not a typo for bun.

```bash
nub ci
nub run catalog:fetch courses          # into data/raw/courses.json
nub run catalog:fetch sections 202609  # into data/raw/sections-202609.json
nub run catalog:courses                # data/raw → public/data/courses
nub run catalog:terms                  # data/raw → public/data/terms
nub run dev
```

`nub run check`, `nub run typecheck`, and `nub run test` must pass before deploying with `nub run deploy`.
