// The flow in the sidebar (on a phone, in a tray over the week): the course page, then one page per section choice.
import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { displayCode } from "../../catalog/codes.ts";
import type { Section } from "../../catalog/terms.ts";
import { cn } from "../cn.ts";
import { title as titleOf, useCourse, useSeats } from "../courses.ts";
import { aType, noTime, termName, when } from "../format.ts";
import type { Open, View } from "../plan.ts";
import {
  choices,
  type Entry,
  missingTypes,
  nextStep,
  options,
  settle,
  steps,
  choose as withSection,
} from "../schedule.ts";
import type { CourseSeats } from "../seats.ts";
import type { Span } from "../weeks.ts";
import { RoundButton } from "./round-button.tsx";
import { Conflict } from "./status.tsx";
import { Button } from "./ui/button.tsx";
import { Icon } from "./ui/icon.tsx";
import { ScrollArea } from "./ui/scroll-area.tsx";

/**
 * A section's seats and its waitlist, on a line of their own so they're read down the list. What gets in the way stands
 * out: the last few seats, a full section, people waiting. While anyone waits, an open seat is already theirs, so it's
 * held, not left. The line keeps its place while the numbers load, so no row moves under a finger; they fade in.
 */
function Seats({
  seats,
  crn,
}: {
  seats?: CourseSeats | "unknown";
  crn: string;
}) {
  if (!seats) return <span className="h-6" />;
  const s = seats === "unknown" ? undefined : seats.sections[crn];
  if (!s) return null;
  const waiting = s.waitlist > 0;
  const part = "flex items-center gap-1.5 whitespace-nowrap";
  const stop = "font-medium text-foreground";
  return (
    <span className="anim-swap flex flex-wrap gap-x-4 text-base leading-6 text-muted-foreground tabular-nums">
      <span
        className={cn(
          part,
          !waiting && s.seats <= 0 && stop,
          !waiting &&
            s.seats > 0 &&
            s.seats <= 10 &&
            "font-medium text-[color-mix(in_oklch,var(--warning),var(--foreground)_55%)]",
        )}
      >
        <Icon name="user" className="size-3" />
        {s.seats <= 0
          ? "Full"
          : `${s.seats} ${s.seats === 1 ? "seat" : "seats"} ${waiting ? "held" : "left"}`}
      </span>
      <span className={cn(part, waiting && stop)}>
        <Icon name="hourglass" className="size-3" />
        {!waiting && s.waitlistCapacity <= 0
          ? "No waitlist"
          : `${s.waitlist} waiting`}
      </span>
    </span>
  );
}

/** A phone tray's list fades out at its foot while there's more below. */
export const FADE =
  "[&>[data-slot=scroll-area-viewport]]:[mask-image:linear-gradient(to_bottom,#000_calc(100%_-_min(0.875rem,var(--scroll-area-overflow-y-end,0px))),transparent)]";

/** When a section meets, a line per time; a long line wraps between them, never inside a time or a date. */
export function When({
  section,
  span,
}: {
  section: Section;
  span: Span | null;
}) {
  const lines = when(section, span);
  if (!lines.length)
    return <span className="text-base leading-6">{noTime(section)}</span>;
  return (
    <>
      {lines.map((line) => (
        <span
          key={line.days + line.time + line.dates}
          className="text-base leading-6"
        >
          {line.days} · <span className="whitespace-nowrap">{line.time}</span>
          {line.dates && (
            <span className="text-foreground/65">
              {" · "}
              {line.dates.replace(/([A-Z][a-z]{2}) (\d)/g, "$1\u00a0$2")}
            </span>
          )}
        </span>
      ))}
    </>
  );
}

/**
 * What a course is about. Under a course on the schedule it's cut to two lines, since it's been read by then: More
 * brings the rest.
 */
function About({
  lines,
  short,
  more,
}: {
  lines: string[];
  short: boolean;
  more: (e: { currentTarget: HTMLElement }) => void;
}) {
  const text = useRef<HTMLParagraphElement>(null);
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => {
    const el = text.current;
    setCut(!!el && el.scrollHeight > el.clientHeight);
  }, [short, lines]);
  if (!short)
    return (
      <div className="flex flex-col gap-3 text-base leading-6 text-muted-foreground">
        {lines.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    );
  return (
    <div className="relative text-base leading-6">
      <p
        ref={text}
        className="max-h-[2lh] overflow-hidden text-muted-foreground"
      >
        {lines.join(" ")}
      </p>
      {cut && (
        <button
          type="button"
          aria-label="More about this course"
          onClick={more}
          // (A finger's size around the word, without moving anything.)
          className="focus-ring absolute right-0 bottom-0 cursor-pointer rounded-md bg-linear-to-r from-transparent to-card to-[2rem] pl-[2.75rem] font-medium before:absolute before:-inset-3"
        >
          More
        </button>
      )}
    </div>
  );
}

export function Tray({
  view,
  sections,
  span,
  phone,
  selected,
  scheduled,
  setView,
  setHover,
  overlap,
  choose,
  back,
  pick,
  remove,
  term,
}: {
  view: Open;
  /** The course's sections this term; none if it isn't offered. */
  sections: Section[];
  /** The term's dates, so a section that meets for part of it says when. */
  span: Span | null;
  phone: boolean;
  /** The section previewed on the calendar: under the pointer, or on a phone the one tapped. */
  selected: Section | null;
  /** The course's entry when it's on this term's schedule. */
  scheduled?: Entry;
  setView: (v: View) => void;
  setHover: (s: Section | null) => void;
  /** What choosing a section would overlap, in words: the row is marked Conflict and says them. Undefined when it fits. */
  overlap: (s: Section) => string | undefined;
  /** Starts a change: the section type on a course already on the schedule, none when choosing from scratch. */
  choose: (type?: string) => void;
  back: () => void;
  pick: (s: Section) => void;
  remove: () => void;
  term: string;
}) {
  const code = displayCode(view.code);
  const name = titleOf(view.code);
  const details = useCourse(view.code);
  const seats = useSeats(term, view.code);
  const added = !!scheduled;
  // What's picked so far; on the course page, the schedule's entry, or what's picked without choosing (a course's
  // only lecture).
  const entry =
    view.page === "pick"
      ? view.entry
      : (scheduled ??
        settle({ code: view.code, crns: [], color: 0 }, sections));
  const picks = sections.filter((s) => entry.crns.includes(s.crn));
  const real = choices(sections, picks); // the steps with a real choice, for the progress dashes
  const at = view.page === "pick" ? real.indexOf(view.type) : -1;
  const key =
    view.page === "pick"
      ? `pick-${view.code}-${view.type}`
      : `${view.page}-${view.code}${phone && added ? "-added" : ""}`;
  // On the phone Remove and Change land where Add to schedule just was: a second tap must not press them.
  const addedAt = useRef(Number.NEGATIVE_INFINITY);
  const wasAdded = useRef(added);
  useLayoutEffect(() => {
    if (added && !wasAdded.current) addedAt.current = performance.now();
    wasAdded.current = added;
  }, [added]);
  const [read, setRead] = useState(""); // phone: the course whose whole description was asked for
  // Phone: a section was tapped. The tray shrinks to that one and what to do with it, so the week shows it behind.
  const shrunk = phone && view.page === "pick" && selected?.type === view.type;
  const page = `${key}${shrunk ? "-shrunk" : ""}`;
  // Family's tray morph (phone): when the content changes (course → sections, one step to the next, shrinking to the
  // pick and back) the tray springs from the height it had to the one it has now, and the content it's leaving fades
  // out over the new, which swaps in. The tray is as tall as its content, so its height can't simply transition.
  const top = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  // Forward (higher) or back: which way the content scales.
  const order =
    view.page === "course" ? -1 : steps(sections, picks).indexOf(view.type);
  const was = useRef<{
    height: number;
    page: string;
    html: string;
    top: number;
    order: number;
    shrunk: boolean;
  } | null>(null);
  // Back from the one tapped, the list is where it was left, that section in the middle. (The control pressed goes
  // with its page, so the focus moves on: to the tray, or to that section. Before the morph, while heights are real.)
  const tapped = useRef<{ view: Open; crn: string } | null>(null);
  useLayoutEffect(() => {
    const el = top.current?.closest("section");
    if (!phone || !el) return;
    if (shrunk) {
      tapped.current = { view, crn: selected.crn };
      return el.focus({ preventScroll: true });
    }
    const from = tapped.current;
    tapped.current = null;
    const row =
      from?.view === view &&
      content.current?.querySelector<HTMLElement>(`[data-crn="${from.crn}"]`);
    if (!row) return;
    const port = row.closest("[data-slot=scroll-area-viewport]");
    if (port)
      port.scrollTop =
        row.offsetTop - (port.clientHeight - row.offsetHeight) / 2;
    row.focus({ preventScroll: true });
  }, [shrunk]);
  useLayoutEffect(() => {
    const el = top.current?.closest("section");
    const old = was.current;
    const body = content.current;
    if (!phone || !el || !old || !body) return;
    const css = getComputedStyle(document.documentElement);
    const spring = {
      id: "morph",
      duration: parseFloat(css.getPropertyValue("--dur-spring")),
      easing: css.getPropertyValue("--ease-spring"),
    };
    // A tap mid-morph springs on from wherever the tray is now, not from where it last settled.
    const running = el.getAnimations().filter((a) => a.id === "morph");
    const from = running.length ? el.offsetHeight : old.height;
    // Barely begun, it bends towards the new height without starting over: the same spring, from where it would have
    // had to start to be here by now.
    const { currentTime = null, effect = null } = running[0] ?? {};
    const done = effect?.getComputedTiming().progress ?? 1;
    for (const a of running) a.cancel();
    const to = el.offsetHeight;
    const bend = done < 0.5;
    const start = bend ? (from - done * to) / (1 - done) : from;
    if (to !== from) {
      // (Taken over from become.ts it can still be taller than a tray may be: no limit until it's there.)
      const morph = el.animate(
        [
          { height: `${start}px`, maxHeight: "none" },
          { height: `${to}px`, maxHeight: "none" },
        ],
        spring,
      );
      if (bend) morph.currentTime = currentTime;
    }
    // Forward, the new content grows in from a touch smaller and the old grows away; back, the reverse (Family 01, 13).
    // The old fades as slowly as the tray grows, so for a moment both are there, as in Family.
    // Shrinking to the section tapped and back is the same step, so that's a plain crossfade.
    const dir = old.shrunk !== shrunk ? 0 : Math.sign(order - old.order);
    body.style.setProperty(
      "--morph-from",
      String(dir > 0 ? 0.91 : dir < 0 ? 1.09 : 1),
    );
    was.current = { ...old, height: to };
    // The same page, only taller (More, or its description arriving): nothing is leaving.
    if (old.page === page) return;
    const ghost = document.createElement("div");
    ghost.innerHTML = old.html;
    ghost.firstElementChild?.classList.remove("anim-swap", "anim-morph");
    ghost.dataset.ghost = "";
    ghost.inert = true;
    Object.assign(ghost.style, {
      position: "absolute",
      insetInline: "0",
      top: `${old.top}px`,
      pointerEvents: "none",
    });
    ghost.setAttribute("aria-hidden", "true");
    el.prepend(ghost); // under the header and the footer, which paint over it (positioned, later in the tray)
    ghost.animate(
      [
        { opacity: done, scale: 1 }, // interrupted halfway in, it leaves from there
        { opacity: 0, scale: 1 + 0.1 * dir },
      ],
      {
        duration: spring.duration,
        easing: spring.easing,
        fill: "forwards",
      },
    ).onfinish = () => ghost.remove();
  }, [page, !details, read, seats === "unknown"]); // (the description arriving makes the tray taller, too, and no seats to show shorter)
  // After every render: what the tray holds now, for the next morph to leave from.
  useLayoutEffect(() => {
    const el = top.current?.closest("section");
    const body = content.current;
    if (!el || !body) return;
    // Where the content sits, from layout (the tray's rise and the press scale would skew a measured rect).
    let y = 0;
    for (
      let n: HTMLElement | null = body;
      n && n !== el;
      n = n.offsetParent as HTMLElement | null
    )
      y += n.offsetTop;
    const port = body.closest<HTMLElement>("[data-slot=scroll-area-viewport]");
    // Mid-morph the tray reads its animated height, not its real one: keep the last settled height.
    const morphing = el.getAnimations().some((a) => a.id === "morph");
    was.current = {
      height: morphing && was.current ? was.current.height : el.offsetHeight,
      page,
      html: body.outerHTML,
      top: y - (port?.scrollTop ?? 0),
      order,
      shrunk,
    };
  });
  // A tray that rises arrives drawn: its content's own fade-ins finish at once (the rise itself is left alone).
  useLayoutEffect(() => {
    const el = top.current?.closest("section");
    for (const a of el?.getAnimations({ subtree: true }) ?? [])
      if ((a.effect as KeyframeEffect | null)?.target !== el) a.finish();
  }, []);

  // The course page shows its title in the body.
  const visibleTitle = view.page === "pick";
  let title: string;
  let body: ComponentChildren;
  let footer: ComponentChildren;
  if (view.page === "course") {
    title = `${code}: ${name}`;
    // The one section type the card offers: one still to choose (on the schedule without its lab, say), else the class
    // pressed on the week when it has another choice, else the first with one. None when there's nothing to change.
    const missing = added ? missingTypes(picks, sections)[0] : undefined;
    const changeType =
      missing ?? (view.type && real.includes(view.type) ? view.type : real[0]);
    // The week's blocks have only the code on a phone, so the card says which class was pressed.
    const pressed = phone && added && picks.find((s) => s.type === view.type);
    // What takes the place of Add to schedule doesn't answer its second tap.
    const settled = () => performance.now() - addedAt.current > 500;
    // With nothing to choose (one section per step) the course is simply added.
    const start = !added && sections.length > 0 && (
      <Button
        size="lg"
        onClick={() => choose()}
        className={cn("rounded-pill font-strong", phone && "h-[3rem] flex-1")}
      >
        {real.length ? "Choose sections" : "Add to schedule"}
      </Button>
    );
    const change = added && changeType && (
      <Button
        size="lg"
        onClick={() => settled() && choose(changeType)}
        className={cn(
          "rounded-pill font-strong",
          phone && "h-[3rem] flex-1 px-[0.75rem]",
        )}
      >
        {missing
          ? `Choose ${aType(missing)}`
          : `Change ${changeType.toLowerCase()}`}
      </Button>
    );
    const drop = added && (
      <Button
        variant="secondary"
        size="lg"
        onClick={() => settled() && remove()}
        className={cn(
          "rounded-pill font-strong",
          phone && "h-[3rem] px-[1rem] min-[360px]:px-[1.5rem]",
          phone && !change && "flex-1",
        )}
      >
        Remove
      </Button>
    );
    body = (
      <div
        className={cn(
          "flex flex-col gap-5",
          phone ? "pb-[1.5rem]" : "pt-3 pb-8",
        )}
      >
        {/* As in the list: the code leads, the name is under it. */}
        {/* (On the phone it stays as the rest scrolls, so nothing slides under the close button.) */}
        <div
          data-title
          className={cn(
            "flex flex-col",
            phone &&
              "sticky top-0 z-10 -mb-[0.5rem] bg-card pt-[1.875rem] pb-[0.5rem]",
          )}
        >
          <span data-word className="text-[1.125rem] leading-6 font-strong">
            {code}
          </span>
          <span
            data-word
            className={cn(
              "text-base leading-6 text-balance",
              phone && "pr-[2.125rem]",
            )}
          >
            {name}
          </span>
          {pressed && (
            <span className="text-base leading-6 text-muted-foreground">
              {pressed.type} {pressed.number}
            </span>
          )}
        </div>
        {!phone && (start || change || drop) && (
          <div className="flex flex-wrap items-center gap-2">
            {start}
            {change}
            {drop}
          </div>
        )}
        {!sections.length && (
          <p className="text-base leading-6 text-muted-foreground">
            Not offered in {termName(term)}.
          </p>
        )}
        {details && details.description.length > 0 && (
          <About
            lines={details.description}
            short={phone && added && read !== view.code}
            more={(e) => {
              // (More goes, and would take the keyboard's place with it.)
              e.currentTarget
                .closest("section")
                ?.focus({ preventScroll: true });
              setRead(view.code);
            }}
          />
        )}
      </div>
    );
    footer = phone && (start || drop) && (
      <>
        {start}
        {drop}
        {change}
      </>
    );
  } else {
    const type = view.type;
    title = `Choose a ${type.toLowerCase()}`;
    const current = picks.find((s) => s.type === type);
    // On phone there's no hover: tapping a section previews it on the calendar, and the short tray's button commits it.
    const chosen = shrunk ? selected : null;
    const meets = chosen && overlap(chosen);
    // Whether choosing it finishes the course (some lectures come with a lab to choose, some don't).
    const last =
      !chosen ||
      !nextStep(
        settle(withSection(view.entry, chosen, sections), sections),
        sections,
        type,
        view.editing,
      );
    body = chosen ? (
      <div className="flex flex-col pb-[1rem]">
        <div className="flex items-start justify-between gap-3">
          <span className="flex min-w-0 flex-col">
            <When section={chosen} span={span} />
            <Seats seats={seats} crn={chosen.crn} />
          </span>
          <span className="flex h-6 shrink-0 items-center gap-2">
            {meets && <Conflict />}
          </span>
        </div>
        {/* (What it meets is drawn on the week behind.) */}
        {meets && <p className="sr-only">{meets}</p>}
      </div>
    ) : (
      <div
        className={cn(
          "flex flex-col gap-[0.75rem]",
          phone ? "pb-[1.5rem]" : "pb-12",
        )}
        onPointerLeave={() => !phone && setHover(null)}
      >
        {options(sections, type, picks).map((s) => {
          const picked = current?.crn === s.crn;
          const overlaps = overlap(s);
          return (
            <button
              type="button"
              key={s.crn}
              data-crn={s.crn}
              aria-description={overlaps}
              onClick={() => (phone ? setHover(s) : pick(s))}
              onPointerEnter={(e) =>
                !phone && e.pointerType === "mouse" && setHover(s)
              }
              onFocus={() => !phone && setHover(s)}
              className={cn(
                "interactive focus-ring flex items-center gap-3 rounded-[1rem] bg-muted px-[1rem] py-[0.875rem] text-left hover:bg-secondary-hover",
                // Chosen: the card keeps its fill and gets a black ring just outside it, with a gap (Family's selected chip).
                picked &&
                  "shadow-[0_0_0_2.5px_var(--color-background),0_0_0_4.5px_var(--color-foreground)]",
              )}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex h-6 items-center justify-between gap-2">
                  <span className="text-base leading-6 font-strong">
                    {s.number}
                  </span>
                  {overlaps && <Conflict />}
                </span>
                <When section={s} span={span} />
                <Seats seats={seats} crn={s.crn} />
              </span>
              <span
                className={cn(
                  "anim-toggle flex size-[1.375rem] shrink-0 items-center justify-center rounded-pill border-[1.5px] border-foreground/12",
                  picked && "border-primary bg-primary text-primary-foreground",
                )}
              >
                {picked && <Icon name="check" className="size-[0.75rem]" />}
              </span>
            </button>
          );
        })}
      </div>
    );
    footer = chosen && (
      <>
        <Button
          variant="secondary"
          size="lg"
          onClick={() => setHover(null)}
          className="h-[3rem] rounded-pill px-[1.5rem] font-strong"
        >
          Back
        </Button>
        <Button
          size="lg"
          disabled={view.editing && chosen.crn === current?.crn}
          onClick={() => pick(chosen)}
          className="h-[3rem] flex-1 rounded-pill font-strong [--disabled-opacity:0.3]"
        >
          {view.editing || (last && added)
            ? "Save"
            : last && view.from
              ? `Move to ${termName(term)}`
              : last
                ? "Add to schedule"
                : "Next"}
        </Button>
      </>
    );
  }

  return (
    <>
      {/* A course page in the phone's tray has only its close: it floats in the corner, and the course code leads. */}
      <div
        ref={top}
        className={cn(
          "relative flex shrink-0 items-center gap-3",
          phone ? "px-[1.5rem] pt-[1.5rem]" : "h-18 px-5",
          phone && view.page === "course" && "absolute top-0 right-0 z-10",
        )}
      >
        {/* In the phone's tray a course page has nothing to go back to: it closes. (A tapped section has its own Back.) */}
        {!(phone && view.page === "course") && !shrunk && (
          <RoundButton
            icon="chevron-left"
            label={view.page === "course" ? "All courses" : "Back"}
            className={cn(phone && "anim-morph [--morph-from:0.91]")}
            onClick={
              view.page === "course" ? () => setView({ page: "list" }) : back
            }
          />
        )}
        <h2
          key={`${view.page}${shrunk}`}
          className={cn(
            phone ? "anim-morph" : "anim-swap",
            "flex min-w-0 flex-1 gap-[0.25em] overflow-hidden text-base font-strong",
            phone && "text-[1.125rem] leading-6",
            !visibleTitle && "sr-only",
          )}
        >
          {/* Between steps only the last word changes ("Choose a lecture" → "lab"), so only it morphs. */}
          {/* Changing: "CSC 225 lab"; moving: "Spring 2027 lecture"; adding: "Choose a lecture". The type word never truncates. */}
          {shrunk ? (
            `${view.type} ${selected.number}`
          ) : view.page === "pick" ? (
            <>
              <span className="truncate">
                {view.editing ? code : view.from ? termName(term) : "Choose a"}
              </span>
              <span
                key={key}
                className={cn(
                  phone ? "anim-morph" : "anim-swap",
                  "inline-block shrink-0",
                )}
              >
                {view.type.toLowerCase()}
              </span>
            </>
          ) : (
            title
          )}
        </h2>
        {at >= 0 &&
          !(view.page === "pick" && view.editing) && ( // a single change from the course page isn't a series of steps
            // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the dashes are one thing, named for what they show
            <span
              aria-label={`Step ${at + 1} of ${real.length}`}
              className="ml-auto flex gap-1"
            >
              {real.map((s, i) => (
                <span
                  key={s}
                  className={cn(
                    "anim-toggle h-1 w-3 rounded-pill",
                    i <= at ? "bg-foreground" : "bg-border",
                    i === at && "w-5",
                  )}
                />
              ))}
            </span>
          )}
        {(visibleTitle || phone) && (
          <RoundButton
            icon="x"
            label="Close"
            data-close
            className="ml-auto"
            onClick={() => setView({ page: "list" })}
          />
        )}
      </div>
      {/* On the phone the list scrolls inside the tray (as a flex item it can shrink), fading out at its foot while there's more. */}
      <ScrollArea className={cn("flex min-h-0 flex-1 flex-col", phone && FADE)}>
        <div
          key={page}
          ref={content}
          className={cn(
            "relative",
            phone ? "anim-morph px-[1.5rem]" : "anim-swap px-5",
            phone ? view.page === "pick" && "pt-[1rem]" : "pt-2",
          )}
        >
          {body}
        </div>
      </ScrollArea>
      {footer && (
        <div
          data-footer
          className={cn(
            "relative flex shrink-0 gap-2 bg-card pt-[0.25rem]",
            phone
              ? "anim-morph px-[1.5rem] pb-[1.5rem] [--morph-from:0.91]"
              : "px-5 pb-5",
          )}
        >
          {footer}
        </div>
      )}
    </>
  );
}
