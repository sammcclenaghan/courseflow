// What a class looks like on the calendar, wide or phone: its text, and the splash when it lands.
import type { CSSProperties } from "preact";
import { cn } from "../cn.ts";
import type { WeekEvent } from "../events.ts";
import { clock } from "../format.ts";

/**
 * A class's code, section and time (event-text in index.css fits them to `width`). The hour labels say AM or PM. On the
 * phone, only its code: the section and the time are a tap away, in the course's tray.
 */
export const EventText = ({
  e,
  small,
  phone,
  width,
  className,
}: {
  e: WeekEvent;
  small?: boolean;
  phone?: boolean;
  width: string;
  className?: string;
}) => {
  const [subject, number] = e.code.split(" ");
  return (
    <span className={cn("event-box block h-full", className)} style={{ width }}>
      <span className="event-text">
        <b>
          <span>{subject}</span> <span>{number}</span>
        </b>
        {!phone && (
          <span>
            <span>{e.section}</span>
            {!small && (
              <span className="event-time">
                <span>{clock(e.start)}</span>
                <span>–{clock(e.end)}</span>
              </span>
            )}
          </span>
        )}
      </span>
    </span>
  );
};

/** Seven drops around a block: an angle and size each, uneven so they read as a splash. */
const DROPS = [
  [8, 18],
  [52, 12],
  [97, 16],
  [150, 20],
  [205, 11],
  [251, 15],
  [312, 13],
];

/** A section landing: its colour floods in, the block swells and settles, and drops fly out from behind it (index.css, land-*). */
export function Landing({
  e,
  style,
  small,
}: {
  e: WeekEvent;
  style: CSSProperties;
  small?: boolean;
}) {
  const size = small ? 0.7 : 1;
  return (
    <div
      aria-hidden
      style={style}
      className="pointer-events-none absolute motion-reduce:hidden"
    >
      {DROPS.map(([angle, d]) => {
        const a = ((angle + (e.pop ?? 0) * 40) * Math.PI) / 180;
        const x = Math.cos(a);
        const y = Math.sin(a);
        const edge = 50 / Math.max(Math.abs(x), Math.abs(y)); // from the centre to the block's edge, in % of its sides
        return (
          <span
            key={angle}
            className={cn("land-drop absolute rounded-pill", e.tone)}
            style={{
              left: `${50 + x * edge}%`,
              top: `${50 + y * edge}%`,
              width: `${d * size}px`,
              height: `${d * size}px`,
              "--dx": `${x * 22 * size}px`, // as far out as it starts in
              "--dy": `${y * 22 * size}px`,
              "--over": "0px",
            }}
          />
        );
      })}
      <div className="land-swell absolute inset-0 rounded-[6px] bg-preview">
        <div
          className={cn("land-flood absolute inset-0 rounded-[6px]", e.tone)}
        />
      </div>
    </div>
  );
}
