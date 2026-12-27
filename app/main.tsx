import "./index.css";
import { render } from "preact";
import { App } from "./app.tsx";
import { warmSearch } from "./courses.ts";
import { start } from "./store.ts";

start();

// iOS Safari only shows :active press states once the page listens for touches.
document.addEventListener("touchstart", () => {}, { passive: true });
// The app fills the screen and never scrolls the page itself; iOS does when it reveals a focused field. Undo that.
addEventListener("scroll", () => {
  if (scrollY || scrollX) scrollTo(0, 0);
});

const app = document.getElementById("app");
if (app) render(<App />, app);

// Searching is what the app is for, so what it needs beyond the first screen (courses.ts) is fetched and indexed once
// the page is idle: left to the search field's first focus, that work lands on the search page opening (an 88ms
// stall on a mid-range phone). Safari has no idle callback; two seconds is past the first load there.
const idle =
  window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 2000));
idle(() => warmSearch());
