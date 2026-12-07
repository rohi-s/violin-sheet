// Progress sync between devices (pure: used by the app and by the hub).
//
// A progress document carries the synced parts of the store plus a clock:
//   clock["done/l0-parts"] = when that entry last changed (ms).
// Merging takes, per entry, the side with the newer clock — so edits and
// un-ticks both travel, and two devices editing different things never
// clash. Two kinds of data merge differently because nothing is ever "edited":
//   exLog     — BPM rungs reached: union of entries.
//   practice  — seconds per day, one counter per device: per device+day the
//               larger count wins (counters only grow), totals are summed.
// A reset sets `resetAt`; anything last changed before it is dropped
// everywhere (settings excepted — a reset keeps them).

export const MAP_FIELDS = ["done", "exBpm", "fav", "notes", "songEdits", "songSa", "songVersions", "lastOpened", "trainers", "settings"];
export const WHOLE_FIELDS = ["routineSteps", "quiz"];
const KEEP_ON_RESET = new Set(["settings"]);

const same = (a, b) => a === b || (typeof a === "object" && typeof b === "object" && a !== null && b !== null && JSON.stringify(a) === JSON.stringify(b));
const keysOf = (o) => (o && typeof o === "object" ? Object.keys(o) : []);
const union = (...lists) => [...new Set(lists.flat())];
const sortedUnion = (...lists) => union(...lists).sort();
const songsById = (list) => Object.fromEntries((Array.isArray(list) ? list : []).filter((x) => x && x.id).map((x) => [x.id, x]));

/** Every synced entry as path → value (routine steps are path → true). */
function entries(state) {
  const out = new Map();
  for (const f of MAP_FIELDS) for (const k of keysOf(state[f])) out.set(`${f}/${k}`, state[f][k]);
  for (const day of keysOf(state.routine)) for (const step of keysOf(state.routine[day])) if (state.routine[day][step]) out.set(`routine/${day}/${step}`, true);
  for (const [id, song] of Object.entries(songsById(state.customSongs))) out.set(`customSongs/${id}`, song);
  for (const f of WHOLE_FIELDS) if (state[f] !== undefined) out.set(f, state[f]);
  return out;
}

/** New clock after a local change from `prev` to `next` (only changed entries are stamped). */
export function stampChanges(prev, next, clock = {}, now = Date.now()) {
  const c = { ...clock };
  const mark = (p) => { c[p] = Math.max(now, (c[p] || 0) + 1); };
  for (const f of MAP_FIELDS) {
    if (prev[f] === next[f]) continue;
    for (const k of union(keysOf(prev[f]), keysOf(next[f]))) if (!same(prev[f]?.[k], next[f]?.[k])) mark(`${f}/${k}`);
  }
  if (prev.routine !== next.routine) {
    for (const day of union(keysOf(prev.routine), keysOf(next.routine))) {
      for (const step of union(keysOf(prev.routine?.[day]), keysOf(next.routine?.[day]))) {
        if (!!prev.routine?.[day]?.[step] !== !!next.routine?.[day]?.[step]) mark(`routine/${day}/${step}`);
      }
    }
  }
  if (prev.customSongs !== next.customSongs) {
    const a = songsById(prev.customSongs);
    const b = songsById(next.customSongs);
    for (const id of union(keysOf(a), keysOf(b))) if (!same(a[id], b[id])) mark(`customSongs/${id}`);
  }
  for (const f of WHOLE_FIELDS) if (!same(prev[f], next[f])) mark(f);
  return c;
}

/** The synced part of a store state. */
export function toDoc(state) {
  return {
    v: 1,
    resetAt: state.resetAt || 0,
    clock: state._clock || {},
    entries: Object.fromEntries(entries(state)),
    exLog: state.exLog || {},
    practice: state.practiceDev || {},
  };
}

export const emptyDoc = () => ({ v: 1, resetAt: 0, clock: {}, entries: {}, exLog: {}, practice: {} });

/** Merge two progress documents (commutative; the newer clock wins per entry). */
export function mergeDocs(a = emptyDoc(), b = emptyDoc()) {
  const resetAt = Math.max(a.resetAt || 0, b.resetAt || 0);
  const clock = {};
  const out = {};
  const ea = a.entries || {};
  const eb = b.entries || {};
  const ca = a.clock || {};
  const cb = b.clock || {};
  for (const p of sortedUnion(keysOf(ea), keysOf(eb), keysOf(ca), keysOf(cb))) {
    const ta = ca[p] || 0;
    const tb = cb[p] || 0;
    let v;
    if (ta > tb) v = ea[p];
    else if (tb > ta) v = eb[p];
    else if (!(p in ea)) v = eb[p]; // same clock (or both never stamped): keep whatever exists…
    else if (!(p in eb)) v = ea[p];
    else v = JSON.stringify(ea[p]) >= JSON.stringify(eb[p]) ? ea[p] : eb[p]; // …and break true ties the same way everywhere
    const t = Math.max(ta, tb);
    const field = p.split("/")[0];
    if (resetAt && t < resetAt && !KEEP_ON_RESET.has(field)) v = undefined;
    if (t) clock[p] = t;
    if (v !== undefined && v !== null) out[p] = v;
  }

  const exLog = {};
  for (const id of sortedUnion(keysOf(a.exLog), keysOf(b.exLog))) {
    const seen = new Map();
    for (const e of [...(a.exLog?.[id] || []), ...(b.exLog?.[id] || [])]) {
      if (!Array.isArray(e) || e[0] < resetAt) continue;
      seen.set(`${e[0]}:${e[1]}`, e);
    }
    if (seen.size) exLog[id] = [...seen.values()].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  }

  const practice = {};
  for (const dev of sortedUnion(keysOf(a.practice), keysOf(b.practice))) {
    const days = {};
    for (const day of sortedUnion(keysOf(a.practice?.[dev]), keysOf(b.practice?.[dev]))) {
      const x = a.practice?.[dev]?.[day];
      const y = b.practice?.[dev]?.[day];
      const pick = !x ? y : !y ? x : x[0] !== y[0] ? (x[0] > y[0] ? x : y) : x[1] >= y[1] ? x : y;
      if (pick && pick[1] >= resetAt) days[day] = pick;
    }
    if (keysOf(days).length) practice[dev] = days;
  }
  return { v: 1, resetAt, clock, entries: out, exLog, practice };
}

/** Total seconds per day across devices. */
export function practiceTotals(practiceDev) {
  const out = {};
  for (const days of Object.values(practiceDev || {})) for (const [day, v] of Object.entries(days || {})) out[day] = (out[day] || 0) + (v?.[0] || 0);
  return out;
}

/** Rebuild the synced fields of `state` from a document (unsynced fields kept). */
export function applyDoc(state, doc, defaults = {}) {
  const next = { ...state };
  for (const f of MAP_FIELDS) next[f] = f === "settings" ? { ...(defaults.settings || {}) } : {};
  next.routine = {};
  const songs = [];
  for (const f of WHOLE_FIELDS) next[f] = defaults[f];
  for (const [p, v] of Object.entries(doc.entries || {})) {
    const i = p.indexOf("/");
    const field = i < 0 ? p : p.slice(0, i);
    const rest = i < 0 ? "" : p.slice(i + 1);
    if (MAP_FIELDS.includes(field)) next[field][rest] = v;
    else if (field === "routine") {
      const j = rest.indexOf("/");
      const day = rest.slice(0, j);
      (next.routine[day] ||= {})[rest.slice(j + 1)] = true;
    } else if (field === "customSongs") songs.push(v);
    else if (WHOLE_FIELDS.includes(field)) next[field] = v;
  }
  next.customSongs = songs;
  next._clock = doc.clock || {};
  next.resetAt = doc.resetAt || 0;
  next.exLog = doc.exLog || {};
  next.practiceDev = doc.practice || {};
  next.practice = practiceTotals(next.practiceDev);
  return next;
}
