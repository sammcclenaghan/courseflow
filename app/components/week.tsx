import { displayCode } from "../../catalog/codes.ts";
import { column, DAYS, half, span, time } from "../format.ts";
import { type Block, type Clash, once } from "../schedule.ts";
import { go, LEAVE, MOVE } from "./motion.ts";
import "./week.css";

// Course colours: blue, green, orange, purple, pink, yellow, teal, and a grey for the eighth. Each is a hue h, a chroma
// scale c and a lightness lift dl (yellow sits lighter, or it turns mustard). The weeks mix them in oklch: fill
// (--l + dl, --chroma × c, h), text (0.32, 0.1 × c, h). An entry's colour is an index into this list.
export const COLORS: { h: number; c?: number; dl?: number }[] = [
  { h: 245 },
  { h: 155 },
  { h: 55 },
  { h: 300 },
  { h: 355 },
  { h: 98, c: 1.35, dl: 0.06 },
  { h: 195 },
  { h: 262, c: 0.25 },
];

/** A colour index as the custom properties blocks and swatches mix their colour from. */
export const tint = (color: number) => {
  const c = COLORS[color % COLORS.length];
  return { "--h": c.h, "--c": c.c ?? 1, "--dl": c.dl ?? 0 };
};

/** One block on one weekday: `day` is its column (0 = Monday); lane and lanes place it beside overlapping ones. */
export type WeekEvent = Block & {
  day: number;
  key: string;
  clash: boolean;
  lane: number;
  lanes: number;
};

/**
 * A week's blocks as the weeks draw them: one event per weekday each meets, laid out so overlaps share the day.
 * One-time meetings stay off the typical week (they'd show every week); clash detection still counts them.
 * `clash` comes from the exact clashes, not from overlapping on screen. Keys follow a meeting's place in its
 * course, so a swapped section's blocks glide rather than jump.
 */
export function weekEvents(blocks: Block[], clashes: Clash[]): WeekEvent[][] {
  const clashing = DAYS.map(() => new Set<Block>()); // each column's blocks in a clash
  for (const c of clashes) clashing[column(c.day)]?.add(c.a).add(c.b);
  const seen = new Map<string, number>();
  const days: WeekEvent[][] = DAYS.map(() => []);
  for (const b of blocks)
    if (!once(b))
      for (const day of b.days.map(column))
        if (day >= 0) {
          const kind = `${b.code} ${b.section.type}`;
          const n = seen.get(kind) ?? 0;
          seen.set(kind, n + 1);
          const clash = clashing[day].has(b);
          days[day].push({
            ...b,
            day,
            key: `${kind} ${n}`,
            clash,
            lane: 0,
            lanes: 1,
          });
        }
  return days.map(lanes);
}

/** Overlapping events in a day sit side by side: sets each one's lane and how many lanes its group needs. */
function lanes(events: WeekEvent[]) {
  const sorted = [...events].sort((a, b) => a.start - b.start || b.end - a.end);
  let group: WeekEvent[] = [];
  let ends: number[] = [];
  let groupEnd = -1;
  const close = () => {
    for (const e of group) e.lanes = ends.length;
  };
  for (const e of sorted) {
    if (e.start >= groupEnd) {
      close();
      group = [];
      ends = [];
    }
    const lane = ends.findIndex((end) => end <= e.start);
    e.lane = lane < 0 ? ends.length : lane;
    ends[e.lane] = e.end;
    group.push(e);
    groupEnd = Math.max(groupEnd, e.end);
  }
  close();
  return sorted;
}

/** The hours a week shows: at least 8am to 8pm, stretched to whole hours around any class outside them. */
export function hours(events: WeekEvent[][]) {
  const all = events.flat();
  return {
    from: Math.min(480, ...all.map((e) => Math.floor(e.start / 60) * 60)),
    to: Math.max(1200, ...all.map((e) => Math.ceil(e.end / 60) * 60)),
  };
}

/**
 * A course lands: each of its blocks grows from 0.8 on the delight spring about its own centre, out of an 8px blur
 * as it fades in (Josh Puckett's Bloom), the fade on Lochie Axon's "smooth" 300ms curve, each 40ms after the last.
 * Call once its blocks are drawn: land(the .week or .pw element, its code, DELIGHT).
 */
export function land(week: Element, code: string, spring: object) {
  week
    .querySelectorAll<HTMLElement>(`[data-code="${code}"]`)
    .forEach((el, i) => {
      const delay = i * 0.04;
      el.style.opacity = "0"; // held hidden through the delay
      go(el, { transform: ["scale(0.8)", "scale(1)"] }, { ...spring, delay }); // a whole transform: on the compositor
      go(
        el,
        { opacity: [0, 1], filter: ["blur(8px)", "blur(0px)"] },
        { duration: 0.3, ease: [0.19, 1, 0.22, 1], delay },
      ).then(() => el.style.removeProperty("filter"));
    });
}

/**
 * A course leaves: a copy of each of its blocks stays where it was and fades and shrinks out on the leaving spring
 * while the real ones unmount, so you see what went. Call just before the change: leave(the .week or .pw, its code).
 */
export function leave(week: Element, code: string) {
  for (const el of week.querySelectorAll<HTMLElement>(
    `[data-code="${code}"]`,
  )) {
    const ghost = el.cloneNode(true) as HTMLElement;
    ghost.removeAttribute("data-code"); // so land() and settle() never pick it up
    ghost.removeAttribute("data-key");
    ghost.inert = true;
    ghost.ariaHidden = "true";
    ghost.style.pointerEvents = "none";
    el.parentElement?.append(ghost);
    go(
      ghost,
      { opacity: 0, transform: ["scale(1)", "scale(0.9)"] },
      LEAVE,
    ).then(() => ghost.remove());
  }
}

// A week of classes, Monday to Friday, at least 8am to 8pm, for a wide screen. `today`: the column to mark. Blocks
// are buttons (`onTap`) and glide when a section changes.
export function Week({
  blocks,
  clashes,
  today,
  onTap,
}: {
  blocks: Block[];
  clashes: Clash[];
  today: number;
  onTap?: (event: WeekEvent) => void;
}) {
  const days = weekEvents(blocks, clashes);
  const { from, to } = hours(days);
  const at = (m: number) => (m - from) / 60;
  const place = (start: number, end: number) => ({
    "--at": at(start),
    "--length": at(end) - at(start),
  });
  const labels = Array.from(
    { length: (to - from) / 60 + 1 },
    (_, i) => from + i * 60,
  );

  return (
    <div class="week" style={{ "--hours": (to - from) / 60, "--move": MOVE }}>
      <span />
      {DAYS.map((name, d) => (
        <span key={name} class={`week-name${d === today ? " today" : ""}`}>
          {name}
        </span>
      ))}
      <div class="week-hours" aria-hidden="true">
        {labels.map((m) => (
          <span key={m} style={{ "--at": at(m) }}>
            {time(m)}
            {half(m)}
          </span>
        ))}
      </div>
      {DAYS.map((name, d) => (
        <div key={name} class="week-day">
          {days[d].map((e) => (
            <button
              type="button"
              key={e.key}
              class="week-event"
              data-key={e.key}
              data-code={e.code}
              onClick={() => onTap?.(e)}
              aria-label={`${displayCode(e.code)} ${e.section.type} ${e.section.number}, ${name} ${span(e.start, e.end)}${e.clash ? ", clashes" : ""}`}
              style={{
                ...place(e.start, e.end),
                "--lane": e.lane,
                "--lanes": e.lanes,
                ...tint(e.color),
              }}
            >
              <b class="week-code">{displayCode(e.code)}</b>
              <span class="week-meta">
                <span class="week-type">{e.section.type} · </span>
                {span(e.start, e.end)}
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
