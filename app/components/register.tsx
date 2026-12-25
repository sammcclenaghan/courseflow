// The term's CRNs, to copy into UVic's registration: every course on the schedule with its sections, on the week or
// not (an online class has nothing on the calendar to press, so this is also where it's found). It reads as a
// document inside the Register sheet: a title, a line of how, the state of the schedule over the Copy button, then
// each course in the open.
//
// UVic refuses a schedule with two classes at once, or a course without its lab. So while there's a conflict or a
// section still to choose, Copy stays in sight but refuses: washed out and announced as unavailable, and a press
// shakes the status pill over it and says what's in the way. Nothing is copied until the schedule can be registered.
import { useEffect, useRef, useState } from "preact/hooks";
import { displayCode } from "../../catalog/codes.ts";
import type { TermSections } from "../../catalog/terms.ts";
import { cn } from "../cn.ts";
import { title } from "../courses.ts";
import { overlapped } from "../events.ts";
import { aType, termName } from "../format.ts";
import {
  type conflicts as conflictsOf,
  type Entry,
  missingTypes,
  onWeek,
  picked,
  registration,
} from "../schedule.ts";
import type { Span } from "../weeks.ts";
import { Conflict, Status } from "./status.tsx";
import { When } from "./tray.tsx";
import { Badge } from "./ui/badge.tsx";
import { Button } from "./ui/button.tsx";
import { Icon } from "./ui/icon.tsx";

export function Register({
  term,
  entries,
  sections,
  span,
  phone,
  open,
  choose,
  conflicts,
  edit,
}: {
  term: string;
  entries: Entry[];
  /** The term's sections, once they've loaded. */
  sections: TermSections | undefined;
  span: Span | null;
  phone: boolean;
  /** Opens a course's page. */
  open: (code: string) => void;
  /** Opens the choice a course still needs. */
  choose: (code: string, type: string) => void;
  /** The schedule's conflicts (schedule.ts's conflicts): the count, the marks and the refusal all read it. */
  conflicts: ReturnType<typeof conflictsOf>;
  /** Opens the picker for a section that's on the schedule, to choose another. */
  edit: (code: string, type: string) => void;
}) {
  // What was just copied ("all" or a CRN), and whether the clipboard took it.
  const [copied, setCopied] = useState<{ id: string; ok: boolean } | null>(
    null,
  );
  // Presses on Copy that were refused, since the last word about them faded: each one shakes the pill again.
  const [refused, setRefused] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  /** Shows what a press came to, for two seconds. */
  const tell = (now: typeof copied) => {
    clearTimeout(timer.current);
    setCopied(now);
    if (!now) setRefused((n) => n + 1);
    else setRefused(0);
    timer.current = setTimeout(() => {
      setCopied(null);
      setRefused(0);
    }, 2000);
  };
  const copy = async (text: string, id: string) => {
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      ok = false;
    }
    tell({ id, ok });
  };
  const said = (id: string, text: string) =>
    copied?.id !== id ? text : copied.ok ? "Copied" : "Couldn't copy";

  const crns = sections ? registration(entries, sections) : [];
  const needs = sections
    ? entries.flatMap((entry) =>
        missingTypes(picked(entry, sections), sections[entry.code] ?? []).map(
          (type) => ({ code: entry.code, type }),
        ),
      )
    : [];
  const blocked = conflicts.count > 0 || needs.length > 0;
  const state = conflicts.count
    ? `${conflicts.count} ${conflicts.count === 1 ? "conflict" : "conflicts"}`
    : needs.length === 1
      ? `Needs ${aType(needs[0].type)}`
      : needs.length
        ? `${needs.length} sections to choose`
        : "Ready to register";
  // What's in the way, in words: each conflict once, told from the first of its two sections down the page.
  const inWay: string[] = [];
  const told = new Set<string>();
  for (const mine of crns) {
    for (const side of conflicts.of.get(mine.crn) ?? [])
      if (!told.has(side.other.section.crn))
        inWay.push(
          `${displayCode(mine.code)} ${mine.type} ${mine.number} overlaps ${overlapped(side)}`,
        );
    told.add(mine.crn);
  }
  for (const n of needs)
    inWay.push(`${displayCode(n.code)} needs ${aType(n.type)}`);
  const first = entries.findIndex(
    (entry) =>
      conflicts.courses.has(entry.code) ||
      needs.some((n) => n.code === entry.code),
  );
  const cards = useRef<(HTMLElement | null)[]>([]);
  const press = () => {
    if (blocked) tell(null);
    // One a line: a paste into the first box fills them all.
    else copy(crns.map((r) => r.crn).join("\n"), "all");
  };
  return (
    // A document, not a panel: a title, one muted line, a rule, then each course in the open.
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      {/* The button's own words change; this says so to a screen reader. */}
      <span className="sr-only" role="status">
        {copied
          ? copied.ok
            ? "Copied"
            : "Couldn't copy"
          : refused > 0 && `Not copied. ${inWay.join(". ")}.`}
      </span>
      <span id="in-the-way" className="sr-only">
        {inWay.length > 0 && `${inWay.join(". ")}.`}
      </span>
      <div
        className={cn(
          "mx-auto flex w-full max-w-[42rem] flex-col",
          phone ? "px-[1.5rem] pt-8 pb-12" : "px-6 pt-[9.5rem] pb-24",
        )}
      >
        {/* The sheet's one heading, larger than a page's title (text-title): it's a place of its own. */}
        <h2 className="text-[1.75rem] leading-[1.15] font-strong text-balance">
          Register for {termName(term)}
        </h2>
        <p className="mt-3 text-base text-muted-foreground">
          {crns.length > 0
            ? `In UVic's Register for Classes, pick ${termName(term)}, open Enter CRNs and put each number in its own box.`
            : sections
              ? "Courses you add show up here with their CRNs."
              : "Loading courses…"}
        </p>
        {crns.length > 0 && (
          <div className="mt-8 flex flex-col items-start gap-3 border-t-(length:--border-width) border-border pt-8">
            {/* The wrapper shakes at each refused press (a new key plays it again); the pill inside is one object
                that changes state in place. */}
            <span
              key={refused}
              className={cn("flex", refused > 0 && "motion-safe:anim-refuse")}
            >
              {blocked ? (
                <button
                  type="button"
                  key={state}
                  aria-describedby="in-the-way"
                  onClick={() =>
                    cards.current[first]?.scrollIntoView({
                      block: "start",
                      behavior: matchMedia("(prefers-reduced-motion: reduce)")
                        .matches
                        ? "auto"
                        : "smooth",
                    })
                  }
                  className="interactive focus-ring rounded-pill"
                >
                  {/* The chevron says it goes somewhere: down to what's in the way. */}
                  <Status variant="warning" className="pr-2">
                    {state}
                    <Icon name="chevron-down" className="size-3! opacity-70" />
                  </Status>
                </button>
              ) : (
                <Status key={state} variant="success">
                  {state}
                </Status>
              )}
            </span>
            <Button
              size="lg"
              onClick={press}
              // Washed out but still pressable: a press shakes the pill above.
              aria-disabled={blocked || undefined}
              aria-describedby={blocked ? "in-the-way" : undefined}
              className={cn(
                "h-[3rem] rounded-pill transition-opacity duration-(--dur-overlay)",
                phone ? "self-stretch" : "min-w-64",
                blocked && "opacity-(--disabled-opacity)",
              )}
            >
              <span
                key={copied?.id === "all" ? "said" : "copy"}
                className="anim-swap"
              >
                {said(
                  "all",
                  `Copy ${crns.length} ${crns.length === 1 ? "CRN" : "CRNs"}`,
                )}
              </span>
            </Button>
          </div>
        )}
        {sections &&
          entries.map((entry, i) => {
            const all = sections[entry.code] ?? [];
            const mine = picked(entry, sections);
            return (
              <section
                key={entry.code}
                ref={(el) => {
                  cards.current[i] = el;
                }}
                aria-label={displayCode(entry.code)}
                className="mt-8 flex scroll-mt-4 flex-col gap-5 border-t-(length:--border-width) border-border pt-8"
              >
                <button
                  type="button"
                  onClick={() => open(entry.code)}
                  className="interactive focus-ring -m-1 flex flex-col self-start rounded-md p-1 text-left"
                >
                  <span className="text-title font-strong">
                    {displayCode(entry.code)}
                  </span>
                  <span className="text-base leading-6 text-muted-foreground">
                    {title(entry.code)}
                  </span>
                </button>
                {mine.map((s) => (
                  <div key={s.crn} className="flex flex-col gap-1">
                    {/* What it is and when, and its number large beside them: the number is what gets typed. */}
                    <div className="flex items-center justify-between gap-4">
                      <span className="flex min-w-0 flex-col">
                        <span className="text-base leading-6 font-medium">
                          {s.type} {s.number}
                        </span>
                        <span className="flex flex-col text-muted-foreground">
                          <When section={s} span={span} />
                          {!onWeek(s) && s.meetings.some((m) => m.time) && (
                            <span className="text-base leading-6">
                              Not on the Monday to Friday week
                            </span>
                          )}
                        </span>
                      </span>
                      <Button
                        variant="ghost"
                        size="lg"
                        aria-label={`Copy CRN ${s.crn}, ${displayCode(entry.code)} ${s.type} ${s.number}`}
                        onClick={() => copy(s.crn, s.crn)}
                        className="-mr-3 shrink-0 gap-2 rounded-pill px-3 text-title font-strong tabular-nums"
                      >
                        {copied?.id === s.crn && !copied.ok
                          ? "Couldn't copy"
                          : s.crn}
                        <Icon
                          key={copied?.id === s.crn ? "done" : "copy"}
                          name={
                            copied?.id === s.crn && copied.ok ? "check" : "copy"
                          }
                          className={cn(
                            "size-4",
                            copied?.id === s.crn
                              ? "anim-pop-in"
                              : "text-muted-foreground",
                          )}
                        />
                      </Button>
                    </div>
                    {conflicts.of.has(s.crn) && (
                      <div className="flex items-center gap-3">
                        <Conflict />
                        <Button
                          variant="ghost"
                          size="md"
                          aria-description={conflicts.of
                            .get(s.crn)
                            ?.map((side) => `Overlaps ${overlapped(side)}`)
                            .join(". ")}
                          onClick={() => edit(entry.code, s.type)}
                          className={cn(
                            "-mr-3 ml-auto rounded-pill",
                            phone && "h-[2.75rem]",
                          )}
                        >
                          Choose
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
                {!all.length && (
                  <p className="text-base text-muted-foreground">
                    Not offered in {termName(term)} any more.
                  </p>
                )}
                {missingTypes(mine, all).map((type) => (
                  <div key={type} className="flex items-center gap-3">
                    <Badge variant="warning" className="text-base">
                      Needs {aType(type)}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="md"
                      onClick={() => choose(entry.code, type)}
                      className={cn(
                        "-mr-3 ml-auto rounded-pill",
                        phone && "h-[2.75rem]",
                      )}
                    >
                      Choose
                    </Button>
                  </div>
                ))}
              </section>
            );
          })}
      </div>
    </div>
  );
}
