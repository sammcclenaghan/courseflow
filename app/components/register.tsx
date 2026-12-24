// The term's CRNs, to copy into UVic's registration: every course on the schedule with its sections, on the week or
// not (an online class has nothing on the calendar to press, so this is also where it's found).
import { useEffect, useRef, useState } from "preact/hooks";
import { displayCode } from "../../catalog/codes.ts";
import type { TermSections } from "../../catalog/terms.ts";
import { cn } from "../cn.ts";
import { title } from "../courses.ts";
import { aType, termName } from "../format.ts";
import {
  type Entry,
  missingTypes,
  onWeek,
  picked,
  registration,
} from "../schedule.ts";
import type { Span } from "../weeks.ts";
import { RoundButton } from "./round-button.tsx";
import { FADE, When } from "./tray.tsx";
import { Badge } from "./ui/badge.tsx";
import { Button } from "./ui/button.tsx";
import { Icon } from "./ui/icon.tsx";
import { ScrollArea } from "./ui/scroll-area.tsx";

export function Register({
  term,
  entries,
  sections,
  span,
  phone,
  close,
  open,
  choose,
}: {
  term: string;
  entries: Entry[];
  /** The term's sections, once they've loaded. */
  sections: TermSections | undefined;
  span: Span | null;
  phone: boolean;
  close: () => void;
  /** Opens a course's page. */
  open: (code: string) => void;
  /** Opens the choice a course still needs. */
  choose: (code: string, type: string) => void;
}) {
  // What was just copied ("all" or a CRN), and whether the clipboard took it.
  const [copied, setCopied] = useState<{ id: string; ok: boolean } | null>(
    null,
  );
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async (text: string, id: string) => {
    clearTimeout(timer.current);
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      ok = false;
    }
    setCopied({ id, ok });
    timer.current = setTimeout(() => setCopied(null), 2000);
  };
  const said = (id: string, text: string) =>
    copied?.id !== id ? text : copied.ok ? "Copied" : "Couldn't copy";

  const crns = sections ? registration(entries, sections) : [];
  return (
    <>
      {/* The button's own words change; this says so to a screen reader. */}
      <span className="sr-only" role="status">
        {copied && (copied.ok ? "Copied" : "Couldn't copy")}
      </span>
      <div
        className={cn(
          "relative flex shrink-0 items-center gap-3",
          phone ? "px-[1.5rem] pt-[1.5rem]" : "h-18 px-5",
        )}
      >
        {!phone && (
          <RoundButton
            icon="chevron-left"
            label="All courses"
            onClick={close}
          />
        )}
        <h2
          className={cn(
            "min-w-0 flex-1 truncate text-base font-strong",
            phone && "text-[1.125rem] leading-6",
          )}
        >
          Register for {termName(term)}
        </h2>
        {phone && <RoundButton icon="x" label="Close" onClick={close} />}
      </div>
      <ScrollArea className={cn("flex min-h-0 flex-1 flex-col", phone && FADE)}>
        <div
          className={cn(
            "flex flex-col gap-[0.75rem]",
            phone ? "px-[1.5rem] pt-[1rem] pb-[1.5rem]" : "px-5 pt-2 pb-5",
          )}
        >
          {crns.length > 0 ? (
            <>
              <p className="text-base text-muted-foreground">
                In UVic's Register for Classes, pick {termName(term)}, open
                Enter CRNs and put each number in its own box.
              </p>
              <Button
                size="lg"
                // One a line: a paste into the first box fills them all.
                onClick={() => copy(crns.map((r) => r.crn).join("\n"), "all")}
                className={cn("rounded-pill", phone && "h-[3rem]")}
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
            </>
          ) : (
            <p className="text-base text-muted-foreground">
              {sections
                ? "Courses you add show up here with their CRNs."
                : "Loading courses…"}
            </p>
          )}
          {sections &&
            entries.map((entry) => {
              const all = sections[entry.code] ?? [];
              const mine = picked(entry, sections);
              return (
                <section
                  key={entry.code}
                  aria-label={displayCode(entry.code)}
                  className="flex flex-col gap-3 rounded-[1rem] bg-muted px-[1rem] py-[0.875rem]"
                >
                  <button
                    type="button"
                    onClick={() => open(entry.code)}
                    className="interactive focus-ring -m-1 flex flex-col rounded-md p-1 text-left"
                  >
                    <span className="text-base leading-6 font-strong">
                      {displayCode(entry.code)}
                    </span>
                    <span className="text-base leading-6">
                      {title(entry.code)}
                    </span>
                  </button>
                  {mine.map((s) => (
                    <div key={s.crn} className="flex flex-col">
                      {/* The CRN beside the section's name; its times get the card's whole width under them. */}
                      <span className="-mb-0.5 flex items-center justify-between gap-3">
                        <span className="text-base leading-6 font-medium">
                          {s.type} {s.number}
                        </span>
                        <Button
                          variant="outline"
                          size="md"
                          aria-label={`Copy CRN ${s.crn}, ${displayCode(entry.code)} ${s.type} ${s.number}`}
                          onClick={() => copy(s.crn, s.crn)}
                          className={cn(
                            "shrink-0 gap-1.5 rounded-pill bg-background pr-3 text-base font-strong tabular-nums",
                            phone && "h-[2.75rem]",
                          )}
                        >
                          {copied?.id === s.crn && !copied.ok
                            ? "Couldn't copy"
                            : s.crn}
                          <Icon
                            key={copied?.id === s.crn ? "done" : "copy"}
                            name={
                              copied?.id === s.crn && copied.ok
                                ? "check"
                                : "copy"
                            }
                            className={cn(
                              "size-4",
                              copied?.id === s.crn
                                ? "anim-pop-in"
                                : "text-muted-foreground",
                            )}
                          />
                        </Button>
                      </span>
                      <When section={s} span={span} />
                      {!onWeek(s) && s.meetings.some((m) => m.time) && (
                        <span className="text-base leading-6 text-muted-foreground">
                          Not on the Monday to Friday week
                        </span>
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
                          "ml-auto rounded-pill",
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
      </ScrollArea>
    </>
  );
}
