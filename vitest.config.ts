import { configDefaults, defineConfig } from "vitest/config";
import { reactOnPreact } from "./vite.config.ts";

// Separate from vite.config.ts so tests run in plain Node, without the
// Cloudflare and Preact plugins. Agent worktrees under .claude/ hold copies of
// the repo, so their tests aren't ours.
//
// Component tests (*.test.tsx) ask for a DOM themselves, with `@vitest-environment jsdom` on their first line; the
// rest stay in Node. For them the React-written primitives must run on Preact, as they do in the app:
// - they're inlined (run through Vite), or Node would load them as they are, past the alias, on the real React their
//   package brings along;
// - Base UI reads stores through the CommonJS `use-sync-external-store/shim`, which Node would again hand the real
//   React. On React 18 and up that shim is React's own useSyncExternalStore, so here it is preact/compat's.
//   (Its `/with-selector` is only called on React 17, which preact/compat doesn't claim to be.)
const compat = reactOnPreact.at(-1)?.replacement ?? "preact/compat";
export default defineConfig({
  resolve: {
    alias: [
      ...reactOnPreact,
      { find: /^use-sync-external-store\/shim$/, replacement: compat },
    ],
  },
  test: {
    exclude: [...configDefaults.exclude, ".claude/**"],
    server: {
      deps: { inline: [/@base-ui\//, /@floating-ui\//, /@phosphor-icons\//] },
    },
  },
});
