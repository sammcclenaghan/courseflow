/**
 * Keeps Tab inside a dialog: an onKeyDown for its popup. Base UI holds focus in a dialog with focus guards, which
 * on preact/compat turn focus back a moment late: a fast run of Tabs gets past them, into the page behind. So Tab
 * wraps at the dialog's ends itself.
 */
export function wrapTab(e: KeyboardEvent & { currentTarget: HTMLElement }) {
  if (e.key !== "Tab") return;
  const stops = e.currentTarget.querySelectorAll<HTMLElement>(
    "button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex='-1'])",
  );
  const end = stops[e.shiftKey ? 0 : stops.length - 1];
  if (
    document.activeElement !== end &&
    document.activeElement !== e.currentTarget
  )
    return;
  e.preventDefault();
  stops[e.shiftKey ? stops.length - 1 : 0]?.focus();
}
