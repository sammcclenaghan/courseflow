// The wide calendar: the week beside the sidebar, Monday to Friday, 8 AM – 8 PM or as long as the classes run.
import { useState } from "preact/hooks";
import { cn } from "../cn.ts";
import { addDays, today as todayIs } from "../dates.ts";
import {
  hourRows,
  place,
  span as tight,
  WEEKDAYS,
  type WeekEvent,
} from "../events.ts";
import { DAYS, range, weekLabel } from "../format.ts";
import { mondayOf, type Span } from "../weeks.ts";
import { EventText, Landing } from "./event.tsx";
import { Button } from "./ui/button.tsx";
import { Icon } from "./ui/icon.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip.tsx";

/** Every week of the term at a glance; pick one to jump there. */
function WeekGrid({
  span,
  week,
  choose,
}: {
  span: Span;
  week: number;
  choose: (w: number) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {Array.from({ length: span.weeks }, (_, w) => {
        const mon = mondayOf(span, w);
        return (
          <button
            type="button"
            key={mon}
            onClick={() => choose(w)}
            aria-current={w === week || undefined}
            className={cn(
              "interactive focus-ring flex h-10 items-center justify-center rounded-lg px-3 text-base font-medium whitespace-nowrap",
              w === week
                ? "bg-background font-strong text-foreground shadow-ui-sm"
                : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
            )}
          >
            Week {w + 1}
          </button>
        );
      })}
    </div>
  );
}

export type CalendarProps = {
  /** The term's teaching weeks (weeks.ts), or null while they load: the grid stands empty, without dates. */
  span: Span | null;
  /** The week on show, counted from 0. */
  week: number;
  setWeek: (w: number) => void;
  /** The day's first and last minute, on the hour: [480, 1200] is 8 AM – 8 PM. */
  hours: [number, number];
  /** The classes that meet in this week. */
  events: WeekEvent[];
  /** A class was pressed: open its course, with the section type to change if that's the choice. */
  open: (course: string, type: string) => void;
  /** A course is being added, so the classes already there aren't buttons for now. */
  adding: boolean;
  /** Today, "YYYY-MM-DD": its column's name is marked. The real one by default. */
  today?: string;
};

export function Calendar({
  span,
  week,
  setWeek,
  hours,
  events,
  open,
  adding,
  today = todayIs(),
}: CalendarProps) {
  const [weeksOpen, setWeeksOpen] = useState(false);
  const monday = span && mondayOf(span, week);
  const last = (span?.weeks ?? 1) - 1;
  const rows = hourRows(hours);
  const placed = place(events, 4, 0.55, hours);
  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-18 shrink-0 items-center justify-between gap-4 px-5">
        <h1 className="text-title font-strong">
          {monday && weekLabel(monday)}
        </h1>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="icon-lg"
            aria-label="Previous week"
            disabled={!span || week === 0}
            onClick={() => setWeek(week - 1)}
            className="rounded-pill"
          >
            <Icon name="chevron-left" />
          </Button>
          <Button
            variant="secondary"
            size="icon-lg"
            aria-label="Next week"
            disabled={!span || week === last}
            onClick={() => setWeek(week + 1)}
            className="rounded-pill"
          >
            <Icon name="chevron-right" />
          </Button>
          <Popover open={weeksOpen} onOpenChange={setWeeksOpen}>
            <PopoverTrigger
              render={
                <Button
                  variant="secondary"
                  size="lg"
                  disabled={!span}
                  className="rounded-pill font-strong"
                />
              }
            >
              <Icon name="grid" />
              Weeks
            </PopoverTrigger>
            <PopoverContent
              side="bottom"
              align="end"
              sideOffset={8}
              aria-label="Weeks"
              className="w-88 rounded-tray! border-transparent! bg-muted! p-2! shadow-ui-lg"
            >
              {span && (
                <WeekGrid
                  span={span}
                  week={week}
                  choose={(w) => {
                    setWeek(w);
                    setWeeksOpen(false);
                  }}
                />
              )}
            </PopoverContent>
          </Popover>
        </div>
      </header>
      {/* The week fills the window, down to where a 50-minute class still holds three lines, then scrolls; a small calendar gets the phone's 5rem an hour. */}
      <div className="event-type min-h-0 flex-1 overflow-x-hidden overflow-y-auto border-t-(length:--border-width) border-border">
        {/* 45.25rem and 63.5rem for the usual twelve hours; a longer day keeps each hour's height. */}
        <div
          style={{ "--hours": rows.length }}
          className="grid h-full min-h-[calc(3.0625rem+var(--hours)*3.515625rem)] grid-cols-[3.25rem_repeat(5,minmax(0,1fr))] grid-rows-[auto_minmax(0,1fr)] @max-[800px]/calendar:h-[calc(3.0625rem+var(--hours)*5.0364583rem)]"
        >
          <div className="sticky top-0 z-2 mb-2.5 bg-background" />
          {DAYS.map((d, i) => {
            const date = monday && addDays(monday, i);
            const now = date === today;
            return (
              <div
                key={d}
                aria-current={now ? "date" : undefined}
                className="sticky top-0 z-2 flex bg-background h-14 items-center gap-1 border-l-(length:--border-width) border-border pl-[12px] text-axis whitespace-nowrap"
              >
                {/* As on the phone: small, and starting where the class names below it start (gap 4px + its padding). */}
                <span className={now ? "font-medium" : "text-muted-foreground"}>
                  {d}
                </span>
                <span className="font-strong tabular-nums">
                  {date && +date.slice(8)}
                </span>
              </div>
            );
          })}
          <div className="flex flex-col">
            {rows.map((h) => (
              <div key={h} className="relative flex-1">
                <span className="absolute top-0 right-2 -translate-y-1/2 text-axis whitespace-nowrap text-muted-foreground tabular-nums">
                  {((h + 11) % 12) + 1} {h < 12 ? "AM" : "PM"}
                </span>
              </div>
            ))}
          </div>
          {DAYS.map((d, day) => (
            <div
              key={d}
              className={cn(
                "relative isolate flex flex-col border-t-(length:--border-width) border-l-(length:--border-width) border-border",
                placed[day].some((p) => p.e.pop !== undefined)
                  ? "z-1 overflow-y-clip"
                  : "overflow-hidden",
              )}
            >
              {rows.map((h) => (
                <div
                  key={h}
                  className="flex-1 border-t-(length:--border-width) border-border first:border-t-0"
                />
              ))}
              {placed[day].map(
                ({ e, style }) =>
                  e.pop !== undefined && (
                    <Landing key={`${e.key}-land`} e={e} style={style} />
                  ),
              )}
              {placed[day].map(({ e, small, alone, text, style }) => {
                // A class is a button that opens its course; not while a course is being added, and not a preview.
                // (Always a button, so it isn't remounted, and re-faded, when an add starts or ends.)
                const live = !adding && !e.preview;
                return (
                  <Tooltip key={e.key} disabled={alone}>
                    <TooltipTrigger
                      style={style}
                      tabIndex={live ? 0 : -1}
                      aria-disabled={!live || undefined}
                      aria-label={`${e.code} ${e.type} ${e.section}, ${WEEKDAYS[day]} ${tight(e.start, e.end)}`}
                      onClick={() => live && open(e.course, e.type)}
                      className={cn(
                        "absolute overflow-hidden rounded-[6px] text-left",
                        e.pop !== undefined
                          ? "anim-land"
                          : !e.preview && "anim-swap",
                        e.tone,
                        "focus-ring",
                        live
                          ? "interactive cursor-pointer hover:brightness-95"
                          : "cursor-default",
                      )}
                    >
                      <EventText
                        e={e}
                        small={small}
                        width={text}
                        className={cn(
                          "py-[3px]",
                          alone ? "px-[8px]" : "pl-[5px]",
                        )}
                      />
                    </TooltipTrigger>
                    {/* A card under another, or without its time: hovering says it all. */}
                    <TooltipContent>
                      {e.code} {e.section} · {range(e.start, e.end)}
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
