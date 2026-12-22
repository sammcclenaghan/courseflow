# Drift rules

| Id | Severity | Rule | Look for |
| --- | --- | --- | --- |
| C1 | blocking | Colors come from tokens | hex/rgb/hsl/oklch, Tailwind palette colors, `dark:` color variants |
| C2 | blocking | One primary action per view | more than one default `<Button>` in a view |
| C3 | major | Status colors only mean status | `success`/`warning`/`destructive` used for decoration |
| T1 | major | Type scale only | `text-[..px]`, inline font sizes, extra font families |
| T2 | minor | Heading weight and tracking | headings without `font-strong` / `tracking-tight` (h1–h4 get them by default) |
| S1 | major | Spacing scale only | arbitrary padding/margin/gap, spacing that isn't a scale step |
| S2 | major | Control heights | buttons/inputs not using `h-control-*` or the components |
| R1 | minor | Radius by role | controls not `rounded-lg`, cards not `rounded-xl`, pills not `rounded-pill` |
| D1 | minor | Depth scale | `shadow-sm/md/lg/xl` instead of `shadow-ui-*` |
| M1 | minor | Motion tokens | fixed durations, `transition-all`, custom keyframes for presses and popups |
| I1 | major | One icon family | icons not rendered through `<Icon>` |
| A1 | blocking | Accessible states | clickable elements without focus-visible style, inputs without labels, color-only meaning |
| X1 | major | Components first | hand-made controls where `components/ui` has one |
