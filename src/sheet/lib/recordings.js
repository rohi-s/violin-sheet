// Media library storage (recordings, photos, videos): IndexedDB with two
// stores — `meta` (small, listed often) and `blobs` (the media itself,
// fetched only to play/view/download). Shared by the main app and the phone
// companion (same origin → same database).
//
// Sync bookkeeping (see lib/hub.js): every user edit bumps `updatedAt`;
// deletes leave a small tombstone so they propagate to other devices; items
// received from the hub carry `syncedAt` = the version both sides agree on.

import { useEffect, useState } from "react";

const DB = "violin-sheet";
const VERSION = 1;
let dbPromise = null;
const listeners = new Set();
/** origin: "user" (an edit on this device) | "sync" (applied from the hub) */
const notify = (origin = "user") => listeners.forEach((fn) => fn(origin));

function open() {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB unavailable"));
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "id" });
        if (!db.objectStoreNames.contains("blobs")) db.createObjectStore("blobs", { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function tx(stores, mode, fn) {
  return open().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(stores, mode);
    let result;
    Promise.resolve(fn(t)).then((r) => { result = r; });
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error("transaction aborted"));
  }));
}

const reqP = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });

export const DEVICE = typeof navigator !== "undefined" && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || "") ? "phone" : "laptop";

function newId(prefix) {
  let rnd = "";
  try {
    const a = new Uint8Array(5);
    crypto.getRandomValues(a);
    rnd = Array.from(a, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 8);
  } catch {
    rnd = Math.random().toString(36).slice(2, 10);
  }
  return `${prefix}-${Date.now()}-${rnd}`;
}

/**
 * Save new media. meta: { kind: "audio"|"photo"|"video", title, linkedId, linkedKind,
 * linkedTitle, bpm, durationSec, mime, peaks, thumb, width, height, tag, rating, createdAt? }
 */
export async function addRecording(blob, meta) {
  const kind = meta.kind || "audio";
  const id = newId(kind === "audio" ? "rec" : kind);
  const now = Date.now();
  const record = { id, kind, createdAt: now, starred: false, notes: "", size: blob.size, mime: blob.type || meta.mime, device: DEVICE, ...meta, updatedAt: now };
  await tx(["meta", "blobs"], "readwrite", (t) => {
    t.objectStore("meta").put(record);
    t.objectStore("blobs").put({ id, blob });
  });
  requestPersist();
  notify();
  return record;
}
export const addMedia = addRecording;

const live = (m) => !m.deleted;
const byNewest = (a, b) => b.createdAt - a.createdAt;

/** Visible items (no tombstones), newest first. */
export async function listRecordings() {
  try {
    const all = await tx(["meta"], "readonly", (t) => reqP(t.objectStore("meta").getAll()));
    return (all || []).filter(live).map((m) => ({ kind: "audio", ...m })).sort(byNewest);
  } catch {
    return [];
  }
}

/** Everything including tombstones — for sync. */
export async function listAllMeta() {
  return (await tx(["meta"], "readonly", (t) => reqP(t.objectStore("meta").getAll()))) || [];
}

// Media on demand: items synced from another device may exist here as
// metadata only (`remote: true` — title, thumbnail, waveform). Their file is
// fetched from the hub the first time it's needed (lib/hub.js registers the
// fetcher) and kept locally after that.
let remoteFetcher = null;
const inflight = new Map();
export const setRemoteBlobFetcher = (fn) => { remoteFetcher = fn; };

/** The file if it's on this device (never touches the network). */
export async function getLocalBlob(id) {
  const row = await tx(["blobs"], "readonly", (t) => reqP(t.objectStore("blobs").get(id)));
  return row?.blob || null;
}

/** The file, fetching it from the hub (and keeping it) if this device only has the metadata. */
export async function getBlob(id) {
  const local = await getLocalBlob(id);
  if (local || !remoteFetcher) return local;
  if (inflight.has(id)) return inflight.get(id);
  const p = (async () => {
    const blob = await remoteFetcher(id);
    if (!blob) return null;
    await tx(["meta", "blobs"], "readwrite", async (t) => {
      const cur = await reqP(t.objectStore("meta").get(id));
      if (!cur || cur.deleted) return;
      t.objectStore("blobs").put({ id, blob });
      t.objectStore("meta").put({ ...cur, remote: false });
    });
    notify("sync");
    return blob;
  })().finally(() => inflight.delete(id));
  inflight.set(id, p);
  return p;
}

export async function updateRecording(id, patch) {
  await tx(["meta"], "readwrite", async (t) => {
    const store = t.objectStore("meta");
    const cur = await reqP(store.get(id));
    if (cur && !cur.deleted) store.put({ ...cur, ...patch, updatedAt: Math.max(Date.now(), (cur.updatedAt || 0) + 1) });
  });
  notify();
}

export async function deleteRecording(id) {
  await tx(["meta", "blobs"], "readwrite", async (t) => {
    const store = t.objectStore("meta");
    const cur = await reqP(store.get(id));
    if (cur) {
      store.put({ id, kind: cur.kind || "audio", createdAt: cur.createdAt, title: cur.title, deleted: true,
        updatedAt: Math.max(Date.now(), (cur.updatedAt || 0) + 1), syncedAt: cur.syncedAt });
    }
    t.objectStore("blobs").delete(id);
  });
  notify();
}

/** Apply a version received from the hub (blob optional; a tombstone removes the media). */
export async function putFromHub(meta, blob = null) {
  const { hasBlob, remote, ...clean } = meta;
  const rec = { ...clean, syncedAt: clean.updatedAt };
  await tx(["meta", "blobs"], "readwrite", async (t) => {
    const blobs = t.objectStore("blobs");
    if (rec.deleted) blobs.delete(rec.id);
    else if (blob) { blobs.put({ id: rec.id, blob }); rec.remote = false; }
    else rec.remote = !(await reqP(blobs.getKey(rec.id)));
    t.objectStore("meta").put(rec);
  });
  notify("sync");
}

/**
 * Free space: drop this device's copy of files that are safely on the hub
 * (synced, current version). Metadata, thumbnails and waveforms stay, and
 * the file comes back from the hub when it's played again.
 */
export async function freeUpSpace(filter = () => true) {
  const all = await listAllMeta();
  let n = 0;
  let bytes = 0;
  for (const m of all) {
    if (m.deleted || m.remote || !(m.syncedAt >= (m.updatedAt ?? m.createdAt)) || !filter(m)) continue;
    await tx(["meta", "blobs"], "readwrite", (t) => {
      t.objectStore("blobs").delete(m.id);
      t.objectStore("meta").put({ ...m, remote: true });
    });
    n++;
    bytes += m.size || 0;
  }
  if (n) notify("sync");
  return { n, bytes };
}

/** Mark that the hub now holds version `at` of this item (doesn't count as an edit). */
export async function markSynced(id, at) {
  await tx(["meta"], "readwrite", async (t) => {
    const store = t.objectStore("meta");
    const cur = await reqP(store.get(id));
    if (cur && (cur.updatedAt ?? cur.createdAt) === at) store.put({ ...cur, syncedAt: at });
  });
}

export const syncTouched = () => notify("sync");

/** Subscribe to library changes; fn(origin) where origin is "user" or "sync". */
export function onMediaChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** React hook: the visible media list, kept fresh. */
export function useRecordings() {
  const [list, setList] = useState([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let alive = true;
    const refresh = () => listRecordings().then((l) => { if (alive) { setList(l); setLoaded(true); } });
    refresh();
    listeners.add(refresh);
    return () => { alive = false; listeners.delete(refresh); };
  }, []);
  return { list, loaded };
}

/**
 * An item's file as an object URL (revoked on unmount/change), fetching it
 * from the hub if needed. state: "idle" | "loading" | "ready" | "missing".
 */
export function useBlob(id, enabled = true) {
  const [st, setSt] = useState({ url: null, state: "idle" });
  useEffect(() => {
    if (!enabled || !id) return undefined;
    let alive = true;
    let u = null;
    setSt({ url: null, state: "loading" });
    getBlob(id)
      .then((b) => {
        if (!alive) return;
        if (b) { u = URL.createObjectURL(b); setSt({ url: u, state: "ready" }); } else setSt({ url: null, state: "missing" });
      })
      .catch(() => { if (alive) setSt({ url: null, state: "missing" }); });
    return () => { alive = false; if (u) URL.revokeObjectURL(u); setSt({ url: null, state: "idle" }); };
  }, [id, enabled]);
  return st;
}
export const useBlobUrl = (id, enabled = true) => useBlob(id, enabled).url;

// Ask the browser not to evict our data under storage pressure — recordings
// are the one thing here that can't be recreated.
let persistAsked = false;
export async function requestPersist() {
  if (persistAsked) return;
  persistAsked = true;
  try { await navigator.storage?.persist?.(); } catch { /* unsupported */ }
}

export async function storageInfo() {
  try {
    const [est, persisted] = await Promise.all([
      navigator.storage?.estimate?.(),
      navigator.storage?.persisted?.(),
    ]);
    return { usage: est?.usage || 0, quota: est?.quota || 0, persisted: !!persisted };
  } catch {
    return null;
  }
}
