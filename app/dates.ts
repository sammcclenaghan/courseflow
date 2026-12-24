// Dates are "YYYY-MM-DD" strings, read as UTC so daylight saving never
// shifts a day.
const parse = (date: string) => new Date(`${date}T00:00:00Z`);

/**
 * A date as whole days since 1970-01-01, so dates add and compare as plain numbers. That day was a Thursday, so a
 * day number's weekday (0 = Sunday) is (n + 4) % 7.
 */
export const dayNumber = (date: string) =>
  Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) /
  86_400_000;

/** A date `days` later (or earlier): addDays("2026-09-28", 4) is "2026-10-02". */
export const addDays = (date: string, days: number) =>
  new Date((dayNumber(date) + days) * 86_400_000).toISOString().slice(0, 10);

/** The Monday of a date's week (Monday to Sunday). */
export const monday = (date: string) =>
  addDays(date, -((dayNumber(date) + 3) % 7));

/** Today's date where the student is, not in UTC: late on a Sunday evening in Victoria is still Sunday. */
export function today(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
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
