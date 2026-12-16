import { displayCode } from "../../catalog/codes.ts";
import type { Explore, ExploreList } from "../../catalog/explore.ts";
import type { Tile } from "../bento.ts";
import { tint } from "./week.tsx";
import "./bento.css";

const count = (list: ExploreList) => `${list.courses.length} courses`;

// The Explore home: a magazine grid of course tiles in three sizes, with lists as folders between them, then the
// lists that didn't fit as plain rows. One surface: tiles are soft fills, not cards. A course already in your week
// wears its week colour (and says so), the only colour here.
export function Bento({
  tiles,
  more,
  courses,
  colorOf,
}: {
  tiles: Tile[];
  more: ExploreList[];
  courses: Explore["courses"];
  /** A course's colour in your week, if it's there. */
  colorOf: (code: string) => number | undefined;
}) {
  return (
    <>
      <h2 class="tray-head explore-head">
        <b>Explore</b>
      </h2>
      <ul class="bento" aria-label="Explore">
        {tiles.map((tile) => (
          <li
            key={tile.kind === "course" ? tile.code : tile.list.id}
            class={`bento-cell ${tile.size}`}
          >
            {tile.kind === "course" ? (
              <CourseTile
                tile={tile}
                course={courses[tile.code]}
                color={colorOf(tile.code)}
              />
            ) : (
              <a
                class="tile folder"
                href={`/list/${tile.list.id}`}
                aria-label={`${tile.list.title}, ${count(tile.list)}`}
              >
                <b class="tile-title">{tile.list.title}</b>
                {/* A wide folder says what's in it; a small one, how many. */}
                {tile.size === "wide" ? (
                  <span class="tile-about">{tile.list.about}</span>
                ) : (
                  <span class="tile-why">{count(tile.list)}</span>
                )}
              </a>
            )}
          </li>
        ))}
      </ul>
      {more.length > 0 && (
        <>
          <h2 class="bento-label">More lists</h2>
          <ul class="course-list bento-more">
            {more.map((list) => (
              <li key={list.id}>
                <a class="course-row" href={`/list/${list.id}`}>
                  <span class="course-code">{list.title}</span>
                  <span class="course-title">{count(list)}</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function CourseTile({
  tile,
  course,
  color,
}: {
  tile: Extract<Tile, { kind: "course" }>;
  course: Explore["courses"][string] | undefined;
  color: number | undefined;
}) {
  const mine = color !== undefined;
  return (
    <a
      class="tile course"
      href={`/course/${tile.code}`}
      data-mine={mine}
      style={mine ? tint(color) : undefined}
    >
      <b class="tile-code">{displayCode(tile.code)}</b>
      <span class="tile-name">{course?.title}</span>
      {tile.size !== "small" && course?.blurb && (
        <span class="tile-blurb">{course.blurb}</span>
      )}
      {(mine || tile.size !== "small") && (
        <span class="tile-why">{mine ? "In your week" : tile.list.title}</span>
      )}
    </a>
  );
}
