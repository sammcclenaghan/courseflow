import { useId } from 'preact/hooks'
import './week.css'

// Course colours, from courseflow: blue, green, orange, purple, pink, yellow, teal, and a grey for the eighth.
// Each is a hue h, a chroma scale c and a lightness lift dl (yellow sits lighter, or it turns mustard). The week mixes
// them in oklch: fill (--l + dl, --chroma × c, h), text (0.32, 0.1 × c, h). Change the palette here.
export const COLORS = [{ h: 245 }, { h: 155 }, { h: 55 }, { h: 300 }, { h: 355 }, { h: 98, c: 1.35, dl: 0.06 }, { h: 195 }, { h: 262, c: 0.25 }]

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] // the data counts days from 0 = Monday
const FROM = 8 * 60, TO = 20 * 60 // the week runs from 8am to 8pm
const HOURS = Array.from({ length: (TO - FROM) / 60 + 1 }, (_, i) => FROM + i * 60)

// Where a minute after midnight sits: hours down from 8am. The one place a time becomes a position.
export const at = (minute) => (minute - FROM) / 60
const place = (start, end) => ({ '--at': at(start), '--length': at(end) - at(start) })

// Times read the way students say them: 8am, 12pm, 2:30 – 3:20pm, 11:30am – 2:20pm.
const half = (m) => (m < 720 ? 'am' : 'pm')
const time = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}${m % 60 ? `:${String(m % 60).padStart(2, '0')}` : ''}`
const span = (a, b) => `${time(a)}${half(a) === half(b) ? '' : half(a)} – ${time(b)}${half(b)}`

// A course lands: each of its blocks grows from 0.8 on a bouncy spring (stiffness 600, damping 22: about 4% over at
// 145ms) about its own centre, fading in over 173ms, each 40ms after the one before. As in courseflow, the spring plays
// until its position and speed are both within 0.001, sampled every 12ms, here into a linear() easing.
const K = 600, B = 22 / 2, W = Math.sqrt(K - B * B)
const spring = (t) => 1 - Math.exp(-B * t) * (Math.cos(W * t) + (B / W) * Math.sin(W * t)) // 0 to 1, from rest
const speed = (t) => (K / W) * Math.exp(-B * t) * Math.sin(W * t)
let LAND_MS = 1
while (Math.abs(spring(LAND_MS / 1000) - 1) > 0.001 || Math.abs(speed(LAND_MS / 1000)) > 0.001) LAND_MS++
const STEPS = Math.ceil(LAND_MS / 12)
const BOUNCE = `linear(${Array.from({ length: STEPS + 1 }, (_, i) => (i === STEPS ? 1 : spring((i / STEPS) * LAND_MS / 1000))).join(', ')})`

export function land(week, code) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  week.querySelectorAll(`.week-event[data-code="${code}"]`).forEach((el, i) => {
    const delay = i * 40
    el.getAnimations().forEach((a) => a.cancel())
    el.animate([{ scale: 0.8 }, { scale: 1 }], { duration: LAND_MS, easing: BOUNCE, delay, fill: 'backwards' })
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 173, easing: 'cubic-bezier(0.5, 0.5, 0.75, 1)', delay, fill: 'backwards' })
  })
}

// Overlapping events in a day sit side by side: adds { lane, lanes } to each. Any event sharing lanes clashes with another.
function lanes(events) {
  const sorted = [...events].sort((a, b) => a.start - b.start || b.end - a.end)
  let group = [], ends = [], groupEnd = -1
  const close = () => group.forEach((e) => (e.lanes = ends.length))
  for (const e of sorted) {
    if (e.start >= groupEnd) { close(); group = []; ends = [] }
    const lane = ends.findIndex((end) => end <= e.start)
    e.lane = lane < 0 ? ends.length : lane
    ends[e.lane] = e.end
    group.push(e)
    groupEnd = Math.max(groupEnd, e.end)
  }
  close()
  return sorted
}

// The minutes two events share, for every pair that clashes: [{ start, end }].
const overlaps = (events) => events.flatMap((a, i) => events.slice(i + 1)
  .filter((b) => a.start < b.end && b.start < a.end).map((b) => ({ start: Math.max(a.start, b.start), end: Math.min(a.end, b.end) })))

// The two-blocks icon and glossy grey chip from the chips lab.
const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`
function Solid({ d }) {
  const id = useId()
  return <>
    <clipPath id={id}><path d={d} /></clipPath>
    <path d={d} />
    <g clip-path={`url(#${id})`}><path d="M-1 6L6 -1H9L-1 9z" fill="#fff" opacity=".25" /></g>
  </>
}
function ClashChip() {
  const id = useId()
  return (
    <span class="week-chip">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
        <mask id={id} maskUnits="userSpaceOnUse" x="-2" y="-2" width="18" height="18">
          <rect x="-2" y="-2" width="18" height="18" fill="#fff" />
          <path d={rr(4.3, 3.8, 9.9, 9.9, 3.2)} fill="#000" />
        </mask>
        <g mask={`url(#${id})`}><Solid d={rr(1, 1.5, 7.5, 7.5, 2)} /></g>
        <Solid d={rr(5.5, 5, 7.5, 7.5, 2)} />
      </svg>
      <span class="week-chip-word">Clash</span>
    </span>
  )
}

// A week of classes, Monday to Friday, 8am to 8pm. `meetings`: [{ code, type, section, days, start, end, color }],
// with days counted from 0 = Monday, times in minutes after midnight and a color from COLORS. `today`: the day to
// mark, 0 = Monday. To play a course landing once its blocks are drawn: land(the .week element, its code).
export function Week({ meetings, today }) {
  const events = meetings
    .flatMap((m) => m.days.filter((d) => d < 5).map((day) => ({ ...m, day, start: Math.max(m.start, FROM), end: Math.min(m.end, TO) })))
    .filter((e) => e.start < e.end)
  const days = DAYS.map((_, d) => lanes(events.filter((e) => e.day === d)))
  const clashes = days.map(overlaps)

  return (
    <div class="week">
      <span />
      {DAYS.map((name, d) => <span key={name} class={`week-name${d === today ? ' today' : ''}`}>{name}</span>)}
      <div class="week-hours" aria-hidden="true">
        {clashes.flat().map((o, i) => <div key={i} class="week-overlap" style={place(o.start, o.end)} />)}
        {HOURS.map((m) => <span key={m} style={{ '--at': at(m) }}>{time(m)}{half(m)}</span>)}
      </div>
      {DAYS.map((name, d) => (
        <div key={name} class="week-day">
          {clashes[d].map((o, i) => <div key={i} class="week-overlap" style={place(o.start, o.end)} />)}
          {days[d].map((e) => (
            <div key={`${e.code} ${e.section} ${e.start}`} class={`week-event${e.lanes > 1 ? ' clash' : ''}`} data-code={e.code}
              title={`${e.code} ${e.type} ${e.section}, ${name} ${span(e.start, e.end)}${e.lanes > 1 ? ', clashes' : ''}`}
              style={{ ...place(e.start, e.end), '--lane': e.lane, '--lanes': e.lanes, '--h': e.color.h, '--c': e.color.c ?? 1, '--dl': e.color.dl ?? 0 }}>
              <div class="week-head"><b class="week-code">{e.code}</b>{e.lanes > 1 && <ClashChip />}</div>
              <div class="week-meta"><span class="week-type">{e.type} · </span>{span(e.start, e.end)}</div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
