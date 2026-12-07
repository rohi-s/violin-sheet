// Builds the progress timeline: recordings, photos and videos plus milestones
// derived from progress (lessons/songs completed, BPM rungs reached, streaks),
// grouped by month → day, and summary numbers for the "your journey" header.

import { dayKey } from "./dates.js";

const STREAK_MARKS = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365];
const DAY = 86400000;
const noonOf = (key) => new Date(`${key}T12:00`).getTime();

/** Monday-start week key (local). */
export function weekStart(ts) {
  const d = new Date(ts);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dayKey(d.getTime());
}

/** Streak milestones: the day a run of consecutive practice days first reached 3, 7, 14… (records only, never repeats). */
export function streakMilestones(practiceDays) {
  const days = [...practiceDays].sort();
  const out = [];
  let run = 0;
  let best = 0;
  let prev = null;
  for (const k of days) {
    run = prev && noonOf(k) - noonOf(prev) <= DAY * 1.2 ? run + 1 : 1;
    prev = k;
    if (run > best && STREAK_MARKS.includes(run)) out.push({ type: "streak", ts: noonOf(k) + 6 * 3600e3, n: run, day: k });
    best = Math.max(best, run);
  }
  return out;
}

/**
 * @param {{ media: object[], state: object, titles: Map<string,{title:string, kind:string}>, now?: number, weeks?: number }} p
 */
export function buildJourney({ media, state, titles, now = Date.now(), weeks = 12 }) {
  const entries = [];
  for (const m of media) entries.push({ type: "media", ts: m.createdAt, item: m });
  for (const [id, ts] of Object.entries(state.done || {})) {
    const t = titles.get(id);
    if (t && typeof ts === "number") entries.push({ type: "done", ts, id, title: t.title, kind: t.kind });
  }
  for (const [id, log] of Object.entries(state.exLog || {})) {
    const t = titles.get(id);
    if (!t || !Array.isArray(log)) continue;
    let best = 0;
    for (const [ts, bpm] of log) {
      if (bpm > best) entries.push({ type: "bpm", ts, id, title: t.title, bpm, prev: best || null });
      best = Math.max(best, bpm);
    }
  }
  const practice = state.practice || {};
  const practiceDays = Object.keys(practice).filter((k) => practice[k] >= 60);
  entries.push(...streakMilestones(practiceDays));

  // group: month → day
  const dayMap = new Map();
  const ensureDay = (k) => {
    if (!dayMap.has(k)) dayMap.set(k, { key: k, practiceSec: practice[k] || 0, entries: [] });
    return dayMap.get(k);
  };
  for (const e of entries) ensureDay(dayKey(e.ts)).entries.push(e);
  for (const k of practiceDays) ensureDay(k);
  const days = [...dayMap.values()].sort((a, b) => (a.key < b.key ? 1 : -1));
  for (const d of days) d.entries.sort((a, b) => b.ts - a.ts);
  const months = [];
  for (const d of days) {
    const mk = d.key.slice(0, 7);
    if (!months.length || months[months.length - 1].key !== mk) {
      months.push({ key: mk, label: new Date(`${mk}-15T12:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" }), days: [] });
    }
    months[months.length - 1].days.push(d);
  }

  // weekly practice minutes, oldest → newest
  const wk = [];
  const thisWeek = weekStart(now);
  for (let i = weeks - 1; i >= 0; i--) {
    const start = noonOf(thisWeek) - i * 7 * DAY;
    let sec = 0;
    for (let d = 0; d < 7; d++) sec += practice[dayKey(start + d * DAY)] || 0;
    wk.push({ key: dayKey(start), sec, current: i === 0 });
  }

  const firstTs = Math.min(
    ...media.map((m) => m.createdAt),
    ...Object.values(state.done || {}).filter((x) => typeof x === "number"),
    ...practiceDays.map(noonOf),
    now,
  );
  const kinds = (k) => media.filter((m) => (m.kind || "audio") === k).length;
  return {
    months,
    weeks: wk,
    stats: {
      daysPractised: practiceDays.length,
      totalSec: Object.values(practice).reduce((a, b) => a + b, 0),
      takes: kinds("audio"),
      photos: kinds("photo") + kinds("video"),
      milestones: entries.filter((e) => e.type !== "media").length,
      since: firstTs,
    },
  };
}

/** The item with the most takes (≥2) → its first and latest take, for "then vs now". */
export function firstAndLatestTakes(media) {
  const by = new Map();
  for (const m of media) {
    if ((m.kind || "audio") !== "audio" || !m.linkedId) continue;
    if (!by.has(m.linkedId)) by.set(m.linkedId, []);
    by.get(m.linkedId).push(m);
  }
  let best = null;
  for (const list of by.values()) if (list.length >= 2 && (!best || list.length > best.length)) best = list;
  if (!best) return null;
  const sorted = [...best].sort((a, b) => a.createdAt - b.createdAt);
  return { first: sorted[0], latest: sorted[sorted.length - 1], count: sorted.length };
}

/** First and latest photo, preferring a tag that has at least two photos (posture first). */
export function firstAndLatestPhotos(media) {
  const photos = media.filter((m) => m.kind === "photo").sort((a, b) => a.createdAt - b.createdAt);
  if (photos.length < 2) return null;
  for (const tag of ["posture", "bow-hold", "left-hand"]) {
    const t = photos.filter((p) => p.tag === tag);
    if (t.length >= 2) return { first: t[0], latest: t[t.length - 1], tag };
  }
  return { first: photos[0], latest: photos[photos.length - 1], tag: null };
}
