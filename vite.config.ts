import { createHash } from "node:crypto";
import { cpSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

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

/**
 * The catalogue (public/data) under a name that changes when it does: a build serves it at /assets/data/<hash>/ as
 * well, where public/_headers lets a browser keep it for good, so a returning student asks the network for nothing
 * and a deploy with new data is still seen at once. The plain /data/ stays for tabs opened before a deploy, whose
 * hash is gone (app/data.ts falls back to it). The files every visit needs are fetched alongside the script.
 */
function catalogue(): Plugin {
  const EVERY_VISIT = ["terms.json", "courses/index.json"];
  let root = "/data";
  return {
    name: "catalogue",
    config(_, { command }) {
      if (command !== "build") return;
      const hash = createHash("sha256");
      const files = readdirSync("public/data", { recursive: true }) as string[];
      for (const file of files.filter((f) => f.endsWith(".json")).sort())
        hash.update(file).update(readFileSync(`public/data/${file}`));
      root = `/assets/data/${hash.digest("hex").slice(0, 12)}`;
      return { define: { "import.meta.env.VITE_DATA": JSON.stringify(root) } };
    },
    transformIndexHtml: () =>
      EVERY_VISIT.map((file) => ({
        tag: "link",
        attrs: {
          rel: "preload",
          as: "fetch",
          crossorigin: true,
          href: `${root}/${file}`,
        },
        injectTo: "head",
      })),
    // Once the client is written (dist/client is where the Cloudflare plugin puts it).
    closeBundle() {
      if (root !== "/data" && existsSync("dist/client/data"))
        cpSync("dist/client/data", `dist/client${root}`, { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [
    preact({ reactAliasesEnabled: false }),
    tailwindcss(),
    cloudflare(),
    catalogue(),
  ],
  resolve: { alias: reactOnPreact, dedupe: ["preact"] },
});
