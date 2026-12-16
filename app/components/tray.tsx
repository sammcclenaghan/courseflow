import type { ComponentChildren, RefObject } from "preact";
import { useEffect, useLayoutEffect, useRef } from "preact/hooks";
import { ARRIVE, glide, go, LEAVE } from "./motion.ts";
import "./tray.css";

const INSET = 8; // px from the screen's edges
const GROW = glide(ARRIVE); // the height's transition
const STEP = 48; // how far content slides, in px: enough to say which way, short enough to stay a fade

// Motion runs a whole `transform` on the compositor (Web Animations) but x, y and scale in JS on the main thread, where
// a busy frame stalls them, so what moves here moves as one transform, always in the same functions so they blend.
const slid = (x: number, scale: number) => `translateX(${x}px) scale(${scale})`;
const lifted = (y: number) => `translateY(${y}px)`;

/**
 * A tray is as tall as its content, up to 62% of the screen so the week keeps room above it, and never taller than the
 * room left once `edges` (what sits under it, like the keyboard and the dock, and the gap it keeps at the top) are
 * taken out. Past that the content scrolls.
 */
export const trayHeight = (content: number, screen: number, edges: number) =>
  Math.max(0, Math.min(content, screen * 0.62, screen - edges));

type Props = {
  open: boolean;
  /** A name for what the tray shows. When it changes, the content swaps with a slide and a bloom. */
  view: string | null;
  /** How deep `view` is: a deeper view comes in from the right, a shallower one from the left. */
  depth?: number;
  /** When set, the header button steps back (←) instead of closing (✕). */
  back?: (() => void) | null;
  /** The tray waits as a bar over an undimmed screen (the dip). */
  slim?: boolean;
  /** False when the rest of the screen stays in use, like the search tray under the docked field. */
  modal?: boolean;
  /** ✕, Escape and taps outside. A slim tray has neither ✕ nor scrim, so there it's only Escape. */
  onClose: () => void;
  /** How many px from the bottom the tray covers, so the week can keep a class in sight above it. */
  onHeight?: (px: number) => void;
  /** Screen-reader name for the dialog. */
  label?: string;
  children: ComponentChildren;
};

/**
 * New content in `content` (a new `view`) while `on`: a copy of the old leaves on top, blurring out, as the new blooms
 * in, sliding from the right when `depth` grows and from the left when it shrinks. Its parent must be positioned; the
 * copy takes .tray-out. Trays use it, and the desktop sidebar, so a panel moves the same on both.
 */
export function useSwap(
  content: RefObject<HTMLElement | null>,
  view: string | null,
  depth: number,
  on = true,
) {
  const last = useRef<{
    on?: boolean;
    view?: string | null;
    depth?: number;
    copy?: HTMLElement;
  }>({});
  useLayoutEffect(() => {
    const was = last.current;
    const c = content.current;
    if (!c) return;
    if (on && was.on && was.view !== view && was.copy) {
      const old = was.copy;
      const x = Math.sign(depth - (was.depth ?? 0)) * STEP;
      old.inert = true;
      old.classList.add("tray-out");
      c.before(old);
      go(
        old,
        // From an explicit start: Motion reads the copy's 'none' as this template's zero, scale(0), and grows it from a dot.
        {
          transform: [slid(0, 1), slid(-x, 1)],
          opacity: 0,
          filter: "blur(8px)",
        },
        { ...LEAVE, opacity: { duration: 0.12 }, filter: { duration: 0.12 } },
      ).then(() => old.remove());
      go(
        c,
        {
          transform: [slid(x, 0.95), slid(0, 1)],
          opacity: [0, 1],
          filter: ["blur(8px)", "blur(0px)"],
        },
        {
          ...LEAVE,
          opacity: { duration: 0.2, delay: 0.08 },
          filter: { duration: 0.2, delay: 0.08 },
        },
      );
    }
    last.current = {
      on,
      view,
      depth,
      copy: c.cloneNode(true) as HTMLElement,
    };
  });
}

/** ✕ and ← in one: the button's data-back shows one or the other, so they cross-fade (tray.css). */
export const TrayIcon = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 12 12"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path class="tray-x" d="M1.5 1.5l9 9m0-9l-9 9" />
    <path class="tray-back" d="M10.5 6h-9m4-4.25L1.5 6l4 4.25" />
  </svg>
);

// Trays, after Family: one task each, rising over the screen rather than replacing it. Goes inside a positioned
// full-screen parent. Rises and grows on the everyday spring, sinks and slides on the leaving one; a second tap
// mid-sink turns it around from where it is. New content blooms in: from blur(8px) and scale .95, 80ms late, as the
// old blurs out (Josh Puckett's Bloom).
export function Tray({
  open,
  view,
  depth = 0,
  back,
  slim,
  modal = true,
  onClose,
  onHeight,
  label,
  children,
}: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const lastView = useRef<string | null>(null); // what it showed last render; none yet means nothing to sink
  const isOpen = useRef(open);
  const kept = useRef<ComponentChildren>(null);
  const sinking = useRef(false);
  const refit = useRef<(animated: boolean) => void>(() => {});
  isOpen.current = open;
  if (open) kept.current = children; // while sinking, the tray keeps showing what it showed

  const resize = (animated: boolean) => {
    const p = panel.current;
    const c = content.current;
    if (!p || !c) return;
    const s = getComputedStyle(p); // bottom carries the keyboard and the dock; margin-top, the gap under the status bar
    const h = trayHeight(
      c.offsetHeight,
      p.parentElement?.clientHeight ?? innerHeight,
      Number.parseFloat(s.bottom) + Number.parseFloat(s.marginTop),
    );
    // A CSS transition (tray.css), so it retargets from wherever it is, and an instant change is one too.
    p.style.transition = animated ? "" : "none";
    p.style.height = `${h}px`;
    onHeight?.(h + INSET);
  };
  refit.current = resize;

  // Rises from, and sinks to, just below the screen, clear of its own shadow.
  useLayoutEffect(() => {
    const p = panel.current;
    if (!p) return;
    if (open) {
      resize(false); // first, so it rises from just out of sight at its new height, not its last one
      const away = p.offsetHeight + 64;
      go(
        p,
        { transform: sinking.current ? lifted(0) : [lifted(away), lifted(0)] },
        ARRIVE,
      );
      sinking.current = false;
    } else if (lastView.current) {
      sinking.current = true;
      onHeight?.(0);
      go(p, { transform: lifted(p.offsetHeight + 64) }, LEAVE).then(() => {
        if (!isOpen.current) sinking.current = false;
      });
    }
  }, [open]);

  useEffect(() => {
    const c = content.current;
    if (!c) return;
    const ro = new ResizeObserver(() => isOpen.current && refit.current(true));
    ro.observe(c);
    return () => ro.disconnect();
  }, []);

  // The keyboard coming or going moves the tray's bottom (shell.tsx sets --keyboard on the same event, after this
  // listener, so wait a frame to read it).
  useEffect(() => {
    const vv = visualViewport;
    if (!vv) return;
    const fit = () =>
      requestAnimationFrame(() => isOpen.current && refit.current(true));
    vv.addEventListener("resize", fit);
    return () => vv.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useSwap(content, view, depth, open);
  useLayoutEffect(() => {
    lastView.current = view;
  });

  return (
    <>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the scrim is a pointer shortcut; Escape and ✕ close too */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: as above */}
      <div
        class={`tray-scrim${open && !slim ? " open" : ""}`}
        onClick={onClose}
      />
      <div
        ref={panel}
        class="tray"
        role="dialog"
        aria-modal={modal && !slim}
        aria-label={label}
        inert={!open}
        data-slim={!!slim}
        style={{ "--inset": `${INSET}px`, "--grow": GROW }}
      >
        <div
          class="tray-scroll"
          onScroll={(e) =>
            panel.current?.toggleAttribute(
              "data-scrolled",
              e.currentTarget.scrollTop > 0,
            )
          }
        >
          <div ref={content} class="tray-in">
            {kept.current}
          </div>
        </div>
        <button
          type="button"
          class="tray-close"
          data-back={!!back}
          aria-label={back ? "Back" : "Close"}
          onClick={back ?? onClose}
        >
          <TrayIcon />
        </button>
      </div>
    </>
  );
}
