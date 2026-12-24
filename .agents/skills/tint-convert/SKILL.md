---
name: tint-convert
description: Move existing UI onto the Tint theme. Use when screens still use hard-coded colors, Tailwind palette classes, custom components or another design system.
---

# Converting UI to the Courseflow theme

1. Find drift: run the searches in `gui/verification.md` section 1 and list files by hit count.
2. Work one screen at a time, highest traffic first.
3. Replace hand-made controls with `app/components/ui` equivalents (button, input, select, menu, dialog…).
4. Map raw values to tokens with `references/mapping-examples.md`. Choose by role, not by nearest color:
   a gray used for secondary text becomes `text-muted-foreground` even if another token is closer in value.
5. Remove `dark:` color variants once the element uses tokens.
6. Keep behavior identical. Only appearance changes.
7. Verify in light and dark, then run the tint-audit skill on the changed files.
