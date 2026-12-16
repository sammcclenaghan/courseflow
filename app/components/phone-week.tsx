import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { displayCode } from "../../catalog/codes.ts";
import { DAYS, half, span, time } from "../format.ts";
import type { Block, Clash } from "../schedule.ts";
import { ARRIVE, MOVE, REDUCED, timing } from "./motion.ts";
import { hours, tint, type WeekEvent, weekEvents } from "./week.tsx";
import "./phone-week.css";

const NAMES = 32; // the day-name row
const HOUR = 72; // a 50-minute class has room for its code on two lines and its type

type Props = {
  blocks: Block[];
  clashes: Clash[];
  /** The column to mark, 0 = Monday. */
  today: number;
  onTap: (event: WeekEvent) => void;
  /** { code, type } of the meeting to keep in sight above the `cover` px a tray covers at the bottom. */
  keep?: { code: string; type: string } | null;
  cover?: number;
  /** Resting under a week tray: out of reach of Tab and screen readers while the tray is modal. */
  inert?: boolean;
};

/**
 * Where the week scrolls to show its earliest class (its top `y` px down the grid), or null to stay put: on first
 * drawing one (`was` is null), and when a class earlier than the last (`was`) arrives above what's in sight. Not while
 * a tray covers the week (`covered`), which keeps its own class in sight.
 */
export function reveal(
  y: number,
  scrollTop: number,
  was: number | null,
  first: number,
  covered: boolean,
) {
  const top = Math.max(0, y - 12);
  if (was === null) return top;
  if (covered || first >= was || top >= scrollTop) return null;
  return top;
}

/** Whether a later-laned class lies over the top of `e`, where its code is, so only a strip of `e` shows there. */
export const covered = (e: WeekEvent, events: WeekEvent[]) =>
  events.some(
    (o) =>
      o.day === e.day &&
      o.lane > e.lane &&
      o.start < e.start + 30 && // its code's two lines
      o.end > e.start,
  );

// The week on a phone, B · Scroll: Monday to Friday at once, at least 8am to 8pm, scrolling, with one unlabelled
// hour past the last so the day runs off the screen. Opens on the first class. Clashing blocks layer like cards.
export function PhoneWeek({
  blocks,
  clashes,
  today,
  onTap,
  keep,
  cover = 0,
  inert,
}: Props) {
  const el = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const shown = useRef<number | null>(null); // the earliest class the week last scrolled for
  const placed = useRef(new Map<string, [number, number]>()); // each block's place, as last drawn
  const [height, setHeight] = useState(0); // the scroller's height; blocks wait for it so they don't glide in at load

  useLayoutEffect(() => {
    const s = scroller.current;
    if (!s) return;
    const ro = new ResizeObserver(([e]) => setHeight(e.contentRect.height));
    ro.observe(s);
    return () => ro.disconnect();
  }, []);

  const days = weekEvents(blocks, clashes);
  const events = days.flat();
  const { from, to } = hours(days);
  const count = (to - from) / 60;
  const at = (m: number) => (m - from) / 60;

  // Opens on the first class, once there is one, and scrolls up to a class added above what's in sight.
  useLayoutEffect(() => {
    const s = scroller.current;
    if (!height || !s || !events.length) return;
    const first = Math.min(...events.map((e) => e.start));
    const was = shown.current;
    shown.current = first;
    const top = reveal(at(first) * HOUR, s.scrollTop, was, first, !!cover);
    if (top !== null)
      s.scrollTo({
        top,
        behavior: REDUCED || was === null ? "instant" : "smooth",
      });
  });

  // Blocks glide on the compositor (FLIP): one that moves is drawn at its new place at once and slides there, as a
  // translate, from wherever it showed, mid-glide included. Its size, if that changes too, still glides in CSS.
  useLayoutEffect(() => {
    const was = placed.current;
    const now = new Map<string, [number, number]>();
    const moves: [HTMLElement, string][] = [];
    // Every read first, then every write, so the reads cost one layout.
    for (const b of el.current?.querySelectorAll<HTMLElement>(
      ".pw-event[data-key]",
    ) ?? []) {
      const to: [number, number] = [b.offsetLeft, b.offsetTop];
      const from = was.get(b.dataset.key ?? "");
      now.set(b.dataset.key ?? "", to);
      if (REDUCED || !from || (from[0] === to[0] && from[1] === to[1]))
        continue;
      const [x = 0, y = 0] = getComputedStyle(b)
        .translate.split(" ")
        .map((v) => Number.parseFloat(v) || 0);
      moves.push([b, `${from[0] + x - to[0]}px ${from[1] + y - to[1]}px`]);
    }
    for (const [b, offset] of moves) {
      for (const a of b.getAnimations()) if (a.id === "glide") a.cancel();
      b.animate(
        { translate: [offset, "0px 0px"] },
        { ...timing(ARRIVE), id: "glide" },
      );
    }
    placed.current = now;
  });

  // While a tray covers the bottom, the week slides up just enough to keep the kept meeting in sight below the top;
  // a meeting scrolled away above the day names scrolls back into sight first.
  useLayoutEffect(() => {
    const s = scroller.current;
    const root = el.current;
    if (!s || !root) return;
    const kept =
      keep &&
      events.find((e) => e.code === keep.code && e.section.type === keep.type);
    let shift = 0;
    if (kept && cover) {
      let y = s.scrollTop;
      if (at(kept.start) * HOUR < y) {
        y = Math.max(0, at(kept.start) * HOUR - 12);
        s.scrollTo({ top: y, behavior: REDUCED ? "instant" : "smooth" });
      }
      const top = s.offsetTop + NAMES - y;
      shift = Math.max(
        0,
        Math.min(
          top + at(kept.end) * HOUR + 16 - (root.clientHeight - cover),
          top + at(kept.start) * HOUR - s.offsetTop,
        ),
      );
    }
    root.style.translate = `0 ${-shift}px`;
  });

  return (
    <div
      ref={el}
      class="pw"
      inert={inert}
      style={{ "--hour": `${HOUR}px`, "--move": MOVE }}
    >
      <div
        ref={scroller}
        class="pw-scroll"
        onScroll={(e) =>
          el.current?.toggleAttribute(
            "data-scrolled",
            e.currentTarget.scrollTop > 0,
          )
        }
      >
        <div class="pw-names">
          {DAYS.map((n, d) => (
            <span
              key={n}
              class={`pw-name${d === today ? " today" : ""}`}
              style={{ "--x": d * 20 }}
            >
              {n}
            </span>
          ))}
        </div>
        {height > 0 && (
          <div class="pw-grid" style={{ height: `${(count + 1) * HOUR}px` }}>
            {Array.from({ length: count + 1 }, (_, i) => from + i * 60).map(
              (m) => (
                <div key={m} class="pw-hour" style={{ "--at": at(m) }}>
                  <span>
                    {time(m)}
                    {half(m)}
                  </span>
                </div>
              ),
            )}
            <div class="pw-days">
              {events.map((e) => {
                const [subject, number] = displayCode(e.code).split(" ");
                return (
                  <button
                    key={e.key}
                    type="button"
                    class={`pw-event${e.lane ? " over" : ""}${covered(e, events) ? " under" : ""}${e.lanes > 2 ? " crowded" : ""}`}
                    data-key={e.key}
                    data-code={e.code}
                    onClick={() => onTap(e)}
                    aria-label={`${displayCode(e.code)} ${e.section.type} ${e.section.number}, ${DAYS[e.day]} ${span(e.start, e.end)}${e.clash ? ", clashes" : ""}`}
                    style={{
                      "--at": at(e.start),
                      "--length": (e.end - e.start) / 60,
                      "--x": e.day * 20,
                      "--lane": e.lane,
                      "--lanes": e.lanes,
                      ...tint(e.color),
                    }}
                  >
                    <span class="pw-text">
                      <b class="pw-code">
                        <span>{subject}</span> <span>{number}</span>
                      </b>
                      <span class="pw-type">{e.section.type}</span>
                      <span class="pw-time">{span(e.start, e.end)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
