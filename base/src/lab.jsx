import { render } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { createDialKit, createDialRoot } from 'dialkit/vanilla'
import 'dialkit/vanilla/styles.css'
import '@fontsource-variable/inter'
import './base.css'
import './lab.css'

const courses = [
  { code: 'CSC 225', title: 'Algorithms and Data Structures I' },
  { code: 'CSC 110', title: 'Fundamentals of Programming I' },
  { code: 'MATH 122', title: 'Logic and Foundations' },
  { code: 'SENG 265', title: 'Software Development Methods' },
  { code: 'ADMN 312', title: 'Leading and Managing in Public and Non-Profit Sectors' },
  { code: 'AE 303A', title: 'Introduction to Ceramics Wheel and Hand Techniques' },
  { code: 'ECON 103', title: 'Principles of Microeconomics' },
  { code: 'PSYC 100A', title: 'Introductory Psychology I' },
]

// Every value of the row, as [value, min, max, step]. DialKit's Save changes writes tuned values back here.
const dials = {
  code: { size: [17, 10, 24, 1], line: [20, 12, 32, 1], weight: [550, 100, 900, 10], tracking: [0, -0.05, 0.05, 0.005], grey: [100, 0, 100, 1] },
  gap: [0, -4, 12, 1],
  title: { size: [15, 10, 28, 1], line: [20, 12, 36, 1], weight: [400, 100, 900, 10], tracking: [0, -0.05, 0.05, 0.005], grey: [80, 0, 100, 1] },
  row: { padY: [14, 0, 32, 1], padX: [14, 0, 32, 1], gap: [0, 0, 16, 1] },
  hover: { fill: [4, 0, 20, 1], radius: [10, 0, 28, 1] },
  width: [380, 240, 560, 1],
}

// The panel's values as the CSS variables lab.css reads.
const vars = (v) => ({
  '--code-size': `${v.code.size}px`, '--code-line': `${v.code.line}px`, '--code-weight': v.code.weight,
  '--code-tracking': `${v.code.tracking}em`, '--code-grey': `${v.code.grey}%`,
  '--gap': `${v.gap}px`,
  '--title-size': `${v.title.size}px`, '--title-line': `${v.title.line}px`, '--title-weight': v.title.weight,
  '--title-tracking': `${v.title.tracking}em`, '--title-grey': `${v.title.grey}%`,
  '--pad-y': `${v.row.padY}px`, '--pad-x': `${v.row.padX}px`, '--row-gap': `${v.row.gap}px`,
  '--hover': `${v.hover.fill}%`, '--radius': `${v.hover.radius}px`,
  '--width': `${v.width}px`,
})

function Lab() {
  const list = useRef()

  useEffect(() => {
    const root = createDialRoot({ theme: 'light' })
    const kit = createDialKit('Course row', dials, { id: 'course-row-code-first', persist: true })
    kit.subscribe((v) => Object.entries(vars(v)).forEach(([k, x]) => list.current.style.setProperty(k, x)))
    return () => { kit.destroy(); root.destroy() }
  }, [])

  return (
    <main class="lab">
      <ul class="course-list" ref={list}>
        {courses.map((c) => (
          <li key={c.code}>
            <button class="course-row">
              <span class="course-code">{c.code}</span>
              <span class="course-title">{c.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}

render(<Lab />, document.getElementById('app'))
