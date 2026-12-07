// The guided session ("Start routine" on Today, "Practice loop" on a lesson): one item after another,
// timer on, shown by RoutineStrip (Today.jsx, mounted app-wide). Per tab (sessionStorage) — a reload
// keeps it, other devices never see it. Lives here so any page can start one without importing Today.
import { useSyncExternalStore } from "react";
import { getState, markRoutine, DEVICE_ID } from "./store.js";
import { go, startTimer, pauseTimer, timerElapsed } from "./session.js";
import { openRecorder } from "./recordCtx.js";
import { todayKey } from "./dates.js";

const uniq = (list) => [...new Set(list)];

const RUN_KEY = "violin-sheet.routine-run.v1";
const runListeners = new Set();
let run = null;
if (typeof sessionStorage !== "undefined") {
  try {
    const r = JSON.parse(sessionStorage.getItem(RUN_KEY) || "null");
    if (r && Array.isArray(r.items) && r.items.length && Date.now() - (r.startedAt || 0) < 12 * 3600e3) run = r;
  } catch { /* storage blocked */ }
}
function setRun(next) {
  run = next;
  try { if (next) sessionStorage.setItem(RUN_KEY, JSON.stringify(next)); else sessionStorage.removeItem(RUN_KEY); } catch { /* storage blocked */ }
  runListeners.forEach((f) => f());
}
export const useRoutineRun = () =>
  useSyncExternalStore((f) => { runListeners.add(f); return () => runListeners.delete(f); }, () => run, () => null);

const devSec = (day) => getState().practiceDev?.[DEVICE_ID]?.[day]?.[0] || 0;

export function openItem(it) {
  if (!it) return;
  if (it.to) go(it.to);
  if (it.action === "record") setTimeout(openRecorder, it.to ? 350 : 0);
}

/** Start (or restart) the routine: timer on, first step not yet ticked today opens. */
export function startRoutine(mode, items, elapsed = 0) {
  if (!items.length) return;
  const day = todayKey();
  const ticks = getState().routine[day] || {};
  let idx = items.findIndex((it) => !ticks[it.id]);
  if (idx < 0) idx = 0;
  pauseTimer(); // banks time already running, so the session's own minutes start clean
  setRun({ mode, items, idx, startDay: day, startSec: devSec(day), startedAt: Date.now(), itemAt: elapsed, skipped: [], finished: null });
  startTimer();
  openItem(items[idx]);
}

/** Practice loop (lib/moreToday.js practiceLoop): rounds that go round and round until you stop.
 *  Rounds never tick Today's routine; `rounds` counts the ones finished with "Next round". */
export function startLoop(items, { title, back, lang } = {}) {
  if (!items.length) return;
  const day = todayKey();
  pauseTimer();
  setRun({ mode: "loop", loop: { title, back, lang }, items, idx: 0, round: 1, rounds: 0, startDay: day, startSec: devSec(day), startedAt: Date.now(), itemAt: timerElapsed(), skipped: [], finished: null });
  startTimer();
  openItem(items[0]);
}

/** After "End": carry on with the same loop from the next round. */
export function keepLooping() {
  if (!run?.loop || !run.finished) return;
  const idx = (run.idx + 1) % run.items.length;
  setRun({ ...run, idx, round: run.round + 1, finished: null, itemAt: timerElapsed() }); // minutes + rounds keep adding up
  startTimer();
  openItem(run.items[idx]);
}

export function resumeRoutine() {
  if (!run || run.finished) return;
  startTimer();
  openItem(run.items[run.idx]);
}

/** Tick the current step (or skip it) and open the next one not yet done today. */
export function nextRoutine({ tick = true, elapsed = 0 } = {}) {
  if (!run || run.finished) return;
  if (run.loop) {
    const idx = (run.idx + 1) % run.items.length;
    setRun({ ...run, idx, round: run.round + 1, rounds: run.rounds + (tick ? 1 : 0), itemAt: elapsed });
    openItem(run.items[idx]);
    return;
  }
  const cur = run.items[run.idx];
  if (tick) markRoutine(cur.id, true);
  const skipped = tick ? run.skipped.filter((x) => x !== cur.id) : uniq([...run.skipped, cur.id]);
  const ticks = getState().routine[todayKey()] || {};
  let n = run.idx + 1;
  while (n < run.items.length && ticks[run.items[n].id]) n++;
  if (n >= run.items.length) {
    run = { ...run, skipped };
    finishRoutine();
    return;
  }
  const items = run.items;
  setRun({ ...run, idx: n, skipped, itemAt: elapsed });
  openItem(items[n]);
}

/** Stop here: timer paused, summary shown. */
export function finishRoutine() {
  if (!run || run.finished) return;
  pauseTimer();
  const today = todayKey();
  const sec = run.startDay === today ? devSec(today) - run.startSec : devSec(run.startDay) - run.startSec + devSec(today);
  const ticks = getState().routine[today] || {};
  const done = run.loop ? run.rounds : run.items.filter((it) => ticks[it.id]).length;
  setRun({ ...run, finished: { sec: Math.max(0, Math.round(sec)), done, total: run.loop ? null : run.items.length, at: Date.now() } });
}

export const closeRoutine = () => setRun(null);
