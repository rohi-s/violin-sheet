// Hash router + the practice-session timer. Both are tiny external stores so
// any component can subscribe without prop-drilling.

import { useSyncExternalStore } from "react";
import { addPracticeSeconds } from "./store.js";

// ---------------- router: #/tab/id ----------------
//
// Besides the current route the router keeps this tab's in-app trail: one
// entry per browser-history entry visited inside the app, each history entry
// tagged in history.state ({ vsSid, vsIdx }) so back/forward can be told apart
// from new navigation. It lives in sessionStorage, so a reload keeps it.
// Pages use it to know where you came from (useFrom / useTrail) and to return
// there (goBack / rewind / returnTo) instead of to a fixed list page.
//
// Navigation rules that keep the trail short and predictable:
// - go() to the current route does nothing; go() to the page you just came
//   from is a history.back() (no A → B → A → B ping-pong).
// - Moving between siblings — lesson → next lesson, trainer → another
//   trainer, tab → tab of one page — replaces the entry instead of stacking
//   it, so Back leaves the group in one step.
// - Back on a deep-linked page (nothing in the trail) replaces it with the
//   page's fallback (usually its list).
//
// Every route change also records how it happened (navInfo(): "forward",
// "back", "replace" — page transitions read it) and whether there's a scroll
// position to restore. A page host (SheetApp) can claimScroll() to apply the
// scroll itself once the new page is on screen (settleScroll); otherwise it
// happens here, a couple of frames after the route change.

const hasWindow = typeof window !== "undefined";
const routeListeners = new Set();
const readHash = () => (typeof location === "undefined" ? "today" : location.hash.replace(/^#\/?/, "") || "today");
const normPath = (p) => String(p ?? "").replace(/^#?\/?/, "") || "today";
// The pairing link (#pair=<key>) is consumed on load; never keep the key in the trail.
const clean = (r) => (/^pair=/i.test(r) ? "today" : r);

const NAV_KEY = "violin-sheet.nav.v1";
const MAX_TRAIL = 100;
const LATERAL = new Set(["lesson", "read", "train", "visual", "exercise", "song", "path", "library", "tools"]);
const EMPTY = Object.freeze([]);

let route = readHash();
// entries[i - base] is the route of absolute history position i; pos = current position.
let nav = { sid: "", base: 0, entries: [clean(route)], pos: 0, scroll: {} };
let pending = null; // { route, replace, dir? } — set by go() until its hashchange arrives
let landing = null; // { pos, route } — rewind(…, then): show `then` at that entry instead
let navSnap = { from: null, trail: EMPTY };
// The last route change: { seq, dir: "load" | "forward" | "back" | "replace", from, to, restoreY }.
let lastNav = { seq: 0, dir: "load", from: null, to: route, restoreY: 0 };
let scrollHosts = 0; // > 0 while a page host applies scrolling itself (claimScroll)

const at = (i) => nav.entries[i - nav.base] ?? null;
const notify = () => routeListeners.forEach((f) => f());
const leaveListeners = new Set();
/** Run fn(from, to) whenever the page is about to change — before the new page renders. Returns unsubscribe. */
export function onLeave(fn) { leaveListeners.add(fn); return () => leaveListeners.delete(fn); }
// Is the current history entry the one the trail says we're on?
const ours = () => {
  if (typeof history === "undefined") return false;
  const st = history.state;
  if (st && st.vsSid === nav.sid) return st.vsIdx === nav.pos;
  if (st?.vsSid || at(nav.pos) !== clean(readHash())) return false;
  stamp(); // our entry lost its tag (the pairing link is stripped with replaceState)
  return true;
};
const headOf = (r) => r.split("/")[0];
export const isLateral = (from, to) => headOf(from) === headOf(to) && LATERAL.has(headOf(from));

function snap() {
  const trail = nav.pos > nav.base ? nav.entries.slice(0, nav.pos - nav.base) : EMPTY;
  navSnap = { from: trail.length ? trail[trail.length - 1] : null, trail };
}
function stamp() {
  try {
    const st = history.state && typeof history.state === "object" ? history.state : {};
    history.replaceState({ ...st, vsSid: nav.sid, vsIdx: nav.pos }, "");
  } catch { /* history API unavailable */ }
}
function save() {
  try { sessionStorage.setItem(NAV_KEY, JSON.stringify(nav)); } catch { /* storage blocked */ }
}
function rememberScroll() {
  nav.scroll[nav.pos] = [at(nav.pos), Math.round(window.scrollY || 0)];
}
function push(r) {
  nav.entries = nav.entries.slice(0, nav.pos - nav.base + 1);
  nav.entries.push(r);
  nav.pos += 1;
  for (const k of Object.keys(nav.scroll)) if (+k >= nav.pos) delete nav.scroll[k];
  while (nav.entries.length > MAX_TRAIL) {
    nav.entries.shift();
    delete nav.scroll[nav.base];
    nav.base += 1;
  }
}

// Scroll back to where you were on a page you return to. Runs after the new
// page rendered (and after SheetApp's scroll-to-top) and retries for a moment
// while content grows; any user scroll gesture cancels it. `now`: the page is
// already on screen (settleScroll) — try right away, so a view transition's
// new snapshot already shows the restored position.
let restoreRun = 0;
function restoreScroll(y, now = false) {
  if (!(y > 0)) return;
  const run = ++restoreRun; // a newer restore (or navigation) supersedes this one
  let tries = 0;
  let stop = false;
  const evs = ["wheel", "touchstart", "keydown", "mousedown"];
  const cancel = () => { stop = true; };
  const done = () => evs.forEach((e) => window.removeEventListener(e, cancel));
  evs.forEach((e) => window.addEventListener(e, cancel, { passive: true }));
  const step = () => {
    if (stop || run !== restoreRun) return done();
    window.scrollTo(0, y);
    if (Math.abs(window.scrollY - y) > 2 && ++tries < 40) requestAnimationFrame(step);
    else done();
  };
  if (now) {
    window.scrollTo(0, y);
    if (Math.abs(window.scrollY - y) <= 2) return done();
  }
  requestAnimationFrame(() => requestAnimationFrame(step));
}

// One handler for hashchange and popstate: browsers fire one or both for a
// navigation, so it works from the current URL + history.state and is a no-op
// when that entry was already handled.
function onNavigate() {
  const raw = readHash();
  const r = clean(raw);
  const st = history.state;
  const tag = st && st.vsSid === nav.sid && Number.isInteger(st.vsIdx) ? st.vsIdx : null;
  let changed = false;
  let restoreY = 0;
  let dir = "replace";
  if (!(tag === nav.pos && at(nav.pos) === r)) {
    changed = true;
    rememberScroll();
    const was = nav.pos;
    if (pending && pending.route === r) {
      if (pending.replace) {
        nav.entries[nav.pos - nav.base] = r;
        delete nav.scroll[nav.pos];
        dir = pending.dir || "replace";
      } else {
        push(r);
        dir = "forward";
      }
      pending = null;
    } else if (tag !== null && at(tag) === r) {
      nav.pos = tag; // back / forward to an entry we know
    } else if (tag === null && at(nav.pos) === r) {
      // the current entry lost its tag (e.g. the pairing link was stripped) — just re-tag
    } else if (tag === null && nav.pos > nav.base && at(nav.pos - 1) === r) {
      nav.pos -= 1;
    } else if (tag === null && at(nav.pos + 1) === r) {
      nav.pos += 1;
    } else push(r); // a link, a typed URL or a stale tag: new entry
    if (nav.pos !== was) dir = nav.pos < was ? "back" : "forward";
    if (tag !== null && tag === nav.pos) {
      const mem = nav.scroll[nav.pos];
      if (mem && mem[0] === r) restoreY = mem[1];
    }
    stamp();
    // rewind(…, then): we're back at the target entry — show `then` there instead.
    if (landing && landing.pos === nav.pos) {
      const then = landing.route;
      landing = null;
      if (then !== r) {
        save();
        snap();
        pending = { route: then, replace: true, dir: "back" };
        location.replace(`#/${then}`);
        return; // the replace's own event updates the page; skip the in-between render
      }
    }
    save();
    snap();
  }
  if (raw !== route) {
    leaveListeners.forEach((f) => { try { f(route, raw); } catch { /* a listener must not break navigation */ } });
    lastNav = { seq: lastNav.seq + 1, dir, from: route, to: raw, restoreY };
    route = raw;
    changed = true;
  } else if (changed) {
    lastNav = { ...lastNav, restoreY };
  }
  if (changed) notify();
  if (restoreY && !scrollHosts) restoreScroll(restoreY);
}

if (hasWindow) {
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(NAV_KEY) || "null"); } catch { saved = null; }
  const st = history.state;
  const r = clean(route);
  if (saved && saved.sid && Array.isArray(saved.entries) && Number.isInteger(saved.base) && st && st.vsSid === saved.sid
    && Number.isInteger(st.vsIdx) && saved.entries[st.vsIdx - saved.base] === r) {
    nav = { sid: saved.sid, base: saved.base, entries: saved.entries, pos: st.vsIdx, scroll: saved.scroll || {} }; // reload
  } else {
    nav = { sid: Math.random().toString(36).slice(2, 10), base: 0, entries: [r], pos: 0, scroll: {} }; // fresh tab / deep link
  }
  stamp();
  save();
  snap();
  try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch { /* read-only */ }
  window.addEventListener("hashchange", onNavigate);
  window.addEventListener("popstate", onNavigate);
  window.addEventListener("pagehide", () => { rememberScroll(); save(); });
}

const subscribe = (f) => { routeListeners.add(f); return () => routeListeners.delete(f); };
export const useRoute = () => useSyncExternalStore(subscribe, () => route, () => route);
/** The in-app route you arrived from, or null (deep link / fresh tab). */
export const useFrom = () => useSyncExternalStore(subscribe, () => navSnap.from, () => null);
/** Every in-app route before this one, oldest first (the current route not included). */
export const useTrail = () => useSyncExternalStore(subscribe, () => navSnap.trail, () => EMPTY);

/**
 * How the current route was reached: { seq, dir, from, to, restoreY }. dir is
 * "load" (first page), "forward" (a new entry or browser forward), "back"
 * (Back, browser back, rewind, a deep link's Back fallback, leaving a
 * sub-page) or "replace" (a sibling move or another in-place swap).
 */
export const navInfo = () => lastNav;

/**
 * A page host takes over scrolling on route changes: it calls settleScroll()
 * once the new page is on screen (it may render it later — after loading its
 * code or inside a view transition). Returns the release function.
 */
export function claimScroll() {
  scrollHosts += 1;
  let held = true;
  return () => { if (held) { held = false; scrollHosts -= 1; } };
}

/** New page on screen: start at the top, or back where you were on a page you return to. */
export function settleScroll(info = lastNav) {
  if (!hasWindow) return;
  restoreRun += 1; // cancels an older restore still retrying
  window.scrollTo?.(0, 0);
  if (info?.restoreY) restoreScroll(info.restoreY, true);
}

/**
 * Navigate to `path` ("song/x", "#/song/x" and "/song/x" all work).
 * `replace: true` swaps the current history entry instead of adding one;
 * left undefined, sibling moves (see LATERAL) replace and the rest push.
 */
export function go(path, { replace } = {}) {
  navigate(path, replace);
}
// `dir` labels a replace for page transitions (a Back fallback is a "back").
function navigate(path, replace, dir) {
  if (typeof location === "undefined") return;
  const to = normPath(path);
  const cur = readHash();
  if (cur === to) return;
  if (!replace && nav.pos > nav.base && at(nav.pos - 1) === to && ours()) { history.back(); return; }
  const rep = replace ?? isLateral(cur, to);
  pending = { route: to, replace: rep, dir: rep ? dir : undefined };
  if (rep) location.replace(`#/${to}`);
  else location.hash = `/${to}`;
}

/**
 * Return `steps` entries back along the trail (1 = the page you came from).
 * With `then`, land there but show `then` instead (it replaces that entry).
 * Returns false (and does nothing) when the trail is shorter than that.
 */
export function rewind(steps = 1, then) {
  if (typeof location === "undefined" || !(steps > 0) || nav.pos - steps < nav.base || !ours()) return false;
  landing = then && clean(normPath(then)) !== at(nav.pos - steps) ? { pos: nav.pos - steps, route: normPath(then) } : null;
  history.go(-steps);
  return true;
}

/** Page Back button: to wherever you came from in the app, else (deep link) to `fallback`. */
export function goBack(fallback) {
  if (typeof location === "undefined") return;
  if (rewind(1)) return;
  navigate(typeof fallback === "string" ? fallback : "today", true, "back");
}
/** Older name for goBack, kept for existing callers. */
export const back = goBack;

/**
 * Leave a sub-page (e.g. the song editor) for `path`. When you came from that
 * page (or from one `match(prev)` accepts) this goes back to it, so the sub-page
 * drops out of the trail; otherwise it replaces the sub-page with `path`.
 */
export function returnTo(path, match) {
  const to = normPath(path);
  const prev = navSnap.from;
  if (prev && (prev === to || (match && match(prev))) && rewind(1, to)) return;
  navigate(to, true, "back");
}

// ---------------- practice timer ----------------

const timerListeners = new Set();
let timer = { running: false, startedAt: 0, banked: 0 }; // banked = seconds already logged this session
let tickHandle = 0;
let snapshot = { running: false, elapsed: 0, chunk: 0 };

// elapsed = whole session; chunk = seconds not yet written to the store.
function emit() {
  const chunk = timer.running ? (Date.now() - timer.startedAt) / 1000 : 0;
  snapshot = { running: timer.running, elapsed: timer.banked + chunk, chunk };
  timerListeners.forEach((f) => f());
}

// Log time in 30 s chunks while running so a closed tab loses at most 30 s.
function checkpoint() {
  if (!timer.running) return;
  const now = Date.now();
  const sec = (now - timer.startedAt) / 1000;
  if (sec >= 30) {
    addPracticeSeconds(Math.round(sec), now);
    timer = { ...timer, startedAt: now, banked: timer.banked + sec };
  }
}

export function startTimer() {
  if (timer.running) return;
  timer = { ...timer, running: true, startedAt: Date.now() };
  clearInterval(tickHandle);
  tickHandle = setInterval(() => { checkpoint(); emit(); }, 1000);
  emit();
}

/** Seconds on the session clock right now (banked + running). */
export const timerElapsed = () => timer.banked + (timer.running ? (Date.now() - timer.startedAt) / 1000 : 0);

export function pauseTimer() {
  if (!timer.running) return;
  const sec = (Date.now() - timer.startedAt) / 1000;
  addPracticeSeconds(Math.round(sec));
  timer = { running: false, startedAt: 0, banked: timer.banked + sec };
  clearInterval(tickHandle);
  emit();
}

export function resetTimer() {
  pauseTimer();
  timer = { running: false, startedAt: 0, banked: 0 };
  emit();
}

export const useTimer = () =>
  useSyncExternalStore((f) => { timerListeners.add(f); return () => timerListeners.delete(f); }, () => snapshot, () => snapshot);

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    if (timer.running) {
      const sec = (Date.now() - timer.startedAt) / 1000;
      addPracticeSeconds(Math.round(sec));
      timer = { ...timer, startedAt: Date.now(), banked: timer.banked + sec };
    }
  });
}
