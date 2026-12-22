import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { animate } from 'motion'
import './search-bar.css'

// Real things people search for, shown in turn while the field is empty.
const EXAMPLES = ['CSC 225', 'astronomy', 'MATH 122', 'intro to psychology', 'SENG 265']

// How the bar moves. Pass `motion` to override any of these.
export const SEARCH_BAR_MOTION = {
  morph: { type: 'spring', visualDuration: 0.4, bounce: 0.2 }, // the two pills trading space
  thumb: { type: 'spring', visualDuration: 0.3, bounce: 0.15 }, // the chosen term sliding over
  stretch: 0.06, // s the thumb's trailing edge waits behind its leading edge
  beat: 150, // ms between the thumb landing and the row closing
  rotate: 2.5, // s each example shows
}

// With reduced motion every change is instant.
const go = (el, values, transition) =>
  animate(el, values, matchMedia('(prefers-reduced-motion: reduce)').matches ? { duration: 0 } : transition)

// A search field and the term it searches in. Opening the term trades the field's space for a toggle of every term.
export function SearchBar({ terms, term, onTerm, query, onQuery, motion }) {
  const m = { ...SEARCH_BAR_MOTION, ...motion }
  const [open, setOpen] = useState(false)
  const [example, setExample] = useState(0)
  const bar = useRef(), box = useRef(), pill = useRef(), group = useRef(), thumb = useRef(), input = useRef()
  const after = useRef() // what takes focus once the row has closed: the input, the term pill, or nothing
  const morph = useRef(), landing = useRef(), beat = useRef(), mounted = useRef(false)
  const i = terms.findIndex((t) => t.term === term)

  const show = () => {
    thumb.current.style.setProperty('--l', i)
    thumb.current.style.setProperty('--r', i)
    setOpen(true)
  }
  const hide = (focus) => {
    clearTimeout(beat.current)
    landing.current = null
    after.current = focus
    setOpen(false)
  }

  // The thumb's leading edge sets off first and its trailing edge follows, so it stretches across the gap.
  // Edges are counted in segments (about 100px), so resting within 0.005 of one is half a pixel:
  // the beat starts when the thumb looks landed, not after the spring's invisible tail.
  const pick = (k, close) => {
    clearTimeout(beat.current)
    const [lead, trail] = k > i ? ['--r', '--l'] : ['--l', '--r']
    const spring = { ...m.thumb, restDelta: 0.005, restSpeed: 0.1 }
    const landed = Promise.all([go(thumb.current, { [lead]: k }, spring), go(thumb.current, { [trail]: k }, { ...spring, delay: m.stretch })])
    landing.current = landed
    onTerm(terms[k].term)
    if (close) landed.then(() => landing.current === landed && (beat.current = setTimeout(() => hide(pill), m.beat)))
  }

  // Arrows move the check, as in any radio group; Enter, Space or a click picks and closes.
  const arrows = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const k = (i + step + terms.length) % terms.length
    group.current.querySelectorAll('[role=radio]')[k].focus()
    pick(k)
  }

  // The term pill springs to the width of whichever face is showing, and the search field takes what's left.
  useLayoutEffect(() => {
    if (!mounted.current) return void (mounted.current = true)
    const el = box.current
    const a = go(el, { width: [el.offsetWidth, (open ? group : pill).current.offsetWidth] }, m.morph)
    morph.current = a
    a.then(() => morph.current === a && (el.style.width = open ? 'var(--open)' : ''))
    const focus = open ? group.current.querySelector('[aria-checked="true"]') : after.current?.current
    focus?.focus()
  }, [open])

  // Clicking anywhere else puts the row back.
  useEffect(() => {
    if (!open) return
    const away = (e) => bar.current.contains(e.target) || hide()
    addEventListener('pointerdown', away)
    return () => removeEventListener('pointerdown', away)
  }, [open])

  return (
    <div
      class="search-bar" ref={bar} data-open={open || undefined} style={{ '--rotate': `${m.rotate}s` }}
      onKeyDown={(e) => open && e.key === 'Escape' && hide(pill)}
      onFocusOut={(e) => open && e.relatedTarget && !bar.current.contains(e.relatedTarget) && hide()}
    >
      <div class="search-field">
        <div class="search-text">
          <input type="search" aria-label="Search courses" ref={input} inert={open} value={query} onInput={(e) => onQuery(e.currentTarget.value)} />
          {!query && (
            <span class="search-example" aria-hidden="true" onAnimationIteration={() => setExample((n) => (n + 1) % EXAMPLES.length)}>
              {EXAMPLES[example]}
            </span>
          )}
        </div>
        <svg class="search-glass" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
          <circle cx="7" cy="7" r="5.25" />
          <path d="M11 11l3.5 3.5" />
        </svg>
        {open && <button type="button" class="search-round" aria-label="Search" onClick={() => hide(input)} />}
      </div>

      <div class="search-term" ref={box}>
        <button type="button" class="search-pill" ref={pill} aria-expanded={open} inert={open} onClick={show}>
          {terms[i]?.label}
          <svg class="search-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2.75 4.375 6 7.625l3.25-3.25" />
          </svg>
        </button>
        <div class="search-segments" role="radiogroup" aria-label="Term" ref={group} inert={!open} onKeyDown={arrows} style={{ '--n': terms.length }}>
          <span class="search-thumb" ref={thumb} />
          {terms.map((t, k) => (
            <button type="button" role="radio" key={t.term} aria-checked={k === i} tabIndex={k === i ? 0 : -1} onClick={() => pick(k, true)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
