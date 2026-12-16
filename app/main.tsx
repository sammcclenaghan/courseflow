import "@fontsource-variable/inter";
import "./base.css";
import { render } from "preact";
import { LocationProvider } from "preact-iso";
import { Shell } from "./shell.tsx";
import { start } from "./store.ts";

start();

// iOS Safari only shows :active (the press states) once the page listens for touches.
addEventListener("touchstart", () => {}, { passive: true });

const app = document.getElementById("app");
if (app)
  render(
    <LocationProvider>
      <Shell />
    </LocationProvider>,
    app,
  );
