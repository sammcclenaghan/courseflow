# Courseflow taste

The design language of courseflow, and how we build it. Written so the taste survives a compacted
conversation, a new session or a new agent. Read this before touching anything in `base/`.
When a decision changes, change it here too.

## How we work

- **Sam leads, the agent follows.** Sam is confident in what they want but is new to design and
  finds it hard to see the design in their head. The agent's job is to make it visible, not to decide.
- **Do only what Sam suggests.** No unasked changes, no "while I was here". Propose, then wait.
  Settle each decision together before anything is written.
- **Show, don't describe.** Sam finds designs by reacting: put 2–4 options side by side, or build a
  lab with live dials. Use real UVic courses (CSC 225, MATH 122…), never placeholder text.
- **Explain the why in a sentence or two**, so Sam learns along the way. Give a recommendation when
  asked; never an exhaustive survey.
- **Be cheery and enthusiastic.** Joy is infectious.
- **The main agent is the taste agent.** It keeps the decisions and the big picture; components,
  labs and research go to subagents with a full brief, so its context stays clean.
- **Measure, don't eyeball.** Icon alignment especially: AI-made icons are often off by a pixel.
  Check with a 2× screenshot and a pixel script; everything within ±0.5px.
- **Labs use DialKit** (`dialkit/vanilla`, persist on, Save changes writes values back into the lab
  file). Dials are only for what's being tuned. No switches for random things.
- `uv` for any Python, `pnpm` for packages. Don't leave dev servers running that Sam didn't start.

## The idea

- **Dead simple, but looking good.** Made for students: friendly, warm, a little fun. Never a
  sterile developer tool ("not a Vercel bar").
- **Delight follows meaning.** The everyday interface stays calm. Colour, motion and fun appear only
  when the data has something worth saying: a conflict, a rare course, one filling fast, one on your
  wishlist. Most rows show nothing, which is what makes a signal pop. Fun to keep coming back to:
  the interface notices things for you.
- **Few words.** As few as possible; the design carries the warmth, not the copy.
- **Fewer values, on purpose.** Small scales make everything easy to generate. A new value needs a
  reason.
- **One surface.** No cards, no dividers, no boxes around rows. Space does the grouping.
- **Different things look different.** A field you type in must never look like a row you click
  (why the search became a full pill).
- **Cool vs everyday:** an effect earns its place if it's used constantly *and* says something.
  Experience-only flourishes (a whole-site showpiece) don't belong in the everyday flow.
- References: Amie, family.co, craft.do, Josh Puckett (joshpuckett.me, Allo, DialKit), Marvin
  Schwaibold, Collins (the morphing nav), Cosmos (rotating real-example placeholder), Feeeed by Nate
  Parrott (fun to come back to).

## Decided

### Tokens (`src/base.css`)

| Token | Value | Use |
| --- | --- | --- |
| `--ground` | `#fcfcfc` | The background. Neutral, not warm. |
| `--ink` | `#111` | Title text: what you scan for (course codes). |
| `--ink-body` | ink 80% on ground ≈ `#404040` | Body text: what you read (course names). |
| `--ink-muted` | ink 58% on ground ≈ `#747474`, 4.6:1 | Muted text: what supports (times, seats, placeholders). |
| `--font` | Inter Variable (`@fontsource-variable/inter`) | Allo is on trial, see below. |

Greys are always mixed from `--ink` and `--ground` (`color-mix`), so they stay in tune.

### Course row (`src/components/course-row.*`)

- Code **above** the name, and the code is the hero: students think in codes.
- Code 17/20, weight 550, `--ink`. Name 15/20, weight 400, `--ink-body`. Gap 0.
- Padding 14px all round. Long names cut off with "…" on one line.
- Hover: 4% ink fill, 10px radius, 100ms fade. Rows touch; padding makes the rhythm.

### Layout rules

- **Content sits 14px inside every shape** (rows, pills). This one rule keeps icons and text aligned.
- **The bleed (Josh's trick):** lists and the search row reach out 14px past the sidebar's content
  edge, so text hangs on one line and only fills and pill edges stick out.
- **The search is a full pill** (radius = height / 2), 44px tall, 4% ink fill, 16px text.
  Focus: fill to ground plus a 1px inset ring at ink 15%. No coloured focus glow.
- **Icons:** the magnifier's *lens* (not its box) is centred on the pill, its ink on the text line;
  chevrons' ink 14px in from the pill's end, mirroring the label.
- **Terms** always carry the year: Fall 2026, Spring 2027, Summer 2027. Three terms, so a picker,
  not a two-way switch.

## Ruled out (and why)

- **Subject colours and warm neutrals.** Sam wants the neutral palette; colour comes from signals.
- **Course hues in the list.** Course colours belong to the calendar.
- **Uppercase or tracked labels** on secondary text.
- **Cards, shadows, dividers** around rows.
- **Term tabs** at the top of the sidebar, for now.
- **Lighter greys for names** (`#CFCFCF`, `#B9B9B9`, `#9E9EA0`): too faint to read (≤2.6:1).

## Open

- **Allo vs Inter.** Allo (Josh Puckett's rounded font, `public/fonts/Allo.woff2`) is on trial in the
  sidebar lab. Its roundness (ROND axis) is invisible at 15–17px; it may matter on big text. Allo
  reads about a size bigger than Inter, so sizes would shrink a touch if it wins.
- **The search bar** (`src/components/search-bar.*`, showcase `search.html`): built, awaiting
  Sam's review. A search pill plus a term pill that morphs into a segmented toggle with a stretchy
  thumb (from Collins, flipped so search stays primary), with a rotating real-example placeholder
  ("astronomy", "MATH 122"…). Uses the `motion` package. Icon alignment is measured within ±0.5px.
  To review:
  - The open toggle is tight: segment labels drop to 14px to fit "Summer 2027", leaving only about
    2.5px each side.
  - The spring overshoot squashes the round search by about 3px.
  - The lens shifts 2px between the field and the round button.
  - The sidebar lab still uses the older native `<select>` term pill; the two need reconciling.
- **Signals:** three families, one colour, glyph and a word or two each. *About you* (in your week,
  in your summer timetable, wishlist), *Heads up* (conflicts, full, waitlist), *Discovery* (rare,
  popular or filling fast, new). Next: a signals lab where you pick a course, add signals and see
  what a student would see. Data: seats give popularity, term history gives rarity, the old app
  computes conflicts. What the research (feeeed, Airbnb, Google Flights, OpenTable, Letterboxd,
  Spotify, Duolingo) says:
  - 1–4 words; a longer line only to explain a reason, hook first ("Rare find! …").
  - Colour only part of a signal (its icon or key word). Good news gets colour, bad news stays grey:
    colour means "act on this".
  - Signals about *you* are marks (dot, star, check); signals about the *course* are words.
  - Scarcity keeps them special: Airbnb's badge on 13 of 24 results means nothing. Aim for ≤15% of rows.
  - Motion only when earned, and once. feeeed: no unread counts or guilt, labels that say why
    something is there ("From your wishlist"), colour only on personal moments.
  - Open question: should "in your week" use the course's calendar colour, linking list and calendar?
  - **Sam's direction so far:** signals are **glossy chips, not flat** (like feeeed's "Posts Rarely":
    light same-hue fill with a soft gradient, white top highlight, dark same-hue bold text). They
    should stand out and add personality without making the row look different or pulling the eye.
    No dots at the row's end, no faded pills. Sam wants an **icon per signal and a hover animation**
    (fire for trending…), refs Honk and Lochie. In the chips lab Sam **likes the gem** (shine +
    sparkle) **and the sun** (rays turn, disc swells); **doesn't like the hourglass flip or the
    calendar's dropping day**. Sam worries hover motion gets repetitive, yet wants some moments
    to be addicting (the gem flipping, a bigger fire). Proposed, not decided: two levels, a tiny glint
    on hover in the list and the big moment only when something changes (like Lochie's Family
    "Transaction Safe" pill, x.com/lochieaxon/status/1700192743576973633), when you open a course,
    or when you click the chip. **Parked by Sam for now.** Still open: one chip per row or stacking, after the
    code or at the end of the line, pill vs rounded rect, the clash's colour.
- **Smaller loose ends:** the 2px black focus ring on rows feels heavy; whether hover fades (100ms)
  or switches instantly; the native term `<select>` is as wide as its longest option.
- **The warmth pass, later:** how things respond (hover, press, open), and one signature moment:
  a course landing on your week.

## Next up

1. **The week calendar** (Sam's request): Monday to Friday, 8am to 8pm, "not just a square grid",
   looking good like Amie's calendar. **Built, awaiting Sam's review**: `src/components/week.*`, lab
   `week.html`. Pastel tints with same-hue text (Amie), faint hour lines, firmer day lines, no
   half-hours, side-by-side clashes. **Sam ruled out the now line and the clash stripes**; four clash styles
   (plain, grey ring, glossy "Clash" chip, overlap band) on a dial; Sam hasn't picked one. **Sam
   finds the pastel blocks too faint and wants more pop**: ported (awaiting Sam's eyes) courseflow's colours
   (`~/code/primary/courseflow/src/client/colors.ts`: fill oklch(0.87 0.095 h), text oklch(0.32 0.1 h))
   and its landing animation (`git show 0e470dc^:src/client/motion.ts`, move 3: each block grows
   from 0.8 on a 600/22 spring, fades in over 173ms, 40ms apart). In the lab, click a course in the
   sidebar to add or remove it; "Replay" re-lands the last one. Dials: lightness 0.87, chroma 0.095. To confirm: the
   7-hue palette (no yellow or red), the bold today mark (not asked for), the new 13/16 and 12/16 sizes, left-aligned
   day names, "9am" labels.
2. Waiting on Sam:
   - Review the search bar (see above).
   - Decide whether "in your week" uses the calendar colour.
   - Decide whether to copy the reference screenshots into `base/refs/`. They currently sit in a
     temporary scratchpad that gets cleared.

## Labs (`pnpm dev` in `base/`)

| Page | What |
| --- | --- |
| `index.html` | The first course-row comparison (A Amie, B Family, C Compact, D Code first). |
| `lab.html` | Course row tuning (DialKit). |
| `sidebar.html` | Sidebar: search plus list, the bleed and guide, Allo vs Inter (DialKit). |
| `search.html` | The search bar showcase and its motion (DialKit). |
| `signals.html` | Signals: pick a course, add signals, compare four chip treatments (DialKit). |
| `chips.html` | Glossy signal chips with icons and play-once hover motion (DialKit). |
| `week.html` | The week calendar beside the sidebar, Mon–Fri 8am–8pm, real Fall 2026 week (DialKit). |
