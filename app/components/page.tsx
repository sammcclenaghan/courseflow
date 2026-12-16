import { type ComponentChildren, options, type RefObject } from "preact";
import { useEffect } from "preact/hooks";
import { glide, REDUCED, splitGlide, TURN } from "./motion.ts";
import { TrayIcon } from "./tray.tsx";
import "./page.css";

// Pages, after Family: on a phone, Explore, results, a course, a list and Register take the whole screen over the
// week. A first page has its title top left and ✕ top right; a deeper one has ← top left instead. Changing page is a
// quick crossfade with nothing sliding, and the course you picked travels into the course page's heading.
export function Page({
  title,
  back,
  onClose,
  search,
  scrollKey,
  bodyRef,
  children,
}: {
  /** A title the page's content doesn't carry itself (the search page's, above its field). */
  title?: string;
  /** When set, ← top left steps back, in place of ✕. */
  back?: (() => void) | null;
  onClose: () => void;
  /** The search page: the docked field sits under the title. */
  search?: boolean;
  /** A new key starts a fresh scroll, so every page opens at its top (or the place it kept). */
  scrollKey: string;
  bodyRef: RefObject<HTMLDivElement | null>;
  children: ComponentChildren;
}) {
  const leave = back ?? onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" &&
      !(e.target as Element).closest?.(".search-bar[data-open]") && // Escape closes the term toggle first
      leave();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [leave]);

  return (
    <section
      class="page"
      data-search={search || undefined}
      data-back={!!back}
      aria-label={title}
    >
      <div
        key={scrollKey}
        class="page-scroll"
        onScroll={(e) =>
          e.currentTarget.parentElement?.toggleAttribute(
            "data-scrolled",
            e.currentTarget.scrollTop > 0,
          )
        }
      >
        <div class="page-body" ref={bodyRef} tabIndex={-1}>
          {children}
        </div>
      </div>
      {title && (
        <h2 class="tray-head page-title">
          <b>{title}</b>
        </h2>
      )}
      <button
        type="button"
        class="tray-close"
        data-back={!!back}
        aria-label={back ? "Back" : "Close"}
        onClick={leave}
      >
        <TrayIcon />
      </button>
    </section>
  );
}

/** The course a path shows, if it's a course page. */
const courseOf = (path: string) =>
  path.startsWith("/course/") ? decodeURIComponent(path.slice(8)) : null;

/**
 * Which course row travels in a page change: into a course page from the row tapped, or back out of it to its row.
 * Only a row: a course's code and title in a list. (A course page's own heading always takes part.)
 */
export function travels(from: string, to: string) {
  const into = courseOf(to);
  const out = courseOf(from);
  return {
    before: into, // the row on the page we're leaving
    after: !into && out ? out : null, // the row on the page we come back to
  };
}

const rowOf = (code: string | null) =>
  code
    ? document.querySelector<HTMLElement>(
        `.page .course-row[data-code="${code}"]`,
      )
    : null;

/** Names a row's code and title as the course page's heading's (page.css), for the length of one change. */
function share(row: HTMLElement | null, named: HTMLElement[]) {
  for (const [part, name] of [
    [".course-code", "course-code"],
    [".course-title", "course-title"],
  ]) {
    const el = row?.querySelector<HTMLElement>(part);
    if (!el) continue;
    el.style.viewTransitionName = name;
    named.push(el);
  }
}

const REPEAT = 40; // px: a second tap this close to the last is the same tap again

/**
 * Turns pages with the View Transitions API: every render that changes the path while `on()` is drawn inside one
 * transition, so the old page fades out as the new one fades in. Where it isn't supported, or under reduced motion,
 * the page just changes. Hooks Preact's render queue, so call it once.
 */
export function pageTurns(on: () => boolean) {
  const [time, ease] = splitGlide(glide(TURN));
  const root = document.documentElement.style;
  root.setProperty("--turn", time);
  root.setProperty("--turn-ease", ease);

  // Chrome hit-tests a turning page as <html>, so nothing under it can take a tap: a finger landing mid-turn finishes
  // the turn at once, and the tap (hit-tested again as it ends) reaches the page it lands on. Not a finger landing
  // where the last one did, though: that's a double-tap, and the new page may have a button there (Remove from week).
  let turning: ViewTransition | null = null;
  let last = { x: Number.NaN, y: Number.NaN };
  addEventListener(
    "pointerdown",
    (e: PointerEvent) => {
      const { clientX: x, clientY: y } = e;
      if (turning && Math.hypot(x - last.x, y - last.y) < REPEAT)
        e.preventDefault(); // and keeps focus where the first tap put it, like the search field
      else turning?.skipTransition();
      last = { x, y };
    },
    { capture: true },
  );

  let drawn = location.pathname;
  options.debounceRendering = (render) =>
    queueMicrotask(() => {
      const from = drawn;
      const to = location.pathname;
      drawn = to;
      if (from === to || REDUCED || !document.startViewTransition || !on())
        return render();
      const { before, after } = travels(from, to);
      const named: HTMLElement[] = [];
      share(rowOf(before), named);
      const turn = document.startViewTransition(() => {
        render();
        share(rowOf(after), named);
      });
      turning = turn;
      turn.finished.finally(() => {
        if (turning === turn) turning = null;
        for (const el of named) el.style.viewTransitionName = "";
      });
    });
}
