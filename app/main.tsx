import "./index.css";
import { render } from "preact";
import { App } from "./app.tsx";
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
