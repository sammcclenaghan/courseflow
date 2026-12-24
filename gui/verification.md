# Verification

Run these before calling UI work done. Fix anything they find, then run them again.

## 1. No raw values

```sh
# Hex, rgb or hsl colors in components and screens (theme.css is the only place for them)
rg -n "#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(" --glob '*.{tsx,jsx,ts,js}' --glob '!gui/**' .
# Tailwind palette colors instead of tokens
rg -n "\b(bg|text|border|ring|fill|stroke|from|to|via)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white)\b" --glob '*.{tsx,jsx}' .
# dark: variants for color (tokens already switch)
rg -n "dark:(bg|text|border|ring)-" --glob '*.{tsx,jsx}' .
# Arbitrary sizes that should be scale steps
rg -n "\b(p|px|py|m|mx|my|gap|h|w|text|rounded)-\[\d+px\]" --glob '*.{tsx,jsx}' .
# Durations and easings outside the tokens
rg -n "\bduration-\d+|\bease-(in|out|in-out|linear)\b|transition-all" --glob '*.{tsx,jsx}' .
```

Expected: no hits outside `app/components/ui` internals that the theme generated.

## 2. Structure

- [ ] Uses `app/components/ui` for every control that exists there.
- [ ] One primary button per view.
- [ ] Every form control sits in a `Field` with a label.
- [ ] Icons come from `<Icon name>` (Phosphor).
- [ ] Headings use the type scale; numbers use `tabular-nums`.

## 3. In the browser

- [ ] Light and dark (toggle `.dark` on `<html>`): text readable, borders visible, no white flashes.
- [ ] Keyboard: Tab reaches every control, the focus ring shows, Escape closes popups, Enter/Space activate.
- [ ] Hover, pressed and disabled states look intentional.
- [ ] Narrow screen (375px): nothing overflows sideways.
- [ ] Reduced motion (OS setting): nothing slides or bounces.

## 4. Visual tuning

Run the app in development and open the Tint editor (`<TintDevEditor />`, Alt+T). Use **Design** to
adjust a selected element and **Copy changes** to get the exact classes to apply.
