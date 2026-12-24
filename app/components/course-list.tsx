// The sidebar's first page: the term, the search field and the courses it finds.
import type { RefObject } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import { cn } from "../cn.ts";
import { offered } from "../courses.ts";
import type { Added } from "../plan.ts";
import { TERMS } from "../terms.ts";
import { Badge } from "./ui/badge.tsx";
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

/** The empty search box cycles through real courses as hints, like A12. One clock, so the phone's bar and field agree. */
export function useHint(term: string) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 3000);
    return () => clearInterval(t);
  }, []);
  const courses = offered(term)
    .map(([, c]) => c)
    .sort((a, b) => a.code.localeCompare(b.code));
  if (!courses.length) return "No courses";
  if (tick === 0) return "Find a course";
  return [
    courses[(tick * 7) % courses.length].code,
    courses[(tick * 11) % courses.length].title,
  ][tick % 2];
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

export function CourseList({
  term,
  setTerm,
  schedules,
  query,
  setQuery,
  phone,
  input,
  hint,
  searching,
  part,
  onSearch,
  onClose,
  open,
}: {
  term: string;
  setTerm: (t: string) => void;
  schedules: Record<string, Added[]>;
  hint: string;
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
  const added = schedules[term] ?? [];
  const courses = useMemo(() => offered(term), [term]);
  const q = query.trim().toLowerCase();
  const shown = q
    ? courses.filter(([k, c]) =>
        `${k} ${c.code} ${c.title}`.toLowerCase().includes(q),
      )
    : courses;

  // ⌘K (or /) jumps to the search from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        (e.key === "k" && (e.metaKey || e.ctrlKey)) ||
        (e.key === "/" && document.activeElement === document.body)
      ) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [input]);

  const terms = (
    <Select value={term} onValueChange={(v) => v && setTerm(v)}>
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
        {Object.keys(TERMS).map((t) => (
          <SelectItem
            key={t}
            value={t}
            className="h-11 rounded-lg pr-10 pl-3 text-base font-medium data-highlighted:bg-muted [&_[data-slot=select-item-indicator]]:right-3.5"
          >
            {t}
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
        onFocus={onSearch}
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
      {!query && (
        <span
          key={hint}
          className="anim-swap pointer-events-none absolute inset-y-0 right-10 left-10 flex items-center text-base text-muted-foreground"
        >
          <span className="truncate">{hint}</span>
        </span>
      )}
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
        {shown.map(([k, c]) => (
          <button
            type="button"
            key={k}
            onClick={() => open(k)}
            className="interactive focus-ring flex flex-col rounded-lg px-3 py-3.5 text-left hover:bg-accent"
          >
            <span className="flex h-6 items-center justify-between gap-2">
              <span className="text-base leading-6 font-strong">{c.code}</span>
              {added.some((a) => a.code === k) && <OnSchedule />}
            </span>
            <span className="text-base leading-6">{c.title}</span>
          </button>
        ))}
        {!shown.length && (
          <p className="px-3 py-6 text-base text-muted-foreground">
            {courses.length
              ? `No courses match “${query.trim()}”.`
              : `No courses are offered in ${term}.`}
          </p>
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
        {terms}
      </div>
      <div className="box-content flex h-14 shrink-0 items-end px-5 pt-px">
        {search}
      </div>
      {list}
    </>
  );
}
