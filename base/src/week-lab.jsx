import { render } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { createDialKit, createDialRoot } from 'dialkit/vanilla'
import 'dialkit/vanilla/styles.css'
import '@fontsource-variable/inter'
import './base.css'
import { CourseRow } from './components/course-row.jsx'
import { SearchBar } from './components/search-bar.jsx'
import { COLORS, Week, land } from './components/week.jsx'
import { courses } from './courses.js'
import './week-lab.css'

// Every value of the week, as [value, min, max, step]. DialKit's Save changes writes tuned values back here.
const dials = {
  grid: { hour: [60, 36, 96, 1], lines: [4, 0, 12, 0.5] },
  events: { lightness: [0.87, 0.8, 0.95, 0.005], chroma: [0.095, 0.04, 0.14, 0.005], radius: [6, 0, 16, 1], gap: [4, 0, 12, 1] },
  clash: { type: 'select', options: ['plain', 'ring', 'chip', 'band'], default: 'plain' },
}

// The panel's values as the CSS variables week.css reads.
const vars = ({ grid: g, events: e }) => ({
  '--hour': `${g.hour}px`, '--lines': `${g.lines}%`, '--l': e.lightness, '--chroma': e.chroma, '--radius': `${e.radius}px`, '--gap': `${e.gap}px`,
})

// Fall 2026 sections for every course in the list that has a lecture: [type, section, days, start, end] per meeting,
// as they are in data/build/sections-202609.json. A lecture, plus the first lab or tutorial if there is one; the
// starting five use the sections that make a real week, where SENG 265's lab clashes with STAT 260 on Tuesdays.
const FALL_2026 = {
  'CSC 110': [['Lecture', 'A01', [1, 2, 4], 570, 620], ['Lab', 'B01', [1], 510, 620]],
  'CSC 225': [['Lecture', 'A01', [0, 2, 3], 870, 920], ['Lab', 'B02', [1], 810, 860]],
  'CSC 226': [['Lecture', 'A01', [0, 2], 990, 1070], ['Lab', 'B01', [3], 690, 740]],
  'CSC 360': [['Lecture', 'A01', [0, 3], 510, 590], ['Tutorial', 'T01', [1], 510, 560]],
  'CSC 370': [['Lecture', 'A01', [0, 3], 780, 860]],
  'SENG 265': [['Lecture', 'A01', [0, 2, 3], 930, 980], ['Lab', 'B03', [1], 720, 800]],
  'SENG 321': [['Lecture', 'A01', [1, 2, 4], 810, 860], ['Lab', 'B01', [2, 3], 990, 1070]],
  'SENG 350': [['Lecture', 'A02', [0, 2, 3], 870, 920], ['Lab', 'B01', [1], 930, 1040]],
  'MATH 100': [['Lecture', 'A01', [0, 3], 690, 770], ['Tutorial', 'T01', [0], 750, 800]],
  'MATH 101': [['Lecture', 'A01', [0, 2, 3], 930, 980], ['Tutorial', 'T01', [1], 870, 920]],
  'MATH 122': [['Lecture', 'A01', [1, 2, 4], 510, 560]],
  'MATH 211': [['Lecture', 'A02', [1, 2, 4], 570, 620]],
  'STAT 260': [['Lecture', 'A02', [1, 2, 4], 750, 800]],
  'STAT 255': [['Lecture', 'A01', [0, 2, 3], 870, 920]],
  'PSYC 100A': [['Lecture', 'A01', [1, 2, 4], 630, 680]],
  'PSYC 201': [['Lecture', 'A01', [0, 3], 600, 680], ['Lab', 'B01', [1], 570, 620]],
  'ECON 103': [['Lecture', 'A01', [1, 2, 4], 810, 860], ['Lab', 'B01', [1], 870, 920]],
  'ECON 104': [['Lecture', 'A01', [0, 3], 510, 590], ['Lab', 'B01', [1], 750, 800]],
  'ATWP 135': [['Lecture', 'A01', [0, 3], 510, 590]],
  'AHVS 120': [['Lecture', 'A01', [0, 3], 930, 980], ['Tutorial', 'T01', [2], 570, 620]],
  'ANTH 100': [['Lecture', 'A01', [1, 2, 4], 690, 740]],
  'ASTR 101': [['Lecture', 'A01', [1, 2, 4], 690, 740], ['Lab', 'B01', [0], 570, 740], ['Lab', 'B01', [0], 1230, 1400]],
  'BIOL 184': [['Lecture', 'A01', [0, 3], 510, 590], ['Lab', 'B01', [0], 690, 860]],
  'CHEM 101': [['Lecture', 'A01', [0, 3], 780, 860], ['Lab', 'B01', [0], 810, 980]],
  'PHYS 110': [['Lecture', 'A01', [1, 2, 4], 630, 680], ['Lab', 'B03', [0], 690, 860]],
  'PHIL 100': [['Lecture', 'A01', [1, 2, 4], 810, 860]],
  'POLI 101': [['Lecture', 'A01', [1, 3], 990, 1070], ['Tutorial', 'T01', [2], 690, 740]],
  'GEOG 101A': [['Lecture', 'A01', [0, 3], 780, 860], ['Lab', 'B01', [1], 510, 620]],
  'SOCI 100A': [['Lecture', 'A01', [1, 2, 4], 630, 680], ['Tutorial', 'T01', [1], 930, 980]],
  'WRIT 100': [['Lecture', 'A01', [0, 3], 780, 860]],
  'HSTR 101C': [['Lecture', 'A01', [1, 2, 4], 750, 800]],
  'LING 100A': [['Lecture', 'A01', [1, 2, 4], 630, 680]],
  'MUS 109': [['Lecture', 'A01', [0, 3], 600, 680]],
  'THEA 102': [['Lecture', 'A01', [0, 3], 690, 770]],
  'ECE 255': [['Lecture', 'A01', [1, 2, 4], 570, 620], ['Lab', 'B01', [0], 810, 980]],
}

// The week starts with five courses, each holding its colour while it stays.
const START = ['CSC 225', 'MATH 122', 'SENG 265', 'STAT 260', 'PHYS 110'].map((code, i) => ({ code, color: COLORS[i] }))
const meetingsOf = (week) => week.flatMap(({ code, color }) =>
  FALL_2026[code].map(([type, section, days, start, end]) => ({ code, type, section, days, start, end, color })))

const TERMS = [{ term: '202609', label: 'Fall 2026' }, { term: '202701', label: 'Spring 2027' }, { term: '202705', label: 'Summer 2027' }]

// Matches a course by title, or by code with spaces ignored ("csc225" finds CSC 225).
const matches = (c, query) => {
  const q = query.trim().toLowerCase()
  return c.title.toLowerCase().includes(q) || c.code.toLowerCase().replaceAll(' ', '').includes(q.replaceAll(' ', ''))
}

// Today, counted from 0 = Monday like the data.
const today = (new Date().getDay() + 6) % 7

function Lab() {
  const lab = useRef()
  const [term, setTerm] = useState(TERMS[0].term)
  const [query, setQuery] = useState('')
  const [week, setWeek] = useState(START)
  const [landing, setLanding] = useState({ code: 'PHYS 110', n: 0 }) // the course to land; n counts each landing

  useEffect(() => {
    const root = createDialRoot({ theme: 'light' })
    const kit = createDialKit('Week', dials, { id: 'week-lab', persist: true })
    kit.subscribe((v) => {
      const week = lab.current.querySelector('.week') // the week sets its own defaults, so the values go on it
      Object.entries(vars(v)).forEach(([k, x]) => week.style.setProperty(k, x))
      week.dataset.clash = v.clash
    })
    return () => { kit.destroy(); root.destroy() }
  }, [])

  // Once a landing course's blocks are drawn, they land.
  useEffect(() => { if (landing.n) land(lab.current.querySelector('.week'), landing.code) }, [landing])

  // A course with a Fall 2026 lecture joins the week in the first free colour, or leaves it if it's already there.
  const toggle = (code) => {
    if (week.some((w) => w.code === code)) return setWeek(week.filter((w) => w.code !== code))
    if (!FALL_2026[code]) return
    const color = COLORS.find((c) => !week.some((w) => w.color === c)) ?? COLORS[week.length % COLORS.length]
    setWeek([...week, { code, color }])
    setLanding({ code, n: landing.n + 1 })
  }

  return (
    <main ref={lab} class="week-lab">
      <aside class="sidebar">
        <SearchBar terms={TERMS} term={term} onTerm={setTerm} query={query} onQuery={setQuery} />
        <ul class="course-list">
          {courses.filter((c) => matches(c, query)).map((c) => <CourseRow key={c.code} {...c} onClick={() => toggle(c.code)} />)}
        </ul>
      </aside>
      <section class="calendar" aria-label="Your week">
        <Week meetings={meetingsOf(week)} today={today} />
        <button type="button" class="replay" onClick={() => setLanding({ ...landing, n: landing.n + 1 })}>Replay</button>
      </section>
    </main>
  )
}

render(<Lab />, document.getElementById('app'))
