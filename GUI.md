# GUI.md: Courseflow

This is the project's design language. Read it before writing or changing any UI, then follow it.
Everything here is backed by `gui/theme.css` (CSS variables mapped to Tailwind classes) and the
components in `app/components/ui`. Use the tokens and components; never hard-code a color, size,
radius, shadow, duration or icon.

- Full token reference: `gui/theme-contract.md`
- This theme's values: `gui/courseflow.md`
- Component catalog: `gui/components.md`
- How to check your work: `gui/verification.md`

## Character: Compact and steady

Compact: dense and information-first. Tight rows, smaller controls, more on screen. Keep alignment strict so density reads as calm.
Quiet: light headings, soft borders, color used sparingly. Hierarchy comes from size and space, not weight.

## Rules

1. **Build from components.** Use `app/components/ui` before writing markup. Compose; don't restyle. If something is missing, build it from the same tokens and utilities (see the contract).
2. **Color by role, not by value.** `bg-background` page, `surface-card` (or `bg-card`) raised surfaces, `bg-muted` wells and inactive fills, `text-foreground` / `text-muted-foreground` text, `border-border` hairlines.
3. **One primary action per view.** `<Button>` default variant is primary (the brand color). Everything else is secondary, outline or ghost.
4. **Brand (#171717) marks selection and emphasis**: active navigation, selected rows, badges, links, chart highlights, focus rings. Don't flood large surfaces with it.
5. **Status colors carry meaning only**: success, warning, info, destructive. Destructive is for irreversible actions.
6. **Type scale only**: `text-xs` … `text-4xl`. Headings use `font-strong tracking-tight` (h1–h4 get it automatically, plus `font-display`). Labels and buttons `font-medium`. Numbers in tables and prices `tabular-nums`.
7. **Spacing scale only**: the unit is 3.5px, so `p-4` = 14px. Steps: 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12. Controls are `h-control-sm` / `h-control-md` / `h-control-lg` (26 / 34 / 42px).
8. **Shape**: `rounded-lg` controls (12px), `rounded-xl` cards and popups (20px), `rounded-md` items inside popups, `rounded-pill` badges, avatars, switches.
9. **Depth**: `shadow-ui-sm` buttons, `shadow-ui-md` cards, `shadow-ui-lg` menus, popovers and dialogs. Borders are `border-ui border-border` (stroke 1px).
10. **States come from utilities**: `interactive` (hover, press 0.97, disabled), `focus-ring` (keyboard focus), `surface-input` (fields). Every clickable thing has hover, focus-visible, active and disabled states.
11. **Motion comes from tokens**: presses 120ms, popups 170ms, toggles 150ms (snappy). Use `anim-pop`, `anim-dialog`, `anim-fade`, `anim-toggle` or `duration-(--dur-overlay) ease-overlay`. Animate transform and opacity only. Reduced motion is handled in theme.css.
12. **Icons**: `<Icon name="…" />` from `app/components/ui/icon` only (Phosphor, weight bold: the bold paths themselves, so the bundle carries one weight). Size them with text (default 1.15em) or `size-4`.
13. **Light and dark**: both are defined. Never use `dark:` variants for color; the tokens switch with the `.dark` class on `<html>`.

## Type

Sans Allo, headings Allo, mono SF Mono.

| Class | Size | Line height |
| --- | --- | --- |
| text-xs | 10.5px | 1.45 |
| text-sm | 12.5px | 1.45 |
| text-base | 15px | 1.45 |
| text-lg | 18px | 1.3 |
| text-xl | 21.5px | 1.15 |
| text-2xl | 26px | 1.15 |
| text-3xl | 31px | 1.15 |
| text-4xl | 37.5px | 1.15 |

Weights: body 400, medium 500, headings 600. Heading tracking -0.018em.

## Components

In `app/components/ui`, only the ones the app uses, so the bundle carries nothing else:

- `badge`: Small status label. Variants: default (brand), secondary, outline, success, warning, destructive, info. (Badge)
- `button`: Actions. Variants: primary, secondary, outline, ghost, brand, destructive, link. Sizes sm, md, lg, icon. buttonClass() styles links as buttons. (buttonClass, Button)
- `icon`: `<Icon name="…" />`, Phosphor bold. Add a name to its map to use another icon. (Icon)
- `input`: Single-line text entry. (Input)
- `popover`: Floating panel anchored to a trigger for small, non-blocking tasks. (Popover, PopoverTrigger, PopoverContent, PopoverHeader, PopoverTitle, PopoverDescription, PopoverClose)
- `scroll-area`: Scrollable region with themed, unobtrusive scrollbars. (ScrollArea, ScrollBar)
- `select`: One choice from a list in a popup. (Select, SelectLabel, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectGroup, …)
- `tooltip`: Short label on hover or focus. Never put essential information only in a tooltip. (TooltipProvider, Tooltip, TooltipTrigger, TooltipContent)

The theme has more (dialog, menu, tabs, toast…): `gui/components.md` is the catalog. Add one to
`app/components/ui` when the app needs it, built on Base UI (`@base-ui/react`, which runs here on preact/compat; see
`vite.config.ts`) with the same tokens and utilities.

## Before you finish

Run the checks in `gui/verification.md`. A change isn't done until it passes them in light and dark.
