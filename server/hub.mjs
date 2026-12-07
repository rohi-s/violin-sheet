// Sync hub: the laptop-side store that the phone companion and every copy of
// the app push recordings/photos to, so they all converge on one timeline.
//
// Files live in a plain folder (default ~/ViolinSheet): media/<id>.<ext> plus
// index.json (metadata, incl. deletion tombstones) and hub.json (pairing key).
// Requests from loopback (the laptop itself, or a phone through `adb reverse`)
// are trusted; anything else must send the pairing key in `x-hub-key`, which a
// phone learns the first time it connects over USB.
//
// Sync rule: last writer wins per item, by `updatedAt`. Deletes are tombstones
// so a deletion on one device propagates instead of being re-downloaded.

import { createReadStream, createWriteStream, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";
import http from "node:http";
import https from "node:https";
import { homedir, hostname, networkInterfaces } from "node:os";
import { randomBytes } from "node:crypto";
import { mergeDocs, emptyDoc } from "../src/sheet/lib/progressSync.js";

export const DEFAULT_HUB_DIR = process.env.VIOLIN_HUB_DIR || join(homedir(), "ViolinSheet");
const ID_RE = /^[A-Za-z0-9_.-]{1,100}$/;
const MAX_BLOB = 2 * 1024 * 1024 * 1024; // 2 GB — phone videos can be large
const MAX_META = 2 * 1024 * 1024;
const MAX_PROGRESS = 8 * 1024 * 1024;
const TOMBSTONE_KEEP = ["id", "kind", "createdAt", "updatedAt", "deleted", "title"];

const EXT = {
  "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/mpeg": "mp3", "audio/wav": "wav", "audio/x-wav": "wav",
  "audio/aac": "aac", "audio/3gpp": "3gp", "audio/amr": "amr", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
  "image/heic": "heic", "image/gif": "gif", "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov", "video/3gpp": "3gp",
};
export const extForMime = (mime = "") => EXT[mime.split(";")[0].trim().toLowerCase()] || "bin";

function readJson(path, fallback) {
  try { return JSON.parse(readFileSync(path, "utf8")); } catch { return fallback; }
}
function writeJsonAtomic(path, value) {
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(value, null, 1));
  renameSync(tmp, path);
}

export function isLoopback(req) {
  const a = req.socket?.remoteAddress || "";
  return a === "127.0.0.1" || a === "::1" || a === "::ffff:127.0.0.1";
}

export function lanUrls(port) {
  const out = [];
  for (const list of Object.values(networkInterfaces())) {
    for (const ni of list || []) {
      if (ni.family === "IPv4" && !ni.internal) out.push(`http://${ni.address}:${port}`);
    }
  }
  return out;
}

/** Sanitise an incoming metadata object (or null if unusable). */
export function cleanMeta(id, body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  if (body.id !== id) return null;
  const updatedAt = Number(body.updatedAt || body.createdAt);
  const createdAt = Number(body.createdAt || updatedAt);
  if (!Number.isFinite(updatedAt) || !Number.isFinite(createdAt)) return null;
  const meta = { ...body, id, createdAt, updatedAt };
  if (meta.deleted) {
    const t = {};
    for (const k of TOMBSTONE_KEEP) if (meta[k] !== undefined) t[k] = meta[k];
    t.deleted = true;
    return t;
  }
  delete meta.hasBlob;
  return meta;
}

/**
 * @param {{dir?: string, port?: number|null}} opts  port: set when the server
 *   is reachable over the LAN, so /info can tell phones the Wi-Fi address.
 * @returns {{ handle(req, res, next?): void, dir: string, key: string }}
 */
export function createHub({ dir = DEFAULT_HUB_DIR, port = null } = {}) {
  const mediaDir = join(dir, "media");
  mkdirSync(mediaDir, { recursive: true });
  const indexPath = join(dir, "index.json");
  const progressPath = join(dir, "progress.json");
  let progressChain = Promise.resolve();
  const configPath = join(dir, "hub.json");

  let config = readJson(configPath, null);
  if (!config?.key) {
    config = { key: randomBytes(12).toString("hex"), createdAt: Date.now() };
    writeJsonAtomic(configPath, config);
  }

  // The index is re-read for every request: it is small, and a dev server and
  // the standalone hub may both be running against the same folder.
  const load = () => {
    const idx = readJson(indexPath, null) || {};
    return { items: idx.items || {}, blobs: idx.blobs || {} };
  };
  let chain = Promise.resolve();
  const mutate = (fn) => {
    const run = chain.then(() => {
      const idx = load();
      const out = fn(idx);
      writeJsonAtomic(indexPath, idx);
      return out;
    });
    chain = run.catch(() => {});
    return run;
  };

  const cors = (res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, PUT, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "content-type, x-hub-key");
    res.setHeader("Access-Control-Max-Age", "600");
  };
  const json = (res, code, body) => {
    res.statusCode = code;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(body));
  };
  const readBody = (req, limit) => new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error("body too large"), { code: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });

  const listItems = (idx) => Object.values(idx.items).map((m) => ({ ...m, hasBlob: !!idx.blobs[m.id] }));

  // ---- Live mic link (in memory only) ----
  // A phone "lends its mic": it detects pitch itself and POSTs small batches of
  // frames; every device listening (a computer running a trainer or the tuner)
  // gets them over a Server-Sent-Events stream. Nothing is stored.
  const live = { listeners: new Map(), mics: new Map() };
  const sse = (res, event, data) => { try { res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); } catch { /* closed */ } };
  const micList = () => [...live.mics.values()].map(({ sid, dev, name, last }) => ({ sid, dev, name, last }));
  const listenerList = () => [...live.listeners.values()].map(({ id, dev, name, since }) => ({ id, dev, name, since }));
  const broadcast = (event, data) => { for (const l of live.listeners.values()) sse(l.res, event, data); };
  let liveTimer = null;
  const liveTick = () => {
    const now = Date.now();
    for (const [sid, m] of live.mics) {
      if (now - m.last > 5000) { live.mics.delete(sid); broadcast("mic", { sid, name: m.name, dev: m.dev, on: false }); }
    }
    for (const l of live.listeners.values()) { try { l.res.write(": ping\n\n"); } catch { /* closed */ } }
    if (!live.listeners.size && !live.mics.size) { clearInterval(liveTimer); liveTimer = null; }
  };
  const ensureLiveTimer = () => { if (!liveTimer) { liveTimer = setInterval(liveTick, 8000); liveTimer.unref?.(); } };
  const clip = (s, n) => String(s ?? "").slice(0, n);

  async function liveRoute(req, res, parts, url) {
    const what = parts[1];
    if (what === "listen" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive", "X-Accel-Buffering": "no" });
      res.flushHeaders?.();
      const id = randomBytes(6).toString("hex");
      live.listeners.set(id, { id, res, dev: clip(url.searchParams.get("dev"), 64), name: clip(url.searchParams.get("name") || "computer", 40), since: Date.now() });
      res.write("retry: 1500\n\n");
      sse(res, "hello", { id, mics: micList() });
      ensureLiveTimer();
      req.on("close", () => live.listeners.delete(id));
      return;
    }
    if (what === "state" && req.method === "GET") return json(res, 200, { ok: true, listeners: listenerList(), mics: micList() });
    if ((what === "frames" || what === "mic") && req.method === "POST") {
      let body;
      try { body = JSON.parse((await readBody(req, 64 * 1024)).toString("utf8")); } catch { return json(res, 400, { ok: false, error: "bad json" }); }
      const sid = clip(body?.mic?.sid, 64);
      if (!sid) return json(res, 400, { ok: false, error: "mic.sid required" });
      if (what === "mic" && body.on === false) {
        const m = live.mics.get(sid);
        if (m) { live.mics.delete(sid); broadcast("mic", { sid, name: m.name, dev: m.dev, on: false }); }
        return json(res, 200, { ok: true });
      }
      const frames = (Array.isArray(body.f) ? body.f : []).slice(0, 200)
        .filter((x) => Array.isArray(x) && x.length >= 4 && x.every((v) => typeof v === "number" && Number.isFinite(v)))
        .map((x) => x.slice(0, 4));
      const isNew = !live.mics.has(sid);
      const m = { sid, dev: clip(body.mic.dev, 64), name: clip(body.mic.name || "phone", 40), last: Date.now() };
      live.mics.set(sid, m);
      ensureLiveTimer();
      if (isNew) broadcast("mic", { sid, name: m.name, dev: m.dev, on: true });
      if (frames.length) broadcast("f", { sid, dev: m.dev, f: frames });
      return json(res, 200, { ok: true, listeners: listenerList().filter((l) => l.dev !== m.dev) });
    }
    return json(res, 404, { ok: false, error: "not found" });
  }

  async function route(req, res) {
    cors(res);
    if (req.method === "OPTIONS") { res.statusCode = 204; res.end(); return; }
    const url = new URL(req.url, "http://hub");
    const parts = url.pathname.replace(/^\/api\/hub\/?/, "").split("/").filter(Boolean);
    const local = isLoopback(req);
    const authed = local || req.headers["x-hub-key"] === config.key || url.searchParams.get("key") === config.key;

    if (parts[0] === "info" && req.method === "GET") {
      const idx = load();
      return json(res, 200, {
        ok: true, app: "violin-sheet-hub", version: 1, name: hostname(), authed,
        count: Object.values(idx.items).filter((m) => !m.deleted).length,
        ...(local ? { key: config.key, dir } : {}),
        urls: port ? lanUrls(port) : [],
      });
    }
    if (!authed) return json(res, 401, { ok: false, error: "pairing key required — connect once over USB, or enter the key shown in the laptop app's Settings" });

    if (parts[0] === "live") return liveRoute(req, res, parts, url);

    // Progress (ticks, BPMs, notes, practice time…): the client sends its document,
    // the hub merges it into its own and returns the result for the client to adopt.
    if (parts[0] === "progress" && parts.length === 1) {
      if (req.method === "GET") return json(res, 200, { ok: true, doc: readJson(progressPath, null) || emptyDoc() });
      if (req.method === "PUT") {
        let body;
        try { body = JSON.parse((await readBody(req, MAX_PROGRESS)).toString("utf8")); } catch (e) {
          return json(res, e.code === 413 ? 413 : 400, { ok: false, error: e.code === 413 ? "too large" : "bad json" });
        }
        if (!body?.doc || typeof body.doc !== "object") return json(res, 400, { ok: false, error: "doc required" });
        const run = progressChain.then(() => {
          const merged = mergeDocs(readJson(progressPath, null) || emptyDoc(), body.doc);
          writeJsonAtomic(progressPath, merged);
          return merged;
        });
        progressChain = run.catch(() => {});
        return json(res, 200, { ok: true, doc: await run });
      }
      return json(res, 405, { ok: false, error: "method" });
    }

    if (parts[0] !== "media") return json(res, 404, { ok: false, error: "not found" });

    // GET /media → all items incl. tombstones
    if (parts.length === 1 && req.method === "GET") return json(res, 200, { ok: true, items: listItems(load()) });

    const id = parts[1];
    if (!ID_RE.test(id || "")) return json(res, 400, { ok: false, error: "bad id" });

    // blob
    if (parts[2] === "blob") {
      if (req.method === "GET") {
        const b = load().blobs[id];
        if (!b) return json(res, 404, { ok: false, error: "no blob" });
        const path = join(mediaDir, b.file);
        let size;
        try { size = statSync(path).size; } catch { return json(res, 404, { ok: false, error: "blob file missing" }); }
        res.statusCode = 200;
        res.setHeader("Content-Type", b.mime || "application/octet-stream");
        res.setHeader("Content-Length", String(size));
        res.setHeader("Cache-Control", "no-store");
        createReadStream(path).pipe(res);
        return;
      }
      if (req.method === "PUT") {
        const mime = String(req.headers["content-type"] || "application/octet-stream");
        const declared = Number(req.headers["content-length"] || 0);
        if (declared > MAX_BLOB) return json(res, 413, { ok: false, error: "too large" });
        const file = `${id}.${extForMime(mime)}`;
        const tmp = join(mediaDir, `.${file}.${process.pid}.part`);
        let size = 0;
        await new Promise((resolve, reject) => {
          const out = createWriteStream(tmp);
          req.on("data", (c) => {
            size += c.length;
            if (size > MAX_BLOB) { req.destroy(); out.destroy(); reject(Object.assign(new Error("too large"), { code: 413 })); }
          });
          req.on("error", reject);
          out.on("error", reject);
          out.on("finish", resolve);
          req.pipe(out);
        }).catch((e) => { try { unlinkSync(tmp); } catch { /* gone */ } throw e; });
        // A tombstone means the item was deleted elsewhere: don't resurrect its media.
        const stored = await mutate((idx) => {
          if (idx.items[id]?.deleted) { try { unlinkSync(tmp); } catch { /* gone */ } return false; }
          const prev = idx.blobs[id];
          renameSync(tmp, join(mediaDir, file));
          if (prev && prev.file !== file) { try { unlinkSync(join(mediaDir, prev.file)); } catch { /* gone */ } }
          idx.blobs[id] = { file, mime, size };
          return true;
        });
        return json(res, stored ? 200 : 409, { ok: stored, size, ...(stored ? {} : { error: "item was deleted" }) });
      }
      return json(res, 405, { ok: false, error: "method" });
    }

    // meta
    if (parts.length === 2 && req.method === "GET") {
      const idx = load();
      const m = idx.items[id];
      return m ? json(res, 200, { ok: true, item: { ...m, hasBlob: !!idx.blobs[id] } }) : json(res, 404, { ok: false, error: "not found" });
    }
    if (parts.length === 2 && req.method === "PUT") {
      let body;
      try { body = JSON.parse((await readBody(req, MAX_META)).toString("utf8")); } catch (e) {
        return json(res, e.code === 413 ? 413 : 400, { ok: false, error: e.code === 413 ? "meta too large" : "bad json" });
      }
      const meta = cleanMeta(id, body);
      if (!meta) return json(res, 400, { ok: false, error: "invalid meta" });
      const result = await mutate((idx) => {
        const cur = idx.items[id];
        if (cur && cur.updatedAt >= meta.updatedAt) return { item: cur, stale: true };
        idx.items[id] = meta;
        if (meta.deleted && idx.blobs[id]) {
          try { unlinkSync(join(mediaDir, idx.blobs[id].file)); } catch { /* gone */ }
          delete idx.blobs[id];
        }
        return { item: meta, stale: false };
      });
      return json(res, 200, { ok: true, ...result, item: { ...result.item, hasBlob: !!load().blobs[id] } });
    }
    return json(res, 405, { ok: false, error: "method" });
  }

  function handle(req, res, next) {
    if (!req.url?.startsWith("/api/hub")) { if (next) next(); else json(res, 404, { ok: false }); return; }
    route(req, res).catch((e) => {
      if (!res.headersSent) json(res, e.code === 413 ? 413 : 500, { ok: false, error: e.message });
      else res.end();
    });
  }

  return { handle, dir, key: config.key };
}

/** Forward /api/hub/* to another hub (e.g. the always-on home server), adding its pairing key. */
export function hubProxy(remote, key) {
  const target = new URL(remote);
  const lib = target.protocol === "https:" ? https : http;
  return (req, res, next) => {
    if (!req.url?.startsWith("/api/hub")) { if (next) next(); return; }
    const headers = { ...req.headers, host: target.host };
    delete headers.origin;
    delete headers.referer;
    delete headers.connection;
    if (key) headers["x-hub-key"] = key;
    // A device pairing through this machine over USB/loopback learns the remote's
    // key too, so it can later sync with the remote directly (Wi-Fi, Tailscale).
    const pairing = req.method === "GET" && req.url.startsWith("/api/hub/info") && isLoopback(req) && key;
    const up = lib.request({ protocol: target.protocol, hostname: target.hostname, port: target.port, path: req.url, method: req.method, headers, timeout: 20000 }, (r) => {
      if (!pairing) { res.writeHead(r.statusCode || 502, r.headers); r.pipe(res); return; }
      const chunks = [];
      r.on("data", (c) => chunks.push(c));
      r.on("end", () => {
        let body = Buffer.concat(chunks).toString("utf8");
        try { const j = JSON.parse(body); if (j?.app === "violin-sheet-hub") body = JSON.stringify({ ...j, key }); } catch { /* pass through */ }
        res.writeHead(r.statusCode || 502, { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" });
        res.end(body);
      });
    });
    up.on("timeout", () => up.destroy(new Error("timed out")));
    up.on("error", (e) => {
      if (res.headersSent) { res.end(); return; }
      res.statusCode = 502;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ ok: false, error: `hub at ${target.host} unreachable: ${e.message}` }));
    });
    req.pipe(up);
  };
}

/** Hub settings for the dev server: hub.config.json { remote, key } or VIOLIN_HUB_REMOTE / VIOLIN_HUB_KEY. */
export function loadHubConfig(root) {
  const file = readJson(join(root, "hub.config.json"), {}) || {};
  const remote = process.env.VIOLIN_HUB_REMOTE ?? file.remote ?? "";
  return { remote, key: process.env.VIOLIN_HUB_KEY ?? file.key ?? "" };
}

/**
 * Vite plugin: the dev and preview servers answer /api/hub too — by proxying
 * to `remote` when one is configured, otherwise from the local hub folder.
 */
export function hubVitePlugin(opts = {}) {
  let handler = null;
  const get = () => (handler ||= opts.remote ? hubProxy(opts.remote, opts.key) : createHub(opts).handle);
  return {
    name: "violin-sheet-hub",
    configureServer(server) { server.middlewares.use((req, res, next) => get()(req, res, next)); },
    configurePreviewServer(server) { server.middlewares.use((req, res, next) => get()(req, res, next)); },
  };
}
