// Dates are "YYYY-MM-DD" strings, read as UTC so daylight saving never
// shifts a day.
const parse = (date: string) => new Date(`${date}T00:00:00Z`);

export function addDays(date: string, days: number): string {
  const next = parse(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday, like a meeting's days. */
export function weekday(date: string): number {
  return parse(date).getUTCDay();
}

/** "2027-03-22" → "Mon, Mar 22", or "Mar 22" without the weekday. */
export function formatDate(date: string, withDay = true): string {
  return parse(date).toLocaleDateString("en-CA", {
    weekday: withDay ? "short" : undefined,
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
