import './rows.css'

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

function List({ v, codeFirst }) {
  return (
    <ul class={`${v}-list`}>
      {courses.map((c) => (
        <li key={c.code}>
          <button class={`${v}-row`}>
            {codeFirst && <span class={`${v}-code`}>{c.code}</span>}
            <span class={`${v}-title`}>{c.title}</span>
            {!codeFirst && <span class={`${v}-code`}>{c.code}</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}

const variants = [
  { v: 'a', label: 'A · Amie' },
  { v: 'b', label: 'B · Family' },
  { v: 'c', label: 'C · Compact' },
  { v: 'd', label: 'D · Code first', codeFirst: true },
]

export function Rows() {
  return (
    <div class="rows">
      {variants.map(({ v, label, codeFirst }) => (
        <section key={v} class="rows-col">
          <p class="rows-label">{label}</p>
          <List v={v} codeFirst={codeFirst} />
        </section>
      ))}
    </div>
  )
}
