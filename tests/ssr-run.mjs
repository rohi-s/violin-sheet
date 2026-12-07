// Builds an SSR test entry into a per-process folder (so parallel test runs
// can't clobber each other's bundles), imports it and prints run()'s result.
// Usage: node tests/ssr-run.mjs tests/sheet-ssr.jsx
import { build } from "vite";
import { rm } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const entry = process.argv[2];
if (!entry) throw new Error("usage: node tests/ssr-run.mjs <entry.jsx>");
const outDir = resolve(".ssr-out", `run-${process.pid}`);
try {
  await build({ logLevel: "error", build: { ssr: entry, outDir, emptyOutDir: true } });
  const mod = await import(pathToFileURL(resolve(outDir, basename(entry).replace(/\.[jt]sx?$/, ".js"))).href);
  console.log(await mod.run());
} finally {
  await rm(outDir, { recursive: true, force: true });
}
