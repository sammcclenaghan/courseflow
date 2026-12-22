---
version: alpha
name: Courseflow
description: The design language of courseflow, a course search and scheduler for University of Victoria students.
colors:
  ground: "#fcfcfc"
  ink: "#111111"
  ink-body: "color-mix(in srgb, #111111 80%, #fcfcfc)"
  ink-muted: "color-mix(in srgb, #111111 58%, #fcfcfc)"
typography:
  sans:
    fontFamily: Inter Variable
  course-code:
    fontFamily: Inter Variable
    fontSize: 17px
    lineHeight: 20px
    fontWeight: 550
  course-name:
    fontFamily: Inter Variable
    fontSize: 15px
    lineHeight: 20px
    fontWeight: 400
  search:
    fontFamily: Inter Variable
    fontSize: 16px
    fontWeight: 400
components:
  course-row:
    padding: 14px
    rounded: 10px
  course-row-hover:
    backgroundColor: "color-mix(in srgb, #111111 4%, #fcfcfc)"
  course-code:
    typography: "{typography.course-code}"
    textColor: "{colors.ink}"
  course-name:
    typography: "{typography.course-name}"
    textColor: "{colors.ink-body}"
  search-field:
    height: 44px
    rounded: 22px
    backgroundColor: "color-mix(in srgb, #111111 4%, #fcfcfc)"
    typography: "{typography.search}"
    textColor: "{colors.ink}"
  search-field-focus:
    backgroundColor: "{colors.ground}"
  search-placeholder:
    textColor: "{colors.ink-muted}"
---

# Courseflow

## Overview

Courseflow is a better way for UVic students to search for courses and build their week. It should
feel dead simple but good-looking: friendly and a little fun, never a sterile developer tool. The
everyday interface stays calm, and delight follows meaning: colour, motion and fun appear only when
the data has something worth saying. Few words; the design carries the warmth, not the copy.

How we work on this design, the reasoning behind each decision, and what is still open live in
[TASTE.md](TASTE.md).

## Colors

One neutral ground and three inks, all mixed from `ink` and `ground` so they stay in tune. Colour
beyond these neutrals is reserved for signals that mean something; it is never decoration.

- **Ground:** a neutral near-white under everything. Neutral, not warm.
- **Ink:** title text, what you scan for, such as course codes.
- **Ink body:** body text, what you read, such as course names.
- **Ink muted:** supporting text, such as times, seats and placeholders. It is the lightest grey
  text may use.

## Typography

Hierarchy comes from size, weight and ink, never from boxes or lines. The course code leads the
course name: students think in codes. Secondary text is set in sentence case without added
tracking.

## Layout

Content sits inside every shape by the same inset as a course row's padding, so icons and text in
rows and pills share one line. Lists and the search row bleed outward by that same inset past the
sidebar's content edge: text hangs on the content edge, and only hover fills and pill edges reach
past it. Rows touch; their padding makes the rhythm, and space does the grouping.

## Elevation & Depth

Everything sits on one surface. There are no cards, shadows or dividers around rows; a soft fill on
hover is the only change of depth.

## Shapes

Different things look different. Rows you click are softly rounded rectangles; fields you type in
are full pills, so a field never reads as a row.

## Components

- **Course row:** the code on top, the course name under it, each on one line, cut off with an
  ellipsis when too long. No fill at rest.
- **Search field:** a filled pill. On focus the fill clears to the ground and a hairline inset ring
  appears, never a coloured glow. The magnifier's lens, not its bounding box, is centred on the
  pill, with its ink on the text line.

## Do's and Don'ts

- Do let colour, motion and delight appear only when the data says something.
- Don't give subjects their own colours, and don't warm the neutrals.
- Don't put course colours in the course list; they belong to the calendar.
- Don't use uppercase or tracked labels for secondary text.
- Don't put cards, shadows or dividers around rows.
- Don't set readable text lighter than ink muted.
