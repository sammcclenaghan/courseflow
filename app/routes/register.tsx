import { Fragment } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { displayCode } from "../../catalog/codes.ts";
import type { Section } from "../../catalog/terms.ts";
import { classLabel } from "../components/tray-views.tsx";
import { tint } from "../components/week.tsx";
import { termName, when } from "../format.ts";
import { clashesOf, lead, onWeek, picked, registration } from "../schedule.ts";
import {
  entries,
  notice,
  opened,
  term,
  termSections,
  weekClashes,
} from "../store.ts";
import {
  missing,
  openClash,
  openClass,
  removeCourse,
  title,
  undo,
} from "../week-flow.tsx";
import { BackLink, backLabel } from "./course.tsx";
import "./register.css";

/** Where a section meets, saying so when it can't sit on the Mon–Fri week. */
function detail(section: Section) {
  if (onWeek(section)) return when(section);
  const timed = section.meetings.some((m) => m.time);
  if (!timed && section.delivery?.includes("Online"))
    return "Online, no set time";
  return `${when(section)} · not on the week`;
}

// "/register": every picked section's CRN, ready for UVic's registration, one course at a time. Also where a course
// is changed or removed when it has nothing on the week to tap (online, TBA).
export function Register() {
  const ts = termSections.value;
  const list = entries.value;
  const n = notice.value;
  const u = n?.removed && n.term === term.value ? n.removed : null;
  // What was just copied, by id ("all" or a CRN), and whether the clipboard took it.
  const [copied, setCopied] = useState<{ id: string; ok: boolean } | null>(
    null,
  );
  const said = (id: string, text: string) =>
    copied?.id !== id ? text : copied.ok ? "Copied" : "Couldn't copy";
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Remove takes away the button pressed, so focus moves to the Undo that takes its place.
  const undoButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (u && document.activeElement === document.body)
      undoButton.current?.focus();
  }, [u]);

  const copy = async (text: string, id: string) => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setCopied({ id, ok: true });
    } catch {
      setCopied({ id, ok: false });
    }
    timer.current = setTimeout(() => setCopied(null), 2000);
  };

  // The class tray floats over the sidebar on a wide screen, with this panel under it; on a phone the shell steps
  // this panel away while it's up and brings it back after.
  const change = openClass;

  const regs = ts ? registration(list, ts) : [];
  // Just the numbers, one per line, as the button promises: each pastes straight into an Enter CRNs box.
  const all = regs.map((r) => r.crn).join("\n");
  const undoRow = n && u && (
    <div class="register-undo">
      <span>
        Removed <b>{displayCode(u.entry.code)}</b>
      </span>
      <button
        ref={undoButton}
        type="button"
        class="register-small"
        onClick={() => undo(n)}
      >
        Undo
      </button>
    </div>
  );

  return (
    <div class="register">
      {/* On a wide screen, the way back to the panel Register was opened over; a phone's tray has its own ←/✕. */}
      <BackLink href={opened.from} label={backLabel(opened.from)} />
      <header class="tray-head">
        <b>Register for {termName(term.value)}</b>
        <span>
          {list.length
            ? `${regs.length} CRN${regs.length === 1 ? "" : "s"} for ${list.length} course${list.length === 1 ? "" : "s"}`
            : "Add courses to your week and their CRNs show up here."}
        </span>
      </header>
      {regs.length > 0 && (
        <>
          <p class="register-how">
            A CRN is the five-digit number UVic gives each section. In UVic's
            Register for Classes, pick {termName(term.value)}, open Enter CRNs,
            and put each one in its own box. Then press Submit.
          </p>
          <button
            type="button"
            class="tray-fix"
            onClick={() => copy(all, "all")}
          >
            {said("all", `Copy all ${regs.length} CRNs`)}
          </button>
        </>
      )}
      {ts &&
        list.map((entry, i) => {
          const sections = ts[entry.code];
          const mine = sections ? picked(entry, ts) : [];
          const needs = missing.value.filter((m) => m.code === entry.code);
          return (
            <Fragment key={entry.code}>
              {u?.index === i && undoRow}
              <section
                class="register-course"
                aria-label={displayCode(entry.code)}
              >
                <div class="register-head">
                  <span class="tray-swatch" style={tint(entry.color)} />
                  <span class="register-name">
                    <b>{displayCode(entry.code)}</b>
                    <span>{title(entry.code)}</span>
                  </span>
                  <span class="register-acts">
                    {sections && (
                      <button
                        type="button"
                        class="register-small"
                        onClick={() => change(entry.code, lead(sections))}
                      >
                        Change
                      </button>
                    )}
                    <button
                      type="button"
                      class="register-small"
                      onClick={() => removeCourse(entry.code)}
                    >
                      Remove
                    </button>
                  </span>
                </div>
                {!sections && (
                  <p class="tray-none">
                    Not offered in {termName(term.value)} any more
                  </p>
                )}
                {mine.map((s) => (
                  <button
                    key={s.crn}
                    type="button"
                    class="tray-row"
                    aria-label={`Copy CRN ${s.crn}, ${displayCode(entry.code)} ${s.type} ${s.number}`}
                    onClick={() => copy(s.crn, s.crn)}
                  >
                    <span class="tray-row-text">
                      <b>
                        {s.type} {s.number}
                      </b>
                      <span>{detail(s)}</span>
                    </span>
                    <span class="register-crn">{s.crn}</span>
                    <span class="register-copy">{said(s.crn, "Copy")}</span>
                  </button>
                ))}
                {/* UVic refuses CRNs that clash, so a clash shows here, with the way to fix it. */}
                {clashesOf(entry.code, weekClashes.value).map(
                  ({ clash, mine, other }) => (
                    <button
                      key={`${mine.section.crn} ${other.section.crn}`}
                      type="button"
                      class="tray-row"
                      onClick={() => openClash(clash, mine)}
                    >
                      <span class="tray-row-text">
                        <b>
                          {mine.section.type} {mine.section.number}
                        </b>
                        <span>
                          Clashes with{" "}
                          {classLabel(other.code, other.section.type)}
                        </span>
                      </span>
                      <span class="register-copy">Fix</span>
                    </button>
                  ),
                )}
                {needs.map((m) => (
                  <button
                    key={m.type}
                    type="button"
                    class="tray-row"
                    onClick={() => change(m.code, m.type)}
                  >
                    <span class="tray-row-text">
                      <b>{m.type}</b>
                      <span>Not picked yet</span>
                    </span>
                    <span class="register-copy">Pick one</span>
                  </button>
                ))}
              </section>
            </Fragment>
          );
        })}
      {u && u.index >= list.length && undoRow}
      <p class="register-status" role="status">
        {copied &&
          (copied.ok
            ? "Copied"
            : "Couldn't copy. Select the number and copy it instead.")}
      </p>
    </div>
  );
}
