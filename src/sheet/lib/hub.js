// Sync client for the hub (server/hub.mjs — normally the always-on home server).
// Every copy of the app — the laptop, the phone's full app and the companion — keeps its own
// IndexedDB library and converges through the hub: new takes/photos go up,
// other devices' items come down, edits and deletions follow last-writer-wins.
//
// Finding the hub: same origin first (the dev server and `npm run hub` both
// serve /api/hub), then a manual address, then the Wi-Fi addresses the hub
// reported the last time we reached it (learned over USB, along with the
// pairing key) — so a phone paired once by cable can later sync over Wi-Fi.

import { useSyncExternalStore } from "react";
import { listAllMeta, getLocalBlob, putFromHub, markSynced, onMediaChange, syncTouched, setRemoteBlobFetcher } from "./recordings.js";
import { planSync, localPending } from "./syncPlan.js";
import { progressDoc, applySynced, onLocalChange } from "./store.js";

const CFG_KEY = "violin-sheet.hub.v1";
// autoDownload — which files this device keeps a copy of as soon as they sync:
//   "light" takes + photos (videos stream when played) · "all" · "none" (everything on demand)
const DEFAULT_CFG = { enabled: true, custom: "", key: "", urls: [], base: null, name: "", lastSync: 0, autoDownload: "light" };
export const AUTO_DOWNLOAD = [["light", "Takes & photos"], ["all", "Everything"], ["none", "Nothing — fetch when played"]];
const wantsLocal = (m) => cfg.autoDownload === "all" || (cfg.autoDownload !== "none" && (m.kind || "audio") !== "video");

function loadCfg() {
  try { return { ...DEFAULT_CFG, ...(JSON.parse(localStorage.getItem(CFG_KEY)) || {}) }; } catch { return { ...DEFAULT_CFG }; }
}
let cfg = typeof localStorage === "undefined" ? { ...DEFAULT_CFG } : loadCfg();
const saveCfg = (patch) => {
  cfg = { ...cfg, ...patch };
  try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch { /* storage blocked */ }
  emit({});
};

// state: idle | searching | syncing | ok | offline | unpaired | error | off
let status = { state: cfg.enabled ? "idle" : "off", message: "", pending: 0, progress: null, lastSync: cfg.lastSync, hubName: cfg.name, base: cfg.base, count: 0 };
const subs = new Set();
function emit(patch) {
  status = { ...status, ...patch, lastSync: cfg.lastSync, hubName: cfg.name, base: cfg.base };
  subs.forEach((fn) => fn());
}
const subscribe = (fn) => { subs.add(fn); return () => subs.delete(fn); };
const getStatus = () => status;
const SSR_STATUS = { ...status, state: "idle" };
export const useHubStatus = () => useSyncExternalStore(subscribe, getStatus, () => SSR_STATUS);
export const getHubConfig = () => cfg;

export function setHubConfig(patch) {
  saveCfg(patch);
  if ("enabled" in patch && !patch.enabled) emit({ state: "off", message: "" });
  else syncNow();
}

function fetchT(url, opts = {}, ms = 4000) {
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), ms) : 0;
  return fetch(url, { ...opts, signal: ctl?.signal }).finally(() => clearTimeout(t));
}
const headers = (extra = {}) => (cfg.key ? { "x-hub-key": cfg.key, ...extra } : extra);

function candidates() {
  const list = [];
  if (cfg.custom) list.push(cfg.custom.replace(/\/+$/, ""));
  if (typeof location !== "undefined" && /^https?:$/.test(location.protocol)) list.push("");
  else list.push("http://localhost:5173"); // packaged desktop app → the standalone hub
  if (cfg.base && !list.includes(cfg.base)) list.push(cfg.base);
  for (const u of cfg.urls) if (!list.includes(u)) list.push(u);
  return list;
}

async function probe(base) {
  try {
    const r = await fetchT(`${base}/api/hub/info`, { headers: headers(), cache: "no-store" }, base === "" ? 3000 : 2500);
    if (!r.ok) return null;
    const info = await r.json();
    return info?.app === "violin-sheet-hub" ? info : null;
  } catch {
    return null;
  }
}

async function findHub() {
  for (const base of candidates()) {
    const info = await probe(base);
    if (!info) continue;
    const patch = { base, name: info.name || "" };
    if (info.key) patch.key = info.key;            // loopback → learn the pairing key
    if (info.urls?.length) patch.urls = info.urls; // remember the Wi-Fi address(es)
    saveCfg(patch);
    return { base, info };
  }
  return null;
}

const api = (base, path) => `${base}/api/hub${path}`;
const stripLocal = ({ syncedAt, hasBlob, remote, ...m }) => m;

async function putJson(base, path, body) {
  const r = await fetchT(api(base, path), { method: "PUT", headers: headers({ "content-type": "application/json" }), body: JSON.stringify(body) }, 20000);
  if (!r.ok) throw new Error(`hub said ${r.status}`);
  return r.json();
}

let running = null;
/** Run one sync pass (coalesces concurrent calls). Resolves to the final status. */
export function syncNow() {
  if (!cfg.enabled) { emit({ state: "off" }); return Promise.resolve(status); }
  if (running) return running;
  running = (async () => {
    let local = [];
    try { local = await listAllMeta(); } catch { /* no IndexedDB */ }
    emit({ state: "searching", pending: localPending(local), progress: null });
    const found = await findHub();
    if (!found) { emit({ state: "offline", message: "Hub not reachable — will retry", pending: localPending(local) }); return status; }
    const { base, info } = found;
    if (!info.authed) { emit({ state: "unpaired", message: "Pairing key needed", pending: localPending(local) }); return status; }

    try {
      const r = await fetchT(api(base, "/media"), { headers: headers(), cache: "no-store" }, 10000);
      if (r.status === 401) { emit({ state: "unpaired", message: "Pairing key needed" }); return status; }
      if (!r.ok) throw new Error(`hub said ${r.status}`);
      const hubItems = (await r.json()).items || [];
      // Progress first: it's small and it's what you notice missing.
      const pr = await putJson(base, "/progress", { doc: progressDoc() });
      if (pr?.doc) applySynced(pr.doc);
      const plan = planSync(local, hubItems);
      const total = plan.upload.length + plan.pushMeta.length + plan.download.length + plan.pullMeta.length;
      let done = 0;
      const step = () => emit({ state: "syncing", progress: { done: ++done, total } });
      if (total) emit({ state: "syncing", progress: { done: 0, total }, pending: plan.pending });
      const localById = new Map(local.map((m) => [m.id, m]));

      for (const m of plan.upload) {
        const blob = await getLocalBlob(m.id);
        if (blob) {
          const up = await fetchT(api(base, `/media/${m.id}/blob`), { method: "PUT", headers: headers({ "content-type": m.mime || blob.type || "application/octet-stream" }), body: blob }, 300000);
          if (!up.ok) throw new Error(`upload failed (${up.status})`);
          const at = m.updatedAt ?? m.createdAt;
          await putJson(base, `/media/${m.id}`, { ...stripLocal(m), updatedAt: at });
          await markSynced(m.id, at);
        }
        step();
      }
      for (const m of plan.pushMeta) {
        const at = m.updatedAt ?? m.createdAt;
        await putJson(base, `/media/${m.id}`, { ...stripLocal(m), updatedAt: at });
        await markSynced(m.id, at);
        step();
      }
      for (const h of plan.download) {
        if (wantsLocal(h)) {
          const b = await fetchT(api(base, `/media/${h.id}/blob`), { headers: headers() }, 300000);
          if (b.ok) await putFromHub(h, await b.blob());
        } else {
          await putFromHub(h, null); // metadata + thumbnail now; the file when it's played
        }
        step();
      }
      for (const h of plan.pullMeta) {
        let blob = null;
        if (!h.deleted && h.hasBlob && wantsLocal(h) && !(await getLocalBlob(h.id))) {
          const b = await fetchT(api(base, `/media/${h.id}/blob`), { headers: headers() }, 300000);
          if (b.ok) blob = await b.blob();
        }
        await putFromHub(h, blob);
        step();
      }
      for (const m of plan.inSync) {
        const l = localById.get(m.id);
        const at = l.updatedAt ?? l.createdAt;
        if (l.syncedAt !== at) await markSynced(l.id, at);
      }
      saveCfg({ lastSync: Date.now() });
      syncTouched();
      emit({ state: "ok", message: "", progress: null, pending: 0, count: info.count + plan.upload.length });
    } catch (e) {
      let after = [];
      try { after = await listAllMeta(); } catch { /* ignore */ }
      emit({ state: "error", message: e.message || "sync failed", progress: null, pending: localPending(after) });
    }
    return status;
  })().finally(() => { running = null; });
  return running;
}

/**
 * Where the hub is, for other features talking to it (the live mic link):
 * { url(path) → full /api/hub URL, headers(extra) → incl. the pairing key }.
 * fresh: search again instead of trusting the last known address.
 */
export async function hubTarget({ fresh = false } = {}) {
  let base = fresh ? null : cfg.base;
  if (base == null) base = (await findHub())?.base;
  if (base == null) throw new Error("hub not reachable");
  return { base, url: (path) => api(base, path), headers };
}

/** Fetch one item's file from the hub (used by recordings.getBlob for metadata-only items). */
async function fetchRemoteBlob(id) {
  let base = cfg.base;
  if (base == null) base = (await findHub())?.base;
  if (base == null) throw new Error("hub not reachable");
  let r;
  try {
    r = await fetchT(api(base, `/media/${id}/blob`), { headers: headers() }, 300000);
  } catch {
    const found = await findHub(); // the address may have changed (USB ↔ Wi-Fi ↔ Tailscale)
    if (!found) throw new Error("hub not reachable");
    r = await fetchT(api(found.base, `/media/${id}/blob`), { headers: headers() }, 300000);
  }
  if (!r.ok) throw new Error(`hub said ${r.status}`);
  return r.blob();
}
setRemoteBlobFetcher(fetchRemoteBlob);

let started = false;
/** Keep syncing in the background: on start, after local changes, when back online/visible, every minute. */
export function startAutoSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  let t = 0;
  const kick = (delay = 1500) => { clearTimeout(t); t = setTimeout(() => syncNow(), delay); };
  onMediaChange((origin) => { if (origin === "user") kick(); });
  onLocalChange(() => kick(2500));
  window.addEventListener("online", () => kick(300));
  window.addEventListener("focus", () => kick(300)); // desktop: switching back to the window
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") kick(300); });
  setInterval(() => { if (document.visibilityState === "visible" && !["syncing", "searching"].includes(status.state)) syncNow(); }, 60000);
  kick(600);
}

/** One-line human summary of a status, for chips and settings. */
export function describeHub(s) {
  const ago = s.lastSync ? Math.max(0, Math.round((Date.now() - s.lastSync) / 60000)) : null;
  const when = ago == null ? "" : ago < 1 ? "just now" : ago < 60 ? `${ago} min ago` : `${Math.round(ago / 60)} h ago`;
  switch (s.state) {
    case "off": return "Sync is off";
    case "searching": return "Looking for the hub…";
    case "syncing": return s.progress ? `Syncing ${s.progress.done}/${s.progress.total}…` : "Syncing…";
    case "ok": return `Synced${s.hubName ? ` with ${s.hubName}` : ""}${when ? ` · ${when}` : ""}`;
    case "offline": return s.pending ? `${s.pending} waiting · hub not reachable` : `Hub not reachable${when ? ` · last sync ${when}` : ""}`;
    case "unpaired": return "Pairing key needed";
    case "error": return `Sync problem: ${s.message}`;
    default: return s.pending ? `${s.pending} waiting to sync` : "Sync ready";
  }
}
