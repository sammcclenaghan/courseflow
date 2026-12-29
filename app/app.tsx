// The app: where the course flow is, which week is on show, and the preview, over the store's term and schedules.
// Wide, a sidebar beside the calendar; under 768px, the phone layout.
import { effect } from "@preact/signals";
import { flushSync, useSyncExternalStore } from "preact/compat";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { displayCode } from "../catalog/codes.ts";
import type { Section } from "../catalog/terms.ts";
import { announce, type Moment } from "./announce.ts";
import { cn } from "./cn.ts";
import { become, capture, type Page } from "./components/become.ts";
import { Calendar } from "./components/calendar.tsx";
import { CourseList } from "./components/course-list.tsx";
import { PhoneCalendar } from "./components/phone-calendar.tsx";
import { Tray } from "./components/tray.tsx";
import { Button } from "./components/ui/button.tsx";
import { today } from "./dates.ts";
import { event, overlapped, type WeekEvent } from "./events.ts";
import { aType } from "./format.ts";
import type { View } from "./plan.ts";
import {
  blocks,
  choices,
  choose,
  clashesWith,
  type Entry,
  hours as hoursOf,
  missingTypes,
  nextStep,
  picked,
  put,
  settle,
  week as weekOf,
} from "./schedule.ts";
import {
  sections as allSections,
  drop,
  entries,
  failed,
  index,
  picks,
  place,
  retry,
  saved,
  termBlocks,
  termConflicts,
  termSections,
  term as termSignal,
  termSpan,
  terms,
} from "./store.ts";
import { PREVIEW, TONES } from "./tones.ts";
import { mondayOf, startWeek } from "./weeks.ts";

/** Below 768px wide, where a sidebar would leave the week less room than a phone does, the app is the phone layout: the calendar full screen, with the course flow in a tray over it. */
export const PHONE = "(max-width: 767px)";
const usePhone = () =>
  useSyncExternalStore(
    (cb) => {
      const m = matchMedia(PHONE);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => matchMedia(PHONE).matches,
  );

const tone = (a: Entry) => TONES[a.color % TONES.length];
/** A course with nothing chosen yet (it gets its colour when it lands on the schedule). */
const blank = (code: string): Entry => ({ code, crns: [], color: 0 });

/**
 * Tells screen readers what changed on the schedule (announce.ts): a course added or removed, one that still needs
 * a lab, a new term. Rendered once, so no flow has to announce anything itself.
 */
function Live() {
  const [text, setText] = useState("");
  useEffect(() => {
    let was: Moment | null = null;
    return effect(() => {
      const sections = termSections.value;
      const now: Moment = {
        term: termSignal.value,
        codes: entries.value.map((e) => e.code),
        clashes: null, // not said: the week doesn't show them yet either
        missing: sections
          ? entries.value.flatMap((e) =>
              missingTypes(picked(e, sections), sections[e.code] ?? []).map(
                (type) => `${displayCode(e.code)} needs ${aType(type)}`,
              ),
            )
          : null,
      };
      if (was) {
        const said = announce(was, now);
        if (said) setText(said);
      }
      was = now;
    });
  }, []);
  return (
    <p className="sr-only" aria-live="polite">
      {text}
    </p>
  );
}

/** A word from the app at the bottom of the screen, with the one thing to do about it: Try again, OK. */
function Pill({
  text,
  action,
  onAction,
}: {
  text: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div
      key={text}
      role="status"
      className={cn(
        "anim-pop-in fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-30 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-pill bg-primary py-1.5 pr-1.5 pl-4 text-primary-foreground shadow-ui-lg",
      )}
    >
      <span className="truncate">{text}</span>
      <Button
        variant="secondary"
        size="md"
        className="rounded-pill font-strong"
        onClick={onAction}
      >
        {action}
      </Button>
    </div>
  );
}

export function App() {
  const phone = usePhone();
  const term = termSignal.value;
  const sections = termSections.value;
  const span = termSpan.value;
  const added = entries.value;
  /** A course's sections in a term; none while they load, or if it isn't offered. */
  const sectionsOf = (code: string, t = term): Section[] =>
    allSections.value[t]?.[code] ?? [];
  // The week on show: the one chosen in this term, or else today's (the first whole one, out of term).
  const [chosen, setChosen] = useState<{ term: string; week: number } | null>(
    null,
  );
  const week = !span
    ? 0
    : chosen?.term === term
      ? Math.min(chosen.week, span.weeks - 1)
      : startWeek(span, today());
  const setWeek = (w: number) => setChosen({ term, week: w });
  const setTerm = (t: string) => {
    termSignal.value = t;
  };
  const [view, setViewOnly] = useState<View>({ page: "list" });
  const [hover, setHover] = useState<Section | null>(null); // the section under the pointer (on phone: the one tapped), previewed on the calendar
  // Any move through the flow drops the preview. In the same update, not an effect: a row that appears under a resting
  // pointer previews at once, and an effect would run after that and wipe it.
  const setView = (v: View) => {
    // What opened the flow (a class on the week) gets the focus back when it closes.
    const held = document.activeElement;
    if (view.page === "list" && v.page !== "list" && held !== document.body)
      opener.current = held;
    setHover(null);
    setViewOnly(v);
  };
  // A page of the flow replaces the last, and the control that was pressed goes with it: the focus it held moves to
  // the new page (so Tab starts there, and a screen reader is in it), or back to what opened the flow.
  const opener = useRef<Element | "search" | null>(null);
  const flowBox = useRef<HTMLElement>(null);
  const at = `${view.page} ${"code" in view ? view.code : ""} ${"type" in view ? view.type : ""}`;
  const first = useRef(true);
  // Before the paint (Preact runs a plain effect after it): a key pressed right behind the page change finds the focus
  // already moved, not on <body>.
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const held = document.activeElement;
    const box = flowBox.current;
    // Still on a control of the page that's showing (or, on the list, anywhere at all): it stays there.
    const lost = !held || held === document.body || held === box;
    if (view.page === "list" ? !lost : !lost && box?.contains(held)) return;
    let back = view.page === "list" ? opener.current : null;
    if (view.page === "list") opener.current = null;
    if (back === "search") back = searchInput.current; // the list's field is a new one each time it's drawn
    // A class that was previewed elsewhere on the way has been drawn anew: the one with its name is it.
    const name = back instanceof Element && !back.isConnected && back.ariaLabel;
    if (name)
      back = document.querySelector(`[aria-label="${CSS.escape(name)}"]`);
    const to = back?.isConnected ? back : box;
    (to as HTMLElement | null)?.focus({ preventScroll: true });
  }, [at]);
  // Phone: a course chosen in the search is shown in a tray made out of its row (before the paint, so the page
  // is never seen to go).
  const searchPage = useRef<HTMLElement>(null);
  const captured = useRef<Page | null>(null);
  const trayOpen = phone && view.page !== "list";
  useLayoutEffect(() => {
    if (trayOpen && captured.current && flowBox.current)
      become(flowBox.current, captured.current);
    captured.current = null;
  }, [trayOpen]);
  const [query, setQuery] = useState(""); // kept here so it survives a trip to a course and back
  const searchInput = useRef<HTMLInputElement>(null);
  const [toldUnsaved, setToldUnsaved] = useState(false);
  const [searching, setSearching] = useState(false); // phone: the search page is up
  // The sections just put on the schedule pop from grey into their colour, once.
  const [pop, setPop] = useState<{ code: string; sections: string[] } | null>(
    null,
  );
  useEffect(() => {
    if (!pop) return;
    const t = setTimeout(() => setPop(null), 1500);
    return () => clearTimeout(t);
  }, [pop]);
  /**
   * Put a course on term `to`'s schedule with its chosen sections, and show its page (now with its sections and
   * Remove). Moving (`from` another term) takes it off that term and keeps its colour if it's free.
   */
  function commit(entry: Entry, from?: string, to = term) {
    const had = picks.value[to]?.find((e) => e.code === entry.code);
    place(entry, to, from);
    setPop({
      code: entry.code,
      sections: sectionsOf(entry.code, to)
        .filter((s) => entry.crns.includes(s.crn) && !had?.crns.includes(s.crn))
        .map((s) => s.number),
    });
    setView({ page: "course", code: entry.code, type: changing });
  }
  /**
   * On through a course's choices, from the one just made (`type`; none to start): whatever is no choice is filled
   * in, the next real choice gets its page, and a course with nothing left to choose goes on the schedule.
   */
  function go(
    entry: Entry,
    type: string | undefined,
    editing: boolean,
    from?: string,
    to = term,
  ) {
    const list = sectionsOf(entry.code, to);
    const settled = settle(entry, list);
    const next = nextStep(settled, list, type, editing);
    if (next)
      setView({
        page: "pick",
        code: entry.code,
        type: next,
        entry: settled,
        editing,
        from,
      });
    else if (settled.crns.length) commit(settled, from, to);
  }
  /** Leave the flow for v; a move in progress is called off, back to the term it started from. */
  const leave = (v: View) => {
    if (view.page === "pick" && view.from) setTerm(view.from);
    setView(v);
  };
  const picking = view.page === "pick" ? view : null;
  // The section type being changed: the course page it goes back to still offers that one.
  const changing = picking?.editing ? picking.type : undefined;
  const monday = span && mondayOf(span, week);
  /** A course's classes in the week on show. */
  const cards = (entry: Entry) =>
    sections && monday ? weekOf(blocks([entry], sections), monday) : [];
  // Changing one section (editing) greys only that one; the rest of the course keeps its colour.
  const mine = picking?.editing
    ? added.find((a) => a.code === picking.code)
    : undefined;
  const previews = picking
    ? cards(
        hover
          ? choose(picking.entry, hover, sectionsOf(picking.code))
          : picking.entry,
      ).map((card) =>
        mine && card.block.section.type !== picking.type
          ? event(card, tone(mine), false)
          : event(card, PREVIEW, true),
      )
    : [];
  // A course being changed is drawn in its own place on the list, so its cards don't trade places with ones at the same time.
  const drawn = added.flatMap((a) =>
    a.code === picking?.code
      ? previews
      : cards(a).map((card) => event(card, tone(a), false)),
  );
  if (!added.some((a) => a.code === picking?.code)) drawn.push(...previews);
  // (Two meetings of a section at the same time, in different rooms, are one class on the week.)
  const events: WeekEvent[] = [
    ...new Map(drawn.map((e) => [e.key, e])).values(),
  ];
  /** What choosing a section in the picker would overlap, in words; undefined when it fits. All term, as UVic would refuse it. */
  const overlap = (s: Section) => {
    if (!sections || !picking) return;
    // (the course as chosen so far counts, so a lab is tried against its own lecture)
    const meets = clashesWith(
      put(added, picking.entry),
      sections,
      picking.code,
      s,
    );
    return meets.length
      ? meets.map((m) => `Overlaps ${overlapped(m)}`).join(". ")
      : undefined;
  };
  // Just landed: numbered across the week, so each block's drops fly at their own angles.
  events
    .filter(
      (e) =>
        pop &&
        !e.preview &&
        e.course === pop.code &&
        pop.sections.includes(e.section),
    )
    .sort((a, b) => a.day - b.day || a.start - b.start)
    .forEach((e, i) => {
      e.pop = i;
    });
  // The day is as long as the schedule needs, and while a course is being chosen, as long as any of its sections
  // would: the calendar doesn't jump as one after another is previewed.
  const hours = hoursOf([
    ...termBlocks.value,
    ...(picking && sections
      ? blocks(
          [
            {
              ...blank(picking.code),
              crns: sectionsOf(picking.code).map((s) => s.crn),
            },
          ],
          sections,
        )
      : []),
  ]);

  /** Closes the course tray: on the phone it drops away first (Family's quick exit), then the flow goes back to the list. */
  const close = (then = () => leave({ page: "list" })) => {
    const el = document.querySelector<HTMLElement>(
      "section[aria-label=Courses]",
    );
    if (!el) return then();
    if (el.inert) return; // already on its way out
    el.inert = true;
    el.animate(
      { translate: "0 110%" },
      {
        duration: parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue(
            "--dur-overlay",
          ),
        ),
        easing: "cubic-bezier(0.4, 0, 1, 1)",
        fill: "forwards",
      },
    ).finished.then(then);
  };
  /** Phone: puts the search page away. */
  const closeSearch = () => {
    setQuery("");
    searchInput.current?.blur();
    setSearching(false);
  };
  /** Phone: brings the search page up. Its field is focused within the tap itself, or iOS keeps the keyboard down. */
  const openSearch = () => {
    flushSync(() => setSearching(true));
    searchInput.current?.focus({ preventScroll: true });
    if (trayOpen) close(); // the search comes up over the course that's leaving
  };
  /** To the search field, from wherever the flow is (wide, the list comes back first, and the field with it). */
  const find = () => {
    if (phone) return searching ? searchInput.current?.focus() : openSearch();
    if (view.page === "list") return searchInput.current?.focus();
    opener.current = "search";
    (document.activeElement as HTMLElement | null)?.blur();
    leave({ page: "list" });
  };
  // Esc steps out of the flow from anywhere; ⌘K (or /) jumps to the search.
  const keys = useRef({ close, find });
  keys.current = { close, find };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) keys.current.close();
      else if (
        (e.key === "k" && (e.metaKey || e.ctrlKey)) ||
        (e.key === "/" && document.activeElement === document.body)
      ) {
        e.preventDefault();
        keys.current.find();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const remove = (code: string) =>
    close(() => {
      drop(code);
      setView({ page: "list" });
    });
  const adding = !!picking && !picking.editing;
  const open = (code: string, type?: string) => {
    // A course opened from the list with a conflict leads with changing the section that's in it.
    const scheduled = added.find((a) => a.code === code);
    const conflict =
      scheduled && sections
        ? picked(scheduled, sections).find((s) =>
            termConflicts.value.of.has(s.crn),
          )?.type
        : undefined;
    const change = type ?? conflict;
    // Opened from the keyboard (Enter in the search field): closing the course goes back to typing.
    if (!phone && document.activeElement === searchInput.current)
      opener.current = "search";
    searchInput.current?.blur();
    if (phone && searching && searchPage.current) {
      captured.current = capture(searchPage.current, code);
      setQuery(""); // the next search starts afresh
    }
    setSearching(false);
    leave(
      change
        ? { page: "course", code, type: change }
        : { page: "course", code },
    );
  };
  const listProps = {
    term,
    terms: terms.value,
    setTerm,
    added,
    status: failed.value
      ? ("failed" as const)
      : sections && index.value.length
        ? ("ready" as const)
        : ("loading" as const),
    retry,
    conflicts: termConflicts.value.courses,
    query,
    setQuery,
    phone,
    input: searchInput,
    onClose: closeSearch,
    open,
  };
  const flow =
    view.page === "list" ? (
      <div key="list" className="anim-swap flex min-h-0 flex-1 flex-col">
        <CourseList {...listProps} />
      </div>
    ) : (
      <Tray
        view={view}
        sections={sectionsOf(view.code)}
        span={span}
        phone={phone}
        selected={hover}
        scheduled={added.find((a) => a.code === view.code)}
        setView={(v) => (v.page === "list" ? close() : setView(v))}
        setHover={setHover}
        overlap={overlap}
        choose={(type) => {
          const scheduled = added.find((a) => a.code === view.code);
          if (scheduled && type)
            setView({
              page: "pick",
              code: view.code,
              type,
              entry: scheduled,
              editing: true,
            });
          else go(blank(view.code), undefined, false);
        }}
        back={() => {
          if (view.page !== "pick") return;
          // Back to the nearest earlier step with a real choice, else the course page (a move that's backed out of goes home).
          const list = sectionsOf(view.code);
          const real = choices(
            list,
            list.filter((s) => view.entry.crns.includes(s.crn)),
          );
          const before = real[real.indexOf(view.type) - 1];
          if (view.editing || !before)
            leave({ page: "course", code: view.code, type: changing });
          else setView({ ...view, type: before });
        }}
        pick={(s) => {
          if (view.page !== "pick") return;
          // Choosing the last section saves the course; changing one section (editing) saves straight away, unless
          // the change leaves something to choose (another lecture's lab).
          const list = sectionsOf(view.code);
          const entry = settle(choose(view.entry, s, list), list);
          const last = !nextStep(entry, list, view.type, view.editing);
          // Phone: a change or a move lands on the week: the tray drops away, then the new sections pop into colour.
          if (phone && last && (view.editing || view.from))
            return close(() => {
              commit(entry, view.from);
              setView({ page: "list" });
            });
          go(entry, view.type, view.editing, view.from);
        }}
        term={term}
        remove={() => remove(view.code)}
      />
    );
  // One word from the app at a time: what went wrong.
  const pill =
    failed.value && phone ? (
      <Pill
        text="The courses didn't load"
        action="Try again"
        onAction={retry}
      />
    ) : !saved.value && !toldUnsaved ? (
      <Pill
        text="This browser won't keep your schedule"
        action="OK"
        onAction={() => setToldUnsaved(true)}
      />
    ) : null;

  if (phone) {
    return (
      <div className="relative h-full overflow-hidden bg-background text-foreground">
        <Live />
        <PhoneCalendar
          term={term}
          terms={terms.value}
          setTerm={(t) => {
            if (t !== term && view.page !== "list")
              close(() => setView({ page: "list" }));
            setTerm(t);
          }}
          span={span}
          week={week}
          setWeek={setWeek}
          hours={hours}
          events={events}
          open={open}
          adding={adding}
          searching={searching}
          trayOpen={trayOpen}
          openSearch={openSearch}
        />
        {/* The search: a page that comes up from below over everything. It's there from the start, under the screen, so its
            field can take the focus the moment it's asked for. A chosen course's row becomes a tray (become.ts), and the
            page is gone at once. */}
        <section
          ref={searchPage}
          aria-label="Find a course"
          aria-hidden={!searching}
          className={cn(
            "fixed inset-0 z-20 isolate flex flex-col bg-background pt-[env(safe-area-inset-top)]",
            searching
              ? "ease-spring transition-[translate]"
              : "invisible translate-y-full transition-[translate,visibility] duration-(--dur-overlay) ease-in",
            !searching && trayOpen && "transition-none",
          )}
        >
          <CourseList {...listProps} />
        </section>
        {/* Choosing a course happens in a tray over the calendar, as tall as it needs to be, so previews stay in sight, and
            no wider than a phone (by its sides, which become.ts moves). */}
        {view.page !== "list" && (
          <section
            ref={flowBox}
            tabIndex={-1}
            aria-label="Courses"
            className="outline-none anim-tray fixed inset-x-[max(1rem,50%-14rem)] bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 isolate flex max-h-(--tray-height) flex-col overflow-hidden rounded-tray bg-card text-card-foreground shadow-ui-lg"
          >
            {flow}
          </section>
        )}
        {view.page === "list" && pill}
      </div>
    );
  }

  return (
    <div className="flex h-full bg-background text-foreground">
      <Live />
      <aside
        ref={flowBox}
        tabIndex={-1}
        aria-label="Courses"
        className="relative flex w-[min(42%,430px)] shrink-0 flex-col overflow-hidden border-r-(length:--border-width) border-border outline-none"
      >
        {flow}
      </aside>
      <div className="relative flex min-w-0 flex-1">
        <Calendar
          span={span}
          week={week}
          setWeek={setWeek}
          hours={hours}
          events={events}
          open={open}
          adding={adding}
        />
      </div>
      {pill}
    </div>
  );
}
