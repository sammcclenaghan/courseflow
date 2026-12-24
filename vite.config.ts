import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

const at = (id: string) => fileURLToPath(import.meta.resolve(id));

/**
 * The UI primitives (Base UI) are written for React; here they run on preact/compat. The paths are absolute because
 * that package lives in the package manager's store, where a bare "preact/compat" doesn't resolve. vitest.config.ts
 * uses the same list.
 */
export const compat = at("preact/compat");
export const reactOnPreact = [
  {
    find: /^react\/jsx-(dev-)?runtime$/,
    replacement: at("preact/jsx-runtime"),
  },
  { find: /^react-dom\/client$/, replacement: at("preact/compat/client") },
  { find: /^react(-dom)?$/, replacement: compat },
];

export default defineConfig({
  plugins: [
    preact({ reactAliasesEnabled: false }),
    tailwindcss(),
    cloudflare(),
  ],
  resolve: { alias: reactOnPreact, dedupe: ["preact"] },
});
