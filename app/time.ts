// Turns a section's "when" from the catalogue ("Mon Wed Thu 2:30 – 3:20pm") into calendar meetings, in minutes from midnight.
// One-off extra meetings ("…, Mon 8:30 – 11:20pm on Sep 21") and "Time to be announced" give nothing.
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
export type Meeting = { day: number; start: number; end: number };

const clock = (t: string, mer: string) => {
  const [h, m = "0"] = t.split(":");
  return (+h % 12) * 60 + +m + (mer === "pm" ? 720 : 0);
};

export function meetings(when: string): Meeting[] {
  return when
    .split(", ")
    .filter((p) => !p.includes(" on "))
    .flatMap((p) => {
      const m = p.match(
        /^((?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) )+)(\d{1,2}(?::\d\d)?)(am|pm)? – (\d{1,2}(?::\d\d)?)(am|pm)$/,
      );
      if (!m) return [];
      const end = clock(m[4], m[5]);
      let start = clock(m[2], m[3] ?? m[5]);
      if (!m[3] && start > end) start -= 720; // "11:30 – 12:20pm" starts in the morning
      return m[1]
        .trim()
        .split(" ")
        .map((d) => DAYS.indexOf(d))
        .filter((day) => day >= 0)
        .map((day) => ({ day, start, end }));
    });
}

/** A meeting's times, the way the calendar writes them: "11:30 – 12:20 PM", "11:30 AM – 2:20 PM". */
export function range(start: number, end: number) {
  const hm = (m: number) =>
    `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")}`;
  const mer = (m: number) => (m < 720 ? "AM" : "PM");
  return mer(start) === mer(end)
    ? `${hm(start)} – ${hm(end)} ${mer(end)}`
    : `${hm(start)} ${mer(start)} – ${hm(end)} ${mer(end)}`;
}
export const length = (min: number) =>
  min < 60
    ? `${min} min`
    : `${Math.floor(min / 60)} hr${min % 60 ? ` ${min % 60} min` : ""}`;

/** A section's meetings grouped by time, so "Mon 2:30, Thu 1:30" reads as two lines and "Tue Wed Fri 11:30" as one. */
export function slots(when: string) {
  const by = new Map<
    string,
    { start: number; end: number; days: Set<number> }
  >();
  for (const m of meetings(when)) {
    const k = `${m.start}-${m.end}`;
    const slot = by.get(k) ?? { start: m.start, end: m.end, days: new Set() };
    by.set(k, slot);
    slot.days.add(m.day);
  }
  return [...by.values()];
}
