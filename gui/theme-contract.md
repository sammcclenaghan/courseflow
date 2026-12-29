# Theme contract

`gui/theme.css` defines every value below in `:root` (light) and `.dark`, then maps them to Tailwind.
Components and screens use the Tailwind classes, never the raw values.

## Colors

Each color is a Tailwind color: `bg-*`, `text-*`, `border-*`, `ring-*`, `fill-*`, with opacity (`bg-brand/10`).
`primary`, `secondary`, `brand` and `destructive` also have `*-hover` variants.

| Variable | Class | Use | Light | Dark |
| --- | --- | --- | --- | --- |
| `--background` | `bg-background` | Page background | `#ffffff` | `oklch(0.160 0.000 0.0)` |
| `--foreground` | `bg-foreground` | Body text | `#0a0a0a` | `oklch(0.970 0.000 0.0)` |
| `--card` | `bg-card` | Raised surfaces | `#ffffff` | `oklch(0.200 0.000 0.0)` |
| `--card-foreground` | `bg-card-foreground` | Text on card | `#0a0a0a` | `oklch(0.970 0.000 0.0)` |
| `--popover` | `bg-popover` | Menus, popovers, dialogs | `#ffffff` | `oklch(0.210 0.000 0.0)` |
| `--popover-foreground` | `bg-popover-foreground` | Text on popover | `#0a0a0a` | `oklch(0.970 0.000 0.0)` |
| `--primary` | `bg-primary` | Main action | `#171717` | `oklch(0.660 0.000 0.0)` |
| `--primary-foreground` | `bg-primary-foreground` | Text on primary | `#fafafa` | `oklch(0.990 0.000 0.0)` |
| `--secondary` | `bg-secondary` | Secondary buttons, quiet fills | `#f5f5f5` | `oklch(0.250 0.000 0.0)` |
| `--secondary-foreground` | `bg-secondary-foreground` | Text on secondary | `#171717` | `oklch(0.970 0.000 0.0)` |
| `--muted` | `bg-muted` | Wells, inactive fills, hover rows | `#f5f5f5` | `oklch(0.250 0.000 0.0)` |
| `--muted-foreground` | `bg-muted-foreground` | Secondary text, labels, captions | `#737373` | `oklch(0.718 0.000 0.0)` |
| `--accent` | `bg-accent` | Subtle hover and selected background | `#f5f5f5` | `oklch(0.300 0.000 0.0)` |
| `--accent-foreground` | `bg-accent-foreground` | Text on accent | `#171717` | `oklch(0.930 0.000 0.0)` |
| `--brand` | `bg-brand` | Selection, active nav, links, badges, focus | `oklch(0.205 0.000 0.0)` | `oklch(0.660 0.000 0.0)` |
| `--brand-foreground` | `bg-brand-foreground` | Text on brand | `oklch(0.990 0.000 0.0)` | `=` |
| `--destructive` | `bg-destructive` | Irreversible actions, errors | `oklch(0.637 0.234 31.5)` | `oklch(0.680 0.234 31.5)` |
| `--destructive-foreground` | `bg-destructive-foreground` | Text on destructive | `oklch(0.990 0.000 0.0)` | `=` |
| `--success` | `bg-success` | Positive status | `oklch(0.724 0.161 152.8)` | `=` |
| `--success-foreground` | `bg-success-foreground` | Text on success | `oklch(0.170 0.000 0.0)` | `=` |
| `--warning` | `bg-warning` | Caution status | `oklch(0.820 0.129 80.7)` | `oklch(0.855 0.129 80.7)` |
| `--warning-foreground` | `bg-warning-foreground` | Text on warning | `oklch(0.170 0.000 0.0)` | `=` |
| `--info` | `bg-info` | Neutral information | `oklch(0.651 0.192 251.5)` | `oklch(0.680 0.192 251.5)` |
| `--info-foreground` | `bg-info-foreground` | Text on info | `oklch(0.990 0.000 0.0)` | `=` |
| `--border` | `bg-border` | Hairlines and dividers | `#e5e5e5` | `oklch(0.307 0.000 0.0)` |
| `--input` | `bg-input` | Field borders | `#e5e5e5` | `oklch(0.307 0.000 0.0)` |
| `--ring` | `bg-ring` | Focus rings | `#a1a1a1` | `oklch(0.660 0.000 0.0)` |
| `--chart-1` | `bg-chart-1` | Data series | `#3D9BFF` | `oklch(0.660 0.000 0.0)` |
| `--chart-2` | `bg-chart-2` | Data series | `#3FC273` | `oklch(0.720 0.120 72.0)` |
| `--chart-3` | `bg-chart-3` | Data series | `#FF5A1F` | `oklch(0.720 0.120 144.0)` |
| `--chart-4` | `bg-chart-4` | Data series | `#FBC665` | `oklch(0.720 0.120 216.0)` |
| `--chart-5` | `bg-chart-5` | Data series | `#E9E2D6` | `oklch(0.720 0.120 288.0)` |
| `--sidebar` | `bg-sidebar` | Sidebar | `oklch(0.970 0.000 0.0)` | `oklch(0.180 0.000 0.0)` |
| `--sidebar-foreground` | `bg-sidebar-foreground` | Text on sidebar | `oklch(0.172 0.000 0.0)` | `oklch(0.970 0.000 0.0)` |
| `--sidebar-primary` | `bg-sidebar-primary` | Sidebar | `oklch(0.205 0.000 0.0)` | `oklch(0.660 0.000 0.0)` |
| `--sidebar-primary-foreground` | `bg-sidebar-primary-foreground` | Text on sidebar-primary | `oklch(0.990 0.000 0.0)` | `=` |
| `--sidebar-accent` | `bg-sidebar-accent` | Sidebar | `oklch(0.957 0.000 0.0)` | `oklch(0.250 0.000 0.0)` |
| `--sidebar-accent-foreground` | `bg-sidebar-accent-foreground` | Text on sidebar-accent | `oklch(0.172 0.000 0.0)` | `oklch(0.970 0.000 0.0)` |
| `--sidebar-border` | `bg-sidebar-border` | Sidebar | `oklch(0.898 0.000 0.0)` | `oklch(0.307 0.000 0.0)` |
| `--sidebar-ring` | `bg-sidebar-ring` | Sidebar | `oklch(0.205 0.000 0.0)` | `oklch(0.660 0.000 0.0)` |

## Type

| Variable | Class | Use | Light | Dark |
| --- | --- | --- | --- | --- |
| `--typeface-sans` | `font-sans` | Interface text | `Allo, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` | `=` |
| `--typeface-display` | `font-display` | Headings (h1–h4 by default) | `Allo, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` | `=` |
| `--typeface-mono` | `font-mono` | Code and data | `ui-monospace, "SF Mono", Menlo, monospace` | `=` |
| `--size-xs` | `text-xs` | Type scale step | `0.656rem` | `=` |
| `--size-sm` | `text-sm` | Type scale step | `0.781rem` | `=` |
| `--size-base` | `text-base` | Type scale step | `0.938rem` | `=` |
| `--size-lg` | `text-lg` | Type scale step | `1.125rem` | `=` |
| `--size-xl` | `text-xl` | Type scale step | `1.344rem` | `=` |
| `--size-2xl` | `text-2xl` | Type scale step | `1.625rem` | `=` |
| `--size-3xl` | `text-3xl` | Type scale step | `1.938rem` | `=` |
| `--size-4xl` | `text-4xl` | Type scale step | `2.344rem` | `=` |
| `--weight-body` | `font-normal` | Body | `400` | `=` |
| `--weight-medium` | `font-medium` | Labels, buttons | `500` | `=` |
| `--weight-strong` | `font-strong` | Headings | `600` | `=` |
| `--letter-heading` | `tracking-tight` | Heading letter spacing | `-0.018em` | `=` |

## Space and size

| Variable | Class | Use | Light | Dark |
| --- | --- | --- | --- | --- |
| `--unit` | `p-1` `gap-1` … | Spacing unit; every spacing class is a multiple | `0.219rem` | `=` |
| `--control-sm` | `h-control-sm` | Small controls | `26px` | `=` |
| `--control-md` | `h-control-md` | Default controls | `34px` | `=` |
| `--control-lg` | `h-control-lg` | Large controls | `42px` | `=` |

## Shape, depth and states

| Variable | Class | Use | Light | Dark |
| --- | --- | --- | --- | --- |
| `--radius` | `rounded-lg` (sm = ×.5, md = ×.75) | Controls | `12px` | `=` |
| `--radius-card` | `rounded-xl` | Cards, popups, dialogs | `20px` | `=` |
| `--radius-field` | `surface-input` | Text fields and selects (rounded, or a pill at control height) | `12px` | `=` |
| `--pill` | `rounded-pill` | Badges, avatars, switches | `9999px` | `=` |
| `--border-width` | `border-ui` | Stroke width; pair with `border-border` | `1px` | `=` |
| `--ring-width` | `focus-ring` | Focus outline width | `2px` | `=` |
| `--ui-shadow-sm` | `shadow-ui-sm` | Buttons | `0 1px 2px rgb(0 0 0 / 0.060)` | `0 1px 2px rgb(0 0 0 / 0.144)` |
| `--ui-shadow-md` | `shadow-ui-md` | Cards | `0 1px 2px rgb(0 0 0 / 0.040), 0 4px 14px -2px rgb(0 0 0 / 0.070)` | `0 1px 2px rgb(0 0 0 / 0.096), 0 4px 14px -2px rgb(0 0 0 / 0.168)` |
| `--ui-shadow-lg` | `shadow-ui-lg` | Menus, popovers, dialogs | `0 4px 10px -2px rgb(0 0 0 / 0.080), 0 16px 40px -8px rgb(0 0 0 / 0.220)` | `0 4px 10px -2px rgb(0 0 0 / 0.192), 0 16px 40px -8px rgb(0 0 0 / 0.528)` |
| `--hover-amount` | `hover:bg-*-hover` | How far hover mixes toward the text color | `8%` | `=` |
| `--press-scale` | `interactive` | Scale while pressed | `0.97` | `=` |
| `--disabled-opacity` | `interactive`, `opacity-(--disabled-opacity)` | Disabled controls | `0.5` | `=` |
| `--input-bg` | `surface-input` | Field fill (input style) | `var(--background)` | `=` |
| `--card-border` | `surface-card` | Card edge (card style) | `transparent` | `=` |

## Motion

| Variable | Class | Use | Light | Dark |
| --- | --- | --- | --- | --- |
| `--dur-press` | `duration-(--dur-press)` | Button presses | `120ms` | `=` |
| `--curve-press` | `ease-press` | Press easing | `cubic-bezier(0.2, 0.9, 0.3, 1)` | `=` |
| `--dur-overlay` | `duration-(--dur-overlay)` | Menus, popovers, dialogs, accordions | `170ms` | `=` |
| `--curve-overlay` | `ease-overlay` | Popup easing | `cubic-bezier(0.2, 0.9, 0.3, 1)` | `=` |
| `--dur-toggle` | `duration-(--dur-toggle)` | Switches, checks, indicators | `150ms` | `=` |
| `--curve-toggle` | `ease-toggle` | Toggle easing | `cubic-bezier(0.2, 0.9, 0.3, 1)` | `=` |

## Utilities

| Class | What it does |
| --- | --- |
| `interactive` | Hover lift, press scale and disabled state with the theme's motion. Put it on anything clickable. |
| `focus-ring` | Keyboard focus outline in the ring color. |
| `border-ui` | A border at the theme's stroke width. |
| `surface-button` | Sheen and inner highlight for solid buttons (raised button style). |
| `surface-card` | Card fill, border, radius and shadow per the card style. |
| `surface-input` | Field fill, border, hover and focus per the input style. |
| `surface-popover` | Popup fill, border, radius and shadow. |
| `anim-pop` | Popup enter/exit from the trigger (Base UI data attributes), from `--pop-from` (0.96). |
| `anim-dialog` | Dialog enter/exit. |
| `anim-fade` | Backdrop fade. |
| `anim-toggle` | Knob and indicator movement. |
