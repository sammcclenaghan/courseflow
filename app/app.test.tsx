// @vitest-environment jsdom
// The whole app on a seeded store: what opened a flow gets the focus back when the flow closes.
import { act, fireEvent, render, screen } from "@testing-library/preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./app.tsx";
import { classButtons, FALL_SECTIONS } from "./components/calendar-harness.ts";
import { index, picks, sections, term, terms } from "./store.ts";

afterEach(() => vi.unstubAllGlobals());

describe("App", () => {
  it("gives the focus back to the class that opened its course", async () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: false, // wide
      addEventListener() {},
      removeEventListener() {},
    }));
    vi.stubGlobal("fetch", async () => new Response(null, { status: 404 })); // no description, no seats: neither is needed
    terms.value = ["202609"];
    term.value = "202609";
    index.value = [["ASTR102", "Exploring the Cosmos"]];
    sections.value = { "202609": FALL_SECTIONS };
    picks.value = {
      "202609": [{ code: "ASTR102", crns: ["10177", "10178"], color: 0 }],
    };
    render(<App />);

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
});
