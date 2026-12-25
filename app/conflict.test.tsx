// @vitest-environment jsdom
// The whole app on a seeded store, with classes that meet at once: where a conflict is marked, how Register opens
// and closes, and that its gate lets nothing through. A wrong schedule is worse than no schedule.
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

const writeText = vi.fn(async (_text: string) => {});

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
  writeText.mockClear();
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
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
const registerButton = () => screen.getByRole("button", { name: "Register" });
const sheet = () => screen.queryByRole("dialog", { name: "Register" });
const gone = () => waitFor(() => expect(sheet()).toBeNull());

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
    expect(option("A01").textContent).not.toContain("Conflict");
    expect(option("A02").textContent).toContain("Conflict");
    expect(option("A02").getAttribute("aria-description")).toBe(
      "Overlaps CSC 110 Lecture A01, Tuesday 9:30–10:20 AM",
    );
  });
});

describe("the Register sheet", () => {
  it("has no way in while the schedule is empty", () => {
    show([]);
    expect(screen.queryByRole("button", { name: "Register" })).toBeNull();
    expect(sheet()).toBeNull();
  });

  it("opens from the Register button, closes on Escape, and gives the focus back", async () => {
    show([MATH, PHYS, CSC]);
    expect(sheet()).toBeNull();
    registerButton().focus();
    await press(registerButton());
    const open = await screen.findByRole("dialog", { name: "Register" });
    expect(within(open).getByText("Ready to register")).toBeTruthy();
    // The focus goes into the sheet, and Tab can't take it out.
    await waitFor(() =>
      expect(open.contains(document.activeElement)).toBe(true),
    );
    const stops = within(open).getAllByRole("button");
    stops.at(-1)?.focus();
    fireEvent.keyDown(open, { key: "Tab" });
    expect(document.activeElement).toBe(stops[0]);
    fireEvent.keyDown(open, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(stops.at(-1));

    await act(async () => {
      fireEvent.keyDown(document.activeElement ?? open, { key: "Escape" });
    });
    await gone();
    await waitFor(() => expect(document.activeElement).toBe(registerButton()));
  });

  it("closes on its close button, and gives the focus back", async () => {
    show([MATH, PHYS, CSC]);
    registerButton().focus();
    await press(registerButton());
    const open = await screen.findByRole("dialog", { name: "Register" });
    await press(within(open).getByRole("button", { name: "Close" }));
    await gone();
    await waitFor(() => expect(document.activeElement).toBe(registerButton()));
  });

  it("closes on a press outside it", async () => {
    show([MATH, PHYS, CSC]);
    await press(registerButton());
    await screen.findByRole("dialog", { name: "Register" });
    const dim = document.querySelector(".anim-sheet-dim");
    if (!dim) throw new Error("no backdrop");
    await act(async () => {
      fireEvent.pointerDown(dim);
      fireEvent.mouseDown(dim);
      fireEvent.click(dim);
    });
    await gone();
  });

  it("keeps the app's own keys from the flow behind it", async () => {
    show([MATH, PHYS, CSC]);
    await press(row("MATH 100"));
    expect(sidebar().getByRole("button", { name: "All courses" })).toBeTruthy();
    await press(registerButton());
    const open = await screen.findByRole("dialog", { name: "Register" });
    await waitFor(() =>
      expect(open.contains(document.activeElement)).toBe(true),
    );
    // ⌘K is the way to the search: not from under a sheet.
    await act(async () => {
      fireEvent.keyDown(document.activeElement ?? open, {
        key: "k",
        metaKey: true,
      });
    });
    expect(open.contains(document.activeElement)).toBe(true);
    // (the course's page is still there, hidden under the sheet)
    expect(
      screen.getByRole("button", { name: "All courses", hidden: true }),
    ).toBeTruthy();
    // And Escape closes the sheet, not the course under it.
    await act(async () => {
      fireEvent.keyDown(document.activeElement ?? open, { key: "Escape" });
    });
    await gone();
    expect(sidebar().getByRole("button", { name: "All courses" })).toBeTruthy();
  });

  it("refuses to copy a schedule with a conflict, and Choose leads to the picker that fixes it", async () => {
    show([MATH, PHYS, CSC_OWN]);
    await press(registerButton());
    const open = within(
      await screen.findByRole("dialog", { name: "Register" }),
    );
    expect(open.getByRole("button", { name: "1 conflict" })).toBeTruthy();
    const copy = open.getByRole("button", { name: "Copy 6 CRNs" });
    expect(copy.getAttribute("aria-disabled")).toBe("true");
    await press(copy);
    expect(writeText).not.toHaveBeenCalled();

    const lab = open
      .getAllByRole("button", { name: "Choose" })
      .find((b) => b.getAttribute("aria-description")?.includes("Lecture A01"));
    if (!lab) throw new Error("no Choose on the lab");
    await press(lab);
    await gone();
    // The focus goes with the student, to the picker's page, not back to the button that opened the sheet.
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("complementary", { name: "Courses" }),
      ),
    );
    // The lab's picker, with the section that fits in it.
    await press(option("B13"));

    await press(registerButton());
    const again = within(
      await screen.findByRole("dialog", { name: "Register" }),
    );
    expect(again.getByText("Ready to register")).toBeTruthy();
    await press(again.getByRole("button", { name: "Copy 6 CRNs" }));
    expect(writeText).toHaveBeenCalledWith(
      "12030\n12036\n12807\n12814\n10712\n10742",
    );
  });
});

describe("on the phone", () => {
  it("marks the header's way to the CRNs only with a conflict, and opens the same sheet", async () => {
    show([MATH, PHYS, CSC_OWN], true);
    const button = screen.getByRole("button", {
      name: "CRNs to register: the schedule has a conflict",
    });
    button.focus();
    await press(button);
    const open = await screen.findByRole("dialog", { name: "Register" });
    expect(
      within(open).getByRole("button", { name: "1 conflict" }),
    ).toBeTruthy();
    await press(within(open).getByRole("button", { name: "Close" }));
    await gone();
    await waitFor(() => expect(document.activeElement).toBe(button));

    await act(async () => {
      picks.value = { "202609": [MATH, PHYS, CSC] };
    });
    expect(
      screen.getByRole("button", { name: "CRNs to register" }),
    ).toBeTruthy();
  });
});
