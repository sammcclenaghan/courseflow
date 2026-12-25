// @vitest-environment jsdom
// The wide sidebar's Register bar: one way to Register, and a decal of the schedule's courses that is only decoration.
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Entry } from "../schedule.ts";
import { TONES } from "../tones.ts";
import { CSC, CSC_OWN, MATH, PHYS } from "./conflict-harness.ts";
import { RegisterBar } from "./register-bar.tsx";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const show = (added: Entry[]) => {
  const register = vi.fn();
  return {
    register,
    ...render(<RegisterBar added={added} register={register} />),
  };
};
const decal = (container: Element) => {
  const el = container.querySelector("[data-slot=cards]");
  if (!el) throw new Error("no decal");
  return el;
};
/** The decal's cards, each as its course's colour. */
const cards = (container: Element) =>
  [...decal(container).children].map(
    (card) => card.querySelector("[class*='--h:']")?.className ?? "",
  );
const course = (n: number): Entry => ({ code: `X${n}`, crns: [], color: n });

describe("RegisterBar", () => {
  it("opens Register from its button", () => {
    const { register } = show([MATH]);
    fireEvent.click(screen.getByRole("button", { name: "Register" }));
    expect(register).toHaveBeenCalledOnce();
  });

  it("draws one card per course, in each course's colour", () => {
    const { container } = show([MATH, PHYS, CSC]);
    const drawn = cards(container);
    expect(drawn).toHaveLength(3);
    for (const [i, entry] of [MATH, PHYS, CSC].entries())
      expect(drawn[i]).toContain(TONES[entry.color]);
  });

  it("keeps the decal from screen readers and the keyboard: the button is all there is", () => {
    const { container } = show([MATH, PHYS, CSC]);
    expect(decal(container).getAttribute("aria-hidden")).toBe("true");
    expect(decal(container).textContent).toBe("");
    expect(decal(container).querySelector("button, a, [tabindex]")).toBeNull();
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("looks the same whether or not the schedule has a conflict", () => {
    const fits = show([MATH, PHYS, CSC]).container.innerHTML;
    cleanup();
    expect(show([MATH, PHYS, CSC_OWN]).container.innerHTML).toBe(fits);
  });

  it("lets a removed course's card fade where it was, then drops it", () => {
    vi.useFakeTimers();
    const { container, rerender } = show([MATH, PHYS, CSC]);
    rerender(<RegisterBar added={[MATH, CSC]} register={vi.fn()} />);
    // Still three, the middle one on its way out.
    const leaving = [...decal(container).children];
    expect(leaving).toHaveLength(3);
    expect(leaving[1].innerHTML).toContain("pill-out");
    expect(leaving[0].innerHTML).not.toContain("pill-out");
    expect(leaving[2].innerHTML).not.toContain("pill-out");
    act(() => {
      vi.advanceTimersByTime(250);
    });
    const left = cards(container);
    expect(left).toHaveLength(2);
    expect(left[0]).toContain(TONES[MATH.color]);
    expect(left[1]).toContain(TONES[CSC.color]);
  });

  it("brings a course that comes straight back as its own card, not a second one", () => {
    vi.useFakeTimers();
    const { container, rerender } = show([MATH, PHYS]);
    rerender(<RegisterBar added={[MATH]} register={vi.fn()} />);
    rerender(<RegisterBar added={[MATH, PHYS]} register={vi.fn()} />);
    expect(cards(container)).toHaveLength(2);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(cards(container)).toHaveLength(2);
  });

  it("fans more than six courses no wider than six", () => {
    const spread = (n: number) => {
      const { container } = show(
        Array.from({ length: n }, (_, i) => course(i)),
      );
      const all = [...decal(container).children] as HTMLElement[];
      cleanup();
      expect(all).toHaveLength(n);
      return {
        translate: Number.parseFloat(all.at(-1)?.style.translate ?? ""),
        rotate: Number.parseFloat(all.at(-1)?.style.rotate ?? ""),
      };
    };
    const six = spread(6);
    expect(spread(3).translate).toBeLessThan(six.translate);
    expect(spread(9)).toEqual(six);
    expect(spread(14)).toEqual(six);
  });
});
