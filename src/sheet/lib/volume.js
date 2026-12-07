// App-wide output volume, for this device only (not synced — every device's
// speakers differ). 0 … 2 = 0 … 200 %; 100 % is the sound as made. Above 100 %
// the app boosts its own sound (audio.js master gain + limiter), so it can be
// louder than the system volume alone allows. Dependency-free so the top bar can
// show it without loading the audio engine.

const KEY = "violin-sheet.volume.v1";
export const VOL_MAX = 2;
export const VOL_STEP = 0.1;

const clamp = (v) => Math.max(0, Math.min(VOL_MAX, Math.round((Number(v) || 0) * 100) / 100));

function load() {
  try {
    if (typeof localStorage === "undefined") return { v: 1, muted: false };
    const o = JSON.parse(localStorage.getItem(KEY) || "null");
    if (o && typeof o.v === "number") return { v: clamp(o.v), muted: !!o.muted };
  } catch { /* blocked / bad JSON */ }
  return { v: 1, muted: false };
}

let state = load(); // replaced (never mutated) on change — useSyncExternalStore compares identity
const subs = new Set();

function commit(next, how) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ }
  subs.forEach((f) => { try { f(state, how); } catch { /* a listener must not break the others */ } });
}

/** { v: 0…2, muted } */
export const getVolume = () => state;

/** The gain to apply: a perceptual taper, so 50 % ≈ −12 dB and 200 % ≈ +12 dB (×4). */
export const outputGain = (s = state) => (s.muted ? 0 : s.v * s.v);

/** how: "slider" | "key" — the keyboard HUD only shows for "key" changes. */
export function setVolume(v, how = "slider") { commit({ v: clamp(v), muted: false }, how); }

/** One step up/down (unmutes first). */
export function stepVolume(dir, how = "key") {
  setVolume(Math.round((state.v + dir * VOL_STEP) * 10) / 10, how);
}

export function toggleMute(how = "slider") { commit({ ...state, muted: !state.muted }, how); }

export function subscribeVolume(fn) { subs.add(fn); return () => subs.delete(fn); }

/** "120 %" / "Muted" */
export const volumeLabel = (s = state) => (s.muted ? "Muted" : `${Math.round(s.v * 100)} %`);
