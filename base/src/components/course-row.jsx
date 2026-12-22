import './course-row.css'

// A course in a list: its code to scan for, its name under it. Goes inside a <ul class="course-list">.
export function CourseRow({ code, title, onClick }) {
  return (
    <li>
      <button type="button" class="course-row" onClick={onClick}>
        <span class="course-code">{code}</span>
        <span class="course-title">{title}</span>
      </button>
    </li>
  )
}
