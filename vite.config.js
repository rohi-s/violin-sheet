import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { hubVitePlugin, loadHubConfig } from "./server/hub.mjs";

const host = process.env.TAURI_DEV_HOST;

// The service worker (public/sw.js) precaches every JS/CSS file the Violin Sheet
// and Capture pages can load — their lazily loaded page chunks included — so an
// installed app opens any page offline after one online visit. The list goes
// into the built sw.js in place of `const BUILD_ASSETS = [];`; a new list means a
// new sw.js, which makes browsers install the update.
function swPrecache() {
  let outDir = "";
  let ssr = false;
  return {
    name: "violin-sw-precache",
    apply: "build",
    configResolved(c) {
      outDir = resolve(c.root, c.build.outDir);
      ssr = !!c.build.ssr;
    },
    writeBundle(_, bundle) {
      const sw = resolve(outDir, "sw.js");
      if (ssr || !existsSync(sw)) return;
      const files = new Set();
      const visit = (name) => {
        const c = bundle[name];
        if (!c || files.has(name)) return;
        files.add(name);
        if (c.type !== "chunk") return;
        for (const f of [...(c.viteMetadata?.importedCss || []), ...(c.viteMetadata?.importedAssets || [])]) files.add(f);
        for (const i of [...c.imports, ...c.dynamicImports]) visit(i);
      };
      for (const [name, c] of Object.entries(bundle)) {
        if (c.type === "chunk" && c.isEntry && (c.name === "main" || c.name === "capture")) visit(name);
      }
      const list = [...files].filter((f) => /\.(js|css|woff2?|svg|png|webp)$/.test(f)).sort().map((f) => `/${f}`);
      const src = readFileSync(sw, "utf8");
      const out = src.replace(/^const BUILD_ASSETS = \[\];.*$/m, `const BUILD_ASSETS = ${JSON.stringify(list)};`);
      if (out === src) this.warn("public/sw.js has no `const BUILD_ASSETS = [];` line — nothing precached");
      else writeFileSync(sw, out);
    },
  };
}

// https://vite.dev/config/
export default defineConfig(async () => ({
  // hubVitePlugin: dev/preview servers also answer /api/hub — proxied to the
  // always-on home server when hub.config.json says so, else a local folder.
  plugins: [react(), hubVitePlugin(loadHubConfig(__dirname)), swPrecache()],

  // Pages: the Violin Sheet (main app), the phone capture companion, and the
  // paused riyaz detector (labs). The Violin Sheet loads each page as its own
  // chunk (SheetApp.jsx); React gets a chunk of its own, shared by all three
  // pages, whose hash survives app deploys.
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        capture: resolve(__dirname, "capture.html"),
        riyaz: resolve(__dirname, "riyaz.html"),
      },
      output: {
        manualChunks(id) {
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react";
          return undefined;
        },
      },
    },
  },

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent Vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. tell Vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },
}));
