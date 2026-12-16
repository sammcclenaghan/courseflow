// The week's trays, from the phone lab (phone-flow.jsx), on the real store: tap a block for its class tray, a clash
// for the clash tray. Picking a section previews it on the week and dips the tray to a bar; Done keeps it with a
// settle; ✕, the scrim and ← take the preview off (that one course, nothing else). Also the notices under them: undo a
// removal, and a course still missing a lab or tutorial. Phone and desktop share all of it; shell.tsx places it.
import { computed, effect, signal } from "@preact/signals";
import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { displayCode } from "../catalog/codes.ts";
import type { Section, TermSections } from "../catalog/terms.ts";
import { ARRIVE, DELIGHT, glide, go, LEAVE } from "./components/motion.ts";
import { Tray } from "./components/tray.tsx";
import {
  ClashView,
  type ClassRow,
  ClassView,
  classLabel,
  DipBar,
} from "./components/tray-views.tsx";
import { land, leave, type WeekEvent } from "./components/week.tsx";
import { loadIndex } from "./data.ts";
import { column, when } from "./format.ts";
import {
  type Block,
  blocks,
  type Clash,
  canChoose,
  clashes,
  type Entry,
  easiest,
  fits,
  missingTypes,
  picked,
  remove,
  rowChoice,
  rows,
  swap,
  withChoice,
} from "./schedule.ts";
import {
  entries,
  held,
  notice,
  picks,
  setEntries,
  term,
  termSections,
  type Undo,
  undoable,
} from "./store.ts";
import "./week-flow.css";

type View =
  | {
      kind: "clash";
      code: string;
      type: string;
      crn: string;
      /** The tapped block's column (0 = Monday) and start, which pick out its clash. */
      day: number;
      start: number;
    }
  | { kind: "class"; code: string; type: string };

type Flow = {
  /** The term the trays opened in. Switching term closes them, so a preview never lands in another term. */
  term: string;
  /** The preview on the week: one course's entry as it was and as previewed. ✕ and ← swap it back. */
  preview: { from: Entry; to: Entry } | null;
  views: View[];
  /** The meeting the phone week keeps in sight above the tray. */
  keep: { code: string; type: string } | null;
  /** The section previewing while the tray waits as a bar. */
  dip: { code: string; section: Section } | null;
  /** What had focus before, to give it back on close. */
  from: Element | null;
};

/** The open week tray, or null. */
export const flow = signal<Flow | null>(null);
/** How many px the week tray covers at the bottom of the screen. */
export const trayCover = signal(0);
/** The meeting the phone week keeps in sight above the tray: the preview's, else the open tray's. */
export const trayKeep = computed(() => {
  const f = flow.value;
  const v = f?.views.at(-1);
  return f?.keep ?? (v ? { code: v.code, type: v.type } : null);
});

const set = (patch: Partial<Flow>) => {
  const f = flow.peek();
  if (f) flow.value = { ...f, ...patch };
};

/** The tray's term's week without its preview: what every tray answers to. */
function saved(f: Flow) {
  const list = picks.value[f.term] ?? [];
  return f.preview ? swap(list, f.preview.to, f.preview.from) : list;
}

/** Takes the preview off its one course, leaving anything else changed meanwhile as it is. */
const revert = (f: Flow) => {
  if (f.preview) setEntries(saved(f), f.term);
};

function open(view: View) {
  const from = document.activeElement;
  if (flow.peek()) close(false);
  flow.value = {
    term: term.peek(),
    preview: null,
    views: [view],
    keep: null,
    dip: null,
    from,
  };
}

function close(done: boolean) {
  const f = flow.peek();
  if (!f) return;
  if (!done) revert(f);
  else if (f.dip) settle(f.dip.code, f.dip.section.type);
  flow.value = null;
  // Once the screen under the tray stops resting (inert lifts on the next render), focus goes back where it was.
  const { from } = f;
  requestAnimationFrame(() => {
    if (from instanceof HTMLElement && from.isConnected)
      from.focus({ preventScroll: true });
  });
}

// Leaving the page mid-preview puts the week back, so a reload never keeps a change nobody pressed Done on.
addEventListener("pagehide", () => close(false));
// And what's saved stays the week as it was until Done, even if the tab is killed without a pagehide.
effect(() => {
  const f = flow.value;
  held.value = f?.preview ? { term: f.term, ...f.preview } : null;
});
// The week changed under the tray: a term switch closes it; another tab's picks taking the preview away raise it.
effect(() => {
  const now = term.value;
  const list = picks.value;
  const f = flow.peek();
  if (!f) return;
  if (now !== f.term) close(false);
  else if (f.preview && !list[f.term]?.includes(f.preview.to))
    set({ preview: null, keep: null, dip: null });
});

// A kept change settles with a small bounce: the rare moment a clash is fixed.
function settle(code: string, type: string) {
  for (const el of document.querySelectorAll(`[data-key^="${code} ${type} "]`))
    go(el, { transform: ["scale(0.92)", "scale(1)"] }, DELIGHT);
}

/** A block was tapped: its clash tray if it clashes, else its class tray. While a preview waits, the tray comes back. */
export function tapBlock(e: WeekEvent) {
  if (flow.peek()?.dip) return set({ dip: null });
  open(
    e.clash
      ? {
          kind: "clash",
          code: e.code,
          type: e.section.type,
          crn: e.section.crn,
          day: e.day,
          start: e.start,
        }
      : { kind: "class", code: e.code, type: e.section.type },
  );
}

/** A clash's tray, as if `b`, one of its two blocks, had been tapped: Register's Fix. */
export const openClash = (c: Clash, b: Block) =>
  open({
    kind: "clash",
    code: b.code,
    type: b.section.type,
    crn: b.section.crn,
    day: column(c.day),
    start: b.start,
  });

/** A course's class tray, showing its sections of `type`. */
export const openClass = (code: string, type: string) =>
  open({ kind: "class", code, type });

// A pick previews one change from the saved week, live, and the tray sinks to a bar so the whole week shows.
export function choose(code: string, section: Section) {
  const f = flow.peek();
  const ts = termSections.peek();
  if (!f || !ts) return;
  const base = saved(f);
  const from = base.find((e) => e.code === code);
  const to = withChoice(base, code, section, ts).find((e) => e.code === code);
  if (!from || !to) return;
  setEntries(swap(base, from, to), f.term);
  set({
    preview: { from, to },
    keep: { code, type: section.type },
    dip: { code, section },
  });
}

function back() {
  const f = flow.peek();
  if (!f) return;
  revert(f);
  set({ views: f.views.slice(0, -1), preview: null, keep: null, dip: null });
}

// ── Removing, with undo ──

/** The week on screen: the desktop's or the phone's (they never show together). */
const week = () => document.querySelector(".week, .pw");

/** Courses land on the week with the delight bloom, once they're drawn: an add, an Add back, an undo. */
export const landed = (codes: string[]) =>
  requestAnimationFrame(() => {
    const el = week();
    if (el) for (const code of codes) land(el, code, DELIGHT);
  });

/** Courses leave the week, fading out where they were. Call just before taking them out. */
export function left(codes: string[]) {
  const el = week();
  if (el) for (const code of codes) leave(el, code);
}

/** Takes back a change (store.notice), landing every course it brings back, so an undo moves like an add. */
export function undo(u: Undo) {
  const had = new Set(entries.peek().map((e) => e.code));
  u.undo();
  const back = entries.peek().flatMap((e) => (had.has(e.code) ? [] : [e.code]));
  landed(back);
  // The Undo pressed is often gone now (the pill hides, Register's row goes), so focus goes to what came back:
  // Register's row for it, Start over, the course on the week, else the panel.
  requestAnimationFrame(() => {
    const now = document.activeElement;
    if (now && now !== document.body && !now.closest("[inert]")) return;
    const code = u.removed?.entry.code;
    const at = (sel: string) => document.querySelector<HTMLElement>(sel);
    [
      code && at(`.register-course[aria-label="${displayCode(code)}"] button`),
      !code && at(".start-over button"),
      back[0] && week()?.querySelector<HTMLElement>(`[data-code="${back[0]}"]`),
      at(".sidebar-panel, .page-body"),
    ]
      .find(
        (el): el is HTMLElement =>
          el instanceof HTMLElement && !el.closest("[inert]"),
      )
      ?.focus({ preventScroll: true });
  });
}

/** Takes a course out of the week, with the undo on offer (store.undoable): the pill, and Register in its place. */
export function removeCourse(code: string) {
  const list = entries.peek();
  const index = list.findIndex((e) => e.code === code);
  if (index < 0) return;
  left([code]);
  undoable(
    `Removed ${displayCode(code)}`,
    () => setEntries(remove(list, code)),
    { entry: list[index], index },
  );
}

// ── What's missing ──

/** "a lab", "an individually supervised study". */
export const aType = (type: string) =>
  `${/^[aeiou]/i.test(type) ? "an" : "a"} ${type.toLowerCase()}`;

/** Each course's types still to pick (a lecture but no lab), from schedule.ts missingTypes. */
export const missing = computed(() => {
  const ts = termSections.value;
  if (!ts) return [];
  return entries.value.flatMap((e) =>
    ts[e.code]
      ? missingTypes(picked(e, ts), ts[e.code]).map((type) => ({
          code: e.code,
          type,
        }))
      : [],
  );
});

// ── Course titles, from the search index, fetched once on first need ──

const titles = signal<Record<string, string>>({});
let asked = false;
export function title(code: string) {
  if (!asked) {
    asked = true;
    loadIndex()
      .then((index) => {
        titles.value = Object.fromEntries(index);
      })
      .catch(() => {
        asked = false;
      });
  }
  return titles.value[code] ?? "";
}

// ── The trays ──

function classTray(f: Flow, view: View, ts: TermSections) {
  const week = saved(f);
  const entry = week.find((e) => e.code === view.code);
  const all = ts[view.code] ?? [];
  if (!entry || !all.length) return null;
  const mine = picked(entry, ts);
  const now = entries.value.find((e) => e.code === view.code);
  // Only sections that go with the lecture are offered; a row of another group's labs isn't a choice.
  const usable = (row: Section[]) =>
    row.filter((s) => entry.crns.includes(s.crn) || canChoose(s, mine, all));
  const list: ClassRow[] = rows(all, view.type).flatMap((row) => {
    const sections = usable(row);
    const choice = rowChoice(sections, mine, all);
    if (!choice) return [];
    const next = withChoice(week, view.code, choice, ts);
    return [
      {
        sections,
        current: sections.some((s) => entry.crns.includes(s.crn)),
        clashes: !fits(next, ts, view.code, view.type),
        pressed: !!now && sections.some((s) => now.crns.includes(s.crn)),
      },
    ];
  });
  return (
    <ClassView
      code={view.code}
      title={title(view.code)}
      types={[...new Set(all.map((s) => s.type))]}
      type={view.type}
      onType={(type) =>
        set({
          views: [
            ...f.views.slice(0, -1),
            { kind: "class", code: view.code, type },
          ],
        })
      }
      rows={list}
      onPick={(row) => {
        const choice = rowChoice(row.sections, mine, all);
        if (choice) choose(view.code, choice);
      }}
    >
      {!list.length && <p class="tray-none">Pick a lecture first</p>}
      <button
        type="button"
        class="tray-quiet"
        onClick={() => {
          revert(f);
          flow.value = null;
          removeCourse(view.code);
        }}
      >
        Remove from week
      </button>
    </ClassView>
  );
}

/** The week's tray, in a layer over its parent: the phone screen, or the desktop sidebar. */
export function WeekTrays() {
  const layer = useRef<HTMLDivElement>(null);
  const f = flow.value;
  const ts = termSections.value;
  const view = f?.views.at(-1);
  const key = f && view ? (f.dip ? "dip" : `${view.kind} ${view.code}`) : null;

  // Focus follows the tray, for keyboards and screen readers: Done in the bar, else the first thing to press.
  useEffect(() => {
    if (!key) return;
    const live = layer.current?.querySelector(".tray-in:not(.tray-out)");
    const target =
      live?.querySelector<HTMLElement>(".tray-done") ??
      live?.querySelector<HTMLElement>("button");
    target?.focus({ preventScroll: true });
  }, [key]);

  let body = null;
  let label = "";
  if (f && view && ts) {
    if (f.dip) {
      const { code, section } = f.dip;
      label = "Preview";
      body = (
        <DipBar
          label={`${classLabel(code, section.type)} ${section.number}`}
          detail={when(section)}
          onRaise={() => set({ dip: null })}
          onDone={() => close(true)}
        />
      );
    } else {
      const isMe = (b: { section: Section; start: number }) =>
        view.kind === "clash" &&
        b.section.crn === view.crn &&
        b.start === view.start;
      const week = saved(f);
      const clash =
        view.kind === "clash"
          ? clashes(blocks(week, ts)).find(
              (c) => column(c.day) === view.day && (isMe(c.a) || isMe(c.b)),
            )
          : undefined;
      if (clash) {
        const fix = easiest(week, ts, clash);
        label = "Clash";
        body = (
          <ClashView
            clash={clash}
            tapped={isMe(clash.a) ? clash.a : clash.b}
            fix={fix}
            onFix={() => fix && choose(fix.code, fix.section)}
            onClass={(b) =>
              set({
                views: [
                  ...f.views,
                  { kind: "class", code: b.code, type: b.section.type },
                ],
              })
            }
          />
        );
      } else {
        label = displayCode(view.code);
        body = classTray(f, view, ts);
      }
    }
  }

  return (
    <div ref={layer} class="week-layer">
      <Tray
        open={!!f}
        view={key}
        depth={f?.views.length ?? 0}
        slim={!!f?.dip}
        back={f && f.views.length > 1 ? back : null}
        // Escape steps back one level: from the bar, the tray comes back up (as tapping a block does).
        onClose={() => (f?.dip ? set({ dip: null }) : close(false))}
        onHeight={(px) => {
          trayCover.value = px;
        }}
        label={label}
      >
        {body}
      </Tray>
    </div>
  );
}

/** What shows and hides over the week (the notice, the dock) moves on: in on ARRIVE, out on LEAVE. */
export const SHOW = { "--in": glide(ARRIVE), "--out": glide(LEAVE) };
const UNDO_FOR = 10_000; // ms the floating undo stays, paused while the pointer or focus is on it; Register keeps it

/**
 * One frosted pill over the week, for what needs a tap: undo the latest change (store.notice: a removal, a cleared
 * week), or pick a missing lab. Hidden while a week tray is open, and undo hides where the page already offers it
 * (`noUndo`).
 */
export function WeekNotice({ noUndo }: { noUndo?: boolean }) {
  const u = notice.value;
  const [stale, setStale] = useState<object | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hold = () => clearTimeout(timer.current);
  const wait = () => {
    hold();
    if (u) timer.current = setTimeout(() => setStale(u), UNDO_FOR);
  };
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    wait();
    // What was pressed is often gone (Start over hides once the week is empty), so focus comes here, not to the top.
    // Where the page offers the undo itself (Register), it takes focus there instead.
    if (u && !noUndo && document.activeElement === document.body)
      el.current?.querySelector("button")?.focus();
    return hold;
  }, [u]);
  const kept = useRef<ComponentChildren>(null);

  const need = missing.value[0];
  let content = null;
  if (flow.value) content = null;
  else if (u && !noUndo && stale !== u)
    content = (
      <>
        <span class="notice-text">{u.text}</span>
        <button type="button" class="notice-button" onClick={() => undo(u)}>
          Undo
        </button>
      </>
    );
  else if (need)
    content = (
      <>
        <span class="notice-text">
          <b>{displayCode(need.code)}</b> needs {aType(need.type)}
        </span>
        <button
          type="button"
          class="notice-button"
          onClick={() => openClass(need.code, need.type)}
        >
          Pick one
        </button>
      </>
    );
  if (content) kept.current = content; // while leaving, it keeps showing what it showed

  return (
    <div
      ref={el}
      class="notice"
      data-shown={!!content}
      inert={!content}
      style={SHOW}
      onPointerEnter={hold}
      onPointerLeave={wait}
      onFocusIn={hold}
      onFocusOut={wait}
    >
      {kept.current}
    </div>
  );
}
