import type { RefObject } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { ARRIVE, go } from "./motion.ts";
import "./search-bar.css";

// Real things people search for, shown in turn while the field is empty (after Cosmos).
const EXAMPLES = [
  "CSC 225",
  "astronomy",
  "MATH 122",
  "intro to psychology",
  "SENG 265",
];

// How the bar moves: the two pills trading space and the chosen term sliding over, on the everyday spring.
const MORPH = ARRIVE;
const THUMB = ARRIVE;
const STRETCH = 0.06; // s the thumb's trailing edge waits behind its leading edge
const BEAT = 150; // ms between the thumb landing and the row closing
const ROTATE = 2.5; // s each example shows

export type Term = { term: string; label: string };

type Props = {
  terms: Term[];
  term: string;
  onTerm: (term: string) => void;
  query: string;
  onQuery: (query: string) => void;
  /** The field took focus, e.g. to open search results on a phone. */
  onFocus?: () => void;
  inputRef?: RefObject<HTMLInputElement | null>;
};

// A search field and the term it searches in. Opening the term trades the field's space for a toggle of every term
// (after Collins' morphing nav, flipped so search stays primary).
export function SearchBar({
  terms,
  term,
  onTerm,
  query,
  onQuery,
  onFocus,
  inputRef,
}: Props) {
  const [open, setOpen] = useState(false);
  const [example, setExample] = useState(0);
  const bar = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const ownInput = useRef<HTMLInputElement>(null);
  const input = inputRef ?? ownInput;
  // What takes focus once the row has closed: the input, the term pill, or nothing.
  const after = useRef<RefObject<HTMLElement | null> | undefined>(undefined);
  const morph = useRef<unknown>(null);
  const landing = useRef<unknown>(null);
  const beat = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mounted = useRef(false);
  const i = Math.max(
    0,
    terms.findIndex((t) => t.term === term),
  );

  const show = () => {
    thumb.current?.style.setProperty("--l", String(i));
    thumb.current?.style.setProperty("--r", String(i));
    setOpen(true);
  };
  const hide = (focus?: RefObject<HTMLElement | null>) => {
    clearTimeout(beat.current);
    landing.current = null;
    after.current = focus;
    setOpen(false);
  };

  // The thumb's leading edge sets off first and its trailing edge follows, so it stretches across the gap.
  // Edges are counted in segments (about 100px), so resting within 0.005 of one is half a pixel:
  // the beat starts when the thumb looks landed, not after the spring's invisible tail.
  const pick = (k: number, close?: boolean) => {
    clearTimeout(beat.current);
    const el = thumb.current;
    if (!el) return;
    const [lead, trail] = k > i ? ["--r", "--l"] : ["--l", "--r"];
    const spring = { ...THUMB, restDelta: 0.005, restSpeed: 0.1 };
    const landed = Promise.all([
      go(el, { [lead]: k }, spring),
      go(el, { [trail]: k }, { ...spring, delay: STRETCH }),
    ]);
    landing.current = landed;
    onTerm(terms[k].term);
    if (close)
      landed.then(() => {
        if (landing.current === landed)
          beat.current = setTimeout(() => hide(pill), BEAT);
      });
  };

  // Arrows move the check, as in any radio group; Enter, Space or a click picks and closes.
  const arrows = (e: KeyboardEvent) => {
    const step = (
      { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<
        string,
        number
      >
    )[e.key];
    if (!step) return;
    e.preventDefault();
    const k = (i + step + terms.length) % terms.length;
    group.current?.querySelectorAll<HTMLElement>("[role=radio]")[k]?.focus();
    pick(k);
  };

  // The term pill springs to the width of whichever face is showing, and the search field takes what's left.
  useLayoutEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const el = box.current;
    const face = open ? group.current : pill.current;
    if (!el || !face) return;
    const a = go(
      el,
      { width: [`${el.offsetWidth}px`, `${face.offsetWidth}px`] },
      MORPH,
    );
    morph.current = a;
    a.then(() => {
      if (morph.current === a) el.style.width = open ? "var(--open)" : "";
    });
    const focus = open
      ? group.current?.querySelector<HTMLElement>('[aria-checked="true"]')
      : after.current?.current;
    focus?.focus();
  }, [open]);

  // Clicking anywhere else puts the row back.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!bar.current?.contains(e.target as Node)) hide();
    };
    addEventListener("pointerdown", away);
    return () => removeEventListener("pointerdown", away);
  }, [open]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Escape and focus-out close the open term toggle
    <div
      class="search-bar"
      ref={bar}
      data-open={open || undefined}
      style={{ "--rotate": `${ROTATE}s` }}
      onKeyDown={(e) => open && e.key === "Escape" && hide(pill)}
      onFocusOut={(e) => {
        const next = e.relatedTarget as Node | null;
        if (open && next && !bar.current?.contains(next)) hide();
      }}
    >
      <div class="search-field">
        <div class="search-text">
          <input
            type="search"
            aria-label="Search courses"
            ref={input}
            inert={open}
            value={query}
            enterKeyHint="search"
            autoComplete="off"
            onFocus={onFocus}
            onInput={(e) => onQuery(e.currentTarget.value)}
          />
          {!query && (
            <span
              class="search-example"
              aria-hidden="true"
              onAnimationIteration={() =>
                setExample((n) => (n + 1) % EXAMPLES.length)
              }
            >
              {EXAMPLES[example]}
            </span>
          )}
        </div>
        <svg
          class="search-glass"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <circle cx="7" cy="7" r="5.25" />
          <path d="M11 11l3.5 3.5" />
        </svg>
        {open && (
          <button
            type="button"
            class="search-round"
            aria-label="Search"
            onClick={() => hide(input)}
          />
        )}
      </div>

      <div class="search-term" ref={box}>
        <button
          type="button"
          class="search-pill"
          ref={pill}
          aria-label={`Term: ${terms[i]?.label ?? ""}`}
          aria-expanded={open}
          inert={open}
          onClick={show}
        >
          {terms[i]?.label}
          <svg
            class="search-chevron"
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M2.75 4.375 6 7.625l3.25-3.25" />
          </svg>
        </button>
        <div
          class="search-segments"
          role="radiogroup"
          aria-label="Term"
          ref={group}
          inert={!open}
          onKeyDown={arrows}
          style={{ "--n": terms.length }}
        >
          <span class="search-thumb" ref={thumb} />
          {terms.map((t, k) => (
            // biome-ignore lint/a11y/useSemanticElements: a segmented toggle, built as an ARIA radio group
            <button
              type="button"
              role="radio"
              key={t.term}
              aria-checked={k === i}
              tabIndex={k === i ? 0 : -1}
              onClick={() => pick(k, true)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
