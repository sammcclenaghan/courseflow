// What the week's trays show, from the phone lab (phone-flow.jsx): the clash tray, the class tray and the dip bar.
// Presentational only: the week flow decides what's open and passes data and handlers in (see app/README.md).

import type { ComponentChildren } from "preact";
import { displayCode } from "../../catalog/codes.ts";
import type { Section } from "../../catalog/terms.ts";
import { column, DAYS, dayNames, half, span, time } from "../format.ts";
import type { Block, Clash } from "../schedule.ts";
import { MOVE } from "./motion.ts";
import { tint } from "./week.tsx";

/** A code never breaks across lines. */
const nb = (text: string) => text.replaceAll(" ", " ");

/** "STAT 260" for a lecture, "SENG 265 lab" for anything else. */
export const classLabel = (code: string, type: string) =>
  type.startsWith("Lecture")
    ? displayCode(code)
    : `${displayCode(code)} ${type.toLowerCase()}`;

/** When a section meets: "Tue 12 – 1:20pm", each timed meeting, or "Time to be announced". */
export const when = (section: Section) =>
  section.meetings
    .flatMap((m) =>
      m.time ? [`${dayNames(m.days)} ${span(m.time.start, m.time.end)}`] : [],
    )
    .join(", ") || "Time to be announced";

const Check = () => (
  <svg
    class="tray-check"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M3 8.5l3.25 3.25L13 4.5" />
  </svg>
);
const Chevron = () => (
  <svg
    class="tray-chevron"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M6 3.5L10.5 8 6 12.5" />
  </svg>
);

type ClashProps = {
  clash: Clash;
  /** The block that was tapped, named first. */
  tapped: Block;
  /** The easiest fix (schedule.ts easiest()), or undefined when nothing fits. */
  fix?: { code: string; section: Section };
  onFix: () => void;
  onClass: (block: Block) => void;
};

// "SENG 265 lab clashes with STAT 260": what's wrong, the easiest fix as one pill, and the two classes as rows.
export function ClashView({ clash, tapped, fix, onFix, onClass }: ClashProps) {
  const pair = clash.a === tapped ? [clash.a, clash.b] : [clash.b, clash.a];
  const first = fix?.section.meetings.find((m) => m.time);
  return (
    <div class="tray-body">
      <header class="tray-head">
        <b>
          {nb(classLabel(pair[0].code, pair[0].section.type))} clashes with{" "}
          {nb(classLabel(pair[1].code, pair[1].section.type))}
        </b>
        <span>
          {DAYS[column(clash.day)] ?? dayNames([clash.day])}{" "}
          {span(clash.start, clash.end)}
        </span>
      </header>
      {fix && first?.time ? (
        <button type="button" class="tray-fix" onClick={onFix}>
          Move {nb(classLabel(fix.code, fix.section.type))} to{" "}
          {dayNames(first.days)} {time(first.time.start)}
          {half(first.time.start)}
        </button>
      ) : (
        <p class="tray-none">Nothing fits without another clash</p>
      )}
      <p class="tray-label">In this clash</p>
      {pair.map((m) => (
        <button
          key={m.section.crn}
          type="button"
          class="tray-row"
          onClick={() => onClass(m)}
        >
          <span class="tray-swatch" style={tint(m.color)} />
          <span class="tray-row-text">
            <b>{displayCode(m.code)}</b>
            <span>
              {m.section.type} {m.section.number} · {span(m.start, m.end)}
            </span>
          </span>
          <Chevron />
        </button>
      ))}
    </div>
  );
}

/** One row of a class tray: sections meeting at the same times (schedule.ts rows()). */
export type ClassRow = {
  sections: Section[];
  current: boolean;
  clashes: boolean;
  pressed: boolean;
};

type ClassProps = {
  code: string;
  title: string;
  /** The course's section types, in order; a toggle when there's more than one. */
  types: string[];
  type: string;
  onType: (type: string) => void;
  rows: ClassRow[];
  onPick: (row: ClassRow) => void;
  /** Below the sections, e.g. Remove from week. */
  children?: ComponentChildren;
};

// A class's sections to pick from: code and title, a Lectures / Labs toggle, and sections with "· current" and a grey
// "· clashes".
export function ClassView({
  code,
  title,
  types,
  type,
  onType,
  rows,
  onPick,
  children,
}: ClassProps) {
  return (
    <div class="tray-body">
      <header class="tray-head">
        <b>{displayCode(code)}</b>
        <span>{title}</span>
      </header>
      {types.length > 1 ? (
        <fieldset
          class="tray-toggle"
          aria-label="Show"
          style={{
            "--i": types.indexOf(type),
            "--n": types.length,
            "--move": MOVE,
          }}
        >
          {types.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={t === type}
              onClick={() => onType(t)}
            >
              {t}s
            </button>
          ))}
        </fieldset>
      ) : (
        <p class="tray-label">{type}s</p>
      )}
      {rows.map((row) => (
        <button
          key={row.sections[0].crn}
          type="button"
          class={`tray-row${row.clashes ? " muted" : ""}`}
          aria-pressed={row.pressed}
          onClick={() => onPick(row)}
        >
          <span class="tray-row-text">
            <b>
              {row.sections.map((s) => s.number).join(", ")}
              {row.current && <span class="tray-now"> · current</span>}
              {row.clashes && <span class="tray-now"> · clashes</span>}
            </b>
            <span>{when(row.sections[0])}</span>
          </span>
          <Check />
        </button>
      ))}
      {children}
    </div>
  );
}

// The dip: while a pick previews on the week, the tray waits as a bar showing it. Tap it to bring the tray back;
// Done keeps the change.
export function DipBar({
  label,
  detail,
  onRaise,
  onDone,
}: {
  label: string;
  detail: string;
  onRaise: () => void;
  onDone: () => void;
}) {
  return (
    <div class="tray-bar">
      <button type="button" class="tray-bar-text" onClick={onRaise}>
        <b>{label}</b>
        <span>{detail}</span>
      </button>
      <button type="button" class="tray-done" onClick={onDone}>
        Done
      </button>
    </div>
  );
}
