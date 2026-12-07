// Progress + settings store, persisted to localStorage. One immutable state
// object; components read it with useStore() (useSyncExternalStore), actions
// below produce a new object and persist. Recordings live in IndexedDB
// (lib/recordings.js) — audio is far too big for localStorage.

import { useSyncExternalStore } from "react";
import { dayKey } from "./dates.js";
import { stampChanges, toDoc, mergeDocs, applyDoc, practiceTotals } from "./progressSync.js";

const KEY = "violin-sheet.v1";
const DEVICE_KEY = "violin-sheet.device";

/** Stable id for this browser/app install — practice time is counted per device. */
function deviceId() {
  try {
    let d = localStorage.getItem(DEVICE_KEY);
    if (!d) {
      const a = new Uint8Array(6);
      crypto.getRandomValues(a);
      d = `dev-${Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("")}`;
      localStorage.setItem(DEVICE_KEY, d);
    }
    return d;
  } catch {
    return "dev-local";
  }
}
export const DEVICE_ID = typeof localStorage === "undefined" ? "dev-ssr" : deviceId();

export const DEFAULT_ROUTINE = [
  { id: "warm", text: "Warm-up: open-string long tones", min: 5 },
  { id: "scale", text: "Scale / alankar of the day", min: 10 },
  { id: "ex", text: "One exercise at your current BPM", min: 10 },
  { id: "song", text: "Song or composition", min: 15 },
  { id: "rec", text: "Record one take and listen back", min: 3 },
];

export const DEFAULT_STATE = {
  v: 1,
  done: {},          // id → timestamp completed (lessons, chapters, exercises, songs)
  exBpm: {},         // exerciseId → current working BPM
  exLog: {},         // exerciseId → [[ts, bpm], …] rungs reached
  fav: {},           // id → true
  notes: {},         // id → personal note text
  songEdits: {},     // songId → { sections } user notation override
  songVersions: {},  // versionId → { id, songId, name, sections, sa?, bpm?, taal?, createdAt } extra notations of a song
  customSongs: [],   // user-added songs
  songSa: {},        // songId → transposed Sa name
  practice: {},      // dayKey → seconds practiced (derived: sum of practiceDev over devices)
  practiceDev: {},   // deviceId → dayKey → [seconds, lastUpdated] (synced per device)
  routine: {},       // dayKey → { stepId: true }
  routineSteps: DEFAULT_ROUTINE,
  quiz: { answered: 0, correct: 0, bestStreak: 0 },
  trainers: {},      // trainerId → free-form stats object (best scores, per-item accuracy…)
  lastOpened: {},    // id → timestamp (for "continue" suggestions)
  _clock: {},        // sync: entry path → last changed (see lib/progressSync.js)
  resetAt: 0,        // sync: last "reset progress" anywhere
  settings: {
    saName: "D4",
    tuning: "western",   // "western" (G D A E) | "indian" (P, S P S')
    notation: "both",    // "sargam" | "western" | "both"
    goalMin: 20,
    theme: "auto",       // "auto" | "dark" | "light"
    onboarded: 0,        // when the welcome was finished or skipped (synced: it never reappears on another device)
    level: "",           // welcome answer: "new" | "some" | "play"
    startAt: "",         // path lesson the learner starts from (earlier lessons stay open, just not "next")
    lang: "en",          // lessons + Read-music chapters: "en" | "hi" (Hinglish; data/hinglish/)
    staffLabels: "sargam", // song + exercise staff view: what's printed under the notes — "none" | "sargam" | "letters"
  },
};

function normalize(raw) {
  const st = { ...DEFAULT_STATE, ...raw, settings: { ...DEFAULT_STATE.settings, ...(raw.settings || {}) } };
  if (!raw.practiceDev) {
    // Data from before sync: all practice so far was on this device.
    const mine = {};
    for (const [day, sec] of Object.entries(raw.practice || {})) if (sec > 0) mine[day] = [sec, 0];
    st.practiceDev = Object.keys(mine).length ? { [DEVICE_ID]: mine } : {};
  }
  st.practice = practiceTotals(st.practiceDev);
  return st;
}

function load() {
  if (typeof localStorage === "undefined") return DEFAULT_STATE;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (!raw) return DEFAULT_STATE;
    return normalize(raw);
  } catch {
    return DEFAULT_STATE;
  }
}

let state = load();
const listeners = new Set();
const localListeners = new Set();

/** fromSync: the change came from another device — don't re-stamp it as a local edit. */
function commit(next, { fromSync = false } = {}) {
  if (!fromSync) next = { ...next, _clock: stampChanges(state, next, state._clock) };
  if (next.practiceDev !== state.practiceDev || !next.practice) next = { ...next, practice: practiceTotals(next.practiceDev) };
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked/full */ }
  for (const fn of listeners) fn();
  if (!fromSync) for (const fn of localListeners) fn();
}

/** Fires after edits made on this device (not ones applied from sync). */
export function onLocalChange(fn) {
  localListeners.add(fn);
  return () => localListeners.delete(fn);
}

/** Current progress as a sync document. */
export const progressDoc = () => toDoc(state);

/** Merge a document from the hub into local progress; returns the merged document. */
export function applySynced(doc) {
  const merged = mergeDocs(toDoc(state), doc);
  commit(applyDoc(state, merged, DEFAULT_STATE), { fromSync: true });
  return merged;
}

export const getState = () => state;
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export const useStore = () => useSyncExternalStore(subscribe, getState, getState);

const set = (patch) => commit({ ...state, ...patch });

// ---------------- actions ----------------

export function setDone(id, on = !state.done[id]) {
  const done = { ...state.done };
  if (on) done[id] = Date.now(); else delete done[id];
  set({ done });
  return on;
}

export function toggleFav(id) {
  const fav = { ...state.fav };
  if (fav[id]) delete fav[id]; else fav[id] = true;
  set({ fav });
}

export const setNote = (id, text) => set({ notes: { ...state.notes, [id]: text } });

export function setExBpm(id, bpm) {
  set({ exBpm: { ...state.exBpm, [id]: Math.max(20, Math.min(320, Math.round(bpm))) } });
}

/** Record that the player nailed an exercise at `bpm`. */
export function logExRung(id, bpm) {
  const log = [...(state.exLog[id] || []), [Date.now(), bpm]];
  set({ exLog: { ...state.exLog, [id]: log } });
}

export const touch = (id) => set({ lastOpened: { ...state.lastOpened, [id]: Date.now() } });

export function addPracticeSeconds(sec, ts = Date.now()) {
  if (sec <= 0) return;
  const k = dayKey(ts);
  const mine = { ...(state.practiceDev[DEVICE_ID] || {}) };
  mine[k] = [(mine[k]?.[0] || 0) + sec, Date.now()];
  set({ practiceDev: { ...state.practiceDev, [DEVICE_ID]: mine } });
}

export function toggleRoutine(stepId) {
  const k = dayKey(Date.now());
  const day = { ...(state.routine[k] || {}) };
  if (day[stepId]) delete day[stepId]; else day[stepId] = true;
  set({ routine: { ...state.routine, [k]: day } });
}

/** Tick (or untick) one routine step for today — unlike toggleRoutine, safe to repeat. */
export function markRoutine(stepId, on = true, ts = Date.now()) {
  const k = dayKey(ts);
  const cur = state.routine[k] || {};
  if (!!cur[stepId] === !!on) return;
  const day = { ...cur };
  if (on) day[stepId] = true; else delete day[stepId];
  set({ routine: { ...state.routine, [k]: day } });
}

export const setRoutineSteps = (steps) => set({ routineSteps: steps });

export const setSetting = (k, v) => set({ settings: { ...state.settings, [k]: v } });
/** Several settings in one change (one sync stamp per changed key). */
export const setSettings = (patch) => set({ settings: { ...state.settings, ...patch } });

export function recordQuiz(correct, streak) {
  const q = state.quiz;
  set({
    quiz: {
      answered: q.answered + 1,
      correct: q.correct + (correct ? 1 : 0),
      bestStreak: Math.max(q.bestStreak, streak),
    },
  });
}

/** Merge `patch` (object, or fn(prev) → object) into a trainer's stats. */
export function setTrainerStat(id, patch) {
  const prev = state.trainers?.[id] || {};
  const next = typeof patch === "function" ? patch(prev) : { ...prev, ...patch };
  set({ trainers: { ...(state.trainers || {}), [id]: next } });
}

export const setSongEdit =(id, sections) => set({ songEdits: { ...state.songEdits, [id]: sections } });
export function clearSongEdit(id) {
  const songEdits = { ...state.songEdits };
  delete songEdits[id];
  set({ songEdits });
}
export const setSongSa = (id, saName) => set({ songSa: { ...state.songSa, [id]: saName } });

/** Add or update one notation version of a song (built-in or custom). */
export function saveSongVersion(v) {
  const prev = state.songVersions?.[v.id];
  set({ songVersions: { ...(state.songVersions || {}), [v.id]: { createdAt: prev?.createdAt || Date.now(), ...prev, ...v } } });
}
export function deleteSongVersion(id) {
  const songVersions = { ...(state.songVersions || {}) };
  delete songVersions[id];
  set({ songVersions });
}

export function saveCustomSong(song) {
  const rest = state.customSongs.filter((s) => s.id !== song.id);
  set({ customSongs: [...rest, song] });
}
export function deleteCustomSong(id) {
  const songVersions = Object.fromEntries(Object.entries(state.songVersions || {}).filter(([, v]) => v.songId !== id));
  set({ customSongs: state.customSongs.filter((s) => s.id !== id), songVersions });
}

// ---------------- backup ----------------

export function exportProgress() {
  return JSON.stringify({ app: "violin-sheet", exportedAt: new Date().toISOString(), state }, null, 1);
}

export function importProgress(json) {
  const parsed = JSON.parse(json);
  const incoming = parsed.state || parsed;
  if (typeof incoming !== "object" || !incoming.done) throw new Error("Not a Violin Sheet backup file");
  commit({ ...normalize(incoming), _clock: state._clock, resetAt: state.resetAt });
}

export const resetProgress = () => commit({ ...DEFAULT_STATE, settings: state.settings, _clock: state._clock, resetAt: Date.now(), practiceDev: {} });
