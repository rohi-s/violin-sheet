// "Ready to move on when…" — evaluate a lesson's `ready` checks against progress.
// Pure data + store state, so Today and the lesson page share it without
// loading each other (or the trainers / animated scenes).

import { readyKey, lessonSongs } from "../data/lessons.js";
import { exerciseById } from "../data/exercises.js";
import { allBuiltInSongs } from "../data/songs.js";
import { COURSE } from "../data/course.js";
import { TRAINERS, NOTE_SETS } from "../data/trainers.js";
import { visualMetaById } from "../data/visuals.js";
import { openRecorder } from "./recordCtx.js";
import { lessonExtras, isExtraCheck } from "../data/extras.js";
import { dayKey, todayKey } from "./dates.js";

const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
/** Day-count checks that already got today's day: more of it today won't add one (user, 2026-11-25). */
const todayTag = (on, H) => (on ? { today: H ? "Aaj ka ho gaya" : "Done for today",
  todayHint: H ? "Aaj ka din gin liya gaya — agla din kal milega. Aaj aur bajao to bhi din nahi badhega." : "Today already counts — the next day comes tomorrow. Playing it again today won't add a day." } : {});
const SONG_MAP = new Map(allBuiltInSongs().map((x) => [x.id, x]));
const VISUAL_DONE = (id) => `vis-${id}`; // the key Visual.jsx stores when a visual lesson is marked understood

/** One check → { kind, text, met, meta?, to?, action?, progress?, key? } (null if it points at nothing).
 *  lang "hi" = Hinglish wording for the texts the check writes itself (the tick key never changes). */
export function evalCheck(l, c, s, recs, lang = "en") {
  const H = lang === "hi";
  if (typeof c === "string" || (c && !c.ex && !c.trainer && !c.visual && !c.song && !c.take && !c.chapter && c.text)) {
    const text = typeof c === "string" ? c : c.text;
    const key = readyKey(l.id, (typeof c === "object" && c.id) || text);
    return { kind: "manual", key, text, met: !!s.done[key] };
  }
  if (c.ex) {
    const ex = exerciseById(c.ex);
    if (!ex) return null;
    const target = c.bpm || ex.ladder[ex.ladder.length - 1];
    const log = s.exLog[ex.id] || [];
    const best = log.reduce((m, [, b]) => Math.max(m, b), 0);
    if (c.days) { // clean at ≥ target on N different days — one good evening doesn't count (user, 2026-11-25)
      const days = new Set(log.filter(([, b]) => b >= target).map(([t]) => dayKey(t)));
      const n = days.size;
      return {
        kind: "ex", text: c.text || (H ? `${ex.title} — ${c.days} alag dinon pe ${target} BPM pe saaf` : `${ex.title} — clean at ${target} BPM on ${c.days} different days`),
        met: n >= c.days, meta: n ? (H ? `${c.days} mein se ${n} din` : `${n} of ${c.days} days`) : best ? `best ${best} BPM` : H ? "abhi shuru nahi kiya" : "not started yet",
        ...todayTag(n < c.days && days.has(todayKey()), H),
        to: `exercise/${ex.id}`, progress: Math.min(1, n / c.days),
      };
    }
    const mastered = !!s.done[ex.id];
    return {
      kind: "ex", text: c.text || (H ? `${ex.title} — ${target} BPM pe saaf` : `${ex.title} — clean at ${target} BPM`), met: mastered || best >= target,
      meta: mastered ? "mastered" : best ? `best ${best} BPM` : H ? "abhi shuru nahi kiya" : "not started yet", to: `exercise/${ex.id}`,
      progress: mastered ? 1 : best / target,
    };
  }
  if (c.trainer) {
    const t = TRAINERS.find((x) => x.id === c.trainer);
    if (!t) return null;
    const st = s.trainers?.[t.id] || {};
    const base = { kind: "trainer", to: `train/${t.id}` };
    if (c.best != null) { // rhythm tapper: best accuracy on any level
      const best = Math.max(0, ...Object.values(st.best || {}));
      return { ...base, text: c.text || (H ? `${t.title} — ${c.best}% ya zyada score` : `${t.title} — a score of ${c.best}% or more`), met: best >= c.best, meta: st.attempts ? `best ${best}%` : H ? "abhi try nahi kiya" : "not tried yet", progress: best / c.best };
    }
    if (c.clean != null) { // sight-reading: clean takes (at `level` or harder, when given)
      const n = c.level ? Object.entries(st.cleanAt || {}).filter(([k]) => +k >= c.level).reduce((a, [, v]) => a + v, 0) : st.clean || 0;
      return { ...base, text: c.text || (H ? `${t.title} — ${c.clean} baar bina galti padho` : `${t.title} — ${c.clean} clean read${c.clean > 1 ? "s" : ""}`), met: n >= c.clean,
      meta: st.tried ? (H ? `${st.tried} mein se ${n} saaf` : `${n} clean of ${st.tried}`) : H ? "abhi try nahi kiya" : "not tried yet", progress: n / c.clean };
    }
    const n = c.n || 20;
    let answered = st.answered || 0;
    let correct = st.correct || 0;
    if (c.set) { // note reader: only answers for notes in that set
      const set = NOTE_SETS.find((x) => x.id === c.set);
      const ids = set?.notes ? new Set(set.notes) : null;
      const inSet = (k) => (ids ? ids.has(k) : k.includes(":") && (!set?.keys || set.keys.includes(k.split(":")[0])));
      answered = 0;
      correct = 0;
      for (const [k, v] of Object.entries(st.items || {})) if (inSet(k)) { answered += v.s || 0; correct += (v.s || 0) - (v.w || 0); }
    }
    const acc = pct(correct, answered);
    return {
      ...base, text: c.text || (H ? `${t.title} — ${n}+ jawab, ${c.acc}% ya zyada sahi` : `${t.title} — ${c.acc}% or better over ${n}+ answers`), met: answered >= n && acc >= c.acc,
      meta: answered ? (H ? `${answered} jawab, ${acc}% sahi` : `${acc}% of ${answered} answered`) : H ? "abhi try nahi kiya" : "not tried yet", progress: Math.min(answered / n, acc / c.acc),
    };
  }
  if (c.visual) {
    const v = visualMetaById(c.visual);
    if (!v) return null;
    const met = !!s.done[VISUAL_DONE(v.id)];
    return { kind: "visual", text: c.text || (H ? `“${v.title}” dekho aur try karo` : `Watch & try “${v.title}”`), met, meta: met ? (H ? "samajh aa gaya" : "understood") : `${v.mins} min, animated`, to: `visual/${v.id}`, progress: 0 };
  }
  if (c.song) {
    const song = SONG_MAP.get(c.song);
    if (!song) return null;
    const met = !!s.done[song.id];
    return { kind: "song", text: c.text || (H ? `“${song.title}” bajao aur learned mark karo` : `Play “${song.title}” and mark it learned`), met, meta: met ? "learned" : H ? "uske page pe learned mark karo" : "mark it learned on its page", to: `song/${song.id}`, progress: 0 };
  }
  if (c.chapter) {
    const i = COURSE.findIndex((x) => x.id === c.chapter);
    if (i < 0) return null;
    const met = !!s.done[c.chapter];
    return { kind: "chapter", text: c.text || `Read music: “${COURSE[i].title}”`, met, meta: met ? (H ? "padh liya ✓" : "read ✓") : H ? `chapter ${i + 1} — end mein tick karo` : `chapter ${i + 1} — tick it at the end`, to: `read/${c.chapter}`, progress: 0 };
  }
  if (c.take) {
    const ids = new Set([l.id, ...(l.exercises || []), ...lessonSongs(l).map((x) => x.id)]);
    const takes = recs.filter((r) => r.kind !== "photo" && !r.deleted && ids.has(r.linkedId));
    const n = takes.length;
    if (c.days) { // takes on N different days, so there's a first and a latest to compare
      const days = new Set(takes.map((r) => dayKey(r.createdAt)));
      const d = days.size;
      return { kind: "take", text: c.text || (H ? `${c.days} alag dinon ki recordings` : `Takes on ${c.days} different days`), met: d >= c.days,
        meta: d ? (H ? `${c.days} mein se ${d} din` : `${d} of ${c.days} days`) : H ? "tap karke record karo" : "tap to record one",
        ...todayTag(d < c.days && days.has(todayKey()), H), action: openRecorder, progress: Math.min(1, d / c.days) };
    }
    return { kind: "take", text: c.text || (H ? "Is lesson ki practice ki ek recording" : "A recorded take of this lesson's practice"), met: n > 0,
      meta: n ? (H ? `${n} take Library mein` : `${n} take${n > 1 ? "s" : ""} in the Library`) : H ? "tap karke record karo" : "tap to record one", action: openRecorder, progress: 0 };
  }
  return null;
}

/** A lesson's "ready" checks against current progress. `recs` (recordings) feeds the take checks.
 *  met/total count Core checks only; Extra ones (data/extras.js) come back flagged with their own count.
 *  `lang: "hi"` + `ready` (the Hinglish overlay's ready list) give the Hinglish wording. */
export function lessonReadiness(l, s, recs = [], { lang = "en", ready } = {}) {
  const extra = lessonExtras(l);
  const items = (l.ready || []).map((c, i) => {
    const it = evalCheck(l, c, s, recs, lang);
    if (!it) return null;
    return { ...it, i, extra: isExtraCheck(c, extra), text: (lang === "hi" && ready?.[i]) || it.text };
  }).filter(Boolean);
  const core = items.filter((x) => !x.extra);
  const ext = items.filter((x) => x.extra);
  return { items, met: core.filter((x) => x.met).length, total: core.length, extraMet: ext.filter((x) => x.met).length, extraTotal: ext.length };
}
