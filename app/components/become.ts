// Phone: the course tapped in the search becomes its tray. The tray is drawn in its own place, then starts as the row,
// its code and name where they were, and grows from there to its own box. That's all that moves: the rest of the search
// page, its field and all, holds still and fades off the week.

const token = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name);
const viewport = (el: Element) =>
  el.querySelector("[data-slot=scroll-area-viewport]");
/** The code and the name, in a row and in the course's title alike. */
const wordsOf = (el: Element) => [
  ...el.querySelectorAll<HTMLElement>("[data-word]"),
];

/** The search page as it was when a course was chosen: its picture, and where the row and its words were. */
export type Page = {
  search: HTMLElement;
  picture: HTMLElement;
  scroll: number;
  row: DOMRect;
  words: DOMRect[];
};

/** Takes the search page down as it stands. Null without the course's row. */
export function capture(search: HTMLElement, code: string): Page | null {
  const row = search.querySelector(`[data-course="${CSS.escape(code)}"]`);
  if (!row) return null;
  return {
    search,
    picture: search.cloneNode(true) as HTMLElement,
    scroll: viewport(search)?.scrollTop ?? 0,
    row: row.getBoundingClientRect(),
    words: wordsOf(row).map((w) => w.getBoundingClientRect()),
  };
}

/** Makes the tray, just drawn, out of the row. */
export function become(
  tray: HTMLElement,
  { search, picture, scroll, row, words }: Page,
) {
  const spring = {
    duration: parseFloat(token("--dur-spring")),
    easing: token("--ease-spring"),
  };
  tray.style.transition = "none"; // it doesn't rise from below: it's here already
  const to = tray.getBoundingClientRect();
  const { borderTopLeftRadius: radius, boxShadow } = getComputedStyle(tray);

  // Each word from where it was in the row, at the row's size (the app's one text size), on the tray as it grows.
  wordsOf(tray).forEach((word, i) => {
    const was = words[i];
    if (!was) return;
    const is = word.getBoundingClientRect();
    const scale =
      parseFloat(getComputedStyle(tray).fontSize) /
      parseFloat(getComputedStyle(word).fontSize);
    word.style.transformOrigin = "0 50%";
    word.animate(
      [
        {
          translate: `${was.left - row.left - (is.left - to.left)}px ${was.top - row.top - (is.top - to.top)}px`,
          scale: scale || 1,
        },
        { translate: "0 0", scale: 1 },
      ],
      spring,
    );
  });

  // Laid out as wide as it will be, so no line wraps anew on the way. What's under the words fades in (index.css).
  tray.dataset.becoming = "";
  const wide = [...tray.children].filter(
    (c): c is HTMLElement =>
      c instanceof HTMLElement && getComputedStyle(c).position !== "absolute",
  );
  for (const c of wide) c.style.width = `${to.width}px`;

  // The height is the tray's own "morph" (tray.tsx), which can take over halfway.
  tray.animate(
    [
      { height: `${row.height}px`, maxHeight: "none" },
      { height: `${to.height}px`, maxHeight: "none" },
    ],
    { id: "morph", ...spring },
  );
  const settled = () => {
    tray.style.transition = "";
    delete tray.dataset.becoming;
    // The foot has faded in with the rest: its own entrance, which that held off, isn't played after it.
    const foot = tray.querySelector("[data-footer]");
    for (const a of foot?.getAnimations() ?? []) a.finish();
    for (const c of wide) c.style.width = "";
  };
  tray
    .animate(
      [
        {
          left: `${row.left}px`,
          right: `${innerWidth - row.right}px`,
          bottom: `${innerHeight - row.bottom}px`,
          borderRadius: token("--radius-lg"),
          boxShadow: "none",
        },
        {
          left: `${to.left}px`,
          right: `${innerWidth - to.right}px`,
          bottom: `${innerHeight - to.bottom}px`,
          borderRadius: radius,
          boxShadow,
        },
      ],
      spring,
    )
    .finished.then(settled, settled);

  // The search page's picture goes where it was, under this one.
  picture.inert = true;
  picture.ariaHidden = "true";
  search.before(picture);
  const port = viewport(picture);
  if (port) port.scrollTop = scroll;
  // Its words first, then the blank it leaves: the list is never read through the week.
  const fade = parseFloat(token("--dur-overlay"));
  for (const c of picture.children)
    c.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: fade * 0.6,
      easing: "ease-out",
      fill: "forwards",
    });
  const faded = () => picture.remove();
  picture
    .animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: fade,
      delay: fade * 0.4,
      easing: "ease-out",
      fill: "forwards",
    })
    .finished.then(faded, faded);
}
