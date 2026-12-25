// @vitest-environment jsdom
// Register: the CRNs, and the gate before them. Nothing is copied while the schedule can't be registered, and the
// count, the marks and the refusal always agree. A wrong schedule is worse than no schedule.
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Entry } from "../schedule.ts";
import { span as spanOf } from "../weeks.ts";
import {
  CSC,
  CSC_OWN,
  conflictsOf,
  MATH,
  PHYS,
  PHYS_CROSS,
  PHYS_LAB,
  SECTIONS,
} from "./conflict-harness.ts";
import { Register } from "./register.tsx";

const writeText = vi.fn(async (_text: string) => {});
beforeEach(() => {
  writeText.mockClear();
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
  // jsdom lays nothing out, so it has no scrolling into view.
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

function show(entries: Entry[]) {
  const props = {
    term: "202609",
    entries,
    sections: SECTIONS,
    span: spanOf(SECTIONS),
    phone: false,
    open: vi.fn(),
    choose: vi.fn(),
    edit: vi.fn(),
    conflicts: conflictsOf(entries),
  };
  return { ...props, ...render(<Register {...props} />) };
}

const copyAll = () => screen.getByRole("button", { name: /^Copy \d+ CRNs?$/ });
/** Presses a button and lets what it started (a clipboard write) finish. */
const press = (button: HTMLElement) =>
  act(async () => {
    fireEvent.click(button);
  });
/** The sections wearing the Conflict mark, as "CSC 110 Lab B01". */
const marked = () =>
  screen.getAllByText("Conflict").map((mark) => {
    const course = mark.closest("section");
    const name =
      mark.parentElement?.previousElementSibling?.querySelector(
        "span > span",
      )?.textContent;
    return `${course?.getAttribute("aria-label")} ${name}`;
  });

describe("a schedule that fits", () => {
  it("says it's ready, and Copy writes exactly the CRNs, in order, one a line", async () => {
    show([MATH, PHYS, CSC]);
    expect(screen.getByText("Ready to register")).toBeTruthy();
    expect(screen.queryByText("Conflict")).toBeNull();
    expect(copyAll().getAttribute("aria-disabled")).toBeNull();
    await press(copyAll());
    expect(writeText).toHaveBeenCalledOnce();
    expect(writeText).toHaveBeenCalledWith(
      "12030\n12036\n12807\n12814\n10712\n10742",
    );
    expect(screen.getByRole("status").textContent).toBe("Copied");
  });

  it("copies one section's CRN from its own button", async () => {
    show([MATH]);
    await press(
      screen.getByRole("button", {
        name: "Copy CRN 12036, MATH 100 Tutorial T02",
      }),
    );
    expect(writeText).toHaveBeenCalledWith("12036");
  });
});

describe("a lab during its own lecture", () => {
  it("counts one conflict, marks both sections, and Copy refuses without writing", async () => {
    show([MATH, PHYS, CSC_OWN]);
    expect(screen.getByRole("button", { name: "1 conflict" })).toBeTruthy();
    expect(screen.queryByText("Ready to register")).toBeNull();
    expect(marked()).toEqual(["CSC 110 Lecture A01", "CSC 110 Lab B01"]);

    expect(copyAll().getAttribute("aria-disabled")).toBe("true");
    await press(copyAll());
    expect(writeText).not.toHaveBeenCalled();
    // Said once, from the first of the two sections.
    expect(screen.getByRole("status").textContent).toBe(
      "Not copied. CSC 110 Lecture A01 overlaps CSC 110 Lab B01, Tuesday 9:30–10:20 AM.",
    );
  });

  it("says why to whoever reaches Copy, before they press it", () => {
    show([CSC_OWN]);
    const why = document.getElementById(
      copyAll().getAttribute("aria-describedby") ?? "",
    );
    expect(why?.textContent).toBe(
      "CSC 110 Lecture A01 overlaps CSC 110 Lab B01, Tuesday 9:30–10:20 AM.",
    );
  });

  it("offers Choose on the section in the way, which opens that section's picker", () => {
    const { edit } = show([MATH, CSC_OWN]);
    const course = within(screen.getByRole("region", { name: "CSC 110" }));
    const [lecture, lab] = course.getAllByRole("button", { name: "Choose" });
    expect(lab.getAttribute("aria-description")).toBe(
      "Overlaps CSC 110 Lecture A01, Tuesday 9:30–10:20 AM",
    );
    fireEvent.click(lab);
    expect(edit).toHaveBeenLastCalledWith("CSC110", "Lab");
    fireEvent.click(lecture);
    expect(edit).toHaveBeenLastCalledWith("CSC110", "Lecture");
    // A course that fits has nothing to choose.
    expect(
      within(screen.getByRole("region", { name: "MATH 100" })).queryByRole(
        "button",
        { name: "Choose" },
      ),
    ).toBeNull();
  });

  it("shakes the pill again at each refused press", async () => {
    show([CSC_OWN]);
    const shaken = () =>
      screen.getByRole("button", { name: "1 conflict" }).parentElement;
    expect(shaken()?.className).not.toContain("anim-refuse");
    await press(copyAll());
    const first = shaken();
    expect(first?.className).toContain("anim-refuse");
    await press(copyAll());
    // A new element each time, so the shake plays from its start.
    expect(shaken()).not.toBe(first);
    expect(shaken()?.className).toContain("anim-refuse");
  });

  it("takes the pill's press to the first course in the way", () => {
    show([MATH, CSC_OWN]);
    fireEvent.click(screen.getByRole("button", { name: "1 conflict" }));
    const scrolled = vi.mocked(Element.prototype.scrollIntoView).mock
      .contexts[0] as Element;
    expect(scrolled.getAttribute("aria-label")).toBe("CSC 110");
  });
});

describe("classes of two courses at once", () => {
  it("counts one conflict for two lectures that share three days, and marks both courses' sections", async () => {
    show([MATH, PHYS_CROSS, CSC]);
    expect(screen.getByRole("button", { name: "1 conflict" })).toBeTruthy();
    expect(marked()).toEqual(["PHYS 110 Lecture A02", "CSC 110 Lecture A01"]);
    await press(copyAll());
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toBe(
      "Not copied. PHYS 110 Lecture A02 overlaps CSC 110 Lecture A01, Tuesday 9:30–10:20 AM.",
    );
  });
});

describe("two conflicts at once", () => {
  it("counts both, marks all four sections, and names each conflict once", async () => {
    show([MATH, PHYS_LAB, CSC_OWN]);
    expect(screen.getByRole("button", { name: "2 conflicts" })).toBeTruthy();
    expect(marked()).toEqual([
      "MATH 100 Tutorial T02",
      "PHYS 110 Lab B06",
      "CSC 110 Lecture A01",
      "CSC 110 Lab B01",
    ]);
    expect(copyAll().getAttribute("aria-disabled")).toBe("true");
    await press(copyAll());
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toBe(
      "Not copied. MATH 100 Tutorial T02 overlaps PHYS 110 Lab B06, Monday 8:30–9:20 AM. CSC 110 Lecture A01 overlaps CSC 110 Lab B01, Tuesday 9:30–10:20 AM.",
    );
  });

  it("still refuses with one of them fixed, and copies with both", async () => {
    const { rerender, ...props } = show([MATH, PHYS_LAB, CSC_OWN]);
    const next = (entries: Entry[]) =>
      rerender(
        <Register
          {...props}
          entries={entries}
          conflicts={conflictsOf(entries)}
        />,
      );
    next([MATH, PHYS, CSC_OWN]);
    expect(screen.getByRole("button", { name: "1 conflict" })).toBeTruthy();
    await press(copyAll());
    expect(writeText).not.toHaveBeenCalled();
    next([MATH, PHYS, CSC]);
    expect(screen.getByText("Ready to register")).toBeTruthy();
    await press(copyAll());
    expect(writeText).toHaveBeenCalledWith(
      "12030\n12036\n12807\n12814\n10712\n10742",
    );
  });
});

describe("a course without its lab", () => {
  it("refuses too, says what's needed, and Choose opens the choice", async () => {
    const { choose } = show([MATH, { ...CSC, crns: ["10712"] }]);
    expect(screen.getByRole("button", { name: "Needs a lab" })).toBeTruthy();
    expect(copyAll().getAttribute("aria-disabled")).toBe("true");
    await press(copyAll());
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toBe(
      "Not copied. CSC 110 needs a lab.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Choose" }));
    expect(choose).toHaveBeenCalledWith("CSC110", "Lab");
  });
});
