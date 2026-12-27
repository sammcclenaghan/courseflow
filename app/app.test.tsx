// @vitest-environment jsdom
// The whole app on a seeded store: what opened a flow gets the focus back when the flow closes.
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./app.tsx";
import { classButtons, FALL_SECTIONS } from "./components/calendar-harness.ts";
import { index, picks, sections, term, terms } from "./store.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** The wide app on Fall 2026 with one scheduled course, ASTR 102 and its lab. */
function seed(termSections = FALL_SECTIONS) {
  vi.stubGlobal("matchMedia", () => ({
    matches: false, // wide
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal("fetch", async () => new Response(null, { status: 404 })); // no description, no seats: neither is needed
  terms.value = ["202609"];
  term.value = "202609";
  index.value = [["ASTR102", "Exploring the Cosmos"]];
  sections.value = { "202609": termSections };
  picks.value = {
    "202609": [{ code: "ASTR102", crns: ["10177", "10178"], color: 0 }],
  };
  render(<App />);
}

describe("App", () => {
  it("gives the focus back to the class that opened its course", async () => {
    seed();

    const opener = classButtons()[0];
    const name = opener.getAttribute("aria-label");
    // Pinned: the app finds the class again by this name, so a change to it has to be a decision.
    expect(name).toBe("ASTR 102 Lecture A01, Monday 1:00–2:20 PM");
    opener.focus();
    await act(async () => {
      fireEvent.click(opener);
    });
    // The course's page took the focus (or something in it did).
    expect(document.activeElement?.getAttribute("aria-label")).not.toBe(name);

    await act(async () => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    // The class may have been drawn anew on the way: the one with its name is it.
    expect(document.activeElement?.getAttribute("aria-label")).toBe(name);
    expect(document.activeElement?.isConnected).toBe(true);
    expect(screen.queryAllByRole("button", { name: name ?? "" })).toHaveLength(
      1,
    );
  });

  it("opens a class's course page rather than the section picker", async () => {
    const existing = FALL_SECTIONS.ASTR102 ?? [];
    const lecture = existing[0];
    if (!lecture) throw new Error("the fixture has an ASTR 102 lecture");
    seed({
      ...FALL_SECTIONS,
      ASTR102: [...existing, { ...lecture, crn: "10179", number: "A02" }],
    });
    const cls = classButtons().find(
      (b) =>
        b.getAttribute("aria-label") ===
        "ASTR 102 Lecture A01, Monday 1:00–2:20 PM",
    );
    if (!cls) throw new Error("ASTR 102's lecture is on the week");
    await act(async () => {
      fireEvent.click(cls);
    });
    expect(
      screen.getByRole("heading", { name: "ASTR 102: Exploring the Cosmos" }),
    ).toBeTruthy();
    // One pill offers to change the class that was pressed; the section picker is one step away.
    const side = within(screen.getByRole("complementary", { name: "Courses" }));
    await act(async () => {
      fireEvent.click(side.getByRole("button", { name: "Change lecture" }));
    });
    const a02 = side
      .getAllByRole("button")
      .find((b) => b.textContent?.startsWith("A02"));
    if (!a02) throw new Error("ASTR 102's other lecture is in the picker");
    await act(async () => {
      fireEvent.click(a02);
    });
    // Only the lecture changed; the lab stayed picked.
    expect(
      picks.value["202609"]?.find((e) => e.code === "ASTR102")?.crns,
    ).toEqual(["10178", "10179"]);
  });
});
