// `npm run hub` — serves the built app (dist/) and the sync hub on one port,
// on all interfaces so a phone can reach it over USB (adb reverse) or Wi-Fi.
//   PORT (default 5173) · HOST (default 0.0.0.0) · VIOLIN_HUB_DIR (default ~/ViolinSheet)

import http from "node:http";
import { createReadStream, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHub, hubProxy, lanUrls, loadHubConfig } from "./hub.mjs";

const PORT = Number(process.env.PORT || 5173);
const HOST = process.env.HOST || "0.0.0.0";
const DIST = resolve(fileURLToPath(new URL("../dist", import.meta.url)));

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".jpg": "image/jpeg",
  ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2", ".wasm": "application/wasm", ".txt": "text/plain",
};

// With hub.config.json { remote } (the laptop), sync is forwarded to the
// always-on hub; without it (the home server itself) this process is the hub.
const cfg = loadHubConfig(resolve(fileURLToPath(new URL("..", import.meta.url))));
const hub = cfg.remote ? { handle: hubProxy(cfg.remote, cfg.key), dir: `forwarded to ${cfg.remote}`, key: cfg.key } : createHub({ port: HOST === "127.0.0.1" ? null : PORT });

function serveStatic(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") { res.statusCode = 405; res.end(); return; }
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path.endsWith("/")) path += "index.html";
  const file = normalize(join(DIST, path));
  if (!file.startsWith(DIST)) { res.statusCode = 403; res.end(); return; }
  let st;
  try { st = statSync(file); } catch { st = null; }
  if (!st || !st.isFile()) { res.statusCode = 404; res.setHeader("Content-Type", "text/plain"); res.end("Not found"); return; }
  const ext = extname(file);
  res.setHeader("Content-Type", TYPES[ext] || "application/octet-stream");
  res.setHeader("Content-Length", String(st.size));
  // Hashed bundles never change; pages, the service worker and manifests must revalidate.
  res.setHeader("Cache-Control", path.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache");
  if (req.method === "HEAD") { res.end(); return; }
  createReadStream(file).pipe(res);
}

const server = http.createServer((req, res) => {
  if (req.url.startsWith("/api/hub")) hub.handle(req, res);
  else serveStatic(req, res);
});

server.listen(PORT, HOST, () => {
  const lan = HOST === "127.0.0.1" ? [] : lanUrls(PORT);
  console.log(`\nViolin Sheet hub — media folder: ${hub.dir}`);
  console.log(`  Laptop:          http://localhost:${PORT}`);
  console.log(`  Phone over USB:  adb reverse tcp:${PORT} tcp:${PORT}  →  http://localhost:${PORT}/capture.html`);
  for (const u of lan) console.log(`  Phone on Wi-Fi:  ${u}/capture.html   (pairing key: ${hub.key})`);
  console.log("");
});
