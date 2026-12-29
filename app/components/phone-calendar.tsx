// Phone: the calendar full screen, the course flow in a tray over it, a small menu for the term, and a row of weeks.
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
import { Menu } from "./menu.tsx";
import { Button } from "./ui/button.tsx";
import { Icon } from "./ui/icon.tsx";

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
  /** A class was tapped: open its course, with the section type to change if that's the choice. */
  open: (course: string, type: string) => void;
  /** A course is being added, so the classes already there aren't buttons for now. */
  adding: boolean;
  /** The search page is up, over everything here. */
  searching: boolean;
  /** The search button was tapped. */
  openSearch: () => void;
  /** The course tray is up: leave room to scroll the evening past it. */
  trayOpen: boolean;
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
  open,
  adding,
  searching,
  trayOpen,
  openSearch,
  today = todayIs(),
}: PhoneCalendarProps) {
  const [weeksOpen, setWeeksOpen] = useState(false);
  const strip = useRef<HTMLFieldSetElement>(null);
  // The week on show stays in the middle of the row of weeks, however it was got to.
  useEffect(() => {
    const el = strip.current;
    const at = el?.querySelector<HTMLElement>("[aria-current]");
    if (el && at)
      el.scrollLeft = at.offsetLeft - (el.clientWidth - at.offsetWidth) / 2;
  }, [span, week]);
  const [dx, setDx] = useState(0);
  const swipe = useRef<{ x: number; y: number; t: number; on: boolean } | null>(
    null,
  );
  const swiped = useRef(false);
  const monday = span && mondayOf(span, week);
  const last = (span?.weeks ?? 1) - 1;
  // 7 AM on top, so mornings don't start against the edge, and on to 10 PM for evening classes.
  const day: [number, number] = [hours[0] - 60, Math.max(hours[1], 22 * 60)];
  const rows = hourRows(day);
  const placed = place(events, 1, 0.4, day);
  return (
    <main
      inert={searching}
      className="absolute inset-0 flex flex-col pt-[env(safe-area-inset-top)]"
    >
      {/* One row, always the same: the term, which everything here follows, then the weeks and the search. */}
      <header className="flex h-[3.5rem] shrink-0 items-center gap-2 px-[1rem]">
        <Menu
          label="Term"
          value={term}
          options={terms.map((t) => ({ value: t, label: termName(t) }))}
          onChange={setTerm}
          className="mr-auto h-[2.75rem] gap-1 rounded-lg! bg-transparent! px-0 font-strong"
        />
        <Button
          variant="secondary"
          size="lg"
          disabled={!span}
          aria-expanded={weeksOpen}
          onClick={() => setWeeksOpen(!weeksOpen)}
          className="rounded-pill font-strong"
        >
          <Icon name="grid" />
          Weeks
        </Button>
        <Button
          variant="secondary"
          size="icon-lg"
          aria-label="Find a course"
          onClick={openSearch}
          className="rounded-pill"
        >
          <Icon name="search" />
        </Button>
      </header>
      {/* The term's weeks, in a row that makes the week below move down for it, and goes once one is
          picked. */}
      <div
        inert={!weeksOpen}
        className={cn(
          "grid shrink-0 ease-spring transition-[grid-template-rows,opacity]",
          weeksOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="overflow-hidden">
          <fieldset
            ref={strip}
            aria-label="Weeks"
            className="relative flex min-w-0 gap-1 overflow-x-auto overscroll-x-contain px-[1rem] pb-2 [scrollbar-width:none] motion-safe:scroll-smooth"
          >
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
                    "interactive focus-ring flex h-[2.75rem] shrink-0 flex-col items-center justify-center rounded-lg px-3 whitespace-nowrap text-muted-foreground tabular-nums -outline-offset-2",
                    w === week && "bg-muted text-foreground",
                  )}
                >
                  <span className="text-base leading-5 font-strong">
                    Week {w + 1}
                  </span>
                  <span className="text-axis leading-4">
                    {formatDate(mon, false)}
                  </span>
                </button>
              );
            })}
          </fieldset>
        </div>
      </div>
      <div className="relative min-h-0 flex-1 overflow-clip">
        <div
          className="absolute inset-0 flex touch-pan-y flex-col select-none"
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
                      !dx && "transition-[translate,opacity] ease-spring",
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
          <div className="event-type min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain motion-safe:scroll-smooth">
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
                    {placed[column].map(({ e, alone, text, style }) => {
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
                            !swiped.current && live && open(e.course, e.type)
                          }
                          className={cn(
                            "interactive absolute overflow-hidden rounded-[6px] text-left",
                            e.pop !== undefined
                              ? "anim-land"
                              : !e.preview && "anim-swap",
                            e.tone,
                          )}
                        >
                          <EventText
                            e={e}
                            phone
                            width={text}
                            className={cn(
                              "py-[4px]",
                              alone ? "px-[5px]" : "pl-[3px]",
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
                  ? "var(--tray-height)"
                  : "calc(1rem + env(safe-area-inset-bottom))",
              }}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
