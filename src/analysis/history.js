// Practice history, persisted in localStorage. Entries are summaries only
// (no raw audio or frame data), so years of riyaz fit comfortably.

const KEY = "riyaz.history.v1";

const hasStorage = () => typeof localStorage !== "undefined";

export function loadHistory() {
  if (!hasStorage()) return [];
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
}

/** entry: { kind: "live"|"clip", taalId?, bpm, laya?, mode, stats: {...}, clipName? } */
export function saveSession(entry) {
  if (!hasStorage()) return [];
  const h = loadHistory();
  h.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, ts: Date.now(), ...entry });
  try { localStorage.setItem(KEY, JSON.stringify(h)); } catch { /* storage full/blocked */ }
  return h;
}

export function deleteSession(id) {
  if (!hasStorage()) return [];
  const h = loadHistory().filter((e) => e.id !== id);
  try { localStorage.setItem(KEY, JSON.stringify(h)); } catch { /* ignore */ }
  return h;
}

export function clearHistory() {
  if (!hasStorage()) return [];
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  return [];
}
