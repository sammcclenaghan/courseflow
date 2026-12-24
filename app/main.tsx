import "./index.css";
import { render } from "preact";
import { App, PHONE } from "./app.tsx";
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

// The Tint theme editor (gui/): a design-time tool, in dev only and never in the build. Its floating button would sit
// on the phone sheet; it's for wide screens.
if (import.meta.env.DEV && !matchMedia(PHONE).matches)
  import("../gui/tint-editor.js").then((m) => m.mount());
