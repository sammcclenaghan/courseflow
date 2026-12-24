// Phone: the calendar full screen, the course flow in a sheet over it, small trays for choices.
import { Dialog } from "@base-ui/react/dialog";
import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { cn } from "../cn.ts";
import { addDays, formatDate, today as todayIs } from "../dates.ts";
import {
  hourRows,
  type Place,
  place,
  span as tight,
  WEEKDAYS,
  type WeekEvent,
} from "../events.ts";
import { DAYS, termName } from "../format.ts";
import { mondayOf, type Span } from "../weeks.ts";
import { EventText, Landing } from "./event.tsx";
import { RoundButton } from "./round-button.tsx";
import { Icon } from "./ui/icon.tsx";

/** A Family-style tray: floats just inside the screen's edges, rises from below, dismissed by tapping outside. */
function PhoneTray({
  open,
  onOpenChange,
  label,
  children,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  label: string;
  children: ComponentChildren;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="anim-fade fixed inset-0 z-50 bg-scrim" />
        <Dialog.Popup
          aria-label={label}
          // Base UI keeps focus in the tray with focus guards, which on preact/compat turn focus back a moment late:
          // a fast run of Tabs gets past them, into the page behind. So Tab wraps here, at the tray's ends, itself.
          onKeyDown={(e) => {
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
          }}
          className="anim-tray fixed inset-x-[1rem] bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex flex-col gap-3 rounded-tray bg-card p-[1.5rem] text-card-foreground outline-none"
        >
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const rem = () =>
  parseFloat(getComputedStyle(document.documentElement).fontSize);
/** A sliver between back-to-back classes. */
const inset = (s: Place) => ({
  ...s,
  top: `calc(${s.top} + 1.5px)`,
  height: `calc(${s.height} - 3px)`,
});

/**
 * The phone calendar: the whole week, 8 AM – 8 PM, full screen, scrolling; the course tray comes up over it. Swipe sideways
 * for another week (the classes stay put, they're the same every week; the dates move). Tap a class to open its course.
 */
export type PhoneCalendarProps = {
  /** The term on show and every term there is, as codes ("202609"), oldest first. */
  term: string;
  terms: string[];
  setTerm: (t: string) => void;
  /** The term's teaching weeks (weeks.ts), or null while they load: the grid stands empty, without dates. */
  span: Span | null;
  /** The week on show, counted from 0. */
  week: number;
  setWeek: (w: number) => void;
  /** The classes' first and last minute, on the hour (the phone adds an hour above, and runs to 10 PM at least). */
  hours: [number, number];
  /** The classes that meet in this week. */
  events: WeekEvent[];
  /** A class was tapped: change that section. */
  edit: (course: string, type: string) => void;
  /** A course is being added, so the classes already there aren't buttons for now. */
  adding: boolean;
  openSearch: () => void;
  /** Opens the CRN list; left out while the schedule is empty, and the button with it. */
  openRegister?: () => void;
  /** The header's search field has become the page. */
  searching: boolean;
  /** The course tray is up: leave room to scroll the evening past it. */
  trayOpen: boolean;
  /** The search field, for the header, and the course list, for the search page under it. */
  search: ComponentChildren;
  list: ComponentChildren;
  /** Today, "YYYY-MM-DD": its column's name is marked. The real one by default. */
  today?: string;
};

export function PhoneCalendar({
  term,
  terms,
  setTerm,
  span,
  week,
  setWeek,
  hours,
  events,
  edit,
  adding,
  openSearch,
  openRegister,
  searching,
  trayOpen,
  search,
  list,
  today = todayIs(),
}: PhoneCalendarProps) {
  const [weeksOpen, setWeeksOpen] = useState(false);
  const [dx, setDx] = useState(0);
  const swipe = useRef<{ x: number; y: number; t: number; on: boolean } | null>(
    null,
  );
  const swiped = useRef(false);
  const scroller = useRef<HTMLDivElement>(null);
  const monday = span && mondayOf(span, week);
  const last = (span?.weeks ?? 1) - 1;
  // 7 AM on top, so mornings don't start against the edge, and on to 10 PM for evening classes.
  const day: [number, number] = [hours[0] - 60, Math.max(hours[1], 22 * 60)];
  const rows = hourRows(day);
  const placed = place(events, 1, 0.5, day);
  const first = day[0];
  const previews = events.filter((e) => e.preview || e.pop !== undefined); // being chosen, or just added (so the pop is seen)
  const previewed = previews.map((e) => e.key + (e.preview ? "p" : "c")).join();

  // A section being previewed scrolls into the part of the calendar the sheet leaves showing.
  useEffect(() => {
    const el = scroller.current;
    let these = previews;
    if (!el || !these.length) return;
    const box = el.getBoundingClientRect();
    // Where the tray will rest (not where its rise has got to): it sits at the bottom, as tall as it is.
    const tray = document.querySelector<HTMLElement>(
      'section[aria-label="Courses"]',
    );
    const room =
      Math.min(
        box.bottom,
        tray
          ? innerHeight -
              parseFloat(getComputedStyle(tray).bottom) -
              (+(tray.dataset.rest ?? 0) || tray.offsetHeight)
          : box.bottom,
      ) - box.top;
    const px = (m: number) => ((m - first) / 60) * 5 * rem();
    // Too tall to show at once: the step just chosen (the last type there is) is the one to see.
    if (
      px(Math.max(...these.map((e) => e.end))) -
        px(Math.min(...these.map((e) => e.start))) >
      room - 2 * rem()
    ) {
      const t = these.at(-1)?.type; // previews come in the order they're chosen
      these = these.filter((e) => e.type === t);
    }
    const start = Math.min(...these.map((e) => e.start));
    const end = Math.max(...these.map((e) => e.end));
    if (px(start) < el.scrollTop || px(end) > el.scrollTop + room)
      el.scrollTo({ top: px(start) - 2 * rem() }); // smoothly, unless motion is reduced (the scroller's class)
  }, [previewed, first]);

  return (
    <main className="absolute inset-0 flex flex-col pt-[env(safe-area-inset-top)]">
      {/* The week as the title, its dates beside it; search is a round button. In search the title folds away and the field takes its place. */}
      <div
        className={cn(
          "grid shrink-0 ease-sheet transition-[grid-template-rows,opacity]",
          searching ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]",
        )}
      >
        <div className="overflow-hidden">
          <header className="flex h-[3.5rem] items-center justify-between gap-3 px-5">
            <button
              type="button"
              onClick={() => setWeeksOpen(true)}
              className="interactive focus-ring -mx-1.5 flex min-w-0 items-baseline gap-2 rounded-lg px-1.5 py-1"
            >
              {span && (
                <span
                  key={`${term}-${week}`}
                  className="anim-swap shrink-0 text-[1.125rem] leading-6 font-strong"
                >
                  {`Week ${week + 1}`}
                </span>
              )}
              <span className="flex items-center gap-1 text-base whitespace-nowrap text-muted-foreground">
                {termName(term)}
                <Icon name="chevron-down" className="size-3.5" />
              </span>
            </button>
            <span className="flex-1" />
            {openRegister && (
              <button
                type="button"
                aria-label="CRNs to register"
                onClick={openRegister}
                className="anim-pop-in interactive focus-ring -mr-1 flex size-[2.75rem] shrink-0 items-center justify-center rounded-pill"
              >
                <Icon name="list" className="size-[1.5rem]" />
              </button>
            )}
            <button
              type="button"
              aria-label="Find a course"
              onClick={openSearch}
              className="interactive focus-ring -mr-[0.625rem] flex size-[2.75rem] shrink-0 items-center justify-center rounded-pill"
            >
              <Icon name="search" className="size-[1.5rem]" />
            </button>
          </header>
        </div>
      </div>
      {/* The field stays mounted (folded shut) so the button can focus it in the same tap, which is what brings up the iOS keyboard. */}
      <div
        className={cn(
          "grid shrink-0 ease-sheet transition-[grid-template-rows,opacity]",
          searching ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div
          className="overflow-hidden"
          onScroll={(e) => {
            e.currentTarget.scrollTop = 0;
          }}
        >
          {search}
        </div>
      </div>
      <PhoneTray open={weeksOpen} onOpenChange={setWeeksOpen} label="Weeks">
        <div className="mb-[0.375rem] flex items-center justify-between">
          <p className="text-[1.125rem] leading-6 font-strong">Weeks</p>
          <RoundButton
            icon="x"
            label="Close"
            onClick={() => setWeeksOpen(false)}
          />
        </div>
        {/* The term, then its weeks: one place for both. */}
        <div
          role="radiogroup"
          aria-label="Term"
          className="flex gap-0.5 rounded-pill bg-muted p-[3px]"
        >
          {terms.map((t) => (
            // biome-ignore lint/a11y/useSemanticElements: a segmented control of buttons; a native radio can't be drawn as one
            <button
              type="button"
              key={t}
              role="radio"
              aria-checked={t === term}
              onClick={() => setTerm(t)}
              className={cn(
                "interactive focus-ring h-8 flex-auto rounded-pill text-base font-medium whitespace-nowrap text-muted-foreground",
                t === term &&
                  "bg-background font-strong text-foreground shadow-ui-sm",
              )}
            >
              {termName(t)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: span?.weeks ?? 0 }, (_, w) => {
            const mon = span ? mondayOf(span, w) : "";
            return (
              <button
                type="button"
                key={mon}
                onClick={() => {
                  setWeek(w);
                  setWeeksOpen(false);
                }}
                aria-current={w === week || undefined}
                className={cn(
                  "interactive focus-ring flex h-14 flex-col items-center justify-center rounded-lg bg-muted",
                  w === week && "bg-primary text-primary-foreground",
                )}
              >
                <span className="text-base leading-5 font-strong tabular-nums">
                  {w + 1}
                </span>
                <span
                  className={cn(
                    "text-axis leading-4 text-muted-foreground",
                    w === week && "text-primary-foreground/70",
                  )}
                >
                  {formatDate(mon, false)}
                </span>
              </button>
            );
          })}
        </div>
      </PhoneTray>
      <div className="relative min-h-0 flex-1">
        <div
          className={cn(
            "absolute inset-0 flex touch-pan-y flex-col select-none ease-sheet transition-[opacity,translate]",
            searching && "pointer-events-none translate-y-4 opacity-0",
          )}
          onPointerDown={(e) => {
            swipe.current = {
              x: e.clientX,
              y: e.clientY,
              t: e.timeStamp,
              on: false,
            };
            swiped.current = false;
          }}
          onPointerMove={(e) => {
            const s = swipe.current;
            if (!s) return;
            const x = e.clientX - s.x;
            if (!s.on) {
              if (Math.abs(x) < 8) return;
              if (Math.abs(e.clientY - s.y) > Math.abs(x)) {
                swipe.current = null;
                return;
              }
              s.on = swiped.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
            }
            // Past the term's first or last week the dates only give a little.
            setDx(
              (x > 0 && week === 0) || (x < 0 && week === last) ? x * 0.2 : x,
            );
          }}
          onPointerUp={(e) => {
            const s = swipe.current;
            swipe.current = null;
            if (!s?.on) return;
            const x = e.clientX - s.x;
            const v = x / Math.max(1, e.timeStamp - s.t);
            setDx(0);
            if ((x < -56 || v < -0.4) && week < last) setWeek(week + 1);
            else if ((x > 56 || v > 0.4) && week > 0) setWeek(week - 1);
          }}
          onPointerCancel={() => {
            swipe.current = null;
            setDx(0);
          }}
        >
          <div className="grid shrink-0 grid-cols-[3rem_repeat(5,minmax(0,1fr))] border-b-(length:--border-width) border-border/70">
            <div />
            {DAYS.map((d, i) => {
              const date = monday && addDays(monday, i);
              const now = date === today;
              return (
                <div
                  key={d}
                  aria-current={now ? "date" : undefined}
                  className="flex h-11 items-center overflow-hidden pl-[7.5px]"
                >
                  <span
                    key={`${term}-${week}`}
                    style={{
                      translate: `${dx}px 0`,
                      opacity: 1 - Math.min(0.6, Math.abs(dx) / 200),
                    }}
                    className={cn(
                      "anim-swap flex items-center gap-1 text-axis whitespace-nowrap",
                      !dx && "transition-[translate,opacity] ease-sheet",
                    )}
                  >
                    <span
                      className={now ? "font-medium" : "text-muted-foreground"}
                    >
                      {d.slice(0, 3)}
                    </span>
                    <span className="font-strong tabular-nums">
                      {date && +date.slice(8)}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
          {/* A fixed 5rem an scrolling. */}
          <div
            ref={scroller}
            className="event-type min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain motion-safe:scroll-smooth"
          >
            <div
              style={{ height: `${rows.length * 5}rem` }}
              className="relative grid grid-cols-[3rem_repeat(5,minmax(0,1fr))]"
            >
              {/* Hour lines run under the times too, like a ruled page; each time hangs just below its line. */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 right-0 left-[0.5rem] flex flex-col"
              >
                {/* 7 AM's line is the day row's own border, so the top rests right on it. */}
                {rows.map((h) => (
                  <div
                    key={h}
                    className="flex-1 border-t-(length:--border-width) border-border/60 first:border-t-0"
                  />
                ))}
              </div>
              <div className="flex flex-col">
                {rows.map((h) => (
                  <div key={h} className="relative flex-1">
                    <span className="absolute top-1 left-[0.5rem] text-axis leading-4 font-medium whitespace-nowrap text-muted-foreground/80 tabular-nums">
                      {((h + 11) % 12) + 1} {h < 12 ? "AM" : "PM"}
                    </span>
                  </div>
                ))}
              </div>
              {DAYS.map((d, column) => (
                <div
                  key={d}
                  className={cn(
                    "relative isolate border-l-(length:--border-width) border-border/50",
                    placed[column].some((p) => p.e.pop !== undefined) && "z-1",
                  )}
                >
                  <div className="absolute inset-0">
                    {placed[column].map(
                      ({ e, style }) =>
                        e.pop !== undefined && (
                          <Landing
                            key={`${e.key}-land`}
                            small
                            e={e}
                            style={inset(style)}
                          />
                        ),
                    )}
                    {placed[column].map(({ e, small, alone, text, style }) => {
                      const live = !adding && !e.preview;
                      return (
                        <button
                          type="button"
                          key={e.key}
                          style={inset(style)}
                          tabIndex={live ? 0 : -1}
                          aria-disabled={!live || undefined}
                          aria-label={`${e.code} ${e.type} ${e.section}, ${WEEKDAYS[column]} ${tight(e.start, e.end)}`}
                          onClick={() =>
                            !swiped.current && live && edit(e.course, e.type)
                          }
                          className={cn(
                            "interactive absolute overflow-hidden rounded-[6px] text-left transition-[left,width,scale,background-color,color] ease-sheet",
                            e.pop !== undefined ? "anim-land" : "anim-swap",
                            e.tone,
                          )}
                        >
                          <EventText
                            e={e}
                            small={small}
                            width={text}
                            className={cn(
                              "py-[4px]",
                              alone ? "px-[4px]" : "pl-[2px]",
                            )}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            {/* Room under the hours so the evening can scroll up past the course tray. */}
            <div
              aria-hidden
              style={{
                height: trayOpen
                  ? "62dvh"
                  : "calc(1rem + env(safe-area-inset-bottom))",
              }}
            />
          </div>
        </div>
        {/* The search page: the course list, under the field. */}
        <div
          aria-hidden={!searching}
          className={cn(
            "absolute inset-0 flex flex-col bg-background ease-sheet transition-[opacity,translate,visibility]",
            !searching && "invisible translate-y-4 opacity-0",
          )}
        >
          {list}
        </div>
      </div>
    </main>
  );
}
