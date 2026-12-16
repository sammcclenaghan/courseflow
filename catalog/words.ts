// Words for search, the same way at build time (catalog/courses.ts) and in the
// app (app/search.ts): lowercase, accents dropped, split at anything that isn't
// a letter or digit. "Écologie, third-year" → ["ecologie", "third", "year"].

/** Words too common to mean anything on their own. */
export const STOP = new Set(
  "a an and are as at be by for from in into is it of on or the their this to with".split(
    " ",
  ),
);

export function words(text: string): string[] {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}
