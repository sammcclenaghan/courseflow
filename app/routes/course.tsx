import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { displayCode } from "../../catalog/codes.ts";
import type { Course } from "../../catalog/courses.ts";
import type { Requisite } from "../../catalog/requisites.ts";
import type { Section } from "../../catalog/terms.ts";
import { DELIGHT, MOVE } from "../components/motion.ts";
import { classLabel, when } from "../components/tray-views.tsx";
import { land } from "../components/week.tsx";
import { loadCourse, loadIndex } from "../data.ts";
import { termName } from "../format.ts";
import {
  addCourse,
  canChoose,
  type Entry,
  lead,
  missingTypes,
  picked,
  putBack,
  remove,
  withChoice,
  wouldClash,
} from "../schedule.ts";
import {
  entries,
  loadTerm,
  opened,
  query,
  setEntries,
  term,
  termSections,
  terms,
  sections as termsSections,
  weekClashes,
} from "../store.ts";
import { titles } from "./search.tsx";
import "./course.css";

/** What the back link returns to, in the words the panel itself uses. */
const backLabel = (from: string) =>
  from.startsWith("/list/")
    ? "List"
    : from === "/search" && query.value.trim()
      ? "Results"
      : "Explore";

// Courses taken off the week from here, by term and code, so "Add back" brings back the sections they had.
const removed = new Map<string, Entry>();

/** Words in a list: "Fall 2026", "Fall 2026 and Spring 2027", "A, B or C". */
const join = (list: string[], word = "and") =>
  list.length < 2
    ? (list[0] ?? "")
    : `${list.slice(0, -1).join(", ")} ${word} ${list.at(-1)}`;

const CODE = /^[A-Z]{2,4}(-[A-Z])?\d{3}[A-Z]?$/;

/** What a section's row says under its times, only when it's out of the ordinary. */
function extras(section: Section) {
  const notes: string[] = [];
  if (section.delivery && section.delivery !== "Face-to-face")
    notes.push(section.delivery);
  if (section.campus && section.campus !== "Online") notes.push(section.campus);
  if (
    section.meetings.some(
      (m) => m.time && m.days.some((d) => d === 0 || d === 6),
    )
  )
    notes.push("Weekend classes aren't shown on the week");
  return notes.join(" · ");
}

function Requisites({ items }: { items: Requisite[] }) {
  const names = titles();
  return (
    <ul class="req">
      {items.map((r, i) => (
        <li key={i}>
          {"items" in r ? (
            <>
              {r.label && <p class="req-label">{r.label}</p>}
              <Requisites items={r.items} />
            </>
          ) : "course" in r ? (
            <a class="req-course" href={`/course/${r.course}`}>
              <b>{displayCode(r.course)}</b>
              <span>{names?.get(r.course)}</span>
            </a>
          ) : (
            <p class="req-text">
              {CODE.test(r.text) ? displayCode(r.text) : r.text}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

const REQUISITES = [
  ["prerequisites", "Prerequisites"],
  ["preOrCorequisites", "Prerequisites or corequisites"],
  ["corequisites", "Corequisites"],
] as const;

// "/course/:code": a course, by its stored code ("CSC225"): what it is, what it needs, when it's offered, its
// sections this term, and adding it to the week, which lands it there with the delight spring. A wide screen shows
// it in the sidebar, beside the week it changes; a phone in the tray, forward from the results.
export function CoursePage({ code }: { code: string }) {
  const [course, setCourse] = useState<Course | null | "failed" | undefined>();
  const [attempt, setAttempt] = useState(0);
  const [type, setType] = useState<string | null>(null);
  const [said, say] = useState("");
  const top = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setCourse(undefined);
    loadCourse(code)
      .then((c) => setCourse(c ?? null))
      // A code with no subject file is a code that doesn't exist, unless the index can't load either.
      .catch(() =>
        loadIndex()
          .then((all) =>
            setCourse(all.some(([c]) => c === code) ? "failed" : null),
          )
          .catch(() => setCourse("failed")),
      );
  }, [code, attempt]);

  // A new course starts at the top, with focus on its name.
  useLayoutEffect(() => {
    setType(null);
    say("");
    const box = top.current?.closest(".sidebar, .tray-scroll");
    if (box) box.scrollTop = 0;
    top.current?.focus({ preventScroll: true });
  }, [code]);

  useEffect(() => {
    for (const t of terms.value) loadTerm(t);
  }, [terms.value]);

  const now = term.value;
  const all = termSections.value;
  const list = all?.[code] ?? [];
  const week = entries.value;
  const entry = week.find((e) => e.code === code);
  const mine = entry && all ? picked(entry, all) : [];
  const stashed = removed.get(`${now} ${code}`);
  // Which terms offer it, once every term has loaded, so it never says "not offered" too soon.
  const known = terms.value.every((t) => termsSections.value[t]);
  const offered = known
    ? terms.value.filter((t) => termsSections.value[t]?.[code])
    : [];
  const elsewhere = offered.filter((t) => t !== now);
  const missing = entry && list.length ? missingTypes(mine, list) : [];
  const types = [...new Set(list.map((s) => s.type))];
  const shown = type && types.includes(type) ? type : types[0];
  const clashing = [
    ...new Set(
      weekClashes.value.flatMap(({ a, b }) =>
        a.code === code ? [b.code] : b.code === code ? [a.code] : [],
      ),
    ),
  ].filter((c) => c !== code);

  const landed = () =>
    requestAnimationFrame(() => {
      const el = document.querySelector(".week, .pw");
      if (el) land(el, code, DELIGHT);
    });

  const add = (choice?: Section) => {
    if (!all) return;
    setEntries(
      stashed && !choice
        ? putBack(week, stashed)
        : addCourse(week, code, all, choice),
    );
    removed.delete(`${now} ${code}`);
    say(`Added ${displayCode(code)} to your week`);
    landed();
  };
  const drop = () => {
    if (!entry) return;
    removed.set(`${now} ${code}`, entry);
    setEntries(remove(week, code));
    say(`Removed ${displayCode(code)} from your week`);
  };
  const pick = (section: Section) => {
    if (!all) return;
    if (!entry) return add(section);
    const next = withChoice(week, code, section, all);
    setEntries(next);
    say(`${classLabel(code, section.type)} ${section.number} picked`);
    // A new lecture can leave its lab to pick again: show the labs.
    const left = next.find((e) => e.code === code);
    const gap = left && missingTypes(picked(left, all), list)[0];
    if (gap) setType(gap);
  };

  const name = displayCode(code);
  const title =
    course && course !== "failed" ? course.title : titles()?.get(code);

  return (
    <article class="course">
      <a class="course-back" href={opened.from}>
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          stroke-width="1.75"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M10.5 6h-9m4-4.25L1.5 6l4 4.25" />
        </svg>
        {backLabel(opened.from)}
      </a>
      <header class="tray-head course-head">
        <h1 ref={top} tabIndex={-1}>
          <b>{name}</b>
          <span>{title}</span>
        </h1>
      </header>
      <p class="sr-only" aria-live="polite">
        {said}
      </p>

      {course === null && (
        <p class="course-note">{name} isn't in the course calendar.</p>
      )}
      {course === "failed" && (
        <div class="course-note">
          <p>This course didn't load.</p>
          <button
            type="button"
            class="search-more"
            onClick={() => setAttempt(attempt + 1)}
          >
            Try again
          </button>
        </div>
      )}

      {course && course !== "failed" && (
        <>
          <p class="course-meta">
            {[
              course.units &&
                `${course.units} ${course.units === "1" ? "unit" : "units"}`,
              offered.length ? `Offered ${join(offered.map(termName))}` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>

          {all &&
            (list.length ? (
              <div class="course-action">
                <button
                  type="button"
                  class="course-add"
                  data-on={!!entry}
                  onClick={() => (entry ? drop() : add())}
                >
                  <span key={entry ? "remove" : stashed ? "back" : "add"}>
                    {entry
                      ? "Remove from week"
                      : stashed
                        ? "Add back"
                        : "Add to week"}
                  </span>
                </button>
                {entry && clashing.length > 0 && (
                  <p class="course-clash">
                    Clashes with {join(clashing.map(displayCode))}
                  </p>
                )}
                {missing.length > 0 && (
                  <p class="course-clash">
                    Pick a {join(missing.map((t) => t.toLowerCase()))} too
                  </p>
                )}
              </div>
            ) : (
              <div class="course-action">
                <p class="course-away">
                  Not offered in{" "}
                  {known && !elsewhere.length
                    ? join(terms.value.map(termName), "or")
                    : termName(now)}
                </p>
                {elsewhere.map((t) => (
                  <button
                    key={t}
                    type="button"
                    class="search-more"
                    onClick={() => {
                      term.value = t;
                    }}
                  >
                    Switch to {termName(t)}
                  </button>
                ))}
              </div>
            ))}

          {course.description.map((p) => (
            <p key={p} class="course-text">
              {p}
            </p>
          ))}

          {REQUISITES.map(
            ([key, label]) =>
              course[key].length > 0 && (
                <section key={key}>
                  <h2 class="tray-label">{label}</h2>
                  <Requisites items={course[key]} />
                </section>
              ),
          )}

          {list.length > 0 && all && (
            <section>
              <h2 class="tray-label">Sections in {termName(now)}</h2>
              {types.length > 1 && (
                <fieldset
                  class="tray-toggle"
                  aria-label="Show"
                  style={{
                    "--i": types.indexOf(shown),
                    "--n": types.length,
                    "--move": MOVE,
                  }}
                >
                  {types.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={t === shown}
                      onClick={() => setType(t)}
                    >
                      {t}s
                    </button>
                  ))}
                </fieldset>
              )}
              {list
                .filter((s) => s.type === shown)
                .map((s) => {
                  const chosen = mine.some((m) => m.crn === s.crn);
                  const blocked =
                    !!entry && !chosen && !canChoose(s, mine, list);
                  const clashes =
                    !blocked && !chosen && wouldClash(week, all, code, s);
                  const partner =
                    blocked &&
                    list.find(
                      (l) => l.type === lead(list) && l.group === s.group,
                    );
                  const more = extras(s);
                  return (
                    <button
                      key={s.crn}
                      type="button"
                      class={`tray-row course-section${blocked || clashes ? " muted" : ""}`}
                      aria-pressed={chosen}
                      aria-disabled={blocked || undefined}
                      onClick={() => !blocked && !chosen && pick(s)}
                    >
                      <span class="tray-row-text">
                        <b>
                          {s.number}
                          {clashes && <span class="tray-now"> · clashes</span>}
                          {blocked && (
                            <span class="tray-now">
                              {partner
                                ? ` · goes with ${partner.number}`
                                : ` · pick a ${lead(list).toLowerCase()} first`}
                            </span>
                          )}
                        </b>
                        <span>{when(s)}</span>
                        {more && <span class="course-extra">{more}</span>}
                      </span>
                      <svg
                        class="tray-check"
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 8.5l3.25 3.25L13 4.5" />
                      </svg>
                    </button>
                  );
                })}
            </section>
          )}

          {course.notes.length > 0 && (
            <section>
              <h2 class="tray-label">Notes</h2>
              {course.notes.map((n) => (
                <p key={n} class="course-text course-small">
                  {n}
                </p>
              ))}
            </section>
          )}
        </>
      )}
    </article>
  );
}
