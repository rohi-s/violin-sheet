import React, { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import "../styles/today.css";
import { useStore, getState, toggleRoutine, markRoutine, setRoutineSteps, setSettings, DEVICE_ID, DEFAULT_ROUTINE } from "../lib/store.js";
import { useTimer, startTimer, pauseTimer, go, useRoute } from "../lib/session.js";
import { dayKey, todayKey, streakFrom, fmtClock, fmtMinutes, greeting, dayLabel } from "../lib/dates.js";
import { useRecordings } from "../lib/recordings.js";
import { useHubStatus } from "../lib/hub.js";
import { openRecorder } from "../lib/recordCtx.js";
import { ALL_LESSONS, AWAY_LESSONS, lessonSongs, currentLesson } from "../data/lessons.js";
import { EXERCISES } from "../data/exercises.js";
import { SONGS, FILM_SONGS } from "../data/songs.js";
import { COURSE } from "../data/course.js";
import { PRACTICE_TIPS } from "../data/reference.js";
import { Icon, Ring, MiniCheck, Portal, useDialogFocus, confetti } from "./ui.jsx";
import { lessonReadiness } from "../lib/readiness.js";
import { todayPartDone } from "../lib/moreToday.js";
import { useRoutineRun, openItem, startRoutine, resumeRoutine, nextRoutine, finishRoutine, closeRoutine, keepLooping } from "../lib/routineRun.js";
import { TRAINERS } from "../data/trainers.js";
const Onboarding = React.lazy(() => import("./Onboarding.jsx")); // first run only

// ======================================================================
// What each routine step opens, resolved from progress
// ======================================================================
//
// A routine step is { id, text, min, kind? }. `kind` says what it opens; the
// default steps (warm / scale / ex / song / rec) and steps without a kind are
// inferred from the id, then from the wording. The target is resolved from
// where the learner is: the current lesson (first lesson not done, from the
// welcome's starting point on), its exercises at their working BPM, a scale
// of the day from the lessons so far, the song in progress, and so on.

const WARM_ID = "ex-long-tones";
const SCALE_RE = /alankar|scale|aroh|octaves|skipping/i;
const exById = new Map(EXERCISES.map((e) => [e.id, e]));
const allSongs = (s) => [...SONGS, ...FILM_SONGS, ...(s.customSongs || [])];
const uniq = (list) => [...new Set(list)];
const dayNum = () => Math.floor(new Date(`${todayKey()}T12:00`).getTime() / 86400000);
const bpmOf = (s, e) => s.exBpm[e.id] ?? e.ladder?.[0];
const byRecent = (s) => (a, b) => (s.lastOpened[b.id] || 0) - (s.lastOpened[a.id] || 0);

const TOOL_INFO = {
  tanpura: ["Tanpura", "tanpura"], metronome: ["Metronome", "metro"], tuning: ["Tuning", "tuner"],
  fingerboard: ["Fingerboard", "fingerboard"], taals: ["Taals", "drum"], raags: ["Raags", "moon"],
};
const TRAINER_ICON = { notes: "score", rhythm: "drum", sight: "eye", swara: "headphones", intervals: "arrowsH", keys: "score", taal: "drum" };

/** Options for "Opens" in the routine editor. */
export const KIND_OPTIONS = [
  ["auto", "Auto (from the wording)"],
  ["lesson", "Current lesson"],
  ["warm", "Warm-up: long tones"],
  ["scale", "Scale / alankar of the day"],
  ["exercise", "Current exercise at its BPM"],
  ["song", "Your song"],
  ["record", "Record a take"],
  ["reading", "Next read-music chapter"],
  ...TRAINERS.map((t) => [`trainer:${t.id}`, `Trainer · ${t.title}`]),
  ...Object.entries(TOOL_INFO).map(([id, [label]]) => [`tool:${id}`, `Tool · ${label}`]),
  ["none", "Nothing — just tick it"],
];

const KIND_BY_ID = { warm: "warm", scale: "scale", ex: "exercise", song: "song", rec: "record" };
// The default steps' wording describes the slot; once resolved, the target is the headline and this is its role.
const ROLE = { warm: "Warm-up", scale: "Scale of the day", ex: "Exercise", song: "Song", rec: "Record & listen back" };
const DEFAULT_TEXT = Object.fromEntries(DEFAULT_ROUTINE.map((x) => [x.id, x.text]));
/** Context line under a resolved step: its role (or the learner's own wording) and the target's detail. */
export const stepRole = (it) => (it.role || (DEFAULT_TEXT[it.id] === it.text && ROLE[it.id]) || it.text);
const INFER = [
  [/record|take\b/, "record"],
  [/warm|long.?tone/, "warm"],
  [/scale|alankar|aroh|arpeggio/, "scale"],
  [/sight/, "trainer:sight"],
  [/interval/, "trainer:intervals"],
  [/\bear\b|swara/, "trainer:swara"],
  [/rhythm|tapp/, "trainer:rhythm"],
  [/read|staff|chapter/, "reading"],
  [/taal|clap|theka/, "tool:taals"],
  [/tanpura|drone|\bsing/, "tool:tanpura"],
  [/metronome/, "tool:metronome"],
  [/\btun(e|ing)\b/, "tool:tuning"],
  [/exercise|bpm|étude|etude|technique/, "exercise"],
  [/song|composition|bandish|piece|repertoire/, "song"],
  [/lesson/, "lesson"],
];

export function stepKind(step) {
  if (step.kind && step.kind !== "auto") return step.kind;
  if (KIND_BY_ID[step.id]) return KIND_BY_ID[step.id];
  const t = String(step.text || "").toLowerCase();
  for (const [re, k] of INFER) if (re.test(t)) return k;
  return "none";
}

const lessonIdx = (id) => ALL_LESSONS.findIndex((l) => l.id === id);
const lessonExercises = (l) => (l?.exercises || []).map((id) => exById.get(id)).filter(Boolean);

/** The lesson to work on: the first one not done, from the welcome's starting point on. */
export { currentLesson }; // lives in data/lessons.js so Path and Today agree

/** Everything the routine resolves against. */
export function routineContext(s) {
  const lesson = currentLesson(s);
  const ci = lesson ? lessonIdx(lesson.id) : ALL_LESSONS.length - 1;
  const upto = ALL_LESSONS.slice(0, ci + 1);
  const newestFirst = [...upto].reverse(); // current lesson, then the ones before it
  const songsAll = allSongs(s);
  const songById = new Map(songsAll.map((x) => [x.id, x]));

  // exercise: an in-progress climb in this lesson, else its first open one, else the newest open one before it
  const pool = uniq(newestFirst.flatMap(lessonExercises)).filter((e) => e.id !== WARM_ID);
  const open = pool.filter((e) => !s.done[e.id]);
  const here = lessonExercises(lesson).filter((e) => e.id !== WARM_ID && !s.done[e.id]);
  const climbing = (list) => list.filter((e) => s.exBpm[e.id]).sort(byRecent(s))[0];
  const exercise = climbing(here) || here[0] || climbing(open) || open[0] || null;

  // scale / alankar of the day: rotates through every scale met so far (mastered ones too)
  const scales = uniq(upto.flatMap(lessonExercises)).filter((e) => SCALE_RE.test(e.title) && e.id !== exercise?.id);
  const scale = scales.length ? scales[dayNum() % scales.length] : null;

  // song: one you're working on, else the lesson's, else (too early to play one) one to listen to
  const working = songsAll.filter((x) => !s.done[x.id] && (s.fav[x.id] || s.lastOpened[x.id])).sort(byRecent(s))[0];
  const fromLessons = newestFirst.flatMap((l) => lessonSongs(l).map((x) => songById.get(x.id))).filter((x) => x && !s.done[x.id])[0];
  let listen = null;
  if (!working && !fromLessons) {
    for (const l of ALL_LESSONS.slice(ci + 1)) {
      const first = lessonSongs(l).map((x) => songById.get(x.id)).find(Boolean);
      if (first) { listen = { song: first, lesson: l }; break; }
    }
  }
  const song = working || fromLessons || null;

  const chapterIds = uniq(newestFirst.flatMap((l) => l.read || []));
  const chapter = COURSE.find((c) => chapterIds.includes(c.id) && !s.done[c.id]) || COURSE.find((c) => !s.done[c.id]) || null;
  const trainer = uniq(newestFirst.flatMap((l) => l.trainers || []))[0] || null;
  const beforeBowing = !!lesson && lesson.levelId === "lv0";
  const sa = String(s.settings.saName || "D4").replace(/\d/, "").replace("#", "♯");
  return { s, lesson, exercise, scale, song, listen, chapter, trainer, beforeBowing, sa };
}

const exTarget = (s, e, extra) => ({ label: e.title, detail: `${bpmOf(s, e)} BPM${extra ? ` · ${extra}` : ""}`, to: `exercise/${e.id}`, icon: "target" });
const lessonTarget = (l) => ({ label: l.title, detail: `Lesson · ${l.levelTitle}`, to: `lesson/${l.id}`, icon: "path" });
const trainerTarget = (id) => {
  const t = TRAINERS.find((x) => x.id === id);
  return t ? { label: t.title, detail: "Trainer", to: `train/${id}`, icon: TRAINER_ICON[id] || "target" } : null;
};
const toolTarget = (id, detail) => (TOOL_INFO[id] ? { label: TOOL_INFO[id][0], detail, to: `tools/${id}`, icon: TOOL_INFO[id][1] } : null);

/** Resolve a step kind to { label, detail, to, icon, action? } (null = tick only). */
export function resolveKind(kind, ctx, prev = []) {
  const { s, lesson, exercise, scale, song, listen, chapter, trainer, beforeBowing, sa } = ctx;
  switch (kind) {
    case "lesson": return lesson ? lessonTarget(lesson) : null;
    case "warm": {
      if (beforeBowing) return { label: "Posture check", detail: "Hold it, no hands, 2 minutes", to: "visual/posture", icon: "eye" };
      const e = exById.get(WARM_ID);
      return e ? exTarget(s, e) : null;
    }
    case "scale":
      if (scale) return { ...exTarget(s, scale, "scale of the day"), icon: "loop" };
      return { label: "Sing S R G m P with the drone", detail: `Tanpura · Sa = ${sa}`, to: "tools/tanpura", icon: "tanpura" };
    case "exercise":
      if (exercise) return exTarget(s, exercise, s.exBpm[exercise.id] ? "your working tempo" : "first rung");
      return lesson ? lessonTarget(lesson) : null;
    case "song":
      if (song) return { label: song.title, detail: song.composer || "Your song", to: `song/${song.id}`, icon: "music" };
      if (listen) return { label: `Listen: ${listen.song.title}`, detail: `you'll play it in “${listen.lesson.title}”`, to: `song/${listen.song.id}`, icon: "headphones", listenOnly: true };
      return null;
    case "record": {
      // file it under the piece just practised (not one you only listened to)
      const on = [...prev].reverse().find((p) => p.to && /^(song|exercise|lesson)\//.test(p.to) && !p.listenOnly);
      if (beforeBowing) return { label: "Posture photo", detail: "record button → photo; compare it next month", to: on?.to || (lesson ? `lesson/${lesson.id}` : null), icon: "camera", action: "record" };
      return { label: "Record a take", detail: on ? `of ${on.label}, then listen back` : "and listen back", to: on?.to || null, icon: "mic", action: "record" };
    }
    case "reading": return chapter ? { label: chapter.title, detail: "Read music", to: `read/${chapter.id}`, icon: "book" } : null;
    default:
      if (kind.startsWith("trainer:")) return trainerTarget(kind.slice(8)) || (trainer ? trainerTarget(trainer) : null);
      if (kind.startsWith("tool:")) return toolTarget(kind.slice(5), kind === "tool:tanpura" ? `Sa = ${sa}` : undefined);
      return null;
  }
}

/** The no-violin day: voice, ears, eyes and hands, from the No-violin track. */
function awayItems(ctx) {
  const { s, lesson, song, listen, chapter, sa } = ctx;
  const away = AWAY_LESSONS.find((l) => !s.done[l.id]) || AWAY_LESSONS[dayNum() % AWAY_LESSONS.length];
  const pool = uniq([...(lesson?.trainers || []), ...(away.trainers || []), "swara", "rhythm", "intervals", "notes", "taal"]);
  const trainerId = pool[dayNum() % Math.min(pool.length, 3)];
  const tr = trainerTarget(trainerId);
  const warm = away.id === "nv-sing" // the lesson is the singing — warm up the hands and the count instead
    ? { id: "nv-warm", text: "Warm-up", min: 5, kind: "tool:taals", ...toolTarget("taals"), label: "Clap one taal cycle", detail: "taali & khali with the theka" }
    : { id: "nv-warm", text: "Warm-up", min: 5, kind: "tool:tanpura", ...toolTarget("tanpura"), label: "Sing Sa with the drone", detail: `Tanpura · Sa = ${sa}` };
  const items = [
    warm,
    { id: "nv-lesson", text: "No-violin lesson", min: away.mins || 10, kind: "lesson", ...lessonTarget(away), detail: away.goal },
    tr && { id: "nv-train", text: "Ear & eye trainer", min: 10, kind: `trainer:${trainerId}`, ...tr, detail: "a few minutes, fully focused" },
  ];
  const study = song || listen?.song;
  if (chapter) items.push({ id: "nv-read", text: "Read music", min: 10, kind: "reading", label: chapter.title, detail: "one chapter, with its quiz", to: `read/${chapter.id}`, icon: "book" });
  else if (study) items.push({ id: "nv-study", text: "Score study", min: 10, kind: "song", label: study.title, detail: "listen, follow the staff, then sing it", to: `song/${study.id}`, icon: "music" });
  return items.filter(Boolean);
}

/** The routine for today as items: { id, text, min, kind, label?, detail?, to?, icon?, action? }. */
export function planRoutine(s, mode = "violin") {
  const ctx = routineContext(s);
  if (mode === "away") return awayItems(ctx);
  const out = [];
  for (const step of s.routineSteps || []) {
    const kind = stepKind(step);
    out.push({ id: step.id, text: step.text, min: step.min, kind, ...(resolveKind(kind, ctx, out) || {}) });
  }
  return out;
}


// ======================================================================
// Shared bits
// ======================================================================

/** Activity score per day (minutes + 5 per completion / recording) and the streak. */
function useActivity() {
  const s = useStore();
  const { list: recs, loaded } = useRecordings();
  const activity = useMemo(() => {
    const m = new Map();
    for (const [k, sec] of Object.entries(s.practice)) m.set(k, (m.get(k) || 0) + sec / 60);
    // completions count; "ready to move on" ticks (ready:<lesson>:<n>) are self-checks, not practice
    for (const [id, ts] of Object.entries(s.done)) { if (id.startsWith("ready:") || typeof ts !== "number") continue; const k = dayKey(ts); m.set(k, (m.get(k) || 0) + 5); }
    for (const r of recs) { const k = dayKey(r.createdAt); m.set(k, (m.get(k) || 0) + 5); }
    return m;
  }, [s.practice, s.done, recs]);
  return { s, recs, loaded, activity, streak: streakFrom(new Set(activity.keys())) };
}

// Streak flame: grows a size at each milestone.
const MILESTONES = [3, 7, 14, 30, 60, 100, 365];
const flameTier = (streak) => (streak <= 0 ? -1 : MILESTONES.filter((m) => streak >= m).length);
const nextMilestone = (streak) => MILESTONES.find((m) => m > streak);

function Flame({ streak, grow = false, size = 44 }) {
  const id = useId().replace(/:/g, "");
  const tier = flameTier(streak);
  return (
    <span className={`t-flame ${tier < 0 ? "off" : `tier${Math.min(7, tier)}`} ${grow ? "grow" : ""}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 24 24" width={size} height={size}>
        <defs>
          <linearGradient id={`fl${id}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ef4444" />
            <stop offset="0.55" stopColor="#f2711c" />
            <stop offset="1" stopColor="#facc15" />
          </linearGradient>
        </defs>
        <path className="fl-outer" fill={`url(#fl${id})`} d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
        <path className="fl-core" fill="#fde68a" d="M12 21.2a3.4 3.4 0 0 1-3.4-3.4c0-1.5 1-2.4 1.8-3.3.5-.6.9-1.3 1-2.2 1.5 1.1 4 3.1 4 5.5a3.4 3.4 0 0 1-3.4 3.4z" />
      </svg>
    </span>
  );
}

// Once-a-day effects (goal sweep, milestone flame) are remembered per device.
const FX_KEY = "violin-sheet.today-fx.v1";
const readFx = () => { try { return JSON.parse(localStorage.getItem(FX_KEY) || "{}") || {}; } catch { return {}; } };
const writeFx = (patch) => { try { localStorage.setItem(FX_KEY, JSON.stringify({ ...readFx(), ...patch })); } catch { /* storage blocked */ } };

// "With violin" / "No violin" routine — per device, for today only.
const MODE_KEY = "violin-sheet.routine-mode.v1";
function readMode() {
  try { const m = JSON.parse(localStorage.getItem(MODE_KEY) || "null"); return m && m.day === todayKey() ? m.mode : "violin"; } catch { return "violin"; }
}
function writeMode(mode) {
  try { localStorage.setItem(MODE_KEY, JSON.stringify({ day: todayKey(), mode })); } catch { /* storage blocked */ }
}

// ======================================================================
// Session strip (mounted app-wide, see SheetApp) + finished summary
// ======================================================================

/** Sits under the top bar while a routine runs: step n of N, the clock, Done → next. */
export function RoutineStrip() {
  const r = useRoutineRun();
  const s = useStore();
  const timer = useTimer();
  const route = useRoute();
  const ref = useRef(null);
  const [top, setTop] = useState(0);
  useEffect(() => {
    if (!r || r.finished) return undefined;
    const bar = document.querySelector(".topbar");
    if (!bar) return undefined;
    const measure = () => setTop(bar.getBoundingClientRect().height);
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(bar);
    return () => ro?.disconnect();
  }, [!!r && !r.finished]);
  if (!r) return null;
  if (r.finished) return <RoutineSummary r={r} />;

  const it = r.items[r.idx];
  const n = r.items.length;
  const last = r.items.slice(r.idx + 1).every((x) => (s.routine[todayKey()] || {})[x.id]);
  const ticks = s.routine[todayKey()] || {};
  const itemSec = Math.max(0, timer.elapsed - (timer.elapsed >= r.itemAt ? r.itemAt : 0));
  const frac = it.min ? Math.min(1, itemSec / (it.min * 60)) : 0;
  const here = !it.to || route === it.to;
  const over = it.min && itemSec >= it.min * 60;
  const loop = r.loop;
  const hiLoop = loop?.lang === "hi";
  return (
    <div className="rt-strip" ref={ref} role="region" aria-label="Routine in progress" style={top ? { top } : undefined}>
      <div className="rt-strip-top">
        <span className="rt-k">{loop ? `Practice loop · round ${r.round}` : `${r.mode === "away" ? "No-violin routine" : "Routine"} · ${r.idx + 1} of ${n}`}</span>
        <span className="rt-segs" aria-hidden="true">
          {loop ? <i className="cur" style={{ "--p": frac }} /> : r.items.map((x, i) => (
            <i key={x.id} className={ticks[x.id] ? "done" : i === r.idx ? "cur" : r.skipped.includes(x.id) ? "skip" : ""} style={i === r.idx ? { "--p": frac } : undefined} />
          ))}
        </span>
        <button className={`rt-clock ${timer.running ? "live" : ""} ${over ? "over" : ""}`} onClick={timer.running ? pauseTimer : startTimer}
          aria-label={`${timer.running ? "Pause" : "Resume"} the practice timer — ${fmtClock(itemSec)} of ${it.min} minutes on this step`}
          title={`Session ${fmtClock(timer.elapsed)}`}>
          <Icon name={timer.running ? "pause" : "play"} size={12} />{fmtClock(itemSec)}<span className="rt-of">/{it.min}m</span>
        </button>
        <button className="rt-end" onClick={finishRoutine} aria-label={loop ? "End the practice loop" : "End the routine"} title={loop ? "End the practice loop" : "End the routine"}><Icon name="x" size={15} /></button>
      </div>
      <div className="rt-strip-row">
        <button className={`rt-now grow ${here ? "here" : ""}`} onClick={() => openItem(it)} title={it.to && !here ? "Open it again" : undefined}>
          <span className="rt-ico"><Icon name={it.icon || "check"} size={16} /></span>
          <span className="rt-now-text">
            <span className="rt-t">{it.label || it.text}</span>
            <span className="rt-d">{it.label ? stepRole(it) : "Tick it when you're done"}{it.detail ? ` · ${it.detail}` : ""}</span>
          </span>
        </button>
        <button className="btn small ghost rt-skip" onClick={() => nextRoutine({ tick: false, elapsed: timer.elapsed })}>Skip</button>
        <button className={`btn small primary rt-next ${over ? "nudge" : ""}`} onClick={() => nextRoutine({ tick: true, elapsed: timer.elapsed })}>
          {loop ? (hiLoop ? "Agla round" : "Next round") : last ? "Finish" : "Done"}<Icon name={!loop && last ? "check" : "right"} size={15} />
        </button>
      </div>
      {it.focus && <div className="rt-focus"><b>{hiLoop ? "Is round mein:" : "This round:"}</b> {it.focus}</div>}
    </div>
  );
}

function RoutineSummary({ r }) {
  const { s, streak } = useActivity();
  const ref = useRef(null);
  useDialogFocus(true, ref);
  const f = r.finished;
  const complete = !r.loop && f.done >= f.total;
  const todaySec = s.practice[todayKey()] || 0;
  const goalSec = (s.settings.goalMin || 20) * 60;
  const reached = todaySec >= goalSec;
  const min = Math.max(0, Math.round(f.sec / 60));
  const loop = r.loop;
  const close = () => { closeRoutine(); go(loop?.back || "today"); };
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    if (complete) {
      const t = setTimeout(() => { const b = ref.current?.getBoundingClientRect(); if (b) confetti(b.left + b.width / 2, b.top + 40, 30); }, 250);
      return () => { clearTimeout(t); window.removeEventListener("keydown", onKey); };
    }
    return () => window.removeEventListener("keydown", onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Portal>
      <div className="scrim" onClick={close} />
      <div className="rt-done" role="dialog" aria-modal="true" aria-labelledby="rt-done-title" ref={ref} tabIndex={-1}>
        <div className={`rt-done-badge ${complete ? "all" : ""}`}><Icon name={complete ? "trophy" : "check"} size={30} /></div>
        <div className="kicker">{loop ? "Practice loop" : r.mode === "away" ? "No-violin routine" : "Today's routine"}</div>
        <h2 className="h2" id="rt-done-title">{complete ? "Routine complete" : "Session saved"}</h2>
        <p className="sub">
          {loop ? `${f.done} round${f.done === 1 ? "" : "s"} on “${loop.title}”. Same material, a new focus each time — that's how it gets clean.`
            : complete ? "Every step ticked. That's how the hard things get easy." : `${f.done} of ${f.total} steps ticked — the rest will wait for you on Today.`}
        </p>
        <div className="rt-done-stats">
          <div><b>{min}</b><span>minute{min === 1 ? "" : "s"}</span></div>
          <div><b>{loop ? f.done : `${f.done}/${f.total}`}</b><span>{loop ? (f.done === 1 ? "round" : "rounds") : "steps"}</span></div>
          <div><b className="rt-done-streak"><Flame streak={streak} size={30} />{streak}</b><span>day streak</span></div>
        </div>
        <div className={`rt-done-goal ${reached ? "hit" : ""}`}>
          <Ring value={todaySec / goalSec} size={40} stroke={5}><Icon name={reached ? "check" : "clock"} size={14} /></Ring>
          <span>{reached ? <><b>Today's goal reached.</b> {fmtMinutes(todaySec)} today.</> : <><b>{fmtMinutes(goalSec - todaySec)}</b> to today's {s.settings.goalMin}-minute goal.</>}</span>
        </div>
        <div className="row rt-done-actions">
          <button className="btn primary grow" data-autofocus onClick={close}>{loop ? "Back to the lesson" : "Back to Today"}</button>
          {loop
            ? <button className="btn grow" onClick={keepLooping}><Icon name="loop" size={15} />Keep going</button>
            : <button className="btn grow" onClick={() => { closeRoutine(); startTimer(); }}><Icon name="play" size={15} />Keep practising</button>}
        </div>
      </div>
    </Portal>
  );
}

// ======================================================================
// Today page
// ======================================================================

function Heatmap({ activity, pop }) {
  const WEEKS = 17;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const dow = (today.getDay() + 6) % 7; // Monday = 0
  const total = (WEEKS - 1) * 7 + dow + 1;
  const cells = [];
  for (let i = total - 1; i >= 0; i--) {
    const k = dayKey(today.getTime() - i * 86400000);
    const v = activity.get(k) || 0; // score: minutes + 5 per completion/recording
    const lv = v <= 0 ? 0 : v < 5 ? 1 : v < 15 ? 2 : v < 30 ? 3 : 4;
    cells.push(<i key={k} className={`${lv ? `l${lv}` : ""} ${i === 0 ? `today${pop ? " pop" : ""}` : ""}`} title={`${dayLabel(k)} · ${Math.round(v)}`} />);
  }
  return <div className="heat">{cells}</div>;
}

function RoutineEditor({ steps, onDone }) {
  const [draft, setDraft] = useState(() => steps.map((x) => ({ ...x, kind: x.kind || "auto" })));
  const patch = (i, p) => setDraft(draft.map((d, j) => (j === i ? { ...d, ...p } : d)));
  const save = () => {
    setRoutineSteps(draft.filter((d) => d.text.trim()).map(({ kind, ...rest }) => (kind && kind !== "auto" ? { ...rest, kind } : rest)));
    onDone();
  };
  return (
    <div className="card" id="today-routine">
      <div className="card-title"><Icon name="edit" size={18} /><h3 className="h3 grow">Edit routine</h3></div>
      <div className="stack-sm">
        {draft.map((s, i) => (
          <div className="rt-edit" key={s.id}>
            <input type="text" value={s.text} aria-label="Step" onChange={(e) => patch(i, { text: e.target.value })} />
            <div className="row">
              <label className="rt-edit-opens grow">
                <span className="small muted">Opens</span>
                <select value={s.kind} onChange={(e) => patch(i, { kind: e.target.value })}>
                  {KIND_OPTIONS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                </select>
              </label>
              <label className="rt-edit-min">
                <span className="small muted">Min</span>
                <input type="number" value={s.min} min="1" onChange={(e) => patch(i, { min: +e.target.value || 1 })} />
              </label>
              <button className="icon-btn" onClick={() => setDraft(draft.filter((_, j) => j !== i))} aria-label="remove step"><Icon name="trash" size={16} /></button>
            </div>
          </div>
        ))}
        <button className="btn small" onClick={() => setDraft([...draft, { id: `s${Date.now()}`, text: "New step", min: 5, kind: "auto" }])}>
          <Icon name="plus" size={16} /> Add step
        </button>
        <div className="row">
          <button className="btn primary small" onClick={save}>Save</button>
          <button className="btn small ghost" onClick={onDone}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function RoutineCard({ s, mode, setMode, elapsed }) {
  const [editing, setEditing] = useState(false);
  const r = useRoutineRun();
  const items = useMemo(() => planRoutine(s, mode), [s, mode]);
  const doneToday = s.routine[todayKey()] || {};
  const doneCount = items.filter((x) => doneToday[x.id]).length;
  const totalMin = items.reduce((a, x) => a + (x.min || 0), 0);
  const active = r && !r.finished && r.mode === mode ? r : null;
  const allDone = items.length > 0 && doneCount === items.length;

  if (editing) return <RoutineEditor steps={s.routineSteps} onDone={() => setEditing(false)} />;

  const open = (it) => {
    if (!it.to && !it.action) { toggleRoutine(it.id); return; }
    openItem(it);
  };
  return (
    <div className={`card routine-card ${mode === "away" ? "away" : ""}`} id="today-routine">
      <div className="card-title">
        <Icon name={mode === "away" ? "headphones" : "check"} size={18} />
        <h3 className="h3 grow">Today's routine</h3>
        <span className="small muted">{doneCount}/{items.length} · ~{totalMin} min</span>
        {mode === "violin" && (
          <button className="icon-btn ghost" onClick={() => setEditing(true)} aria-label="edit routine" title="Edit routine"><Icon name="edit" size={16} /></button>
        )}
      </div>
      <div className="seg rt-mode" role="group" aria-label="Routine type">
        <button className={mode === "violin" ? "on" : ""} aria-pressed={mode === "violin"} onClick={() => setMode("violin")}><Icon name="violin" size={14} />With violin</button>
        <button className={mode === "away" ? "on" : ""} aria-pressed={mode === "away"} onClick={() => setMode("away")}><Icon name="headphones" size={14} />No violin today</button>
      </div>
      <div className="rt-list">
        {items.map((it, i) => {
          const done = !!doneToday[it.id];
          const cur = active && active.idx === i;
          return (
            <div key={it.id} className={`rt-row ${done ? "done" : ""} ${cur ? "cur" : ""}`}>
              <MiniCheck done={done} onToggle={() => toggleRoutine(it.id)} title={done ? `Untick: ${it.text}` : `Tick: ${it.text}`} />
              <button className="rt-open grow" onClick={() => open(it)}>
                <span className="rt-role">{it.label ? <><Icon name={it.icon || "right"} size={12} />{stepRole(it)}</> : "Tick it when it's done"}</span>
                <span className="rt-text">{it.label || it.text}</span>
                {it.detail && <span className="rt-target">{it.detail}</span>}
              </button>
              <span className="small muted rt-min">{it.min}m</span>
              {(it.to || it.action) && <Icon name="right" size={15} style={{ color: "var(--muted)", flex: "none" }} />}
            </div>
          );
        })}
      </div>
      <div className="rt-foot">
        {active ? (
          <button className="btn primary block" onClick={resumeRoutine}><Icon name="play" size={16} />Resume · step {active.idx + 1} of {active.items.length}</button>
        ) : (
          <button className={`btn ${allDone ? "" : "primary"} block`} onClick={() => startRoutine(mode, items, elapsed)} disabled={!items.length}>
            <Icon name={allDone ? "loop" : "play"} size={16} />
            {allDone ? "All done today — run it again" : doneCount ? `Continue routine · ${items.length - doneCount} left` : `Start routine · ~${totalMin} min`}
          </button>
        )}
        {mode === "away" && <button className="btn small ghost block" onClick={() => go("path/away")}>All no-violin lessons & trainers <Icon name="right" size={14} /></button>}
      </div>
    </div>
  );
}

function JourneyCard({ media, practice }) {
  const photos = media.filter((m) => m.kind === "photo").slice(0, 3);
  const takes = media.filter((m) => (m.kind || "audio") === "audio").length;
  const days = Object.values(practice).filter((x) => x >= 60).length;
  const empty = !days && !takes && !photos.length;
  return (
    <div className="card tap journey-card" onClick={() => go("library")}>
      <div className="row">
        <div className="grow">
          <div className="kicker">Your journey</div>
          <div style={{ fontWeight: 800, fontSize: 15, marginTop: 2 }}>
            {empty ? "It starts with one photo" : `${days} practice day${days === 1 ? "" : "s"} · ${takes} take${takes === 1 ? "" : "s"} · ${photos.length ? `${media.filter((m) => m.kind === "photo").length} photos` : "no photos yet"}`}
          </div>
          <div className="small muted" style={{ marginTop: 2 }}>{photos.length ? "See how your posture and sound have changed" : "Add a photo of how you hold the violin — compare it in a month"}</div>
        </div>
        {photos.length > 0 ? (
          <div className="jc-stack">{photos.map((p, i) => <i key={p.id} style={{ backgroundImage: p.thumb ? `url(${p.thumb})` : undefined, zIndex: 3 - i }} />)}</div>
        ) : <Icon name="timeline" size={24} />}
      </div>
    </div>
  );
}

function ContinueCard({ kicker, title, meta, onClick, icon, hue = 38 }) {
  return (
    <div className="card tap" onClick={onClick}>
      <div className="row">
        <div style={{ width: 44, height: 44, borderRadius: 14, display: "grid", placeItems: "center", background: `hsla(${hue}, 85%, 55%, 0.15)`, color: `hsl(${hue}, 85%, 60%)`, flex: "none" }}>
          <Icon name={icon} size={22} />
        </div>
        <div className="grow">
          <div className="kicker">{kicker}</div>
          <div className="card-name" style={{ marginTop: 2 }}>{title}</div>
          {meta && <div className="small muted" style={{ marginTop: 2 }}>{meta}</div>}
        </div>
        <Icon name="right" size={18} />
      </div>
    </div>
  );
}

function EmptyProgress({ lesson, onTour }) {
  return (
    <div className="card t-empty stagger">
      <div className="t-empty-art" aria-hidden="true">
        <i><Icon name="path" size={18} /></i><i><Icon name="target" size={18} /></i><i><Icon name="music" size={18} /></i>
      </div>
      <div className="grow">
        <h3 className="h3">Your progress will collect here</h3>
        <p className="sub">Finish a lesson, climb a BPM rung, learn a song or record a take — each one adds a tile. Ten good minutes earn the first.</p>
        <div className="row wrap" style={{ marginTop: 10, gap: 8 }}>
          {lesson && <button className="btn primary small" onClick={() => go(`lesson/${lesson.id}`)}><Icon name="play" size={14} />Start “{lesson.title}”</button>}
          <button className="btn small ghost" onClick={onTour}><Icon name="compass" size={14} />Welcome tour</button>
        </div>
      </div>
    </div>
  );
}

const isFresh = (s, recs) =>
  !Object.keys(s.done).length && !Object.keys(s.practice).length && !Object.keys(s.exBpm).length
  && !recs.length && !(s.customSongs || []).length && !Object.keys(s.songVersions || {}).length;

export default function Today() {
  const { s, recs, loaded, activity, streak } = useActivity();
  const timer = useTimer();
  const hub = useHubStatus();
  const takes = recs.filter((r) => (r.kind || "audio") === "audio");
  const tk = todayKey();

  const todaySec = s.practice[tk] || 0;
  const liveSec = todaySec + timer.chunk;
  const goalSec = Math.max(60, (s.settings.goalMin || 20) * 60);
  const reached = liveSec >= goalSec;
  const totalSec = Object.values(s.practice).reduce((a, b) => a + b, 0);

  const [mode, setModeState] = useState(readMode);
  const setMode = (m) => { setModeState(m); writeMode(m); };

  // ---- first run: the welcome, once (synced) — after a paired device has had a moment to sync ----
  const [tour, setTour] = useState(false);
  const [waited, setWaited] = useState(false);
  const needsWelcome = !s.settings.onboarded && loaded && isFresh(s, recs);
  useEffect(() => {
    if (!needsWelcome) return undefined;
    const t = setTimeout(() => setWaited(true), 2500);
    return () => clearTimeout(t);
  }, [needsWelcome]);
  const hubSettled = waited || !["idle", "searching", "syncing"].includes(hub.state);
  const showWelcome = tour || (needsWelcome && hubSettled);
  const closeWelcome = () => {
    if (!getState().settings.onboarded) setSettings({ onboarded: Date.now() });
    setTour(false);
  };

  // ---- delight: the ring sweeps and today's square fills when the goal is reached; the flame grows at milestones ----
  const ringRef = useRef(null);
  const [fxGoal, setFxGoal] = useState(false);
  useEffect(() => {
    if (!reached || readFx().goal === tk) return;
    writeFx({ goal: tk });
    setFxGoal(true);
    setTimeout(() => { const r = ringRef.current?.getBoundingClientRect(); if (r) confetti(r.left + r.width / 2, r.top + r.height / 2); }, 950);
  }, [reached, tk]);
  const [fxFlame, setFxFlame] = useState(false);
  useEffect(() => {
    if (!MILESTONES.includes(streak) || !activity.has(tk)) return;
    const key = `${tk}:${streak}`;
    if (readFx().flame === key) return;
    writeFx({ flame: key });
    setFxFlame(true);
  }, [streak, tk, activity]);

  const lesson = currentLesson(s);
  const nextReady = lesson ? lessonReadiness(lesson, s, recs) : null;
  const climbing = EXERCISES
    .filter((e) => !s.done[e.id] && (s.exBpm[e.id] || s.lastOpened[e.id]))
    .sort((a, b) => (s.lastOpened[b.id] || 0) - (s.lastOpened[a.id] || 0))
    .slice(0, 2);
  const suggestedEx = climbing.length ? climbing : EXERCISES.filter((e) => !s.done[e.id]).slice(0, 1);
  const songs = allSongs(s);
  const song = songs
    .filter((x) => !s.done[x.id] && (s.fav[x.id] || s.lastOpened[x.id]))
    .sort((a, b) => (s.lastOpened[b.id] || 0) - (s.lastOpened[a.id] || 0))[0];

  const tiles = [
    { l: "Lessons", v: ALL_LESSONS.filter((l) => s.done[l.id]).length, of: ALL_LESSONS.length },
    { l: "Mastered", v: EXERCISES.filter((e) => s.done[e.id]).length, of: EXERCISES.length },
    { l: "Songs", v: songs.filter((x) => s.done[x.id]).length },
    { l: "Recordings", v: takes.length },
    { l: "Reading", v: COURSE.filter((c) => s.done[c.id]).length, of: COURSE.length },
    s.quiz.answered > 0 && { l: "Quiz", v: Math.round((s.quiz.correct / s.quiz.answered) * 100), unit: "%", always: true },
  ].filter((t) => t && (t.v > 0 || t.always));
  const tip = PRACTICE_TIPS[new Date().getDate() % PRACTICE_TIPS.length];

  const nextM = nextMilestone(streak);
  const firstDay = activity.size === 0;

  const toggleTimer = () => (timer.running ? pauseTimer() : startTimer());
  const noViolin = () => {
    if (mode === "away") { setMode("violin"); return; }
    setMode("away");
    const el = document.getElementById("today-routine");
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => el?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }), 30);
  };

  const sub = reached
    ? "Goal reached today. Anything more is a bonus."
    : totalSec < 1 && liveSec < 1
      ? `Your first ${s.settings.goalMin} minutes start here.`
      : `${fmtMinutes(Math.max(0, goalSec - liveSec))} to today's goal.`;

  return (
    <div className="page stack today-page">
      <div className={`hero stagger t-hero ${reached ? "goal-hit" : ""}`}>
        <div className="row" style={{ alignItems: "flex-start" }}>
          <div className="grow">
            <div className="kicker">{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</div>
            <h1 className="h1">{greeting()}</h1>
            <p className="sub">{sub}</p>
          </div>
          <div className={`t-ring ${reached ? "done" : ""} ${fxGoal ? "sweep" : ""}`} ref={ringRef}>
            <Ring value={liveSec / goalSec} size={92} stroke={9}>
              <div>
                {reached ? <div className="t-ring-check"><Icon name="check" size={22} stroke={3} /></div> : <div style={{ fontSize: 20, lineHeight: 1 }}>{Math.floor(liveSec / 60)}</div>}
                <div className="small muted" style={{ fontWeight: 700 }}>{reached ? `${Math.floor(liveSec / 60)} min` : `/ ${s.settings.goalMin} min`}</div>
              </div>
            </Ring>
            <i className="t-ring-sweep" aria-hidden="true" />
          </div>
        </div>
        <div className="row" style={{ marginTop: 14 }}>
          <button className={`btn ${timer.running ? "" : "tonal"} grow`} onClick={toggleTimer}>
            <Icon name={timer.running ? "pause" : "play"} size={18} />
            {timer.running ? `Pause · ${fmtClock(timer.elapsed)}` : timer.elapsed > 0 ? `Resume practice · ${fmtClock(timer.elapsed)}` : "Start practice session"}
          </button>
        </div>
      </div>

      <div className="card stagger t-streak">
        <div className="row between" style={{ marginBottom: 10 }}>
          <div className="row">
            <Flame streak={streak} grow={fxFlame} />
            <div>
              <div className="serif" style={{ fontSize: 24, fontWeight: 800, lineHeight: 1 }}>{firstDay ? "Day one" : `${streak} day${streak === 1 ? "" : "s"}`}</div>
              <div className="small muted">
                {firstDay ? "practise today to light the first square"
                  : streak === 0 ? "practise today to start a new streak"
                    : nextM ? `practice streak · ${nextM - streak} to the ${nextM}-day flame` : "practice streak — legendary"}
              </div>
            </div>
          </div>
          {!firstDay && <span className="small muted">{fmtMinutes(totalSec)} total</span>}
        </div>
        <Heatmap activity={activity} pop={fxGoal} />
      </div>

      <div className="t-routine"><RoutineCard s={s} mode={mode} setMode={setMode} elapsed={timer.elapsed} /></div>

      <div className="t-continue stack-sm">
        <div className="row between" style={{ marginTop: 4 }}>
          <div className="kicker">{firstDay ? "Where to begin" : "Pick up where you left off"}</div>
          <span className="small muted swipe-hint">swipe →</span>
        </div>
        <div className="hscroll continue-rail stagger">
          {lesson && (
            <ContinueCard kicker={`Next lesson · ${lesson.levelTitle}`} title={lesson.title} meta={todayPartDone(lesson, nextReady) ? `Today's part done ✓ · ready ${nextReady.met}/${nextReady.total} · open it for what else to practise`
              : `${lesson.mins} min${nextReady?.total ? ` · ready ${nextReady.met}/${nextReady.total}` : ""} · ${lesson.goal}`}
              icon="path" hue={lesson.hue} onClick={() => go(`lesson/${lesson.id}`)} />
          )}
          {suggestedEx.map((e) => (
            <ContinueCard key={e.id} kicker={s.exBpm[e.id] ? "Keep climbing" : "Try this exercise"} title={e.title}
              meta={s.exBpm[e.id] ? `Working at ${s.exBpm[e.id]} BPM · top rung ${e.ladder[e.ladder.length - 1]}` : e.desc}
              icon="target" hue={205} onClick={() => go(`exercise/${e.id}`)} />
          ))}
          {song && <ContinueCard kicker="Your song" title={song.title} meta={song.composer} icon="music" hue={300} onClick={() => go(`song/${song.id}`)} />}
          {takes[0] && (
            <ContinueCard kicker="Latest recording" title={takes[0].title} meta={`${dayLabel(dayKey(takes[0].createdAt))} · ${fmtClock(takes[0].durationSec || 0)}`}
              icon="mic" hue={350} onClick={() => go("library/takes")} />
          )}
        </div>
      </div>

      <div className="t-journey"><JourneyCard media={recs} practice={s.practice} /></div>

      {tiles.length ? (
        <div className="grid-3 stagger t-stats">
          {tiles.map((t) => (
            <div key={t.l} className="stat"><div className="v">{t.v}{t.of ? <span className="small muted">/{t.of}</span> : t.unit ? <span className="small muted">{t.unit}</span> : null}</div><div className="l">{t.l}</div></div>
          ))}
        </div>
      ) : <EmptyProgress lesson={lesson} onTour={() => setTour(true)} />}

      <div className="callout tip row t-tip" style={{ alignItems: "flex-start" }}>
        <Icon name="sparkle" size={18} />
        <div><strong>Tip of the day. </strong>{tip}</div>
      </div>

      <div className="row wrap t-chips" style={{ gap: 8 }}>
        <button className={`chip t-chip ${mode === "away" ? "on" : ""}`} onClick={noViolin} aria-pressed={mode === "away"}><Icon name="headphones" size={15} />No violin today</button>
        <button className="chip t-chip" onClick={() => go("tools/metronome")}><Icon name="metro" size={15} />Metronome</button>
        <button className="chip t-chip" onClick={() => go("tools/tanpura")}><Icon name="tanpura" size={15} />Tanpura</button>
        <button className="chip t-chip" onClick={() => go("tools/tuning")}><Icon name="tuner" size={15} />Tuning</button>
        <button className="chip t-chip" onClick={() => go("tools/fingerboard")}><Icon name="fingerboard" size={15} />Fingerboard</button>
        <button className="chip t-chip" onClick={() => setTour(true)}><Icon name="compass" size={15} />Welcome & setup</button>
      </div>

      {showWelcome && <React.Suspense fallback={null}><Onboarding onClose={closeWelcome} /></React.Suspense>}
    </div>
  );
}
