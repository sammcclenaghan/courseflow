// The way to Register on the wide layout: a raised bar at the foot of the sidebar, through every page of its flow,
// with whatever scrolls above it fading out before they meet. Beside the button is a small decal, a fanned hand of
// cards in the schedule's colours. The decal is decoration: nothing to press or read, and hidden from a screen
// reader. The bar stays mounted while a course is chosen, so a card is seen landing as its course goes on.
import { useEffect, useRef, useState } from "preact/hooks";
import { cn } from "../cn.ts";
import type { Entry } from "../schedule.ts";
import { TONES } from "../tones.ts";
import { Button } from "./ui/button.tsx";
import { Icon } from "./ui/icon.tsx";

/** How long a card that has left stays to fade, in ms: a little over --dur-overlay, which its fade takes. */
const LEAVING = 200;
/** The fan at its widest: this many cards, each a step further over. More close up to share the same width. */
const FULL = 6;

/** The courses, with one that has just come off kept where it was for as long as its fade takes. */
function useLeaving(added: Entry[]) {
  const [gone, setGone] = useState<{ entry: Entry; at: number }[]>([]);
  const was = useRef(added);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const left = was.current.flatMap((entry, at) =>
      added.some((a) => a.code === entry.code) ? [] : [{ entry, at }],
    );
    was.current = added;
    if (!left.length) return;
    setGone((g) => [...g, ...left]);
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setGone((g) => g.filter((x) => !left.includes(x)));
    }, LEAVING);
    timers.current.add(timer);
  }, [added]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const cards = added.map((entry) => ({ entry, out: false }));
  for (const { entry, at } of gone)
    if (!added.some((a) => a.code === entry.code))
      cards.splice(Math.min(at, cards.length), 0, { entry, out: true });
  return cards;
}

/**
 * A small fanned hand of cards, one per course in its colour, each turned a little more than the last and the
 * newest on top. A new one pops in and a removed one fades where it was, while the rest hold still.
 */
function Cards({ added }: { added: Entry[] }) {
  const cards = useLeaving(added);
  const step = Math.min(1, (FULL - 1) / Math.max(cards.length - 1, 1));
  return (
    <span
      aria-hidden="true"
      data-slot="cards"
      className="pointer-events-none relative h-9 w-[5.5rem] shrink-0 select-none"
    >
      {cards.map(({ entry, out }, i) => (
        <span
          key={entry.code}
          className="absolute bottom-0 left-1.5 origin-[50%_130%] transition-[rotate,translate] duration-(--dur-spring) ease-(--ease-spring)"
          style={{
            translate: `${i * 8 * step}px`,
            rotate: `${-10 + i * 7 * step}deg`,
          }}
        >
          <span
            className={cn(
              "block rounded-md shadow-ui-sm",
              // (pill-out is the undo pill's exit, from index.css)
              out
                ? "animate-[pill-out_var(--dur-overlay)_ease-in_forwards]"
                : "anim-pop-in",
            )}
          >
            <span
              className={cn(
                "block h-9 w-[1.625rem] rounded-md p-1.5",
                TONES[entry.color % TONES.length],
              )}
            >
              <span className="block h-[3px] w-2.5 rounded-pill bg-current opacity-30" />
            </span>
          </span>
        </span>
      ))}
    </span>
  );
}

export function RegisterBar({
  added,
  register,
}: {
  /** The courses on the schedule. */
  added: Entry[];
  /** Opens Register. */
  register: () => void;
}) {
  return (
    // The wash above it is the page's colour, so whatever scrolls there fades out before it meets the bar.
    <div className="anim-swap relative shrink-0 px-3 pb-3 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-12 before:bg-linear-to-t before:from-background before:to-transparent">
      <div className="flex items-center justify-between gap-3 rounded-xl border-ui border-border bg-card p-2 pl-2.5 text-card-foreground shadow-ui-md">
        <Cards added={added} />
        {/* The arrow points on, to the sheet, so it follows the word. Hovered or focused, a disc of the label's colour
            grows in behind it and the arrow takes the button's. */}
        <Button
          size="lg"
          onClick={register}
          className="group h-[2.75rem] gap-1.5 rounded-pill pr-2 pl-5 font-strong"
        >
          Register
          <span className="relative flex size-7 items-center justify-center before:absolute before:inset-0 before:scale-0 before:rounded-pill before:bg-primary-foreground before:transition-[scale] before:duration-(--dur-overlay) before:ease-overlay group-hover:before:scale-100 group-focus-visible:before:scale-100">
            <Icon
              name="arrow-right"
              className="relative size-4 transition-colors duration-(--dur-overlay) ease-overlay group-hover:text-primary group-focus-visible:text-primary"
            />
          </span>
        </Button>
      </div>
    </div>
  );
}
