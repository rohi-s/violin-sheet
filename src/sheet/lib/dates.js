// Local-calendar day helpers (practice days follow the player's own midnight).

export function dayKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const todayKey = () => dayKey(Date.now());

export function dayLabel(key) {
  if (key === todayKey()) return "Today";
  if (key === dayKey(Date.now() - 86400000)) return "Yesterday";
  return new Date(`${key}T12:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

/** Consecutive active days ending today (or yesterday, as a grace day). */
export function streakFrom(activeDays) {
  let cursor = activeDays.has(todayKey()) ? Date.now() : Date.now() - 86400000;
  let n = 0;
  while (activeDays.has(dayKey(cursor))) { n++; cursor -= 86400000; }
  return n;
}

export function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}

export const fmtMinutes = (sec) => {
  const m = Math.round(sec / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
};

export function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Late-night riyaz";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
