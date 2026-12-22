import { render } from 'preact'
import { useEffect, useId, useRef, useState } from 'preact/hooks'
import { animate, stagger } from 'motion'
import { createDialKit, createDialRoot } from 'dialkit/vanilla'
import 'dialkit/vanilla/styles.css'
import '@fontsource-variable/inter'
import './base.css'
import './components/course-row.css'
import { courses } from './courses.js'
import './chips-lab.css'

// Only what's being tuned. DialKit's Save changes writes tuned values back here.
const dials = {
  hues: { aboutYou: '#2563eb', headsUp: '#737373', discovery: '#e5484d' },
  gloss: { highlight: [0.6, 0, 1, 0.05], spread: [16, 0, 40, 1] }, // top white line opacity; % between the gradient's ends
  speed: [1, 0.25, 3, 0.05], // multiplies every hover animation
  trigger: { on: { type: 'select', options: ['hover the chip', 'hover the row'], default: 'hover the chip' }, rowIntent: [130, 0, 500, 10] },
  placement: { type: 'select', options: ['after the code', 'end of the line'], default: 'after the code' },
}

// ── Motion: the shared tools ──
const SOFT = { type: 'spring', stiffness: 150, damping: 19, mass: 1.2 } // Family's soft spring
const OVERSHOOT = [0.175, 0.885, 0.32, 1.275]
const SETTLE = [0.175, 0.885, 0.32, 1] // used over .75s
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)')

// A sparkle pops in, twinkles once, and goes.
const sparkle = (el, at) => [
  [el, { scale: [0, 1.1] }, { duration: 0.75, ease: SETTLE, at }],
  [el, { rotate: [0, 90], scale: [1.1, 0.5, 1] }, { duration: 1, ease: 'easeInOut' }],
  [el, { scale: [1, 0] }, { duration: 0.2, ease: 'easeIn' }],
]

// ── Icons: 14px, one ink (currentColor), each ink centred on y = 7 ──
const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`
const dot = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
const star4 = (cx, cy, r, a = r * 0.3) =>
  `M${cx} ${cy - r}Q${cx + a} ${cy - a} ${cx + r} ${cy}Q${cx + a} ${cy + a} ${cx} ${cy + r}Q${cx - a} ${cy + a} ${cx - r} ${cy}Q${cx - a} ${cy - a} ${cx} ${cy - r}z`
const BAND = 'M-1 6L6 -1H9L-1 9z' // the white diagonal highlight, top left
const ROUND = { stroke: 'currentColor', 'stroke-width': 1.2, 'stroke-linejoin': 'round' } // softens sharp corners

// A solid shape in the ink, with the white highlight clipped to it. Children are clipped to it too.
function Solid({ d, band = BAND, children, ...ink }) {
  const id = useId()
  return <>
    <clipPath id={id}><path d={d} clip-rule="evenodd" /></clipPath>
    <path d={d} fill-rule="evenodd" {...ink} />
    <g clip-path={`url(#${id})`}>{band && <path d={band} fill="#fff" opacity=".25" />}{children}</g>
  </>
}
const Svg = ({ children }) => <svg class="icon" width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">{children}</svg>

const Flame = () => <Svg>
  <Solid d="M7.4 1.2C8 3.4 11 4.8 11 8.8A4 4 0 0 1 3 8.8C3 6.9 4 5.6 5 4.9C5.2 6 5.7 6.6 6.3 6.9C6.2 4.6 6.6 2.4 7.4 1.2z" />
  <path data-part="tongue" class="from-base" fill="#fff" d="M7 7.6C7.5 8.7 8.7 9.3 8.7 10.6A1.7 1.7 0 0 1 5.3 10.6C5.3 9.5 6.4 8.9 7 7.6z" />
  <path data-part="ember" class="hidden" d={dot(3.4, 4.6, 0.85)} />
  <path data-part="ember" class="hidden" d={dot(10.6, 3.6, 0.85)} />
</Svg>

const Gem = () => <Svg>
  <Solid d="M4.4 2.2H9.6L12.4 5.6L7 11.8L1.6 5.6z" band="M1.6 5.6L4.4 2.2L5.6 5.6L7 11.8z" {...ROUND}>
    <path data-part="shine" fill="#fff" opacity=".25" d="M-6 6L6 -6H9.5L-6 9.5z" />
  </Solid>
  <path data-part="spark" class="popped" d={star4(12.6, 1.6, 2.2)} />
</Svg>

const Sparkles = () => <Svg>
  <g data-part="spark"><Solid d={star4(6, 7.6, 5.4)} /></g>
  <path data-part="spark" d={star4(11.6, 3, 2)} />
</Svg>

function Calendar() {
  const id = useId()
  const body = rr(1.5, 2, 11, 11, 2.4)
  return <Svg>
    <clipPath id={id}><path d={body} /></clipPath>
    <Solid d={body + rr(3, 5.6, 8, 5.9, 1)} />
    <path d={rr(4, 1, 1.4, 2.4, 0.7) + rr(8.6, 1, 1.4, 2.4, 0.7)} />
    <g clip-path={`url(#${id})`}><path data-part="day" d={rr(7.2, 7.4, 2.8, 2.8, 0.6)} /></g>
  </Svg>
}

const Sun = () => <Svg>
  <g data-part="rays">{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <rect key={a} x="6.3" y=".5" width="1.4" height="2.3" rx=".7" transform={`rotate(${a} 7 7)`} />)}</g>
  <g data-part="disc"><Solid d={dot(7, 7, 3.1)} /></g>
</Svg>

const Star = () => <Svg>
  <g data-part="star"><Solid d="M7 1.66L8.76 5.14L12.61 5.74L9.85 8.49L10.47 12.34L7 10.56L3.53 12.34L4.15 8.49L1.39 5.74L5.24 5.14z" {...ROUND} /></g>
  <path data-part="spark" class="popped" d={star4(12.4, 1.8, 2)} />
</Svg>

function Clash() {
  const id = useId()
  return <Svg>
    <mask id={id} maskUnits="userSpaceOnUse" x="-2" y="-2" width="18" height="18">
      <rect x="-2" y="-2" width="18" height="18" fill="#fff" />
      <path data-part="front" d={rr(4.3, 3.8, 9.9, 9.9, 3.2)} fill="#000" />
    </mask>
    <g mask={`url(#${id})`}><g data-part="back"><Solid d={rr(1, 1.5, 7.5, 7.5, 2)} /></g></g>
    <g data-part="front"><Solid d={rr(5.5, 5, 7.5, 7.5, 2)} /></g>
  </Svg>
}

// Point-symmetric, highlight included, so a half turn lands on the same picture.
const Hourglass = () => <Svg>
  <g data-part="glass">
    <path d={rr(2.2, 1, 9.6, 1.8, 0.9) + rr(2.2, 11.2, 9.6, 1.8, 0.9)} />
    <Solid d="M3.4 2.4H10.6C10.6 5 8.2 6.2 7.6 7C8.2 7.8 10.6 9 10.6 11.6H3.4C3.4 9 5.8 7.8 6.4 7C5.8 6.2 3.4 5 3.4 2.4z" band="M-1 7L7 -1H9L-1 9z" />
  </g>
</Svg>

const Padlock = () => <Svg>
  <path d="M3.8 6.5V4.2A3.2 3.2 0 0 1 10.2 4.2V6.5H8.4V4.2A1.4 1.4 0 0 0 5.6 4.2V6.5z" />
  <Solid d={rr(2, 6, 10, 7, 2) + dot(7, 9.3, 1.15)} />
</Svg>

// ── The nine signals: their family, words, icon, and hover moment (a motion sequence; `q` finds an icon's parts) ──
const SIGNALS = {
  filling: { family: 'discovery', words: 'Filling fast', Icon: Flame, play: (q) => [
    [q('tongue'), { scaleY: [1, 1.25, 0.9, 1.1, 1], skewX: [0, 6, -4, 2.5, 0] }, { duration: 0.5, times: [0, 0.2, 0.5, 0.75, 1], ease: 'easeInOut', at: 0 }],
    [q('ember'), { y: [0, -5], opacity: [0, 1, 0] }, { duration: 0.6, ease: 'easeOut', delay: stagger(0.15), at: 0.05 }],
  ] },
  rare: { family: 'discovery', words: 'Rare find', Icon: Gem, play: (q) => [
    [q('shine'), { y: [0, 20] }, { ...SOFT, at: 0 }],
    ...sparkle(q('spark'), 0.25),
  ] },
  new: { family: 'discovery', words: 'New', Icon: Sparkles, play: (q) => [
    [q('spark'), { rotate: [0, 90], scale: [1, 0.5, 1] }, { duration: 1, ease: 'easeInOut', delay: stagger(0.15) }],
  ] },
  fall: { family: 'you', words: 'In your Fall 2026', Icon: Calendar, play: (q) => [
    [q('day'), { y: [-6, 0] }, { type: 'spring', stiffness: 258, damping: 5.8 }],
  ] },
  summer: { family: 'you', words: 'Summer 2027', Icon: Sun, play: (q) => [
    [q('rays'), { rotate: [0, 45] }, { ...SOFT, at: 0 }],
    [q('disc'), { scale: [1, 1.1] }, { ...SOFT, at: 0 }],
    [q('disc'), { scale: [1.1, 1] }, SOFT],
  ] },
  wishlist: { family: 'you', words: 'Wishlist', Icon: Star, play: (q) => [
    [q('star'), { rotate: [0, -8], scale: [1, 1.2] }, { duration: 0.2, ease: OVERSHOOT }],
    [q('star'), { rotate: [-8, 0], scale: [1.2, 1] }, { duration: 0.75, ease: SETTLE }],
    ...sparkle(q('spark'), 0.1),
  ] },
  clash: { family: 'heads', words: 'Clashes with CSC 225', Icon: Clash, play: (q) => [
    [q('front'), { x: [0, -1.5, 0] }, { duration: 0.3, ease: 'easeInOut', at: 0 }],
    [q('back'), { x: [0, 1.5, 0] }, { duration: 0.3, ease: 'easeInOut', at: 0 }],
  ] },
  waitlist: { family: 'heads', words: 'Waitlist 12', Icon: Hourglass, play: (q) => [[q('glass'), { rotate: [0, 180] }, SOFT]] },
  full: { family: 'heads', words: 'Full', Icon: Padlock },
}
const FAMILIES = [['Discovery', ['filling', 'rare', 'new']], ['About you', ['fall', 'summer', 'wishlist']], ['Heads up', ['clash', 'waitlist', 'full']]]

// A chip plays its moment once per hover: never while it's already playing, always to the end, never looping.
// Afterwards every part hands back to its rest state in the CSS, exactly.
function Chip({ id, trigger = 'hover the chip', intent = 0, speed = 1 }) {
  const { family, words, Icon, play } = SIGNALS[id]
  const ref = useRef()
  useEffect(() => {
    const chip = ref.current
    const host = (trigger === 'hover the row' && chip.closest('.course-row')) || chip
    const svg = chip.querySelector('svg')
    let playing = false, timer
    const run = () => {
      if (playing || !play || REDUCED.matches) return
      playing = true
      const a = animate(play((p) => [...svg.querySelectorAll(`[data-part="${p}"]`)]))
      a.speed = speed
      a.finished.then(() => { svg.querySelectorAll('[data-part]').forEach((el) => el.removeAttribute('style')); playing = false })
    }
    // Mouse on the row waits for intent; a tap (or the chip itself) plays straight away.
    const enter = (e) => { clearTimeout(timer); host !== chip && e.pointerType === 'mouse' ? (timer = setTimeout(run, intent)) : run() }
    const leave = () => clearTimeout(timer)
    host.addEventListener('pointerenter', enter)
    host.addEventListener('pointerleave', leave)
    return () => { clearTimeout(timer); host.removeEventListener('pointerenter', enter); host.removeEventListener('pointerleave', leave) }
  }, [trigger, intent, speed])
  return <span ref={ref} class={`chip ${family}`} data-id={id}><Icon />{words}</span>
}

// The real list: ten courses, three with a chip, as a student would see it.
const LIST = [['CSC 110'], ['CSC 225', 'fall'], ['CSC 226'], ['SENG 265', 'clash'], ['SENG 275'], ['MATH 122'], ['AHVS 121', 'rare'], ['STAT 260'], ['PSYC 100A'], ['ECON 103']]
  .map(([code, chip]) => ({ ...courses.find((c) => c.code === code), chip }))

function Lab() {
  const [v, setV] = useState()
  useEffect(() => {
    const root = createDialRoot({ theme: 'light' })
    const kit = createDialKit('Chips', dials, { id: 'chips-lab', persist: true })
    kit.subscribe(setV)
    return () => { kit.destroy(); root.destroy() }
  }, [])
  if (!v) return null

  const vars = {
    '--you': v.hues.aboutYou, '--heads': v.hues.headsUp, '--discovery': v.hues.discovery,
    '--gloss-top': `${34 - v.gloss.spread / 2}%`, '--gloss-bottom': `${34 + v.gloss.spread / 2}%`, '--gloss-line': v.gloss.highlight,
  }
  const gallery = (
    <div class="gallery">
      {FAMILIES.map(([name, ids]) => (
        <section key={name} class="family">
          <p class="label">{name}</p>
          <div class="chips">{ids.map((id) => <Chip key={id} id={id} speed={v.speed} />)}</div>
        </section>
      ))}
    </div>
  )

  return (
    <main class="chips-lab" style={vars}>
      {gallery}
      <div class="zoomed">{gallery}</div>
      <section class={`sidebar ${v.placement === 'end of the line' ? 'at-end' : ''}`}>
        <p class="label">As a student sees it</p>
        <ul class="course-list">
          {LIST.map((c) => (
            <li key={c.code}>
              <button type="button" class="course-row">
                <span class="code-line">
                  <span class="course-code">{c.code}</span>
                  {c.chip && <Chip id={c.chip} trigger={v.trigger.on} intent={v.trigger.rowIntent} speed={v.speed} />}
                </span>
                <span class="course-title">{c.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}

render(<Lab />, document.getElementById('app'))
