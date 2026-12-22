import { render } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { createDialKit, createDialRoot } from 'dialkit/vanilla'
import 'dialkit/vanilla/styles.css'
import '@fontsource-variable/inter'
import './base.css'
import { CourseRow } from './components/course-row.jsx'
import { courses } from './courses.js'
import './sidebar-lab.css'

// Every value of the sidebar, as [value, min, max, step]. DialKit's Save changes writes tuned values back here.
const dials = {
  type: { font: { type: 'select', options: ['Allo', 'Inter'], default: 'Allo' }, roundness: [50, 0, 100, 1] },
  sidebar: { width: [380, 280, 480, 1], padX: [20, 8, 40, 1], padTop: [20, 0, 48, 1], bleed: true, guide: false },
  search: { height: [44, 32, 56, 1], fill: [4, 0, 12, 1], textSize: [16, 13, 18, 1], icon: true, placeholder: 'Search', gap: [12, 0, 32, 1] },
}

// The panel's values as the CSS variables sidebar-lab.css reads.
const FONTS = { Allo: '"Allo"', Inter: '"Inter Variable"' }
const vars = ({ type: t, sidebar: s, search: q }) => ({
  '--font': `${FONTS[t.font]}, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif`, '--rond': t.roundness,
  '--width': `${s.width}px`, '--pad-x': `${s.padX}px`, '--pad-top': `${s.padTop}px`,
  '--bleed': s.bleed ? '-14px' : '0px', '--guide': s.guide ? 'block' : 'none',
  '--search-height': `${q.height}px`, '--search-fill': `${q.fill}%`, '--search-size': `${q.textSize}px`,
  '--icon': q.icon ? 'block' : 'none', '--text-start': q.icon ? '34px' : '14px', '--gap': `${q.gap}px`,
})

// The terms, newest last. Summer arrives once it's fetched.
const TERMS = [{ term: '202609', label: 'Fall 2026' }, { term: '202701', label: 'Spring 2027' }, { term: '202705', label: 'Summer 2027' }]

// Matches a course by title, or by code with spaces ignored ("csc225" finds CSC 225).
const matches = (c, query) => {
  const q = query.trim().toLowerCase()
  return c.title.toLowerCase().includes(q) || c.code.toLowerCase().replaceAll(' ', '').includes(q.replaceAll(' ', ''))
}

function Lab() {
  const lab = useRef()
  const input = useRef()
  const [query, setQuery] = useState('')
  const [term, setTerm] = useState(TERMS[0].term)

  useEffect(() => {
    const root = createDialRoot({ theme: 'light' })
    const kit = createDialKit('Sidebar', dials, { id: 'sidebar-lab', persist: true })
    kit.subscribe((v) => {
      Object.entries(vars(v)).forEach(([k, x]) => lab.current.style.setProperty(k, x))
      input.current.placeholder = v.search.placeholder
    })
    return () => { kit.destroy(); root.destroy() }
  }, [])

  return (
    <main ref={lab}>
      <aside class="sidebar">
        <div class="search">
          <div class="field">
            <svg class="glass" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
              <circle cx="7" cy="7" r="5.25" />
              <path d="M11 11l3.5 3.5" />
            </svg>
            <input type="search" aria-label="Search courses" ref={input} value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
          </div>
          <div class="term">
            <select aria-label="Term" value={term} onChange={(e) => setTerm(e.currentTarget.value)}>
              {TERMS.map((t) => <option key={t.term} value={t.term}>{t.label}</option>)}
            </select>
            <svg class="chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M2.75 4.375 6 7.625l3.25-3.25" />
            </svg>
          </div>
        </div>
        <ul class="course-list">
          {courses.filter((c) => matches(c, query)).map((c) => <CourseRow key={c.code} {...c} />)}
        </ul>
      </aside>
      <div class="guide" />
    </main>
  )
}

render(<Lab />, document.getElementById('app'))
