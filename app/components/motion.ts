// How things move: one small family of named springs (TASTE.md › Motion), and
// helpers that turn every animation off under prefers-reduced-motion.
import {
  type AnimationOptions,
  animate,
  type DOMKeyframesDefinition,
  spring,
} from "motion";

type Spring = { type: "spring"; visualDuration: number; bounce: number };

/** Everyday: what arrives. A tray rising or growing, blocks gliding, thumbs, the term morph. */
export const ARRIVE: Spring = {
  type: "spring",
  visualDuration: 0.3,
  bounce: 0.1,
};
/** What leaves or slides away: never bounces. */
export const LEAVE: Spring = { type: "spring", visualDuration: 0.3, bounce: 0 };
/** The rare moments that matter: a clash fixed (Done's settle), a course landing on the week. */
export const DELIGHT: Spring = {
  type: "spring",
  visualDuration: 0.3,
  bounce: 0.3,
};

/**
 * A page turning on a phone (page.tsx), after Family: about a quarter second, old page out, new in, the picked course
 * moving with them. Shorter than the rest because the whole screen changes, and no bounce: nothing should overshoot.
 */
export const TURN: Spring = { type: "spring", visualDuration: 0.2, bounce: 0 };

export const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** animate(), instant under reduced motion. */
export const go = (
  el: Element,
  values: DOMKeyframesDefinition,
  transition: AnimationOptions,
) => animate(el, values, REDUCED ? { duration: 0 } : transition);

/** A spring as a CSS transition value ("0.4s linear(…)"), or none under reduced motion. */
export const glide = (s: Spring) =>
  REDUCED ? "0s" : String(spring(s.visualDuration, s.bounce));

/** What blocks, days and toggle thumbs move on, as a CSS transition. */
export const MOVE = glide(ARRIVE);

/** "600ms linear(…)" → its duration and its easing. */
export const splitGlide = (value: string) => {
  const at = value.indexOf(" ");
  return at < 0 ? [value, "linear"] : [value.slice(0, at), value.slice(at + 1)];
};

/** A spring as el.animate() timing, instant under reduced motion: for what Motion can't run off the main thread. */
export const timing = (s: Spring) => {
  const [time, easing] = splitGlide(glide(s));
  const ms = Number.parseFloat(time) * (time.endsWith("ms") ? 1 : 1000);
  return { duration: ms, easing };
};
