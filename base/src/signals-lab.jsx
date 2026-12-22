import { render } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { createDialKit, createDialRoot } from 'dialkit/vanilla'
import 'dialkit/vanilla/styles.css'
import '@fontsource-variable/inter'
import './base.css'
import './components/course-row.css'
import { courses } from './courses.js'
import './signals-lab.css'

// Only what's being tuned. DialKit's Save changes writes tuned values back here.
const dials = {
  colours: { aboutYou: '#1a5ad8', headsUp: '#666666', discovery: '#127436' },
  strength: [14, 6, 30, 1], // % of the family colour in B's tint
  textSize: [13, 11, 15, 1],
  calendarColour: false, // open question: does "In your week" use the course's calendar colour?
}

// A plausible calendar hue for each course, each ≥4.5:1 with white and on its own tint.
const CALENDAR = ['#7c3aed', '#be185d', '#b8360a', '#0f6b63']

// Glyphs on a 12px grid, 1.5 stroke, each one's ink vertically centred on y = 6.
const G = {
  alert: <><circle cx="6" cy="6" r="4.25" /><path d="M6 3.75v2.5" /><circle cx="6" cy="8.25" r=".75" fill="currentColor" stroke="none" /></>,
  ban: <><circle cx="6" cy="6" r="4.25" /><path d="m3 9 6-6" /></>,
  clock: <><circle cx="6" cy="6" r="4.25" /><path d="M6 3.75V6l1.5 1.25" /></>,
  week: <><rect x="1.75" y="2.25" width="8.5" height="7.5" rx="1.5" /><path d="M1.75 5h8.5" /></>,
  sun: <><circle cx="6" cy="6" r="2" /><path d="M6 1.25v.5M6 10.25v.5M1.25 6h.5M10.25 6h.5M2.65 2.65l.35.35M9 9l.35.35M2.65 9.35 3 9M9 3l.35-.35" /></>,
  star: <path d="M6 1.93 7.19 4.79l3.09.25-2.35 2.02.72 3.01L6 8.45l-2.65 1.62.72-3.01-2.35-2.02 3.09-.25z" />,
  gem: <path d="M6 1.75 9.75 6 6 10.25 2.25 6z" />,
  bolt: <path d="M6.75 1.75 3 6.75h3l-.75 3.5L9 5.25H6z" />,
  sparkle: <path fill="currentColor" d="M6 2c.4 2.4 1.6 3.6 4 4-2.4.4-3.6 1.6-4 4-.4-2.4-1.6-3.6-4-4 2.4-.4 3.6-1.6 4-4z" />,
}
const Glyph = ({ name }) => (
  <svg class="glyph" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{G[name]}</svg>
)

// The nine signals in priority order: clash → yours → full → rare → filling → new. `why` explains a reason.
const signals = (pick) => [
  { id: 'conflict', family: 'heads', glyph: 'alert', words: `Clashes with ${pick.code === 'MATH 122' ? 'CSC 225' : 'MATH 122'}` },
  { id: 'week', family: 'you', glyph: 'week', words: 'In your week' },
  { id: 'summer', family: 'you', glyph: 'sun', words: 'Summer 2027' },
  { id: 'wishlist', family: 'you', glyph: 'star', words: 'Wishlist' },
  { id: 'full', family: 'heads', glyph: 'ban', words: 'Full' },
  { id: 'waitlist', family: 'heads', glyph: 'clock', words: 'Waitlist 12' },
  { id: 'rare', family: 'discovery', glyph: 'gem', words: 'Rare find', why: 'Last ran Fall 2024' },
  { id: 'filling', family: 'discovery', glyph: 'bolt', words: 'Filling fast', why: '4 seats left' },
  { id: 'new', family: 'discovery', glyph: 'sparkle', words: 'New' },
]
const FAMILIES = [['heads', 'Heads up'], ['you', 'About you'], ['discovery', 'Discovery']]

// The four treatments: each a style of signal, and whether it sits after the code or on its own line above it.
const TREATMENTS = [
  { label: 'A · Solid chip', style: 'solid' },
  { label: 'B · Bold tint', style: 'tint' },
  { label: 'C · Inline word', style: 'inline' },
  { label: 'D · feeeed label', style: 'label', above: true },
]

// At most two signals show; the rest become a quiet "+1" so a row never piles up.
const Signals = ({ list, style }) => list.length > 0 && <>
  {list.slice(0, 2).map((s) => (
    <span key={s.id} class={`signal ${style} ${s.family}`} data-id={s.id}>
      <Glyph name={s.glyph} />
      <span class="words">{s.words}{style === 'label' && s.why && <span class="why"> · {s.why}</span>}</span>
    </span>
  ))}
  {list.length > 2 && <span class="more">+{list.length - 2}</span>}
</>

// Seven courses around the picked one, so it sits among neighbours that show nothing.
const around = (pick) => {
  const i = Math.min(Math.max(courses.indexOf(pick) - 2, 0), courses.length - 7)
  return courses.slice(i, i + 7)
}

function Lab() {
  const [v, setV] = useState()
  const [pick, setPick] = useState(courses.find((c) => c.code === 'CSC 225'))
  const [on, setOn] = useState(new Set(['week', 'filling']))

  useEffect(() => {
    const root = createDialRoot({ theme: 'light' })
    const kit = createDialKit('Signals', dials, { id: 'signals-lab', persist: true })
    kit.subscribe(setV)
    return () => { kit.destroy(); root.destroy() }
  }, [])

  if (!v) return null
  const all = signals(pick)
  const active = all.filter((s) => on.has(s.id))
  const toggle = (id) => setOn((o) => { const n = new Set(o); n.has(id) ? n.delete(id) : n.add(id); return n })
  const vars = {
    '--you': v.colours.aboutYou, '--heads': v.colours.headsUp, '--discovery': v.colours.discovery,
    '--week': v.calendarColour ? CALENDAR[courses.indexOf(pick) % CALENDAR.length] : 'var(--you)',
    '--strength': `${v.strength}%`, '--signal-size': `${v.textSize}px`,
  }

  return (
    <main class="signals-lab" style={vars}>
      <section class="panel">
        <label class="group">
          <span class="family">Course</span>
          <select value={pick.code} onChange={(e) => setPick(courses.find((c) => c.code === e.currentTarget.value))}>
            {courses.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.title}</option>)}
          </select>
        </label>
        {FAMILIES.map(([family, name]) => (
          <div key={family} class="group">
            <span class="family">{name}</span>
            {all.filter((s) => s.family === family).map((s) => (
              <label key={s.id} class="toggle">
                <input type="checkbox" checked={on.has(s.id)} onChange={() => toggle(s.id)} />
                {s.words}
              </label>
            ))}
          </div>
        ))}
      </section>

      <div class="columns">
        {TREATMENTS.map((t) => (
          <section key={t.label} class="column">
            <p class="column-label">{t.label}</p>
            <ul class="course-list">
              {around(pick).map((c) => {
                const list = c === pick ? active : []
                return (
                  <li key={c.code}>
                    <button type="button" class="course-row">
                      {t.above && list.length > 0 && <span class="signal-line"><Signals list={list} style={t.style} /></span>}
                      <span class="code-line">
                        <span class="course-code">{c.code}</span>
                        {!t.above && <Signals list={list} style={t.style} />}
                      </span>
                      <span class="course-title">{c.title}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </main>
  )
}

render(<Lab />, document.getElementById('app'))
