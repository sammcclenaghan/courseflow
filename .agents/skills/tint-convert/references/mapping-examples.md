# Mapping examples

| Before | After | Why |
| --- | --- | --- |
| `bg-white` on the page | `bg-background` | Page surface |
| `bg-white` on a panel, `shadow`, `rounded-lg`, `border` | `surface-card` | Card style comes from the theme |
| `bg-gray-50`, `bg-gray-100` | `bg-muted` | Wells and inactive fills |
| `text-gray-900`, `text-black` | `text-foreground` | Body text |
| `text-gray-500`, `text-gray-600` | `text-muted-foreground` | Secondary text |
| `border-gray-200` | `border-ui border-border` | Hairlines at the theme stroke |
| `bg-blue-600 text-white` (main action) | `<Button>` | Primary action |
| `text-blue-600` (link) | `text-brand` | Links and emphasis |
| `bg-red-600` | `<Button variant="destructive">` / `bg-destructive` | Irreversible actions |
| `bg-green-100 text-green-800` | `<Badge variant="success">` | Status |
| `hover:bg-gray-100` | `hover:bg-accent hover:text-accent-foreground` | Subtle hover |
| `rounded`, `rounded-md` on controls | `rounded-lg` | Control radius (12px) |
| `rounded-2xl` on cards | `rounded-xl` (or `surface-card`) | Card radius (20px) |
| `rounded-full` on badges | `rounded-pill` | Pill shape follows the theme |
| `h-9`, `h-10` on controls | `h-control-md` | Control height (34px) |
| `shadow-sm` / `shadow-md` / `shadow-xl` | `shadow-ui-sm` / `shadow-ui-md` / `shadow-ui-lg` | Depth scale |
| `transition duration-200 ease-out` | `interactive` or `duration-(--dur-press) ease-press` | Motion tokens |
| `focus:ring-2 focus:ring-blue-500` | `focus-ring` | Focus style |
| `font-semibold` on headings | `font-strong tracking-tight` | Heading weight (600) |
| `text-[13px]` | nearest `text-*` step | Type scale |
| `<svg>` from another icon set | `<Icon name="…" />` | One icon family (Phosphor) |

This theme's light values, for recognizing hard-coded copies of them:

- `#ffffff` → `background`
- `#0a0a0a` → `foreground`
- `#ffffff` → `card`
- `#0a0a0a` → `card-foreground`
- `#ffffff` → `popover`
- `#0a0a0a` → `popover-foreground`
- `#171717` → `primary`
- `#fafafa` → `primary-foreground`
- `#f5f5f5` → `secondary`
- `#171717` → `secondary-foreground`
- `#f5f5f5` → `muted`
- `#737373` → `muted-foreground`
- `#f5f5f5` → `accent`
- `#171717` → `accent-foreground`
- `oklch(0.205 0.000 0.0)` → `brand`
- `oklch(0.990 0.000 0.0)` → `brand-foreground`
- `oklch(0.637 0.234 31.5)` → `destructive`
- `oklch(0.990 0.000 0.0)` → `destructive-foreground`
- `oklch(0.724 0.161 152.8)` → `success`
- `oklch(0.170 0.000 0.0)` → `success-foreground`
- `oklch(0.820 0.129 80.7)` → `warning`
- `oklch(0.170 0.000 0.0)` → `warning-foreground`
- `oklch(0.651 0.192 251.5)` → `info`
- `oklch(0.990 0.000 0.0)` → `info-foreground`
- `#e5e5e5` → `border`
- `#e5e5e5` → `input`
