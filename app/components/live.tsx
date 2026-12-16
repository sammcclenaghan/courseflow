import { effect } from "@preact/signals";
import { useEffect, useState } from "preact/hooks";
import { displayCode } from "../../catalog/codes.ts";
import { announce, type Moment } from "../announce.ts";
import { entries, term, termSections, weekClashes } from "../store.ts";
import { aType, missing } from "../week-flow.tsx";
import { classLabel } from "./tray-views.tsx";

// Tells screen readers what changed on the week (announce.ts): adds, removes, clashes, a missing lab, a new term.
// Rendered once by the shell, so no flow has to announce anything itself.
export function Live() {
  const [text, setText] = useState("");
  useEffect(() => {
    let was: Moment | null = null;
    return effect(() => {
      const now: Moment = {
        term: term.value,
        codes: entries.value.map((e) => e.code),
        clashes: termSections.value
          ? [
              ...new Set(
                weekClashes.value.map(
                  ({ a, b }) =>
                    `${classLabel(a.code, a.section.type)} clashes with ${classLabel(b.code, b.section.type)}`,
                ),
              ),
            ]
          : null,
        missing: termSections.value
          ? missing.value.map(
              (m) => `${displayCode(m.code)} needs ${aType(m.type)}`,
            )
          : null,
      };
      if (was) {
        const said = announce(was, now);
        if (said) setText(said);
      }
      was = now;
    });
  }, []);
  return (
    <p class="sr-only" aria-live="polite">
      {text}
    </p>
  );
}
