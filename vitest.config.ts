import { configDefaults, defineConfig } from "vitest/config";
import { reactOnPreact } from "./vite.config.ts";

// Separate from vite.config.ts so tests run in plain Node, without the
// Cloudflare and Preact plugins. Agent worktrees under .claude/ hold copies of
// the repo, so their tests aren't ours.
export default defineConfig({
  resolve: { alias: reactOnPreact },
  test: { exclude: [...configDefaults.exclude, ".claude/**"] },
});
