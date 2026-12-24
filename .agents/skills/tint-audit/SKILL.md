---
name: tint-audit
description: Review UI changes for drift from the Tint theme (Courseflow). Use before finishing UI work or when asked to review design consistency.
---

# Auditing against the Courseflow theme

1. Scope: the changed files (`git diff --name-only`), or the paths you were given.
2. Run the searches in `gui/verification.md` section 1 on that scope.
3. Read each file against `references/drift-rules.md`. Record every finding with file, line, rule id and fix.
4. Check the screens in light and dark if you can run the app.
5. Report with `references/report-format.md`. Fix blocking findings yourself unless asked only to review.
