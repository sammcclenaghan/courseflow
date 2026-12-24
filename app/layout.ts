// How classes at the same time share a day on the calendar. Pure: no catalogue.
/** Lays out one day's meetings: ones that overlap (chains included) each get their own lane. */
export function lanes<T extends { start: number; end: number }>(
  items: T[],
): { e: T; lane: number; of: number }[] {
  const out: { e: T; lane: number; of: number }[] = [];
  // The run being laid out, and when each of its lanes is next free.
  let group: typeof out = [];
  let ends: number[] = [];
  for (const e of [...items].sort(
    (a, b) => a.start - b.start || b.end - a.end,
  )) {
    if (ends.every((end) => end <= e.start)) {
      group = [];
      ends = [];
    }
    const free = ends.findIndex((end) => end <= e.start);
    const lane = free < 0 ? ends.length : free;
    ends[lane] = e.end;
    const laid = { e, lane, of: 1 };
    group.push(laid);
    out.push(laid);
    for (const g of group) g.of = ends.length;
  }
  return out;
}

/**
 * Lays out one day's meetings as cards, after Notion Calendar: ones that overlap step rightward, each on top of the last. A card
 * whose first lines the next one would cover tucks a little way under it; one with room above the next keeps the whole day.
 * As fractions of the day: a card runs from `left` to `right`, and its text stops at `text`, the next card's edge. `first` is how
 * much of the day a pair leaves the first card. `small` cards start about when one under them does, whose time speaks for both.
 */
export function stack<T extends { start: number; end: number }>(
  items: T[],
  first: number,
) {
  const TEXT = 40; // minutes a card's text needs to itself at its top
  const laid = lanes(items);
  return laid.map(({ e, lane, of }) => {
    const lead = of > 2 ? 0.4 : first;
    const edge = (l: number) =>
      l && lead + ((l - 1) * (0.96 - lead)) / (of - 1); // the top card is a touch wider than the ones under it
    const met = laid.filter(
      (o) => o.e !== e && o.e.start < e.end && e.start < o.e.end,
    );
    const over = met
      .filter((o) => o.lane > lane && o.e.start < e.start + TEXT)
      .map((o) => o.lane);
    const text = over.length ? edge(Math.min(...over)) : 1;
    return {
      e,
      lane,
      left: edge(lane),
      text,
      right: Math.min(1, text + 0.4 / of),
      small: met.some(
        (o) => o.lane < lane && Math.abs(o.e.start - e.start) < TEXT,
      ),
      alone: !met.length,
    };
  });
}
