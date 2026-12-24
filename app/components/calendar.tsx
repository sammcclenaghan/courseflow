// The wide calendar: the week beside the sidebar, Monday to Friday, 8 AM – 8 PM.
import { useState } from "preact/hooks";
import { type Block, HOURS, place, span, WEEKDAYS } from "../blocks.ts";
import { cn } from "../cn.ts";
import {
  addDays,
  mondayOf,
  month,
  TERMS,
  thisWeek,
  weekLabel,
} from "../terms.ts";
import { DAYS, range } from "../time.ts";
import { EventText, Landing } from "./event.tsx";
import { Button } from "./ui/button.tsx";
import { Icon } from "./ui/icon.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip.tsx";

/** Every week of the term at a glance; pick one to jump there. */
function WeekGrid({
  term,
  week,
  choose,
}: {
  term: string;
  week: number;
  choose: (w: number) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-1">
      {Array.from({ length: TERMS[term][1] }, (_, w) => {
        const mon = mondayOf(term, w);
        return (
          <button
            type="button"
            key={mon.getTime()}
            onClick={() => choose(w)}
            aria-current={w === week || undefined}
            className={cn(
              "interactive focus-ring flex flex-col rounded-lg px-3 py-2 text-left hover:bg-muted",
              w === week &&
                "bg-primary text-primary-foreground hover:bg-primary",
            )}
          >
            <span className="text-base leading-6 font-medium">
              Week {w + 1}
            </span>
            <span
              className={cn(
                "text-base leading-6 text-muted-foreground",
                w === week && "text-primary-foreground/70",
              )}
            >
              {month(mon)} {mon.getDate()}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Calendar({
  term,
  week,
  setWeek,
  events,
  edit,
  adding,
}: {
  term: string;
  week: number;
  setWeek: (w: number) => void;
  events: Block[];
  /** A class was pressed: change that section. */
  edit: (course: string, type: string) => void;
  /** A course is being added, so the classes already there aren't buttons for now. */
  adding: boolean;
}) {
  const [weeksOpen, setWeeksOpen] = useState(false);
  const monday = mondayOf(term, week);
  const today = new Date().toDateString();
  const last = TERMS[term][1] - 1;
  const placed = place(events, 4, 0.55);
  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-18 shrink-0 items-center justify-between gap-4 px-5">
        <h1
          key={`${term}-${week}`}
          className="anim-swap text-title font-strong"
        >
          {weekLabel(monday)}
        </h1>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="lg"
            onClick={() => setWeek(thisWeek(term))}
            className="rounded-pill font-strong"
          >
            Today
          </Button>
          <Button
            variant="secondary"
            size="icon-lg"
            aria-label="Previous week"
            disabled={week === 0}
            onClick={() => setWeek(week - 1)}
            className="rounded-pill"
          >
            <Icon name="chevron-left" />
          </Button>
          <Button
            variant="secondary"
            size="icon-lg"
            aria-label="Next week"
            disabled={week === last}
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
              className="w-88 rounded-xl! border-transparent! p-1.5! shadow-ui-lg"
            >
              <WeekGrid
                term={term}
                week={week}
                choose={(w) => {
                  setWeek(w);
                  setWeeksOpen(false);
                }}
              />
            </PopoverContent>
          </Popover>
        </div>
      </header>
      {/* The week fills the window, down to where a 50-minute class still holds three lines, then scrolls; a small calendar gets the phone's 5rem an hour. */}
      <div className="event-type min-h-0 flex-1 overflow-x-hidden overflow-y-auto border-t-(length:--border-width) border-border">
        <div className="grid h-full min-h-[45.25rem] grid-cols-[3.25rem_repeat(5,minmax(0,1fr))] grid-rows-[auto_minmax(0,1fr)] @max-[800px]/calendar:h-[63.5rem]">
          <div className="sticky top-0 z-2 mb-2.5 bg-background" />
          {DAYS.map((d, i) => {
            const date = addDays(monday, i);
            const now = date.toDateString() === today;
            return (
              <div
                key={d}
                className="sticky top-0 z-2 flex bg-background h-14 items-center gap-1 border-l-(length:--border-width) border-border pl-[12px] text-axis whitespace-nowrap"
              >
                {/* As on the phone: small, and starting where the class names below it start (gap 4px + its padding). */}
                <span className={now ? "font-medium" : "text-muted-foreground"}>
                  {d}
                </span>
                <span className="font-strong tabular-nums">
                  {date.getDate()}
                </span>
              </div>
            );
          })}
          <div className="flex flex-col">
            {HOURS.map((h) => (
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
              {HOURS.map((h) => (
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
                // A class is a button that changes its section; not while a course is being added, and not a preview.
                // (Always a button, so it isn't remounted, and re-faded, when an add starts or ends.)
                const live = !adding && !e.preview;
                return (
                  <Tooltip key={e.key} disabled={alone}>
                    <TooltipTrigger
                      style={style}
                      tabIndex={live ? 0 : -1}
                      aria-disabled={!live || undefined}
                      aria-label={`${e.code} ${e.type} ${e.section}, ${WEEKDAYS[day]} ${span(e.start, e.end)}`}
                      onClick={() => live && edit(e.course, e.type)}
                      className={cn(
                        "absolute overflow-hidden rounded-[6px] text-left transition-[left,width,background-color,color,filter,translate,scale] ease-sheet",
                        e.pop !== undefined ? "anim-land" : "anim-swap",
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
