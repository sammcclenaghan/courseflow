// The sidebar's first page: the term, the search field and the courses it finds.
import type { RefObject } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { displayCode } from "../../catalog/codes.ts";
import { cn } from "../cn.ts";
import { find, offered, warmSearch } from "../courses.ts";
import { loadCourse } from "../data.ts";
import { termName } from "../format.ts";
import type { Entry } from "../schedule.ts";
import { Badge } from "./ui/badge.tsx";
import { Button } from "./ui/button.tsx";
import { Icon } from "./ui/icon.tsx";
import { Input } from "./ui/input.tsx";
import { ScrollArea } from "./ui/scroll-area.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select.tsx";

/**
 * The empty search box cycles through real courses as hints, like A12. Its clock is its own, so a tick redraws these
 * few words and not the app around them.
 */
function Hint() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 3000);
    return () => clearInterval(t);
  }, []);
  const courses = offered.value;
  const hint =
    tick === 0 || !courses.length
      ? "Find a course"
      : tick % 2
        ? courses[(tick * 11) % courses.length][1]
        : displayCode(courses[(tick * 7) % courses.length][0]);
  return (
    <span
      key={hint}
      className="anim-swap pointer-events-none absolute inset-y-0 right-10 left-10 flex items-center text-base text-muted-foreground"
    >
      <span className="truncate">{hint}</span>
    </span>
  );
}

/** Lochie's status pill: a filled check in a soft green pill, popping in when a course lands on the schedule. */
function OnSchedule() {
  return (
    <Badge
      variant="success"
      className="anim-pop-in gap-1.5 py-0.5 pr-2.5 pl-1 text-base font-medium"
    >
      <span className="flex size-4 items-center justify-center rounded-pill bg-success text-background">
        <Icon name="check" className="size-2.5!" />
      </span>
      On schedule
    </Badge>
  );
}

/** The loading list's rows: how wide each one's title is, in % of the row. */
const SKELETON = [58, 72, 46, 64, 80, 52, 68];

/** How many courses the list draws at first, and how many more each time its end scrolls into sight. */
const PAGE = 60;

export function CourseList({
  term,
  terms,
  setTerm,
  added,
  status,
  retry,
  register,
  query,
  setQuery,
  phone,
  input,
  searching,
  part,
  onSearch,
  onClose,
  open,
}: {
  /** The term on show and every term there is, as codes ("202609"). */
  term: string;
  terms: string[];
  setTerm: (t: string) => void;
  /** The term's schedule. */
  added: Entry[];
  /** Whether the term's courses have arrived, are on their way, or didn't make it. */
  status: "ready" | "loading" | "failed";
  retry: () => void;
  /** Opens the CRN list. */
  register: () => void;
  searching?: boolean;
  /** Phone: the field sits in the calendar's header, the list is the search page under it. */
  part?: "field" | "list";
  query: string;
  setQuery: (q: string) => void;
  phone: boolean;
  input: RefObject<HTMLInputElement | null>;
  onSearch: () => void;
  onClose: () => void;
  open: (code: string) => void;
}) {
  const courses = offered.value;
  const found = find(query);
  // A term has some 1,800 courses: draw a page, and another whenever the list's end comes into sight.
  const of = `${term} ${query}`;
  const [pages, setPages] = useState({ of, n: 1 });
  const shown = found.slice(0, (pages.of === of ? pages.n : 1) * PAGE);
  const more = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = more.current;
    if (!el) return;
    const seen = new IntersectionObserver(([end]) => {
      if (end.isIntersecting)
        setPages((p) => ({ of, n: p.of === of ? p.n + 1 : 2 }));
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, [of, shown.length]);

  const termSelect = terms.length > 0 && (
    <Select
      value={term}
      items={terms.map((t) => ({ value: t, label: termName(t) }))}
      onValueChange={(v) => v && setTerm(v)}
    >
      <SelectTrigger
        size="lg"
        aria-label="Term"
        className="focus-ring min-w-0 gap-1.5 rounded-pill! border-transparent! bg-muted! px-4 font-strong shadow-none! [&>[data-slot=select-icon]]:hidden"
      >
        <SelectValue />
        <Icon name="chevron-down" className="size-3.5 text-muted-foreground" />
      </SelectTrigger>
      {/* Family-style menu: a roomy white card with one row per term. */}
      <SelectContent
        side="bottom"
        align="end"
        sideOffset={8}
        className="min-w-52 rounded-xl! border-transparent! shadow-ui-lg [&>[data-slot=select-list]]:p-1.5"
      >
        {terms.map((t) => (
          <SelectItem
            key={t}
            value={t}
            className="h-11 rounded-lg pr-10 pl-3 text-base font-medium data-highlighted:bg-muted [&_[data-slot=select-item-indicator]]:right-3.5"
          >
            {termName(t)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
  const search = (
    <div className="group relative w-full">
      <Icon
        name="search"
        className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        ref={input}
        type="search"
        aria-label="Find a course"
        value={query}
        disabled={!courses.length}
        enterKeyHint="go"
        onFocus={() => {
          warmSearch();
          onSearch();
        }}
        onInput={(e) => setQuery(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            if (phone) onClose();
            else {
              setQuery("");
              e.currentTarget.blur();
            }
          }
          if (e.key === "Enter" && shown.length) open(shown[0][0]);
        }}
        className={cn(
          "peer h-control-lg rounded-lg! border-transparent! bg-muted! pr-10 pl-10 text-base focus:border-input! focus:bg-background! [&::-webkit-search-cancel-button]:hidden",
          searching && "border-input! bg-background!", // phone: the search page's field stays lit while the keyboard is down
        )}
      />
      {!query && <Hint />}
      {query && (
        <button
          type="button"
          aria-label="Clear search"
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => setQuery("")}
          className="interactive focus-ring absolute inset-y-0 right-1.5 my-auto flex size-control-sm items-center justify-center rounded-pill text-muted-foreground hover:text-foreground"
        >
          <Icon name="x" className="size-3.5" />
        </button>
      )}
    </div>
  );

  const list = (
    <ScrollArea className="flex-1">
      <div className="flex flex-col px-2 pt-2 pb-4">
        {shown.map(([k, name]) => (
          <button
            type="button"
            key={k}
            onClick={() => open(k)}
            // Its description is on its way by the time the press lands.
            onPointerEnter={() => loadCourse(k).catch(() => {})}
            className="interactive focus-ring flex flex-col rounded-lg px-3 py-3.5 text-left hover:bg-accent"
          >
            <span className="flex h-6 items-center justify-between gap-2">
              <span className="text-base leading-6 font-strong">
                {displayCode(k)}
              </span>
              {added.some((a) => a.code === k) && <OnSchedule />}
            </span>
            <span className="text-base leading-6">{name}</span>
          </button>
        ))}
        {shown.length < found.length && <div ref={more} className="h-px" />}
        {/* While the courses are on their way: where they'll be, as grey lines the size of a course's two. */}
        {!shown.length &&
          status === "loading" &&
          SKELETON.map((w) => (
            <div
              key={w}
              aria-hidden
              className="anim-swap flex flex-col px-3 py-3.5 motion-safe:animate-pulse"
            >
              <span className="flex h-6 items-center">
                <span className="h-3 w-16 rounded-pill bg-muted" />
              </span>
              <span className="flex h-6 items-center">
                <span
                  className="h-3 rounded-pill bg-muted"
                  style={{ width: `${w}%` }}
                />
              </span>
            </div>
          ))}
        {!shown.length && (
          <div className="flex flex-col items-start gap-3 px-3 py-6 text-base text-muted-foreground">
            {status === "failed" ? (
              <>
                <p>The courses didn't load.</p>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={retry}
                  className="rounded-pill font-strong"
                >
                  Try again
                </Button>
              </>
            ) : status === "loading" ? (
              <output className="sr-only">Loading courses…</output>
            ) : (
              <p>
                {courses.length
                  ? `No courses in ${termName(term)} match “${query.trim()}”.`
                  : `No courses are offered in ${termName(term)}.`}
              </p>
            )}
          </div>
        )}
      </div>
    </ScrollArea>
  );

  if (part === "list") return list;
  if (part === "field")
    return (
      // Cancel slides in beside the field when it becomes the search page.
      <div className="flex shrink-0 items-center px-3.5 pt-1 pb-2">
        {search}
        <div
          className={cn(
            "grid shrink-0 ease-sheet transition-[grid-template-columns,opacity]",
            searching ? "grid-cols-[1fr]" : "grid-cols-[0fr] opacity-0",
          )}
        >
          <div className="overflow-hidden">
            <button
              type="button"
              tabIndex={searching ? 0 : -1}
              onClick={onClose}
              className="interactive focus-ring ml-1 h-control-lg rounded-lg px-2 text-base font-medium whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );

  return (
    <>
      <div className="flex h-18 shrink-0 items-center justify-between gap-3 px-5">
        <h1 className="text-title font-strong">Courses</h1>
        {termSelect}
      </div>
      <div className="box-content flex h-14 shrink-0 items-end px-5 pt-px">
        {search}
      </div>
      {list}
      {/* The way to the CRNs, once there's a schedule to register. */}
      {added.length > 0 && (
        <div className="anim-swap flex shrink-0 items-center justify-between gap-3 border-t-(length:--border-width) border-border py-3 pr-3.5 pl-5">
          <span className="truncate text-base text-muted-foreground">
            {added.length} {added.length === 1 ? "course" : "courses"} in{" "}
            {termName(term)}
          </span>
          <Button
            variant="secondary"
            size="lg"
            onClick={register}
            className="rounded-pill font-strong"
          >
            <Icon name="list" />
            CRNs
          </Button>
        </div>
      )}
    </>
  );
}
