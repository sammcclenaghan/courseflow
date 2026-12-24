---
name: tint-ui
description: Build or change UI in this project with its Tint theme (Courseflow). Use for any new screen, component, layout or visual change.
---

# Building UI with the Courseflow theme

1. Read `GUI.md` (rules) and skim `gui/themes/courseflow-components.md` (what exists).
2. Sketch the screen as components first: which `app/components/ui` parts, which one is the primary action.
3. Lay out with the spacing scale and type scale only. Surfaces: `bg-background` page, `surface-card` groups.
4. Wire states: `interactive focus-ring` on custom clickables; forms in `Field`; loading with `Skeleton`/`Spinner`; empty and error states written out.
5. Check both modes and run `gui/verification.md`.

When a needed component doesn't exist, build it in `app/components/ui` the same way the others are built:
wrap a Base UI part if there is one, accept `className` merged with `cn`, set `data-slot`, and style with
the contract only (`gui/theme-contract.md`).
