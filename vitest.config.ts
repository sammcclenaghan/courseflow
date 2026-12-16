import { configDefaults, defineConfig } from "vitest/config";

// Separate from vite.config.ts so tests run in plain Node, without the
// Cloudflare and Preact plugins. Agent worktrees under .claude/ hold copies of
// the repo, so their tests aren't ours.
export default defineConfig({
  test: { exclude: [...configDefaults.exclude, ".claude/**"] },
});
