import { computed, signal } from "@preact/signals";
import { useEffect, useState } from "preact/hooks";
import { Route, Router, useLocation } from "preact-iso";
import { PhoneWeek } from "./components/phone-week.tsx";
import { SearchBar } from "./components/search-bar.tsx";
import { Tray } from "./components/tray.tsx";
import { Week } from "./components/week.tsx";
import { termName, todayColumn } from "./format.ts";
import { CoursePage } from "./routes/course.tsx";
import { Explore } from "./routes/explore.tsx";
import { Register } from "./routes/register.tsx";
import { Search } from "./routes/search.tsx";
import {
  entries,
  query,
  term,
  terms,
  weekBlocks,
  weekClashes,
} from "./store.ts";
import {
  flow,
  tapBlock,
  trayCover,
  trayKeep,
  WeekNotice,
  WeekTrays,
} from "./week-flow.tsx";
import "./shell.css";

// The week is the canvas, always on screen; routes only change the panel beside or over it. A wide screen has the
// sidebar (wordmark, search bar, panel) beside the week. A phone has the week full screen, a frosted search bar
// docked at the bottom, and the panel in a tray that rises above the dock (see app/README.md).
const WIDE = matchMedia("(width >= 1000px)");
const wide = signal(WIDE.matches);
WIDE.addEventListener("change", () => {
  wide.value = WIDE.matches;
});

// Until terms.json arrives, the saved term is the only one to show.
const termList = computed(() =>
  (terms.value.length ? terms.value : [term.value].filter(Boolean)).map(
    (t) => ({ term: t, label: termName(t) }),
  ),
);

const panelOpen = (path: string) => path !== "/";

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
    />
  );
}

// Register: every CRN, for UVic's registration. Shown once there's something to register for.
function RegisterLink() {
  return entries.value.length ? (
    <a class="register-link" href="/register">
      Register
    </a>
  ) : null;
}

function Desktop() {
  const { path } = useLocation();
  return (
    <main class="planner">
      <aside class="sidebar">
        <a class="wordmark" href="/">
          courseflow
        </a>
        <Bar />
        <div class="sidebar-panel">
          <Panel />
        </div>
      </aside>
      <section class="calendar" aria-label="Your week">
        <RegisterLink />
        <Week
          blocks={weekBlocks.value}
          clashes={weekClashes.value}
          today={todayColumn()}
          onTap={tapBlock}
        />
      </section>
      <WeekTrays />
      <WeekNotice noUndo={path === "/register"} />
    </main>
  );
}

function Phone() {
  const { path, route } = useLocation();
  const [cover, setCover] = useState(0);
  const open = panelOpen(path);
  const course = path.startsWith("/course/");

  // iOS doesn't resize the page for the keyboard, so the dock rides on top of it by the height it takes.
  useEffect(() => {
    const vv = visualViewport;
    if (!vv) return;
    const fit = () =>
      document.documentElement.style.setProperty(
        "--keyboard",
        `${Math.max(0, innerHeight - vv.height - vv.offsetTop)}px`,
      );
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
    };
  }, []);

  return (
    <main class="phone">
      <div class="edge edge-top" aria-hidden="true" />
      <div class="edge edge-bottom" aria-hidden="true" />
      <PhoneWeek
        blocks={weekBlocks.value}
        clashes={weekClashes.value}
        today={todayColumn()}
        onTap={tapBlock}
        keep={trayKeep.value}
        cover={flow.value ? trayCover.value : open ? cover : 0}
      />
      <Tray
        open={open}
        view={path}
        depth={course ? 2 : 1}
        back={course ? () => route("/search") : null}
        onClose={() => route("/")}
        onHeight={setCover}
        label="Courses"
      >
        <div class="tray-body">
          <Panel />
        </div>
      </Tray>
      <WeekNotice noUndo={path === "/register"} />
      {/* The dock steps aside while a week tray is open: one task at a time. */}
      <div class="dock" data-hidden={!!flow.value} inert={!!flow.value}>
        <Bar onFocus={() => path === "/" && route("/search")} />
        <RegisterLink />
      </div>
      <WeekTrays />
    </main>
  );
}

export function Shell() {
  return wide.value ? <Desktop /> : <Phone />;
}
