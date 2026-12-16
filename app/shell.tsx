import { computed, signal } from "@preact/signals";
import { createRef, type RefObject } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { Route, Router, useLocation } from "preact-iso";
import { EmptyWeek } from "./components/empty-week.tsx";
import { Live } from "./components/live.tsx";
import { Page, pageTurns } from "./components/page.tsx";
import { PhoneWeek } from "./components/phone-week.tsx";
import { SearchBar } from "./components/search-bar.tsx";
import { StartOver } from "./components/start-over.tsx";
import { useSwap } from "./components/tray.tsx";
import { Week } from "./components/week.tsx";
import { loadCourse } from "./data.ts";
import { termName, todayColumn } from "./format.ts";
import { CoursePage } from "./routes/course.tsx";
import { Explore } from "./routes/explore.tsx";
import { ListPage } from "./routes/list.tsx";
import { Register } from "./routes/register.tsx";
import { Search } from "./routes/search.tsx";
import {
  entries,
  opened,
  query,
  remember,
  term,
  terms,
  weekBlocks,
  weekClashes,
} from "./store.ts";
import {
  flow,
  SHOW,
  tapBlock,
  trayCover,
  trayKeep,
  WeekNotice,
  WeekTrays,
} from "./week-flow.tsx";
import "./shell.css";

// The week is home; routes only change the panel beside or over it. A wide screen has the sidebar (wordmark, search
// bar, panel) beside the week. A phone has the week full screen with a frosted search bar docked at the bottom, and
// shows any other route as a full page over it, after Family (see app/README.md).
const WIDE = matchMedia("(width >= 1000px)");
const wide = signal(WIDE.matches);
WIDE.addEventListener("change", () => {
  wide.value = WIDE.matches;
});
pageTurns(() => !wide.value); // a phone's pages crossfade; the sidebar keeps its own swap

// A course's page draws whole on the tap when its subject is here, so fetch it as a course link is pressed (or a
// mouse rests on it, or focus reaches it).
const warm = (e: Event) => {
  const href = (e.target as Element)
    .closest?.("a[href^='/course/']")
    ?.getAttribute("href");
  if (href) loadCourse(decodeURIComponent(href.slice(8))).catch(() => {});
};
addEventListener("pointerdown", warm, { passive: true });
addEventListener("pointerover", (e) => e.pointerType === "mouse" && warm(e), {
  passive: true,
});
addEventListener("focusin", warm);

// Until terms.json arrives, the saved term is the only one to show.
const termList = computed(() =>
  (terms.value.length ? terms.value : [term.value].filter(Boolean)).map(
    (t) => ({ term: t, label: termName(t) }),
  ),
);

const panelOpen = (path: string) => path !== "/";

/** How deep a panel is, so going deeper slides left and coming back slides right: a course from a list is deepest. */
const depthOf = (path: string) =>
  path.startsWith("/course/")
    ? opened.from.startsWith("/list/")
      ? 3
      : 2
    : path.startsWith("/list/")
      ? 2
      : 1;

// The one search field on screen (wide and phone never show at once), so an empty week can send you to it.
const searchInput = createRef<HTMLInputElement>();
const find = () => searchInput.current?.focus();

/** Explore is showing: home, or search with nothing typed. Where the plan's footer goes. */
const exploring = (path: string) =>
  path === "/" || (path === "/search" && !query.value.trim());

// Following a link to another panel takes the focused link with it; focus then lands on the panel, so Tab carries on
// from there rather than from the top of the page.
function useCatchFocus(panel: RefObject<HTMLElement | null>, path: string) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else if (document.activeElement === document.body)
      panel.current?.focus({ preventScroll: true });
  }, [path]);
}

function Home() {
  const { route } = useLocation();
  useEffect(() => route("/", true), [route]);
  return null;
}

function Panel() {
  return (
    <Router>
      <Route path="/" component={Explore} />
      <Route path="/search" component={Search} />
      <Route path="/list/:id" component={ListPage} />
      <Route path="/course/:code" component={CoursePage} />
      <Route path="/register" component={Register} />
      {/* The week is never a page of its own: it's always there. */}
      <Route path="/week" component={Home} />
      <Route default component={Home} />
    </Router>
  );
}

function Bar({ onFocus }: { onFocus?: () => void }) {
  const { path, route } = useLocation();
  return (
    <SearchBar
      terms={termList.value}
      term={term.value}
      onTerm={(t) => {
        term.value = t;
      }}
      query={query.value}
      onQuery={(q) => {
        query.value = q;
        if (path !== "/search") route("/search");
      }}
      onFocus={onFocus}
      inputRef={searchInput}
    />
  );
}

// Register: every CRN, for UVic's registration. Shown once there's something to register for.
function RegisterLink() {
  return entries.value.length ? (
    <a class="register-link" href="/register" inert={!!flow.value}>
      Register
    </a>
  ) : null;
}

/** Names the week, and its term, for screen readers. */
const WeekTitle = () => (
  <h2 id="week-title" class="sr-only">
    {term.value ? `Your ${termName(term.value)} week` : "Your week"}
  </h2>
);

function Desktop() {
  const { path } = useLocation();
  remember(path);
  const panel = useRef<HTMLDivElement>(null);
  useCatchFocus(panel, path);
  const depth = depthOf(path);
  useSwap(panel, path, depth); // the same slide and bloom as the week's trays
  // One task at a time, as on a phone: while a week tray is open the sidebar under it rests, so nothing changes the
  // week behind a preview, and the week rests too unless the tray waits as a bar (then a block brings it back).
  const tray = flow.value;
  return (
    <main class="planner">
      <aside class="sidebar" aria-label="Courses" inert={!!tray}>
        <h1 class="title">
          <a class="wordmark" href="/">
            courseflow
          </a>
        </h1>
        <search>
          <Bar />
        </search>
        <div class="sidebar-swap">
          <div class="sidebar-panel" ref={panel} tabIndex={-1}>
            <Panel />
            {exploring(path) && <StartOver />}
          </div>
        </div>
      </aside>
      <section
        class="calendar"
        aria-labelledby="week-title"
        inert={!!tray && !tray.dip}
      >
        <WeekTitle />
        <RegisterLink />
        <Week
          blocks={weekBlocks.value}
          clashes={weekClashes.value}
          today={todayColumn()}
          onTap={tapBlock}
        />
        <EmptyWeek onFind={find} />
      </section>
      <WeekTrays />
      <WeekNotice noUndo={path === "/register"} />
      <Live />
    </main>
  );
}

function Phone() {
  const { path, route } = useLocation();
  const open = panelOpen(path);
  const searching = path === "/search";
  const body = useRef<HTMLDivElement>(null);
  const course = path.startsWith("/course/");
  const list = path.startsWith("/list/");
  if (!flow.value) remember(path); // stepping away for a week tray isn't going home

  // What had focus on the week when a page opened (the Register link), for ✕ to give it back. Read while rendering,
  // before the page replaces the week.
  const opener = useRef<Element | null>(null);
  const was = useRef(path);
  if (was.current === "/" && open) opener.current = document.activeElement;
  was.current = path;

  // Focus follows the page: onto the new page's heading, unless it's already in the page (a course's name, the row
  // you came back to) or in the search field; back on the week, onto what opened the page.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const now = document.activeElement;
    const page = body.current?.closest(".page");
    if (page) {
      if (
        now === searchInput.current ||
        (now !== body.current && page.contains(now))
      )
        return;
      const head = page.querySelector<HTMLElement>("h1, h2, .tray-head");
      if (head) head.tabIndex = -1;
      (head ?? body.current)?.focus({ preventScroll: true });
    } else if (!open && opener.current instanceof HTMLElement) {
      const back = opener.current;
      opener.current = null;
      if (
        back.isConnected &&
        back !== searchInput.current &&
        !back.closest("[inert]")
      )
        back.focus({ preventScroll: true });
    }
  }, [path]);

  // One task at a time: a week tray (a block tapped, Register's Change) rises alone, so the page steps away under
  // it, and comes back where it was when the week tray closes, Done or not.
  const away = useRef("/");
  const weekTray = !!flow.value;
  useEffect(() => {
    if (weekTray && path !== "/") {
      away.current = path;
      route("/", true);
    } else if (!weekTray && away.current !== "/") {
      route(away.current, true);
      away.current = "/";
    }
  }, [weekTray]);

  // iOS doesn't resize the page for the keyboard, and may pan the screen to show a field: pages fill only what's left
  // (--vv-top to --keyboard), and the dock rides on top of the keyboard.
  useEffect(() => {
    const vv = visualViewport;
    if (!vv) return;
    const root = document.documentElement.style;
    const fit = () => {
      root.setProperty("--vv-top", `${vv.offsetTop}px`);
      root.setProperty(
        "--keyboard",
        `${Math.max(0, innerHeight - vv.height - vv.offsetTop)}px`,
      );
    };
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
    };
  }, []);

  const close = () => {
    searchInput.current?.blur(); // the keyboard goes with the page
    route("/");
  };
  const back = course
    ? () => route(opened.from === "/" ? "/search" : opened.from)
    : list
      ? () => route("/search")
      : null;

  return (
    <main class="phone">
      <h1 class="sr-only">courseflow</h1>
      <WeekTitle />
      <div class="edge edge-top" aria-hidden="true" />
      <div class="edge edge-bottom" aria-hidden="true" />
      <PhoneWeek
        inert={open || (!!flow.value && !flow.value.dip)}
        blocks={weekBlocks.value}
        clashes={weekClashes.value}
        today={todayColumn()}
        onTap={tapBlock}
        keep={trayKeep.value}
        cover={flow.value ? trayCover.value : 0}
      />
      {!open && <EmptyWeek onFind={find} />}
      {open && (
        <Page
          title={
            searching ? (query.value.trim() ? "Results" : "Explore") : undefined
          }
          back={back}
          onClose={close}
          search={searching}
          scrollKey={path}
          bodyRef={body}
        >
          <Panel />
          {exploring(path) && <StartOver onClear={close} />}
        </Page>
      )}
      <WeekNotice noUndo={path === "/register"} />
      {/* The dock: at the bottom over the week, the search page's field at its top, out of the way on other pages.
          It steps aside while a week tray is open: one task at a time. */}
      <div
        class="dock"
        data-at={!open ? "bottom" : searching ? "top" : "page"}
        data-hidden={!!flow.value}
        inert={!!flow.value || (open && !searching)}
        style={SHOW}
      >
        <search>
          <Bar onFocus={() => path === "/" && route("/search")} />
        </search>
        <RegisterLink />
      </div>
      <WeekTrays />
      <Live />
    </main>
  );
}

export function Shell() {
  return wide.value ? <Desktop /> : <Phone />;
}
