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
  Element.prototype.getAnimations = () => [];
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

  it("offers to change the class pressed, or the one with another choice when that has none", async () => {
    show([MATH, PHYS, CSC]);
    await press(
      screen.getAllByRole("button", { name: /^MATH 100 Tutorial / })[0],
    );
    expect(
      sidebar().getByRole("button", { name: "Change tutorial" }),
    ).toBeTruthy();
    await press(
      screen.getAllByRole("button", { name: /^PHYS 110 Lecture / })[0],
    );
    expect(
      sidebar().getByRole("button", { name: "Change lecture" }),
    ).toBeTruthy();
    // CSC 110's lecture is the only one it has here.
    await press(
      screen.getAllByRole("button", { name: /^CSC 110 Lecture / })[0],
    );
    await press(sidebar().getByRole("button", { name: "Change lab" }));
    expect(
      sidebar().getByRole("heading", { name: /CSC 110\s*lab/ }),
    ).toBeTruthy();
  });

  it("still offers the class being changed after Back, and after the change", async () => {
    show([PHYS]);
    const other = screen.getAllByRole("button", {
      name: /^PHYS 110 (?!Lecture)/,
    })[0];
    const type = other.ariaLabel?.match(/110 (\w+)/)?.[1].toLowerCase();
    await press(other);
    await press(sidebar().getByRole("button", { name: `Change ${type}` }));
    await press(sidebar().getByRole("button", { name: "Back" }));
    await press(sidebar().getByRole("button", { name: `Change ${type}` }));
    await press(
      sidebar()
        .getAllByRole("button")
        .filter((b) => b.dataset.crn)[0],
    );
    expect(
      sidebar().getByRole("button", { name: `Change ${type}` }),
    ).toBeTruthy();
  });

  it("asks on the card for what the course still needs, even with one to choose from", async () => {
    // MATH 100 with its lecture alone, and only one tutorial left in the catalogue.
    const one = SECTIONS.MATH100.filter((s) => s.number !== "T03");
    show([{ ...MATH, crns: ["12030"] }]);
    await act(async () => {
      sections.value = { "202609": { ...SECTIONS, MATH100: one } };
    });
    await press(row("MATH 100"));
    await press(sidebar().getByRole("button", { name: "Choose a tutorial" }));
    expect(option("T02")).toBeTruthy();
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

describe("a section's seats", () => {
  it("says the seats and the waitlist of each, and that open seats are held while anyone waits", async () => {
    show([CSC]);
    const labs = SECTIONS.CSC110.filter((s) => s.type === "Lab");
    const third = { ...labs[1], crn: "99999", number: "B99" };
    await act(async () => {
      sections.value = {
        "202609": { ...SECTIONS, CSC110: [...SECTIONS.CSC110, third] },
      };
    });
    const crns = [...labs, third].map((s) => s.crn);
    const counts = [
      { seats: 27, waitlist: 0, waitlistCapacity: 25 },
      { seats: 2, waitlist: 5, waitlistCapacity: 25 },
      { seats: 0, waitlist: 0, waitlistCapacity: 0 },
    ];
    vi.stubGlobal("fetch", async (url: string) =>
      url.startsWith("/api/seats/")
        ? Response.json({
            fetchedAt: "2026-09-01T17:00:00.000Z",
            sections: Object.fromEntries(
              crns.map((crn, i) => [crn, { capacity: 30, ...counts[i % 3] }]),
            ),
          })
        : new Response(null, { status: 404 }),
    );
    await press(screen.getAllByRole("button", { name: /^CSC 110 Lab / })[0]);
    await press(sidebar().getByRole("button", { name: "Change lab" }));
    const row = (i: number) =>
      document.querySelector(`[data-crn="${crns[i]}"]`)?.textContent;
    await waitFor(() => expect(row(0)).toContain("27 seats left0 waiting"));
    expect(row(1)).toContain("2 seats held5 waiting");
    expect(row(2)).toContain("FullNo waitlist");
  });
});

describe("the phone's search", () => {
  const field = () =>
    screen.getByLabelText<HTMLInputElement>("Find a course", {
      selector: "input",
    });
  const page = () => field().closest("section");
  const button = () =>
    within(screen.getByRole("banner")).getByRole("button", {
      name: "Find a course",
    });
  const result = (code: string) => {
    const found = document.querySelector(`[data-course="${code}"]`);
    if (!found) throw new Error(`no ${code} in the results`);
    return found;
  };
  const search = async (query: string) => {
    await press(button());
    await act(async () => {
      fireEvent.input(field(), { target: { value: query } });
    });
  };

  it("comes up with its field ready to type in, and goes with Cancel", async () => {
    show([CSC], true);
    expect(page()?.ariaHidden).toBe("true");
    // In the click itself, not after it: iOS brings the keyboard up for nothing less.
    fireEvent.click(button());
    expect(document.activeElement).toBe(field());
    expect(page()?.ariaHidden).toBe("false");
    await press(screen.getByRole("button", { name: "Cancel" }));
    expect(page()?.ariaHidden).toBe("true");
    expect(document.activeElement).not.toBe(field());
  });

  it("makes the course's tray out of its row, and leaves the field empty", async () => {
    show([CSC], true);
    await search("math");
    await press(result("MATH100"));
    const course = screen.getByRole("region", { name: "Courses" });
    expect(within(course).getByText("MATH 100")).toBeTruthy();
    // The picture of the search it came from is gone, and the search with it.
    expect(document.querySelectorAll("section")).toHaveLength(2);
    expect(page()?.ariaHidden).toBe("true");
    expect(field().value).toBe("");
  });

  it("keeps a course just added when Add to schedule is tapped twice", async () => {
    show([], true);
    await act(async () => {
      sections.value = {
        "202609": {
          ...SECTIONS,
          MATH100: SECTIONS.MATH100.filter((s) => s.number !== "T03"),
        },
      };
    });
    await search("math");
    await press(result("MATH100"));
    // Remove takes the place of Add: nothing in this course is left to choose.
    await press(screen.getByRole("button", { name: "Add to schedule" }));
    await press(screen.getByRole("button", { name: "Remove" }));
    expect(picks.value["202609"].map((e) => e.code)).toEqual(["MATH100"]);
    const later = performance.now() + 600;
    vi.spyOn(performance, "now").mockReturnValue(later);
    await press(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(picks.value["202609"]).toEqual([]));
    vi.restoreAllMocks();
  });

  it("previews a section tapped in the list, goes back to the list at that section, and adds only from there", async () => {
    show([], true);
    await search("math");
    await press(result("MATH100"));
    await press(screen.getByRole("button", { name: "Choose sections" }));
    const tray = within(screen.getByRole("region", { name: "Courses" }));
    const previewed = () =>
      screen.queryByRole("button", { name: /^MATH 100 Tutorial T03/ });
    const t03 = () => tray.getByRole("button", { name: /^T03/ });
    expect(tray.queryByRole("button", { name: "Add to schedule" })).toBeNull();
    await press(t03());
    expect(tray.getByRole("heading").textContent).toBe("Tutorial T03");
    expect(previewed()).toBeTruthy();
    await press(tray.getByRole("button", { name: "Back" }));
    expect(document.activeElement).toBe(t03());
    expect(previewed()).toBeNull();
    expect(picks.value["202609"]).toEqual([]);
    await press(t03());
    await press(tray.getByRole("button", { name: "Add to schedule" }));
    expect(picks.value["202609"][0].crns.sort()).toEqual(["12030", "12037"]);
  });

  it("puts the course away when it comes up again", async () => {
    show([CSC], true);
    await search("math");
    await press(result("MATH100"));
    await press(button());
    await waitFor(() =>
      expect(screen.queryByRole("region", { name: "Courses" })).toBeNull(),
    );
    expect(page()?.ariaHidden).toBe("false");
    expect(document.activeElement).toBe(field());
  });
});
