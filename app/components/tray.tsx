// The flow in the sidebar (on a phone, in a tray over the week): the course page, then one page per section choice.
import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { cn } from "../cn.ts";
import { course, many, options, type Section, steps } from "../courses.ts";
import { seats, when } from "../layout.ts";
import type { Open, View } from "../plan.ts";
import { RoundButton } from "./round-button.tsx";
import { Badge } from "./ui/badge.tsx";
import { Button } from "./ui/button.tsx";
import { Icon } from "./ui/icon.tsx";
import { ScrollArea } from "./ui/scroll-area.tsx";

export function Tray({
  view,
  phone,
  selected,
  added,
  setView,
  setHover,
  choose,
  back,
  pick,
  remove,
  term,
  moveTo,
  move,
}: {
  view: Open;
  phone: boolean;
  /** The section previewed on the calendar: under the pointer, or on a phone the one tapped. */
  selected: Section | null;
  /** The course is on this term's schedule. */
  added: boolean;
  setView: (v: View) => void;
  setHover: (s: Section | null) => void;
  choose: () => void;
  back: () => void;
  pick: (s: Section) => void;
  remove: () => void;
  term: string;
  /** The other terms this course is offered in, to move it to. */
  moveTo: string[];
  move: (to: string) => void;
}) {
  const c = course(view.code);
  const real = steps(view.code).filter((_, i) => many(view.code, i)); // the steps with a real choice, for the progress dashes
  const at =
    view.page === "pick" ? real.indexOf(steps(view.code)[view.step]) : -1;
  const key =
    view.page === "pick"
      ? `pick-${view.code}-${view.step}`
      : `${view.page}-${view.code}`;
  const [shaking, setShaking] = useState<string | null>(null); // a waitlisted section just tapped (phone)
  const [peek, setPeek] = useState<Open | null>(null); // phone: a section was just tapped (in this very view: any navigation clears it), so the tray shrinks to show the week behind it
  // (Only while the tapped section belongs to this step: moving on to the next step opens its full list.)
  const shrunk =
    phone &&
    view.page === "pick" &&
    peek === view &&
    selected?.[0] === steps(view.code)[view.step];
  // Family's tray morph (phone): when the content changes (course → sections, one step to the next, shrinking to the
  // pick and back) the tray springs from the height it had to the one it has now, and the content it's leaving fades
  // out over the new, which swaps in. The tray is as tall as its content, so its height can't simply transition.
  const top = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const order = view.page === "course" ? -1 : view.step; // forward (higher) or back: which way the content scales
  const was = useRef<{
    height: number;
    html: string;
    top: number;
    order: number;
    shrunk: boolean;
  } | null>(null);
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
    for (const a of running) a.cancel();
    const to = el.offsetHeight;
    el.dataset.rest = String(to); // its height at rest (mid-morph, offsetHeight reads the animated one)
    if (to !== from)
      el.animate([{ height: `${from}px` }, { height: `${to}px` }], spring);
    // Forward, the new content grows in from a touch smaller and the old grows away; back, the reverse (Family 01, 13).
    // Shrinking to the pick and back keeps the same card on screen, so that's a plain crossfade.
    const dir = old.shrunk !== shrunk ? 0 : Math.sign(order - old.order);
    body.style.setProperty(
      "--morph-from",
      String(dir > 0 ? 0.91 : dir < 0 ? 1.09 : 1),
    );
    for (const g of el.querySelectorAll(":scope > [data-ghost]")) g.remove();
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
        { opacity: 1, scale: 1 },
        { opacity: 0, scale: 1 + 0.1 * dir },
      ],
      {
        duration: parseFloat(css.getPropertyValue("--dur-overlay")),
        easing: "cubic-bezier(0.2, 0.9, 0.3, 1)",
        fill: "forwards",
      },
    ).onfinish = () => ghost.remove();
    was.current = { ...old, height: to };
  }, [shrunk, key]);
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
    title = `${c.code}: ${c.title}`;
    body = (
      <div
        className={cn(
          "flex flex-col gap-6",
          phone ? "pb-[1.5rem]" : "pb-5 pt-3",
        )}
      >
        <div className="flex flex-col gap-1">
          <span className="text-base font-strong text-muted-foreground">
            {c.code}
          </span>
          <span className="text-title font-strong text-balance">{c.title}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* With nothing to choose (one section per step) the course is simply added; once added, there's nothing to change. */}
          {(real.length > 0 || !added) && (
            <Button
              size="lg"
              onClick={choose}
              className={cn("flex-1 rounded-pill", phone && "h-[3rem]")}
            >
              {!real.length
                ? "Add to schedule"
                : added
                  ? "Change sections"
                  : "Choose sections"}
            </Button>
          )}
          {added && (
            <Button
              variant="secondary"
              size="lg"
              onClick={remove}
              className={cn("flex-1 rounded-pill", phone && "h-[3rem]")}
            >
              Remove
            </Button>
          )}
          {/* Quiet and only when it can happen: a course offered in another term can move there (its sections are chosen anew). */}
          {moveTo.map((t) => (
            <Button
              key={t}
              variant="ghost"
              size="lg"
              onClick={() => move(t)}
              className={cn(
                "basis-full rounded-pill text-muted-foreground",
                phone && "h-[2.5rem]",
              )}
            >
              Move to {t}
            </Button>
          ))}
        </div>
        {c.description.map((p) => (
          <p key={p} className="text-base">
            {p}
          </p>
        ))}
      </div>
    );
    footer = null;
  } else {
    const type = steps(view.code)[view.step];
    title = `Choose a ${type.toLowerCase()}`;
    // On phone there's no hover: tapping a section previews it on the calendar, and the button below commits it.
    const chosen = selected ?? view.picks[type];
    const last = !steps(view.code).some(
      (_, i) => i > view.step && many(view.code, i),
    );
    body = (
      <div
        className="flex flex-col gap-[0.75rem] pb-5"
        onPointerLeave={() => !phone && setHover(null)}
      >
        {/* Phone, a section just tapped: the tray keeps only that row, so the week shows behind it. Tapping the row brings the list back. */}
        {options(view.code, type)
          .filter((s) => !shrunk || s[1] === chosen?.[1])
          .map((s) => {
            const seat = seats(s[2]);
            const picked = (phone ? chosen : view.picks[type])?.[1] === s[1];
            const tag = seat.waitlist ? (
              <Badge variant="secondary" className="bg-foreground/6">
                <Icon name="hourglass" />
                Waitlist {seat.waitlist}
              </Badge>
            ) : seat.left ? (
              <Badge variant="warning">
                <Icon name="user" />
                {seat.left} left
              </Badge>
            ) : null;
            return (
              <button
                type="button"
                key={s[1]}
                disabled={!phone && !!seat.waitlist}
                aria-disabled={!!seat.waitlist || undefined}
                // A waitlisted section can't be chosen; on phone, tapping it shakes the row rather than doing nothing.
                onClick={() => {
                  if (shrunk) setPeek(null);
                  else if (seat.waitlist) setShaking(s[1]);
                  else if (phone) {
                    setHover(s);
                    setPeek(view);
                  } else pick(s);
                }}
                onAnimationEnd={() => setShaking(null)}
                onPointerEnter={(e) =>
                  !phone &&
                  e.pointerType === "mouse" &&
                  !seat.waitlist &&
                  setHover(s)
                }
                onFocus={() => !phone && setHover(s)}
                className={cn(
                  "interactive focus-ring flex items-center gap-3 rounded-[1rem] bg-muted px-[1rem] py-[0.875rem] text-left enabled:hover:bg-secondary-hover disabled:cursor-not-allowed disabled:opacity-(--disabled-opacity) aria-disabled:opacity-(--disabled-opacity)",
                  // Chosen: the card keeps its fill and gets a black ring just outside it, with a gap (Family's selected chip).
                  picked &&
                    !shrunk &&
                    "shadow-[0_0_0_2.5px_var(--color-background),0_0_0_4.5px_var(--color-foreground)]",
                  shaking === s[1] && "anim-shake",
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex h-6 items-center justify-between gap-2">
                    <span className="text-base leading-6 font-strong">
                      {s[1]}
                    </span>
                    {tag}
                  </span>
                  {/* A long row wraps at the dot, never inside the time. */}
                  {when(s[3]).map((w) => {
                    const [d, t] = w.split(" · ");
                    return (
                      <span key={w} className="text-base leading-6">
                        {t ? (
                          <>
                            {d} · <span className="whitespace-nowrap">{t}</span>
                          </>
                        ) : (
                          w
                        )}
                      </span>
                    );
                  })}
                </span>
                {shrunk ? (
                  <span className="flex size-[1.375rem] shrink-0 items-center justify-center">
                    <Icon
                      name="chevron-up"
                      className="size-4 text-muted-foreground"
                    />
                  </span>
                ) : (
                  <span
                    className={cn(
                      "anim-toggle flex size-[1.375rem] shrink-0 items-center justify-center rounded-pill border-2 border-foreground/12",
                      picked &&
                        "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    {picked && <Icon name="check" className="size-[0.75rem]" />}
                  </span>
                )}
              </button>
            );
          })}
      </div>
    );
    footer = phone && (
      <Button
        size="lg"
        disabled={
          !chosen || (view.editing && chosen[1] === view.picks[type]?.[1])
        }
        onClick={() => chosen && pick(chosen)}
        className="h-[3rem] flex-1 rounded-pill [--disabled-opacity:0.3]"
      >
        {view.editing || (last && added)
          ? "Save"
          : last && view.from
            ? `Move to ${term}`
            : last
              ? "Add to schedule"
              : "Next"}
      </Button>
    );
  }

  return (
    <>
      {/* A course page in the phone's tray has only its close: it floats in the corner, and the course name leads. */}
      <div
        ref={top}
        className={cn(
          "relative flex shrink-0 items-center gap-3",
          phone ? "px-[1.5rem] pt-[1.5rem]" : "h-18 px-5",
          phone && view.page === "course" && "absolute top-0 right-0 z-10",
        )}
      >
        {/* In the phone's tray a course page has nothing to go back to: it closes. */}
        {!(phone && view.page === "course") && (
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
          key={view.page}
          className={cn(
            phone ? "anim-morph" : "anim-swap",
            "flex min-w-0 flex-1 gap-[0.25em] overflow-hidden text-base font-strong",
            phone && "text-[1.125rem] leading-6",
            !visibleTitle && "sr-only",
          )}
        >
          {/* Between steps only the last word changes ("Choose a lecture" → "lab"), so only it morphs. */}
          {/* Changing: "CSC 225 lab"; moving: "Spring 2027 lecture"; adding: "Choose a lecture". The type word never truncates. */}
          {view.page === "pick" ? (
            <>
              <span className="truncate">
                {view.editing ? c.code : view.from ? term : "Choose a"}
              </span>
              <span
                key={key}
                className={cn(
                  phone ? "anim-morph" : "anim-swap",
                  "inline-block shrink-0",
                )}
              >
                {steps(view.code)[view.step].toLowerCase()}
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
            className="ml-auto"
            onClick={() => setView({ page: "list" })}
          />
        )}
      </div>
      {/* On the phone the list scrolls inside the tray (as a flex item it can shrink), fading out above Next while there's more. */}
      <ScrollArea
        className={cn(
          "flex min-h-0 flex-1 flex-col",
          phone &&
            "[&>[data-slot=scroll-area-viewport]]:[mask-image:linear-gradient(to_bottom,#000_calc(100%_-_min(1.5rem,var(--scroll-area-overflow-y-end,0px))),transparent)]",
        )}
      >
        <div
          key={`${key}${shrunk ? "-shrunk" : ""}`}
          ref={content}
          className={cn(
            "relative",
            phone ? "anim-morph px-[1.5rem]" : "anim-swap px-5",
            phone
              ? view.page === "course"
                ? "pt-[1.875rem]"
                : "pt-[1rem]"
              : "pt-2",
          )}
        >
          {body}
        </div>
      </ScrollArea>
      {footer && (
        <div
          className={cn(
            "relative flex shrink-0 gap-2 bg-card pt-3",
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
