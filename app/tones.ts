/** Course colours, from base's week: blue, green, orange, purple, pink, yellow, teal, then a grey (`event` in index.css mixes them). */
export const TONES = [
  "event [--h:245]",
  "event [--h:155]",
  "event [--h:55]",
  "event [--h:300]",
  "event [--h:355]",
  "event [--h:98] [--c:1.35] [--dl:0.06]", // yellow sits lighter, or it turns mustard
  "event [--h:195]",
  "event [--h:262] [--c:0.25]",
];
/** A section being previewed: grey with soft dashes, so it reads as "not yet yours" whatever the course's colour. */
export const PREVIEW =
  "shadow-[0_0_0_var(--over,0px)_var(--color-background)] bg-[#f0f0f0] bg-dashed text-foreground/65";
/** The first colour no course on this list has, so a term never repeats one while another is free. */
export const freeTone = (list: { tone: number }[]) => {
  const used = list.map((a) => a.tone % TONES.length);
  return (
    [...TONES.keys()].find((i) => !used.includes(i)) ??
    list.length % TONES.length
  );
};
