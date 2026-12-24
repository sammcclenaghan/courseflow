// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { Calendar, type CalendarProps } from "./calendar.tsx";
import {
  axis,
  classes,
  classNamed,
  cls,
  drawn,
  FALL,
  live,
} from "./calendar-harness.ts";

/** The wide calendar on Fall 2026's second week (Sep 14 – 18), 8 AM – 8 PM, on a Tuesday. */
function show(over: Partial<CalendarProps> = {}) {
  const props = {
    span: FALL,
    week: 1,
    setWeek: vi.fn(),
    hours: [480, 1200] as [number, number],
    events: [],
    edit: vi.fn(),
    adding: false,
    today: "2026-09-15",
    ...over,
  };
  return { ...props, ...render(<Calendar {...props} />) };
}

const button = (name: string | RegExp) =>
  screen.getByRole<HTMLButtonElement>("button", { name });

describe("the week", () => {
  it("draws each class on its day, at its time", () => {
    show({
      events: [
        cls(),
        cls({ day: 2 }),
        cls({
          day: 4,
          start: 870,
          end: 920,
          course: "MATH100",
          code: "MATH 100",
          type: "Tutorial",
          section: "T03",
        }),
      ],
    });
    expect(classes()).toEqual([
      "CSC 110 Lecture A01, Monday 10:00–11:20 AM",
      "CSC 110 Lecture A01, Wednesday 10:00–11:20 AM",
      "MATH 100 Tutorial T03, Friday 2:30–3:20 PM",
    ]);
    expect(
      drawn(classNamed("CSC 110 Lecture A01, Monday 10:00–11:20 AM")),
    ).toEqual({ day: "Monday", start: 600, end: 680 });
    expect(
      drawn(classNamed("CSC 110 Lecture A01, Wednesday 10:00–11:20 AM")),
    ).toEqual({ day: "Wednesday", start: 600, end: 680 });
    expect(
      drawn(classNamed("MATH 100 Tutorial T03, Friday 2:30–3:20 PM")),
    ).toEqual({ day: "Friday", start: 870, end: 920 });
  });

  it("says a class's code, section and time on it", () => {
    show({ events: [cls({ start: 690, end: 770 })] });
    const text = classNamed("CSC 110 Lecture A01, Monday 11:30 AM–12:50 PM");
    expect(text.textContent).toBe("CSC 110A0111:30–12:50");
  });

  it("names the week and dates its days", () => {
    show({ week: 3 });
    expect(screen.getByRole("heading").textContent).toBe("Sep 28 – Oct 2");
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
    rerender(<Calendar {...props} week={2} />);
    expect(marked()).toEqual([]);
  });

  it("stands empty in a week without classes", () => {
    show();
    expect(classes()).toEqual([]);
    expect(screen.getByRole("heading").textContent).toBe("Sep 14 – 18");
    expect(axis()).toHaveLength(12);
  });

  it("stands empty and undated, and goes nowhere, while the term's weeks load", () => {
    const { setWeek } = show({ span: null, week: 0 });
    expect(screen.getByRole("heading").textContent).toBe("");
    expect(screen.getByText("Mon").parentElement?.textContent).toBe("Mon");
    expect(classes()).toEqual([]);
    for (const name of ["Today", "Previous week", "Next week", "Weeks"]) {
      expect(button(name).disabled).toBe(true);
      fireEvent.click(button(name));
    }
    expect(setWeek).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("the day's hours", () => {
  it("run 8 AM to 8 PM for the usual day", () => {
    show();
    expect(axis()).toEqual([
      "8 AM",
      "9 AM",
      "10 AM",
      "11 AM",
      "12 PM",
      "1 PM",
      "2 PM",
      "3 PM",
      "4 PM",
      "5 PM",
      "6 PM",
      "7 PM",
    ]);
  });

  it("follow a longer day, and the classes stay on their hours", () => {
    const early = cls({ start: 450, end: 500 });
    const late = cls({ day: 3, start: 1260, end: 1310, section: "A02" });
    show({ hours: [420, 1320], events: [early, late] });
    expect(axis()).toHaveLength(15);
    expect(axis()[0]).toBe("7 AM");
    expect(axis().at(-1)).toBe("9 PM");
    expect(
      drawn(classNamed("CSC 110 Lecture A01, Monday 7:30–8:20 AM")),
    ).toEqual({ day: "Monday", start: 450, end: 500 });
    expect(
      drawn(classNamed("CSC 110 Lecture A02, Thursday 9:00–9:50 PM")),
    ).toEqual({ day: "Thursday", start: 1260, end: 1310 });
  });
});

describe("going to another week", () => {
  it("steps back and forward a week", () => {
    const { setWeek } = show({ week: 5 });
    fireEvent.click(button("Previous week"));
    expect(setWeek).toHaveBeenLastCalledWith(4);
    fireEvent.click(button("Next week"));
    expect(setWeek).toHaveBeenLastCalledWith(6);
  });

  it("can't step before the term's first week", () => {
    const { setWeek } = show({ week: 0 });
    expect(button("Previous week").disabled).toBe(true);
    expect(button("Next week").disabled).toBe(false);
    fireEvent.click(button("Previous week"));
    expect(setWeek).not.toHaveBeenCalled();
  });

  it("can't step past the term's last week", () => {
    const { setWeek } = show({ week: 13 });
    expect(button("Next week").disabled).toBe(true);
    expect(button("Previous week").disabled).toBe(false);
    fireEvent.click(button("Next week"));
    expect(setWeek).not.toHaveBeenCalled();
  });

  it("goes to today's week during the term", () => {
    const { setWeek } = show({ week: 9, today: "2026-10-01" });
    fireEvent.click(button("Today"));
    expect(setWeek).toHaveBeenCalledWith(3);
  });

  it("goes to the first whole week when today is outside the term", () => {
    const { setWeek } = show({ week: 9, today: "2026-07-01" });
    fireEvent.click(button("Today"));
    expect(setWeek).toHaveBeenCalledWith(1);
  });

  it("picks any week of the term from Weeks, which then closes", async () => {
    const { setWeek } = show();
    fireEvent.click(button("Weeks"));
    const weeks = within(await screen.findByRole("dialog", { name: "Weeks" }));
    expect(weeks.getAllByRole("button")).toHaveLength(14);
    expect(weeks.getAllByRole("button")[0].textContent).toBe("Week 1Sep 7");
    expect(weeks.getAllByRole("button")[13].textContent).toBe("Week 14Dec 7");
    // The week on show is the current one.
    expect(
      weeks.getAllByRole("button", { current: true }).map((b) => b.textContent),
    ).toEqual(["Week 2Sep 14"]);
    fireEvent.click(weeks.getByRole("button", { name: /^Week 6/ }));
    expect(setWeek).toHaveBeenCalledWith(5);
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("pressing a class", () => {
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
    fireEvent.click(classNamed("CSC 110 Lecture A01, Monday 10:00–11:20 AM"));
    expect(edit).toHaveBeenLastCalledWith("CSC110", "Lecture");
    expect(edit).toHaveBeenCalledTimes(2);
  });

  it("does nothing while a course is being added", () => {
    const { edit } = show({ events: [cls()], adding: true });
    const lecture = classNamed("CSC 110 Lecture A01, Monday 10:00–11:20 AM");
    expect(live(lecture)).toBe(false);
    fireEvent.click(lecture);
    expect(edit).not.toHaveBeenCalled();
  });

  it("does nothing on a section that's only a preview, beside one that's on the schedule", () => {
    const preview = cls({ day: 1, section: "A02", preview: true });
    const { edit } = show({ events: [cls(), preview] });
    const placed = classNamed("CSC 110 Lecture A01, Monday 10:00–11:20 AM");
    const previewed = classNamed("CSC 110 Lecture A02, Tuesday 10:00–11:20 AM");
    expect(live(placed)).toBe(true);
    expect(live(previewed)).toBe(false);
    expect(previewed.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(previewed);
    expect(edit).not.toHaveBeenCalled();
  });

  it("is one button for a class that has just landed, splash and all", () => {
    const { edit } = show({ events: [cls({ pop: 0 })] });
    expect(classes()).toEqual(["CSC 110 Lecture A01, Monday 10:00–11:20 AM"]);
    fireEvent.click(classNamed(classes()[0]));
    expect(edit).toHaveBeenCalledWith("CSC110", "Lecture");
  });
});

describe("classes at the same time", () => {
  // Three on Monday morning: two at the very same time, a third starting inside them.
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
    "CSC 110 Lecture A01, Monday 10:00–11:20 AM",
    "MATH 100 Lecture A03, Monday 10:00–11:20 AM",
    "PHYS 110 Lab B01, Monday 10:30 AM–12:20 PM",
  ];

  it("are all there, each at its own time and none flagged or dropped", () => {
    show({ events: clash });
    expect(classes()).toEqual(names);
    expect(names.map((name) => drawn(classNamed(name)))).toEqual([
      { day: "Monday", start: 600, end: 680 },
      { day: "Monday", start: 600, end: 680 },
      { day: "Monday", start: 630, end: 740 },
    ]);
  });

  it("can each be reached and pressed", () => {
    const { edit } = show({ events: clash });
    for (const name of names) {
      expect(live(classNamed(name))).toBe(true);
      fireEvent.click(classNamed(name));
    }
    expect(vi.mocked(edit).mock.calls).toEqual([
      ["CSC110", "Lecture"],
      ["MATH100", "Lecture"],
      ["PHYS110", "Lab"],
    ]);
  });

  it("lie side by side, not one exactly over another", () => {
    show({ events: clash });
    const lefts = names.map((name) => classNamed(name).style.left);
    expect(new Set(lefts).size).toBe(3);
  });
});
