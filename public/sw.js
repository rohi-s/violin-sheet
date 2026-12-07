// Offline cache for Violin Sheet + the Capture companion (registered only in
// production builds). Pages: network-first, falling back to the cached copy of
// that same page — so both installed apps open offline. Same-origin assets &
// Google Fonts: stale-while-revalidate. The sync API (/api/) is never cached.

const CACHE = "violin-sheet-v2";
const PAGES = ["/", "/capture.html"];
// Every hashed JS/CSS file of both apps, lazily loaded page chunks included —
// filled in by vite.config.js (swPrecache) at build time; empty in dev.
const BUILD_ASSETS = [];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then(async (c) => {
        await c.addAll([...PAGES, "/manifest.webmanifest", "/capture.webmanifest"]).catch(() => {});
        // one by one: a single failed file must not cost the rest
        await Promise.all(BUILD_ASSETS.map((u) => c.match(u).then((hit) => hit || c.add(u)).catch(() => {})));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => pruneOldBuilds())
      .then(() => self.clients.claim())
  );
});

// Hashed files of older builds would pile up with every deploy: drop the ones
// this build doesn't use (a page still running an old build that needs one
// gets it from the network, or reloads into the new build).
async function pruneOldBuilds() {
  if (!BUILD_ASSETS.length) return;
  const keep = new Set(BUILD_ASSETS);
  const c = await caches.open(CACHE);
  for (const req of await c.keys()) {
    const path = new URL(req.url).pathname;
    if (path.startsWith("/assets/") && !keep.has(path)) await c.delete(req);
  }
}

const pageKey = (url) => (url.pathname === "/index.html" ? "/" : url.pathname);

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin && url.pathname.startsWith("/api/")) return;
  const cacheable = url.origin === self.location.origin || url.host.endsWith("fonts.googleapis.com") || url.host.endsWith("fonts.gstatic.com");
  if (!cacheable) return;

  if (req.mode === "navigate") {
    const key = pageKey(url);
    e.respondWith(
      fetch(req)
        .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); } return res; })
        .catch(async () => (await caches.match(key)) || caches.match("/"))
    );
    return;
  }

  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      const hit = await c.match(req);
      const net = fetch(req)
        .then((res) => { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; })
        .catch(() => hit);
      return hit || net;
    })
  );
});
