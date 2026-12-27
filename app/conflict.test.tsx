// @vitest-environment jsdom
// The whole app on a seeded store, with classes that meet at once: where a conflict is marked and how the picker
// says what a section would meet. A wrong schedule is worse than no schedule.
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./app.tsx";
import {
  CSC,
  CSC_OWN,
  INDEX,
  MATH,
  PHYS,
  PHYS_CROSS,
  SECTIONS,
} from "./components/conflict-harness.ts";
import type { Entry } from "./schedule.ts";
import { index, picks, sections, term, terms } from "./store.ts";

/** The app on Fall 2026 with these courses on the schedule. */
function show(entries: Entry[], phone = false) {
  vi.stubGlobal("matchMedia", () => ({
    matches: phone,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal("fetch", async () => new Response(null, { status: 404 })); // no description, no seats: neither is needed
  terms.value = ["202609"];
  term.value = "202609";
  index.value = INDEX;
  sections.value = { "202609": SECTIONS };
  picks.value = { "202609": entries };
  return render(<App />);
}

beforeEach(() => {
  // jsdom lays nothing out: it can't scroll, and nothing animates.
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.scrollTo = () => {};
  Element.prototype.animate = () =>
    ({ finished: Promise.resolve(), cancel() {} }) as unknown as Animation;
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const press = (el: Element) =>
  act(async () => {
    fireEvent.click(el);
  });
const sidebar = () =>
  within(screen.getByRole("complementary", { name: "Courses" }));
/** A course's row in the list, by its code as shown. */
const row = (code: string) => {
  const found = sidebar()
    .getAllByRole("button")
    .find((b) => b.textContent?.startsWith(code));
  if (!found) throw new Error(`no ${code} in the list`);
  return found;
};
/** A section's row in the picker, by its number. */
const option = (number: string) => {
  const found = sidebar()
    .getAllByRole("button")
    .find((b) => b.textContent?.startsWith(number));
  if (!found) throw new Error(`no ${number} to choose`);
  return found;
};
describe("the course list", () => {
  it("says Conflict in place of On schedule for each course in one, and On schedule for the rest", () => {
    show([MATH, PHYS, CSC_OWN]);
    expect(row("CSC 110").textContent).toContain("Conflict");
    expect(row("CSC 110").textContent).not.toContain("On schedule");
    for (const code of ["MATH 100", "PHYS 110"]) {
      expect(row(code).textContent).toContain("On schedule");
      expect(row(code).textContent).not.toContain("Conflict");
    }
  });

  it("marks both courses when their classes meet", () => {
    show([MATH, PHYS_CROSS, CSC]);
    expect(row("CSC 110").textContent).toContain("Conflict");
    expect(row("PHYS 110").textContent).toContain("Conflict");
    expect(row("MATH 100").textContent).toContain("On schedule");
  });
});

describe("the picker", () => {
  it("marks the section that would meet another, says what it meets, and leaves one that fits alone", async () => {
    show([MATH, PHYS, CSC_OWN]);
    // The lab on the week: pressing it opens its picker.
    await press(
      screen.getByRole("button", {
        name: "CSC 110 Lab B01, Tuesday 8:30–10:20 AM",
      }),
    );
    await press(sidebar().getByRole("button", { name: "Change lab" }));
    expect(option("B01").textContent).toContain("Conflict");
    expect(option("B01").getAttribute("aria-description")).toBe(
      "Overlaps CSC 110 Lecture A01, Tuesday 9:30–10:20 AM",
    );
    expect(option("B13").textContent).not.toContain("Conflict");
    expect(option("B13").getAttribute("aria-description")).toBeNull();
  });

  it("puts On schedule back in the list once the section that fits is chosen", async () => {
    show([MATH, PHYS, CSC_OWN]);
    await press(
      screen.getByRole("button", {
        name: "CSC 110 Lab B01, Tuesday 8:30–10:20 AM",
      }),
    );
    await press(sidebar().getByRole("button", { name: "Change lab" }));
    await press(option("B13"));
    expect(
      picks.value["202609"].find((e) => e.code === "CSC110")?.crns,
    ).toEqual(["10712", "10742"]);
    // Back from the course's page to the list.
    await press(sidebar().getByRole("button", { name: "All courses" }));
    await waitFor(() =>
      expect(row("CSC 110").textContent).toContain("On schedule"),
    );
    expect(row("CSC 110").textContent).not.toContain("Conflict");
  });

  it("marks a lecture of another course at the same time", async () => {
    show([MATH, PHYS, CSC]);
    await press(
      screen.getByRole("button", {
        name: "PHYS 110 Lecture A01, Tuesday 10:30–11:20 AM",
      }),
    );
    await press(sidebar().getByRole("button", { name: "Change lecture" }));
    expect(option("A01").textContent).not.toContain("Conflict");
    expect(option("A02").textContent).toContain("Conflict");
    expect(option("A02").getAttribute("aria-description")).toBe(
      "Overlaps CSC 110 Lecture A01, Tuesday 9:30–10:20 AM",
    );
  });
});
