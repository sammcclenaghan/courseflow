import { describe, expect, it } from "vitest";
import type { ExploreList } from "../catalog/explore.ts";
import { bento, SPAN, type Tile } from "./bento.ts";

const lists: ExploreList[] = Array.from({ length: 12 }, (_, i) => ({
  id: `list${i}`,
  title: `List ${i}`,
  about: "",
  courses: Array.from({ length: 4 + (i % 5) }, (_, j) => `C${i}${j}`),
}));

// Places tiles the way CSS grid's auto-placement does in two columns, and
// returns the filled cells.
function place(tiles: Tile[]) {
  const filled = new Set<string>();
  let row = 0;
  let col = 0;
  for (const tile of tiles) {
    const [w, h] = SPAN[tile.size];
    for (;;) {
      const fits =
        col + w <= 2 &&
        [...Array(w).keys()].every((x) =>
          [...Array(h).keys()].every(
            (y) => !filled.has(`${row + y},${col + x}`),
          ),
        );
      if (fits) break;
      col++;
      if (col >= 2) {
        col = 0;
        row++;
      }
    }
    for (let x = 0; x < w; x++)
      for (let y = 0; y < h; y++) filled.add(`${row + y},${col + x}`);
  }
  return filled;
}

describe("bento", () => {
  it("is the same for the same seed, and differs between days", () => {
    expect(bento(lists, "2026-12-16 202701")).toEqual(
      bento(lists, "2026-12-16 202701"),
    );
    expect(bento(lists, "2026-12-16 202701")).not.toEqual(
      bento(lists, "2026-12-17 202701"),
    );
  });

  it("fills whole rows, never leaving a hole", () => {
    for (let day = 1; day <= 60; day++)
      for (const n of [1, 2, 3, 5, 12]) {
        const { tiles } = bento(lists.slice(0, n), `day ${day}`);
        const filled = place(tiles);
        const rows =
          Math.max(...[...filled].map((c) => Number(c.split(",")[0]))) + 1;
        expect(filled.size).toBe(rows * 2);
      }
  });

  it("shows each course once, from its own list, and every list once", () => {
    for (let day = 1; day <= 30; day++) {
      const { tiles, more } = bento(lists, `day ${day}`);
      const courses = tiles.filter((t) => t.kind === "course");
      expect(new Set(courses.map((t) => t.code)).size).toBe(courses.length);
      for (const t of courses) expect(t.list.courses).toContain(t.code);
      const shown = [
        ...tiles.filter((t) => t.kind === "list").map((t) => t.list.id),
        ...more.map((l) => l.id),
      ];
      expect(shown.sort()).toEqual(lists.map((l) => l.id).sort());
    }
  });

  it("opens on a feature and mixes folders in", () => {
    const { tiles } = bento(lists, "2026-12-16");
    expect(tiles[0]).toMatchObject({ kind: "course", size: "feature" });
    expect(tiles.filter((t) => t.kind === "list").length).toBeGreaterThan(1);
    expect(tiles.filter((t) => t.kind === "course")).toHaveLength(9);
  });

  it("never puts two wide folders in a row", () => {
    for (let day = 1; day <= 60; day++) {
      const { tiles } = bento(lists, `day ${day}`);
      for (let i = 1; i < tiles.length; i++)
        expect(tiles[i].size === "wide" && tiles[i - 1].size === "wide").toBe(
          false,
        );
    }
  });

  it("copes with nothing", () => {
    expect(bento([], "x")).toEqual({ tiles: [], more: [] });
  });
});
