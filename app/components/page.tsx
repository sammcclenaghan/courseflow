import { type ComponentChildren, options, type RefObject } from "preact";
import { useEffect } from "preact/hooks";
import { ARRIVE, glide, LEAVE, REDUCED } from "./motion.ts";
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

/**
 * Turns pages with the View Transitions API: every render that changes the path while `on()` is drawn inside one
 * transition, so the old page fades out as the new one fades in. Where it isn't supported, or under reduced motion,
 * the page just changes. Hooks Preact's render queue, so call it once.
 */
export function pageTurns(on: () => boolean) {
  const [arriveTime, arriveEase] = splitGlide(glide(ARRIVE));
  const [leaveTime, leaveEase] = splitGlide(glide(LEAVE));
  const root = document.documentElement.style;
  root.setProperty("--turn-move", arriveTime);
  root.setProperty("--turn-move-ease", arriveEase);
  root.setProperty("--turn-fade", leaveTime);
  root.setProperty("--turn-fade-ease", leaveEase);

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
      document
        .startViewTransition(() => {
          render();
          share(rowOf(after), named);
        })
        .finished.finally(() => {
          for (const el of named) el.style.viewTransitionName = "";
        });
    });
}

/** "600ms linear(…)" → its duration and its easing. */
export const splitGlide = (value: string) => {
  const at = value.indexOf(" ");
  return at < 0 ? [value, "linear"] : [value.slice(0, at), value.slice(at + 1)];
};
