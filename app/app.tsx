// The app: which term and week, each term's schedule, and where the course flow is. Wide, a sidebar beside the
// calendar; under 640px, the phone layout.
import { useSyncExternalStore } from "preact/compat";
import { useEffect, useRef, useState } from "preact/hooks";
import { blocks } from "./blocks.ts";
import { Calendar } from "./components/calendar.tsx";
import { CourseList, useHint } from "./components/course-list.tsx";
import { PhoneCalendar } from "./components/phone-calendar.tsx";
import { Tray } from "./components/tray.tsx";
import { Button } from "./components/ui/button.tsx";
import { course, many, options, type Section, steps } from "./courses.ts";
import { type Added, type Picks, put, STARTING, type View } from "./plan.ts";
import { TERMS } from "./terms.ts";
import { freeTone, PREVIEW, TONES } from "./tones.ts";

/** Below 640px wide the app is the phone layout: the calendar full screen, with the course flow in a sheet over it. */
export const PHONE = "(max-width: 639px)";
const usePhone = () =>
  useSyncExternalStore(
    (cb) => {
      const m = matchMedia(PHONE);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => matchMedia(PHONE).matches,
  );

const clamp = (w: number) => Math.min(520, Math.max(260, Math.round(w)));
const tone = (a: Added) => TONES[a.tone % TONES.length];

export function App() {
  const [term, setTermOnly] = useState("Fall 2026");
  const [week, setWeek] = useState(0);
  const setTerm = (t: string) => {
    setTermOnly(t);
    setWeek(0);
  };
  // One schedule per term; the starting courses are all Fall ones.
  const [schedules, setSchedules] = useState<Record<string, Added[]>>({
    "Fall 2026": STARTING,
  });
  const added = schedules[term] ?? [];
  const setAdded = (list: Added[]) =>
    setSchedules((s) => ({ ...s, [term]: list }));
  const [view, setViewOnly] = useState<View>({ page: "list" });
  const [hover, setHover] = useState<Section | null>(null); // the section under the pointer (on phone: the one tapped), previewed on the calendar
  // Any move through the flow drops the preview. In the same update, not an effect: a row that appears under a resting
  // pointer previews at once, and an effect would run after that and wipe it.
  const setView = (v: View) => {
    setHover(null);
    setViewOnly(v);
  };
  const phone = usePhone();
  const [query, setQuery] = useState(""); // kept here so it survives a trip to a course and back
  const searchInput = useRef<HTMLInputElement>(null);
  const hint = useHint(term);
  // The course just removed, from place `at` (or moved to `to`), for a few seconds.
  const [undo, setUndo] = useState<{
    term: string;
    entry: Added;
    at: number;
    to?: string;
  } | null>(null);
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(t);
  }, [undo]);
  const [searching, setSearching] = useState(false); // phone: the header's search field has become the page
  const [width, setWidth] = useState(
    () => Number(localStorage.getItem("sidebar-width")) || 357,
  );
  const [dragging, setDragging] = useState(false);
  useEffect(
    () => localStorage.setItem("sidebar-width", String(width)),
    [width],
  );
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
   * Put a course on term `to`'s schedule with these picks, and show its page (now with Change sections and Remove).
   * Moving (`from` another term) takes it off that term, keeps its colour if it's free, and offers an undo.
   */
  function commit(code: string, picks: Picks, from?: string, to = term) {
    const list = schedules[to] ?? [];
    const had = list.find((a) => a.code === code);
    const entry = from
      ? schedules[from]?.find((a) => a.code === code)
      : undefined;
    const tone =
      had?.tone ??
      (entry &&
      !list.some((a) => a.tone % TONES.length === entry.tone % TONES.length)
        ? entry.tone
        : freeTone(list));
    setSchedules((s) => ({
      ...s,
      ...(from && { [from]: (s[from] ?? []).filter((a) => a.code !== code) }),
      [to]: put(s[to] ?? [], { code, picks, tone }),
    }));
    setPop({
      code,
      sections: Object.values(picks)
        .filter((p) => had?.picks[p[0]]?.[1] !== p[1])
        .map((p) => p[1]),
    });
    if (entry && from)
      setUndo({ term: from, entry, at: schedules[from].indexOf(entry), to });
    setView({ page: "course", code });
  }
  /** Go to step i of a course's picker, filling in any step with only one section on the way; past the last step, add it. */
  function goTo(
    code: string,
    picks: Picks,
    i: number,
    from?: string,
    to = term,
  ) {
    const st = steps(code);
    for (; i < st.length && !many(code, i); i++)
      picks = { ...picks, [st[i]]: options(code, st[i])[0] };
    if (i < st.length)
      setView({ page: "pick", code, step: i, picks, editing: false, from });
    else commit(code, picks, from, to);
  }
  /** Back from step i: the nearest earlier step with a real choice, else the course page (a move that's backed out of goes home). */
  function back(code: string, picks: Picks, i: number, from?: string) {
    while (--i >= 0)
      if (many(code, i))
        return setView({
          page: "pick",
          code,
          step: i,
          picks,
          editing: false,
          from,
        });
    leave({ page: "course", code });
  }
  /** Leave the flow for v; a move in progress is called off, back to the term it started from. */
  const leave = (v: View) => {
    if (view.page === "pick" && view.from) {
      const from = view.from;
      setTermOnly(from);
      setWeek((w) => Math.min(w, TERMS[from][1] - 1));
    }
    setView(v);
  };
  /** Move the open course to another term: the term switches, and its sections are chosen there (they differ by term). */
  const move = (to: string) => {
    if (view.page !== "course") return;
    const from = term;
    const code = view.code;
    const go = () => {
      setTermOnly(to);
      setWeek((w) => Math.min(w, TERMS[to][1] - 1));
      goTo(code, {}, 0, from, to);
    };
    // Phone, nothing to choose: the tray drops first, then the term switches and the course lands (with its pop).
    if (phone && !steps(code).some((_, i) => many(code, i)))
      close(() => {
        go();
        setView({ page: "list" });
      });
    else go();
  };

  const picking = view.page === "pick" ? view : null;
  const previewPicks =
    picking &&
    (hover ? { ...picking.picks, [hover[0]]: hover } : picking.picks);
  // Changing one section (editing) greys only that one; the rest of the course keeps its colour.
  const only = picking?.editing ? steps(picking.code)[picking.step] : null;
  // A course being changed is drawn in its own place on the list, so its cards don't trade places with ones at the same time.
  const previews =
    picking && previewPicks
      ? Object.values(previewPicks).flatMap((s) => {
          const mine =
            only && s[0] !== only
              ? added.find((a) => a.code === picking.code)
              : undefined;
          return blocks(
            picking.code,
            { [s[0]]: s },
            mine ? tone(mine) : PREVIEW,
            !mine,
          );
        })
      : [];
  const events = added.flatMap((a) =>
    a.code === picking?.code
      ? previews
      : blocks(a.code, a.picks, tone(a), false),
  );
  if (!added.some((a) => a.code === picking?.code)) events.push(...previews);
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
  // Esc steps out of the flow from anywhere.
  const onEscape = useRef(close);
  onEscape.current = close;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && !e.defaultPrevented && onEscape.current();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const remove = (code: string) => {
    const entry = added.find((a) => a.code === code);
    close(() => {
      setAdded(added.filter((a) => a.code !== code));
      setView({ page: "list" });
      if (entry) setUndo({ term, entry, at: added.indexOf(entry) });
    });
  };
  const change = (code: string, type: string) => {
    // Straight into that course's picker for the step; choosing a section saves it.
    const a = added.find((x) => x.code === code);
    if (a)
      setView({
        page: "pick",
        code,
        step: steps(code).indexOf(type),
        picks: a.picks,
        editing: true,
      });
  };
  /** Tapping a class changes its section, when there's another to choose; otherwise it opens the course. */
  const edit = (code: string, type: string) =>
    options(code, type).length > 1
      ? change(code, type)
      : setView({ page: "course", code });
  const adding = !!picking && !picking.editing;
  const listProps = {
    term,
    setTerm,
    schedules,
    query,
    setQuery,
    phone,
    input: searchInput,
    hint,
    searching,
    onSearch: () => setSearching(true),
    onClose: () => {
      setQuery("");
      searchInput.current?.blur();
      setSearching(false);
    },
    open: (code: string) => {
      searchInput.current?.blur();
      setSearching(false);
      leave({ page: "course", code });
    },
  };
  const flow =
    view.page === "list" ? (
      <div key="list" className="anim-swap flex min-h-0 flex-1 flex-col">
        <CourseList {...listProps} />
      </div>
    ) : (
      <Tray
        view={view}
        phone={phone}
        selected={hover}
        added={added.some((a) => a.code === view.code)}
        setView={(v) => (v.page === "list" ? close() : setView(v))}
        setHover={setHover}
        choose={() => goTo(view.code, {}, 0)}
        back={() => {
          if (view.page !== "pick") return;
          if (view.editing) setView({ page: "course", code: view.code });
          else back(view.code, view.picks, view.step, view.from);
        }}
        pick={(s) => {
          if (view.page !== "pick") return;
          // Choosing the last section saves the course; changing one section (editing) saves straight away.
          const picks = { ...view.picks, [s[0]]: s };
          const last = !steps(view.code).some(
            (_, i) => i > view.step && many(view.code, i),
          );
          // Phone: a change or a move lands on the week: the tray drops away, then the new sections pop into colour.
          if (phone && (view.editing || (view.from && last)))
            return close(() => {
              commit(view.code, picks, view.from);
              setView({ page: "list" });
            });
          if (view.editing) commit(view.code, picks);
          else goTo(view.code, picks, view.step + 1, view.from);
        }}
        term={term}
        moveTo={
          added.some((a) => a.code === view.code)
            ? course(view.code).offered.filter(
                (t) =>
                  t !== term &&
                  TERMS[t] &&
                  !schedules[t]?.some((a) => a.code === view.code),
              )
            : []
        }
        move={move}
        remove={() => remove(view.code)}
      />
    );

  if (phone) {
    return (
      <div className="relative h-full overflow-hidden bg-background text-foreground">
        <PhoneCalendar
          term={term}
          setTerm={(t) => {
            if (t !== term && view.page !== "list")
              close(() => setView({ page: "list" }));
            setTerm(t);
          }}
          week={week}
          setWeek={setWeek}
          events={events}
          edit={edit}
          adding={adding}
          openSearch={() => searchInput.current?.focus()}
          searching={searching}
          trayOpen={view.page !== "list"}
          search={<CourseList {...listProps} part="field" />}
          list={<CourseList {...listProps} part="list" />}
        />
        {/* Choosing a course happens in a tray over the calendar, as tall as it needs to be, so previews stay in sight. */}
        {view.page !== "list" && (
          <section
            aria-label="Courses"
            className="anim-tray fixed inset-x-[1rem] bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 isolate flex max-h-[62dvh] flex-col overflow-hidden rounded-tray bg-card text-card-foreground shadow-ui-lg"
          >
            {flow}
          </section>
        )}
        {undo && view.page === "list" && (
          <div
            key={undo.entry.code}
            role="status"
            className="anim-pop-in fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-pill bg-primary py-1.5 pr-1.5 pl-4 whitespace-nowrap text-primary-foreground shadow-ui-lg"
          >
            {undo.to
              ? `Moved ${course(undo.entry.code).code} to ${undo.to}`
              : `Removed ${course(undo.entry.code).code}`}
            <Button
              variant="secondary"
              size="md"
              className="rounded-pill font-strong"
              onClick={() => {
                const { term: back, entry, at, to } = undo;
                setSchedules((s) => {
                  const rest = (s[back] ?? []).filter(
                    (a) => a.code !== entry.code,
                  );
                  return {
                    ...s,
                    ...(to && {
                      [to]: (s[to] ?? []).filter((a) => a.code !== entry.code),
                    }),
                    [back]: [...rest.slice(0, at), entry, ...rest.slice(at)],
                  };
                });
                if (to) setTerm(back);
                setUndo(null);
              }}
            >
              Undo
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full bg-background text-foreground">
      <aside
        style={{ width: `${width}px` }}
        className="relative flex shrink-0 flex-col border-r-(length:--border-width) border-border"
      >
        {/* Drag the divider to resize; arrow keys nudge it, double-click resets. The width is remembered. */}
        {/* biome-ignore lint/a11y/useSemanticElements: a draggable divider; an <hr> can't hold the width label or take focus */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          aria-valuenow={width}
          aria-valuemin={260}
          aria-valuemax={520}
          tabIndex={0}
          data-dragging={dragging || undefined}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
          }}
          onPointerMove={(e) => dragging && setWidth(clamp(e.clientX))}
          onPointerUp={() => setDragging(false)}
          onDblClick={() => setWidth(357)}
          onKeyDown={(e) => {
            const d = (
              { ArrowLeft: -10, ArrowRight: 10 } as Record<string, number>
            )[e.key];
            if (d) setWidth((w) => clamp(w + d));
          }}
          className="group focus-ring absolute inset-y-0 -right-1.5 z-10 w-3 cursor-col-resize touch-none select-none after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 after:transition-colors hover:after:bg-ring data-dragging:after:bg-ring"
        >
          <span className="pointer-events-none absolute top-3 left-4 hidden rounded-md bg-primary px-2 py-1 text-base text-primary-foreground tabular-nums shadow-ui-md group-hover:block group-data-dragging:block">
            {width}px
          </span>
        </div>
        {flow}
      </aside>
      <Calendar
        term={term}
        week={week}
        setWeek={setWeek}
        events={events}
        edit={edit}
        adding={adding}
      />
    </div>
  );
}
