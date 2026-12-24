// @vitest-environment jsdom
// The week before its first course: it names the term, and offers the way in.
import { cleanup, fireEvent, render, screen } from "@testing-library/preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EmptyWeek } from "./empty-week.tsx";

afterEach(cleanup);

describe("EmptyWeek", () => {
  it("says the term has nothing yet, and its button goes to the search", () => {
    const find = vi.fn();
    render(<EmptyWeek term="202609" phone={false} find={find} />);
    expect(screen.getByText("Nothing in Fall 2026 yet")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Find a course" }));
    expect(find).toHaveBeenCalledTimes(1);
  });

  it("is out of reach while the phone's search page is over it", () => {
    const { container, rerender } = render(
      <EmptyWeek term="202609" phone away find={vi.fn()} />,
    );
    expect(container.firstElementChild?.hasAttribute("inert")).toBe(true);
    rerender(<EmptyWeek term="202609" phone find={vi.fn()} />);
    expect(container.firstElementChild?.hasAttribute("inert")).toBe(false);
  });
});
