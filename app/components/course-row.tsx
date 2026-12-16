import { displayCode } from "../../catalog/codes.ts";
import "./course-row.css";

// A course in a list: its code to scan for, its name under it. Goes inside a <ul class="course-list">.
// `code` as stored ("CSC225"); shown as "CSC 225". With `href` it's a link (preact-iso routes it), else a button.
export function CourseRow({
  code,
  title,
  href,
  onClick,
}: {
  code: string;
  title: string;
  href?: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <span class="course-code">{displayCode(code)}</span>
      <span class="course-title">{title}</span>
    </>
  );
  return (
    <li>
      {href ? (
        <a class="course-row" href={href} onClick={onClick} data-code={code}>
          {inner}
        </a>
      ) : (
        <button
          type="button"
          class="course-row"
          onClick={onClick}
          data-code={code}
        >
          {inner}
        </button>
      )}
    </li>
  );
}
