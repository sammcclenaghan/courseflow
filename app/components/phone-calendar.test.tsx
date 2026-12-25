// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import {
  axis,
  classes,
  classNamed,
  cls,
  drawn,
  FALL,
  live,
} from "./calendar-harness.ts";
import { PhoneCalendar, type PhoneCalendarProps } from "./phone-calendar.tsx";

// jsdom lays nothing out and can't scroll, so the phone bringing a previewed section into view (a measured
// scrollTo) is for a browser to show; here it only mustn't stop the week being drawn.
Element.prototype.scrollTo = () => {};

/** The phone calendar on Fall 2026's second week (Sep 14 – 18), on a Tuesday. */
function show(over: Partial<PhoneCalendarProps> = {}) {
  const props = {
    term: "202609",
    terms: ["202609", "202701"],
    setTerm: vi.fn(),
    span: FALL,
    week: 1,
    setWeek: vi.fn(),
    hours: [480, 1200] as [number, number],
    events: [],
    edit: vi.fn(),
    adding: false,
    openSearch: vi.fn(),
    searching: false,
    trayOpen: false,
    search: <input aria-label="Search courses" />,
    list: <p>Every course</p>,
    today: "2026-09-15",
    ...over,
  };
  return { ...props, ...render(<PhoneCalendar {...props} />) };
}

const LECTURE = "CSC 110 Lecture A01, Monday 10:00–11:20 AM";

/** Opens the Weeks tray from the header, where the week and the term are. */
async function openWeeks(name: string | RegExp = /^Week 2\s*Fall 2026$/) {
  fireEvent.click(screen.getByRole("button", { name }));
  return within(await screen.findByRole("dialog", { name: "Weeks" }));
}

/** A finger dragged across the week from the middle of the screen. */
function drag(dx: number, dy = 0, from: Element = screen.getByText("Mon")) {
  fireEvent.pointerDown(from, { pointerId: 1, clientX: 200, clientY: 300 });
  // In steps, as a finger moves: the first decides whether this is a swipe or a scroll.
  for (const part of [0.25, 0.5, 1])
    fireEvent.pointerMove(from, {
      pointerId: 1,
      clientX: 200 + dx * part,
      clientY: 300 + dy * part,
    });
  fireEvent.pointerUp(from, {
    pointerId: 1,
    clientX: 200 + dx,
    clientY: 300 + dy,
  });
}

describe("the week", () => {
  it("draws each class on its day, at its time", () => {
    const tutorial = cls({
      day: 4,
      start: 870,
      end: 920,
      course: "MATH100",
      code: "MATH 100",
      type: "Tutorial",
      section: "T03",
    });
    show({ events: [cls(), cls({ day: 2 }), tutorial] });
    expect(classes()).toEqual([
      LECTURE,
      "CSC 110 Lecture A01, Wednesday 10:00–11:20 AM",
      "MATH 100 Tutorial T03, Friday 2:30–3:20 PM",
    ]);
    expect(drawn(classNamed(LECTURE))).toEqual({
      day: "Monday",
      start: 600,
      end: 680,
    });
    expect(
      drawn(classNamed("CSC 110 Lecture A01, Wednesday 10:00–11:20 AM")),
    ).toEqual({ day: "Wednesday", start: 600, end: 680 });
    expect(
      drawn(classNamed("MATH 100 Tutorial T03, Friday 2:30–3:20 PM")),
    ).toEqual({ day: "Friday", start: 870, end: 920 });
  });

  it("names the week and the term, and dates its days", () => {
    show({ week: 3 });
    expect(
      screen.getByRole("button", { name: /^Week 4\s*Fall 2026$/ }),
    ).toBeTruthy();
    for (const day of ["Mon28", "Tue29", "Wed30", "Thu1", "Fri2"])
      expect(screen.getByText(day.slice(0, 3)).parentElement?.textContent).toBe(
        day,
      );
  });

  it("marks today's column, and only in today's week", () => {
    const { container, rerender, ...props } = show();
    const marked = () =>
      [...container.querySelectorAll('[aria-current="date"]')].map(
        (el) => el.textContent,
      );
    expect(marked()).toEqual(["Tue15"]);
    rerender(<PhoneCalendar {...props} week={2} />);
    expect(marked()).toEqual([]);
  });

  it("stands empty in a week without classes", () => {
    show();
    expect(classes()).toEqual([]);
    expect(screen.getByText("Mon").parentElement?.textContent).toBe("Mon14");
  });

  it("stands empty, undated and without a week number while the term's weeks load", async () => {
    const { setWeek } = show({ span: null, week: 0 });
    expect(screen.getByText("Mon").parentElement?.textContent).toBe("Mon");
    expect(classes()).toEqual([]);
    drag(-120);
    expect(setWeek).not.toHaveBeenCalled();
    // The term can still be changed; there are no weeks to pick yet.
    const weeks = await openWeeks("Fall 2026");
    expect(weeks.getAllByRole("radio")).toHaveLength(2);
    expect(weeks.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "", // Close
    ]);
  });
});

describe("the day's hours", () => {
  it("start an hour above the classes and run to 10 PM", () => {
    show({ events: [cls()] });
    expect(axis()).toHaveLength(15);
    expect(axis()[0]).toBe("7 AM");
    expect(axis().at(-1)).toBe("9 PM");
  });

  it("follow a longer day, and the classes stay on their hours", () => {
    const early = cls({ start: 450, end: 500 });
    const late = cls({ day: 3, start: 1320, end: 1400, section: "A02" });
    show({ hours: [420, 1440], events: [early, late] });
    expect(axis()).toHaveLength(18);
    expect(axis()[0]).toBe("6 AM");
    expect(axis().at(-1)).toBe("11 PM");
    expect(
      drawn(classNamed("CSC 110 Lecture A01, Monday 7:30–8:20 AM")),
    ).toEqual({ day: "Monday", start: 450, end: 500 });
    expect(
      drawn(classNamed("CSC 110 Lecture A02, Thursday 10:00–11:20 PM")),
    ).toEqual({ day: "Thursday", start: 1320, end: 1400 });
  });
});

describe("the Weeks tray", () => {
  it("picks any week of the term, and closes", async () => {
    const { setWeek } = show();
    const weeks = await openWeeks();
    const all = weeks
      .getAllByRole("button")
      .filter((b) => b.getAttribute("aria-label") !== "Close");
    expect(all).toHaveLength(14);
    expect(all[0].textContent).toBe("1Sep 7");
    expect(all[13].textContent).toBe("14Dec 7");
    expect(
      weeks.getAllByRole("button", { current: true }).map((b) => b.textContent),
    ).toEqual(["2Sep 14"]);
    fireEvent.click(weeks.getByRole("button", { name: /^6\s*Oct 12$/ }));
    expect(setWeek).toHaveBeenCalledWith(5);
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("switches the term", async () => {
    const { setTerm } = show();
    const weeks = await openWeeks();
    const term = within(weeks.getByRole("radiogroup", { name: "Term" }));
    expect(
      term
        .getAllByRole<HTMLInputElement>("radio")
        .map((r) => [r.textContent, r.getAttribute("aria-checked")]),
    ).toEqual([
      ["Fall 2026", "true"],
      ["Spring 2027", "false"],
    ]);
    fireEvent.click(term.getByRole("radio", { name: "Spring 2027" }));
    expect(setTerm).toHaveBeenCalledWith("202701");
  });

  it("closes without changing anything", async () => {
    const { setWeek, setTerm } = show();
    const weeks = await openWeeks();
    fireEvent.click(weeks.getByRole("button", { name: "Close" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(setWeek).not.toHaveBeenCalled();
    expect(setTerm).not.toHaveBeenCalled();
  });
});

describe("swiping", () => {
  it("left goes to the next week, right to the one before", () => {
    const { setWeek } = show({ week: 5 });
    drag(-120);
    expect(setWeek).toHaveBeenLastCalledWith(6);
    drag(120);
    expect(setWeek).toHaveBeenLastCalledWith(4);
    expect(setWeek).toHaveBeenCalledTimes(2);
  });

  it("stops at the term's first and last weeks", () => {
    const first = show({ week: 0 });
    drag(120);
    expect(first.setWeek).not.toHaveBeenCalled();
    first.unmount();
    const last = show({ week: 13 });
    drag(-120);
    expect(last.setWeek).not.toHaveBeenCalled();
  });

  it("leaves the week alone when the finger is scrolling the day", () => {
    const { setWeek } = show({ week: 5 });
    drag(-60, 200);
    expect(setWeek).not.toHaveBeenCalled();
  });

  it("that starts on a class changes the week without opening the class", () => {
    const { setWeek, edit } = show({ week: 5, events: [cls()] });
    const lecture = classNamed(LECTURE);
    drag(-120, 0, lecture);
    fireEvent.click(lecture); // the click a browser sends when the finger lifts
    expect(setWeek).toHaveBeenCalledWith(6);
    expect(edit).not.toHaveBeenCalled();
    // The next tap is a tap again.
    fireEvent.pointerDown(lecture, { pointerId: 1, clientX: 50, clientY: 50 });
    fireEvent.pointerUp(lecture, { pointerId: 1, clientX: 50, clientY: 50 });
    fireEvent.click(lecture);
    expect(edit).toHaveBeenCalledWith("CSC110", "Lecture");
  });
});

describe("tapping a class", () => {
  it("changes that course's section of that type", () => {
    const lab = cls({
      day: 1,
      course: "ED-D101",
      code: "ED-D 101",
      type: "Lab",
      section: "B02",
    });
    const { edit } = show({ events: [cls(), lab] });
    fireEvent.click(classNamed("ED-D 101 Lab B02, Tuesday 10:00–11:20 AM"));
    expect(edit).toHaveBeenLastCalledWith("ED-D101", "Lab");
    fireEvent.click(classNamed(LECTURE));
    expect(edit).toHaveBeenLastCalledWith("CSC110", "Lecture");
    expect(edit).toHaveBeenCalledTimes(2);
  });

  it("does nothing while a course is being added", () => {
    const { edit } = show({ events: [cls()], adding: true });
    expect(live(classNamed(LECTURE))).toBe(false);
    fireEvent.click(classNamed(LECTURE));
    expect(edit).not.toHaveBeenCalled();
  });

  it("does nothing on a section that's only a preview, beside one that's on the schedule", () => {
    const preview = cls({ day: 1, section: "A02", preview: true });
    const { edit } = show({ events: [cls(), preview] });
    const previewed = classNamed("CSC 110 Lecture A02, Tuesday 10:00–11:20 AM");
    expect(live(classNamed(LECTURE))).toBe(true);
    expect(live(previewed)).toBe(false);
    expect(previewed.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(previewed);
    expect(edit).not.toHaveBeenCalled();
  });

  it("is one button for a class that has just landed, splash and all", () => {
    show({ events: [cls({ pop: 0 })] });
    expect(classes()).toEqual([LECTURE]);
  });
});

describe("classes at the same time", () => {
  const clash = [
    cls(),
    cls({ course: "MATH100", code: "MATH 100", section: "A03" }),
    cls({
      start: 630,
      end: 740,
      course: "PHYS110",
      code: "PHYS 110",
      type: "Lab",
      section: "B01",
    }),
  ];
  const names = [
    LECTURE,
    "MATH 100 Lecture A03, Monday 10:00–11:20 AM",
    "PHYS 110 Lab B01, Monday 10:30 AM–12:20 PM",
  ];

  it("are all there, each at its own time, reachable and side by side", () => {
    const { edit } = show({ events: clash });
    expect(classes()).toEqual(names);
    expect(names.map((name) => drawn(classNamed(name)))).toEqual([
      { day: "Monday", start: 600, end: 680 },
      { day: "Monday", start: 600, end: 680 },
      { day: "Monday", start: 630, end: 740 },
    ]);
    for (const name of names) {
      expect(live(classNamed(name))).toBe(true);
      fireEvent.click(classNamed(name));
    }
    expect(vi.mocked(edit).mock.calls).toEqual([
      ["CSC110", "Lecture"],
      ["MATH100", "Lecture"],
      ["PHYS110", "Lab"],
    ]);
    expect(new Set(names.map((name) => classNamed(name).style.left)).size).toBe(
      3,
    );
  });
});

describe("the header", () => {
  it("opens search", () => {
    const { openSearch } = show();
    fireEvent.click(screen.getByRole("button", { name: "Find a course" }));
    expect(openSearch).toHaveBeenCalledOnce();
  });

  it("has no way to the CRNs while there's nothing to register", () => {
    show();
    expect(
      screen.queryByRole("button", { name: "CRNs to register" }),
    ).toBeNull();
  });

  it("opens the CRNs to register once there is", () => {
    const openRegister = vi.fn();
    show({ openRegister });
    fireEvent.click(screen.getByRole("button", { name: "CRNs to register" }));
    expect(openRegister).toHaveBeenCalledOnce();
  });

  it("marks the way to the CRNs only while the schedule has a conflict, and says so in its name", () => {
    const { rerender, ...props } = show({ openRegister: vi.fn() });
    const fine = screen.getByRole("button", { name: "CRNs to register" });
    expect(fine.querySelector("[aria-hidden]:not(svg)")).toBeNull();

    rerender(<PhoneCalendar {...props} conflict />);
    expect(
      screen.queryByRole("button", { name: "CRNs to register" }),
    ).toBeNull();
    const marked = screen.getByRole("button", {
      name: "CRNs to register: the schedule has a conflict",
    });
    // The mark is for the eye; the name carries it for everyone else.
    expect(marked.querySelector("[aria-hidden]:not(svg)")).toBeTruthy();
    fireEvent.click(marked);
    expect(props.openRegister).toHaveBeenCalledOnce();

    rerender(<PhoneCalendar {...props} conflict={false} />);
    expect(
      screen
        .getByRole("button", { name: "CRNs to register" })
        .querySelector("[aria-hidden]:not(svg)"),
    ).toBeNull();
  });

  it("shows the search field and the course list it's given", () => {
    show({ searching: true });
    expect(
      screen.getByRole("textbox", { name: "Search courses" }),
    ).toBeTruthy();
    expect(screen.getByText("Every course")).toBeTruthy();
  });

  it("keeps the course list from screen readers until search is open", () => {
    show();
    expect(
      screen.getByText("Every course").closest("[aria-hidden]"),
    ).toBeTruthy();
    expect(screen.queryByRole("paragraph")).toBeNull();
  });
});
