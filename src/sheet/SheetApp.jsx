import React, { Component, Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import "./styles/transitions.css";
import { useStore } from "./lib/store.js";
import { useRoute, useTimer, go, navInfo, claimScroll, settleScroll, onLeave } from "./lib/session.js";
import { stopAllSound } from "./lib/soundStop.js";
import { fmtClock } from "./lib/dates.js";
import { openRecorder, useRecorderOpen } from "./lib/recordCtx.js";
import { Icon, Toasts } from "./components/ui.jsx";
import { RecorderSheet } from "./components/Recorder.jsx";
import { startAutoSync, useHubStatus } from "./lib/hub.js";
import { consumePairingHash, SyncSheet } from "./components/Sync.jsx";
import { installDragScroll } from "./lib/dragScroll.js";
import { VolumeButton, VolumeHud, useVolumeKeys } from "./components/Volume.jsx";

const IS_FIREFOX = typeof navigator !== "undefined" && /Firefox\//.test(navigator.userAgent || "");

installDragScroll(); // mouse users drag sideways rows (chips, rails) like a swipe

const TABS = [
  { id: "today", label: "Today", icon: "today", match: ["today"] },
  { id: "path", label: "Learn", icon: "path", match: ["path", "lesson", "read", "train", "visual"] },
  { id: "exercises", label: "Practice", icon: "target", match: ["exercises", "exercise"] },
  { id: "songs", label: "Songs", icon: "music", match: ["songs", "song", "song-new", "song-edit", "print"] },
  { id: "library", label: "Library", icon: "mic", match: ["library"] },
  { id: "tools", label: "Tools", icon: "tools", match: ["tools"] },
];
const tabOf = (head) => Math.max(0, TABS.findIndex((t) => t.match.includes(head)));

// ---------- wide-screen layout: sidebar rail, practice dock, focus mode ----------
// Per device, never synced. The sidebar/dock choices live in localStorage; focus
// mode only in this tab's session (a reload keeps it, a fresh visit never opens
// with everything hidden). The state is mirrored as classes on <html> (vs-rail,
// vs-dock-off, vs-focus, vs-drawer) — the CSS does the rest, and phones (<1100px)
// ignore them.
const LAYOUT_KEY = "violin-sheet.layout.v1";
const FOCUS_KEY = "violin-sheet.focus.v1";
const HAS_DOM = typeof document !== "undefined";
const SIDEBAR_MQ = "(min-width: 1100px)"; // keep in sync with the sheet.css "wide screens" block
const DOCK_MQ = "(min-width: 1440px)";
const REDUCED_MQ = "(prefers-reduced-motion: reduce)";
const mq = (q) => HAS_DOM && !!window.matchMedia?.(q).matches;
const useIsoLayoutEffect = HAS_DOM ? useLayoutEffect : useEffect;
const idle = (fn, timeout = 2000) =>
  (HAS_DOM && window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout }) : setTimeout(fn, 200));

function useMedia(q) {
  return useSyncExternalStore(
    (f) => {
      const m = HAS_DOM && window.matchMedia?.(q);
      m?.addEventListener?.("change", f);
      return () => m?.removeEventListener?.("change", f);
    },
    () => mq(q),
    () => false,
  );
}

// ---------- code loaded on demand ----------
// Every page (and the search panel, settings and the practice dock) is its own
// chunk. The current page's chunk starts loading as soon as this module runs;
// the rest are fetched on idle (and on hover/focus of the nav), so moving around
// stays instant and — through the service worker — works offline. A chunk is
// rendered synchronously once loaded; the Suspense fallback only ever shows on
// the very first page of a visit.
const RELOAD_KEY = "violin-sheet.chunk-reload";
// A deploy replaced the hashed files this copy was built against: reload once
// (rate-limited) to pick up the new build instead of showing a broken page.
function reloadForNewBuild() {
  if (!HAS_DOM || !import.meta.env.PROD || navigator.onLine === false) return false;
  try {
    if (Date.now() - (+sessionStorage.getItem(RELOAD_KEY) || 0) < 30000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch { return false; }
  location.reload();
  return true;
}

function chunk(load) {
  const c = { mod: null, promise: null, comps: {} };
  c.load = () => (c.promise ??= load().then(
    (m) => (c.mod = m),
    (err) => {
      c.promise = null;
      if (reloadForNewBuild()) return new Promise(() => {}); // the page is going away
      throw err;
    },
  ));
  // A component from this chunk. Once an instance has rendered through React.lazy
  // it keeps doing so (switching element types would remount it); later
  // instances render the loaded export directly — no Suspense, no flash.
  c.get = (name) => (c.comps[name] ??= (() => {
    const Lazy = lazy(() => c.load().then((m) => ({ default: m[name] })));
    function Part(props) {
      const [viaLazy] = useState(() => !c.mod);
      const C = c.mod?.[name];
      return viaLazy || !C ? <Lazy {...props} /> : <C {...props} />;
    }
    Part.displayName = name;
    return Part;
  })());
  return c;
}

const CHUNKS = {
  today: chunk(() => import("./components/Today.jsx")),
  path: chunk(() => import("./components/Path.jsx")),
  exercises: chunk(() => import("./components/Exercises.jsx")),
  songs: chunk(() => import("./components/Songs.jsx")),
  library: chunk(() => import("./components/Library.jsx")),
  tools: chunk(() => import("./components/Tools.jsx")),
  train: chunk(() => import("./components/Trainers.jsx")),
  visual: chunk(() => import("./components/Visual.jsx")),
  print: chunk(() => import("./components/Print.jsx")),
  listen: chunk(() => import("./components/Listen.jsx")),
  search: chunk(() => import("./components/Search.jsx")),
  settings: chunk(() => import("./components/Settings.jsx")),
  dock: chunk(() => import("./components/Dock.jsx")),
};
const SearchPanel = CHUNKS.search.get("SearchPanel");
const SettingsSheet = CHUNKS.settings.get("SettingsSheet");
const PracticeDock = CHUNKS.dock.get("PracticeDock");
const MicBanner = CHUNKS.listen.get("MicBanner");
const RoutineStrip = CHUNKS.today.get("RoutineStrip"); // the routine session strip, on every page

// route head → [chunk, render(module, id, sub, route)]
const ROUTES = {
  today: ["today", (m) => React.createElement(m.default)],
  path: ["path", (m, id) => <m.PathPage track={id} />],
  lesson: ["path", (m, id) => <m.LessonPage id={id} />],
  read: ["path", (m, id) => <m.ChapterPage id={id} />],
  train: ["train", (m, id) => <m.TrainerPage id={id} />],
  visual: ["visual", (m, id) => <m.VisualPage id={id} />],
  exercises: ["exercises", (m) => <m.ExercisesPage />],
  exercise: ["exercises", (m, id) => <m.ExercisePage id={id} />],
  songs: ["songs", (m) => <m.SongsPage />],
  song: ["songs", (m, id, sub) => <m.SongPage key={`${id}/${sub || ""}`} id={id} versionId={sub} />],
  "song-new": ["songs", (m) => <m.SongEditorPage />],
  "song-edit": ["songs", (m, id, sub) => <m.SongEditorPage id={id} versionId={sub} />],
  library: ["library", (m, id) => <m.LibraryPage view={id} />],
  print: ["print", (m, id, sub, route) => <m.PrintPage key={route} kind={id} id={sub} sub={route.split("/")[3]} />],
  tools: ["tools", (m, id) => <m.ToolsPage tool={id} />],
  mic: ["listen", (m, id) => <m.MicLendPage auto={id === "start"} />],
};
const routeEntry = (route) => {
  const head = route.split("/")[0];
  return Object.hasOwn(ROUTES, head) ? ROUTES[head] : ROUTES.today; // unknown → Today, as before
};
const chunkOf = (route) => CHUNKS[routeEntry(route)[0]];
const renderRoute = (route) => {
  const [, id, sub] = route.split("/");
  return routeEntry(route)[1](chunkOf(route).mod, id, sub, route);
};

// A page that suspended after it was already on screen is drawn here. (A first
// page whose mount suspended is simply mounted again once its chunk is in.)
// Either way the document title follows the page that just appeared.
function LoadedPage({ route }) {
  useEffect(syncTitle, []);
  return renderRoute(route);
}
const LAZY_PAGES = new Map();
const lazyPage = (c) => {
  if (!LAZY_PAGES.has(c)) LAZY_PAGES.set(c, lazy(() => c.load().then(() => ({ default: LoadedPage }))));
  return LAZY_PAGES.get(c);
};
function PageView({ route }) {
  const c = chunkOf(route);
  const [viaLazy] = useState(() => !c.mod);
  useEffect(syncTitle, []);
  if (viaLazy) {
    const L = lazyPage(c);
    return <L route={route} />;
  }
  return renderRoute(route);
}

/** Loads every page chunk (tests render the whole app with real pages). */
export const preloadAllPages = () => Promise.all(Object.values(CHUNKS).map((c) => c.load()));

const bootRoute = HAS_DOM ? location.hash.replace(/^#\/?/, "") || "today" : "today";
if (HAS_DOM) chunkOf(bootRoute).load().catch(() => {});

// The rest, a chunk per idle slot: likely-next pages first, then everything
// else so the service worker has it all for offline use.
const PRELOAD_ORDER = ["today", "path", "exercises", "songs", "library", "tools", "search", "train", "visual", "settings", "listen", "print"];
function preloadOnIdle() {
  if (navigator.connection?.saveData) return () => {};
  const queue = [...PRELOAD_ORDER];
  let stop = false;
  const step = () => {
    if (stop) return;
    const c = CHUNKS[queue.shift()];
    if (!c) return;
    (c.mod ? Promise.resolve() : c.load()).catch(() => {}).then(() => idle(step));
  };
  const t = setTimeout(() => idle(step), 800);
  return () => { stop = true; clearTimeout(t); };
}
const warm = (route) => () => { chunkOf(route).load().catch(() => {}); };
const warmSearch = () => { CHUNKS.search.load().catch(() => {}); };
const warmSettings = () => { CHUNKS.settings.load().catch(() => {}); };

function PageSkeleton() {
  return (
    <div className="page-skel" aria-busy="true" aria-label="Loading">
      <div className="sk sk-kicker" />
      <div className="sk sk-title" />
      <div className="sk sk-sub" />
      <div className="sk-cards"><div className="sk sk-card" /><div className="sk sk-card" /><div className="sk sk-card" /></div>
    </div>
  );
}

class PageBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="page stack">
        <div className="card stack-sm" role="alert">
          <b>This page didn't load.</b>
          <span className="small muted">{navigator.onLine === false ? "You're offline and it isn't saved on this device yet." : "Its code couldn't be fetched."}</span>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn small primary" onClick={() => location.reload()}>Reload</button>
            <button className="btn small" onClick={() => go("today")}>Today</button>
          </div>
        </div>
      </div>
    );
  }
}

// ---------- page transitions ----------
// The page on screen (`view`) trails the URL: a route change first makes sure
// the new page's code is loaded (the old page stays meanwhile, with a thin
// progress bar if that takes a moment), then swaps pages in one commit.
// Direction comes from the session trail (navInfo): forward pushes in from the
// right, back slides in from the left, a nav-bar tab switch crossfades, sibling
// swaps fade. With the View Transitions API the old page animates out while the
// new one comes in and the page title (or the tapped card's title) morphs into
// the new header; elsewhere main gets a CSS entry animation (pg-<dir>). The big
// card stagger runs only on a page's first visit in this session (pg-first).
const SEEN_KEY = "violin-sheet.seen.v1";
let seen = null;
function firstVisit(route) {
  if (!HAS_DOM) return true;
  if (!seen) {
    try { seen = new Set(JSON.parse(sessionStorage.getItem(SEEN_KEY)) || []); } catch { seen = new Set(); }
  }
  if (seen.has(route)) return false;
  seen.add(route);
  try { sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-300))); } catch { /* blocked */ }
  return true;
}
const BOOT_FIRST = firstVisit(bootRoute);

function syncTitle() {
  const h = document.querySelector(".shell > main h1")?.textContent?.trim();
  document.title = h ? `${h} · Violin Sheet` : "Violin Sheet";
}

const VT_DIRS = ["vt-forward", "vt-back", "vt-tab", "vt-fade"];
const CARD_SEL = ".tap, .t-item, .tr-card, .vis-watch, .link-row";
let lastTap = null; // { el, at } — the last click, for the card → header morph
let tabTap = null; // { to, at } — the last nav-bar tap
let vtSeq = 0;
let viewSeq = 0;

const norm = (t) => (t || "").replace(/\s+/g, " ").trim().toLowerCase();
function inView(el) {
  const r = el?.getBoundingClientRect?.();
  if (!r || r.width < 1 || r.height < 1) return false;
  const top = document.querySelector(".topbar")?.getBoundingClientRect().bottom || 0;
  return r.bottom > top + 4 && r.top < window.innerHeight - 4 && r.right > 0 && r.left < window.innerWidth;
}
// The most prominent text in a card: the biggest, then heaviest, own text (tags and icons don't count).
function cardTitle(card) {
  let best = null;
  let bestScore = 0;
  for (const el of [card, ...card.querySelectorAll("*")]) {
    if (el.closest("svg, .tag, .tags, .kicker, .chip")) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1)) continue;
    const cs = getComputedStyle(el);
    const score = parseFloat(cs.fontSize) * 10 + (parseInt(cs.fontWeight, 10) || 400) / 100;
    if (score > bestScore) { best = el; bestScore = score; }
  }
  return best;
}
const pageMain = () => document.querySelector(".shell > main");
const pageTitle = (main) => main?.querySelector(".page-head h1, h1");

// Old side, before the snapshot: the outgoing page, the chrome (via vt-run), and the title to morph.
function nameOld(dir) {
  const main = pageMain();
  if (!main) return null;
  main.style.viewTransitionName = "vs-out";
  let el = null;
  let fromCard = false;
  const tap = lastTap && performance.now() - lastTap.at < 1500 ? lastTap.el : null;
  const card = dir === "forward" && tap?.isConnected && main.contains(tap) ? tap.closest(CARD_SEL) : null;
  if (card && main.contains(card)) {
    const t = cardTitle(card);
    if (t && inView(t) && norm(t.textContent).length > 1) { el = t; fromCard = true; }
  }
  if (!el) {
    const h = pageTitle(main);
    if (h && inView(h)) el = h;
  }
  if (el) el.style.viewTransitionName = "vs-title";
  return { main, el, text: el ? norm(el.textContent) : "", fromCard };
}
// New side, after the commit (and the scroll): the incoming page and the title the old one morphs into.
function nameNew(dir, old) {
  const main = pageMain();
  if (!main) return [];
  main.style.viewTransitionName = "vs-in";
  const named = [main];
  if (!old?.el) return named;
  let el = null;
  if (dir === "back" && old.text) {
    // back to a list: land on the card you opened (if it's on screen)
    for (const card of main.querySelectorAll(CARD_SEL)) {
      const t = cardTitle(card);
      if (t && norm(t.textContent) === old.text && inView(t)) { el = t; break; }
    }
  }
  if (!el) {
    const h = pageTitle(main);
    if (h && inView(h)) el = h;
  }
  if (el) { el.style.viewTransitionName = "vs-title"; named.push(el); }
  return named;
}

function usePageView(route) {
  const [view, setView] = useState(() => ({ route, dir: "load", seq: 0, first: BOOT_FIRST, vt: false, restoreY: 0 }));
  const [loading, setLoading] = useState(false);
  const viewRef = useRef(view);
  viewRef.current = view;
  const want = useRef(route);
  want.current = route;

  // Scrolling belongs to the page swap (it may happen later than the URL change).
  useIsoLayoutEffect(() => claimScroll(), []);
  useIsoLayoutEffect(() => { settleScroll(view); }, [view.seq]); // eslint-disable-line react-hooks/exhaustive-deps

  useIsoLayoutEffect(() => {
    const cur = viewRef.current;
    if (route === cur.route) return undefined;
    let live = true;
    const info = navInfo();
    const fromTab = tabOf(cur.route.split("/")[0]);
    const toTab = tabOf(route.split("/")[0]);
    let dir = info.to === route ? info.dir : "replace";
    if (tabTap && tabTap.to === route && performance.now() - tabTap.at < 1500 && fromTab !== toTab) dir = "tab";
    else if (dir !== "forward" && dir !== "back") dir = "fade";
    tabTap = null;

    const show = () => {
      if (!live || want.current !== route) return;
      const next = { route, dir, seq: ++viewSeq, first: firstVisit(route), vt: false, restoreY: info.to === route ? info.restoreY : 0 };
      // Firefox's View Transitions are new; a transition that never finishes leaves the page
      // scrollable but unclickable — so Firefox gets the plain CSS slide instead.
      const canVT = typeof document.startViewTransition === "function" && !IS_FIREFOX && !mq(REDUCED_MQ) && document.visibilityState === "visible";
      if (!canVT) { setView(next); return; }
      const id = ++vtSeq;
      const root = document.documentElement;
      root.classList.remove(...VT_DIRS);
      root.classList.add("vt-run", `vt-${dir}`);
      const old = nameOld(dir);
      let named = old?.el ? [old.main, old.el] : old ? [old.main] : [];
      let vt;
      let called = false;
      try {
        vt = document.startViewTransition(() => {
          called = true;
          if (want.current === route) flushSync(() => setView({ ...next, vt: true }));
          named = named.concat(nameNew(dir, old));
        });
      } catch {
        root.classList.remove("vt-run", ...VT_DIRS);
        named.forEach((el) => { el.style.viewTransitionName = ""; });
        setView(next);
        return;
      }
      // The swap waits for the browser's next frame; if frames are starved (a
      // throttled or headless window), skip the animation — the update still runs.
      const guard = setTimeout(() => { if (!called) vt.skipTransition?.(); }, 250);
      // Watchdog: input is blocked while a transition runs, so never let one outlive 1.5 s,
      // and any tap or key press ends it at once.
      const watchdog = setTimeout(() => vt.skipTransition?.(), 1500);
      const interrupt = () => vt.skipTransition?.();
      window.addEventListener("pointerdown", interrupt, { capture: true, once: true });
      window.addEventListener("keydown", interrupt, { capture: true, once: true });
      vt.ready.catch(() => {}); // a skipped transition rejects `ready`; the page still changed
      vt.finished.catch(() => {}).finally(() => {
        clearTimeout(guard);
        clearTimeout(watchdog);
        window.removeEventListener("pointerdown", interrupt, true);
        window.removeEventListener("keydown", interrupt, true);
        named.forEach((el) => { el.style.viewTransitionName = ""; });
        if (id === vtSeq) root.classList.remove("vt-run", ...VT_DIRS);
      });
    };

    const c = chunkOf(route);
    let slow = 0;
    if (c.mod) show();
    else {
      slow = setTimeout(() => live && setLoading(true), 120);
      // a failed load still swaps pages: the page's error boundary explains
      c.load().catch(() => {}).then(() => {
        clearTimeout(slow);
        if (!live) return;
        setLoading(false);
        show();
      });
    }
    return () => {
      live = false;
      if (slow) { clearTimeout(slow); setLoading(false); }
    };
  }, [route]);

  return { view, loading };
}

function loadLayout() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(LAYOUT_KEY)); } catch { /* blocked storage / SSR */ }
  let focus = false;
  try { focus = sessionStorage.getItem(FOCUS_KEY) === "1"; } catch { /* blocked storage / SSR */ }
  return { rail: saved?.rail === true, dockOff: saved?.dockOff === true, focus, drawer: false };
}
function applyLayout(l) {
  if (!HAS_DOM) return;
  const c = document.documentElement.classList;
  c.toggle("vs-rail", l.rail);
  c.toggle("vs-dock-off", l.dockOff);
  c.toggle("vs-focus", l.focus);
  c.toggle("vs-drawer", l.drawer && !l.focus);
}
// At import time, i.e. before React's first render: a collapsed sidebar or a
// hidden dock never flashes open on load.
applyLayout(loadLayout());

// How far the main column may grow once panels free up room: notation, staff and
// card grids use the width; lesson/chapter text keeps a reading measure in focus.
const WIDE_PAGES = new Set(["song", "song-new", "song-edit", "exercise", "exercises", "songs", "library", "print"]);
const TEXT_PAGES = new Set(["lesson", "read"]);
const tierOf = (head) => (WIDE_PAGES.has(head) ? "wide" : TEXT_PAGES.has(head) ? "text" : "std");

const NON_TEXT_INPUTS = new Set(["range", "checkbox", "radio", "button", "submit", "reset", "color", "file", "image"]);
function isTyping(el) {
  if (!el || !el.tagName) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === "TEXTAREA" || el.tagName === "SELECT") return true;
  return el.tagName === "INPUT" && !NON_TEXT_INPUTS.has((el.type || "").toLowerCase());
}
// A sheet, the search panel or the photo viewer owns the keyboard (and Esc) while open.
const overlayOpen = () => !!document.querySelector(".scrim, .search-panel, .viewer, .vol-pop");

function useLayout(route, openSearch) {
  const [layout, setLayout] = useState(loadLayout);
  const patch = (fn) => setLayout((l) => {
    const next = { ...l, ...fn(l) };
    return Object.keys(next).some((k) => next[k] !== l[k]) ? next : l;
  });

  useIsoLayoutEffect(() => {
    applyLayout(layout);
    try { localStorage.setItem(LAYOUT_KEY, JSON.stringify({ rail: layout.rail, dockOff: layout.dockOff })); } catch { /* blocked */ }
    try { if (layout.focus) sessionStorage.setItem(FOCUS_KEY, "1"); else sessionStorage.removeItem(FOCUS_KEY); } catch { /* blocked */ }
  }, [layout]);

  // Keyboard focus never gets stranded in a panel that just slid away: hand it
  // to the control that brings the panel back (and the other way round).
  const prev = useRef(layout);
  useEffect(() => {
    const p = prev.current;
    prev.current = layout;
    if (p === layout) return;
    const a = document.activeElement;
    const lost = !a || a === document.body || !a.isConnected;
    const move = (sel) => document.querySelector(sel)?.focus({ preventScroll: true });
    const dockShown = (l) => (mq(DOCK_MQ) ? !l.dockOff && !l.focus : l.drawer);
    if (layout.focus !== p.focus) {
      if (lost || a.closest(".nav, .dock")) move(layout.focus ? ".focus-exit" : ".top-wide");
    } else if (dockShown(layout) !== dockShown(p)) {
      if (dockShown(layout) && (lost || a.closest(".dock-handle"))) move(".dock-hide");
      if (!dockShown(layout) && (lost || a.closest(".dock"))) move(".dock-handle");
    }
  }, [layout]);

  // In focus mode, asking for either panel just leaves focus mode.
  const toggleRail = () => patch((l) => (l.focus ? { focus: false } : { rail: !l.rail }));
  // ≥1440px the dock is docked (show/hide, remembered); 1100–1439px it opens as an overlay drawer.
  const toggleDock = () => patch((l) => (l.focus ? { focus: false } : mq(DOCK_MQ) ? { dockOff: !l.dockOff, drawer: false } : { drawer: !l.drawer }));
  const hideDock = () => patch(() => (mq(DOCK_MQ) ? { dockOff: true, drawer: false } : { drawer: false }));
  const closeDrawer = () => patch(() => ({ drawer: false }));
  const toggleFocus = () => patch((l) => ({ focus: !l.focus, drawer: false }));

  // A page change closes the overlay drawer.
  useEffect(() => { patch(() => ({ drawer: false })); }, [route]);

  const head = route.split("/")[0];
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented) return;
      if (isTyping(e.target) || overlayOpen()) return;
      if (e.key === "Escape") { patch((l) => (l.drawer ? { drawer: false } : l.focus ? { focus: false } : {})); return; }
      // Trainers use plain keys themselves (the rhythm tapper taps on any key).
      if (head === "train") return;
      if (e.key === "/") { e.preventDefault(); openSearch(); return; }
      if (!mq(SIDEBAR_MQ)) return;
      const k = e.key.toLowerCase();
      const act = k === "[" ? toggleRail : k === "]" ? toggleDock : k === "f" ? toggleFocus : null;
      // Let any later page listener claim the key first (it would preventDefault).
      if (act) setTimeout(() => { if (!e.defaultPrevented) act(); }, 0);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [head]); // eslint-disable-line react-hooks/exhaustive-deps

  return { layout, toggleRail, toggleDock, hideDock, closeDrawer, toggleFocus };
}

function useTheme(pref) {
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark = pref === "dark" || (pref === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      root.dataset.theme = dark ? "dark" : "light";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b1020" : "#f6f3ec");
    };
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener?.("change", apply);
    return () => mq.removeEventListener?.("change", apply);
  }, [pref]);
}

function TimerChip() {
  const t = useTimer();
  if (!t.running && t.elapsed < 1) return null;
  return (
    <button className={`timer-chip ${t.running ? "live" : ""}`} onClick={() => go("today")} title="Practice timer">
      {t.running ? <span className="dot" /> : <Icon name="clock" size={14} />}
      {fmtClock(t.elapsed)}
    </button>
  );
}

// A tap on the nav bar (or the brand): the page change it causes crossfades.
const goTab = (id) => {
  tabTap = { to: id, at: performance.now() };
  go(id);
};

export default function SheetApp() {
  const state = useStore();
  const url = useRoute();
  const { view, loading } = usePageView(url);
  const route = view.route; // the page on screen (follows the URL once its code is in)
  const recOpen = useRecorderOpen();
  const [search, setSearch] = useState(false);
  const [settings, setSettings] = useState(false);
  const [settingsUsed, setSettingsUsed] = useState(false);
  const [pairOpen, setPairOpen] = useState(false);
  const [booted, setBooted] = useState(false);
  const wide = useMedia(SIDEBAR_MQ);
  const [dockUsed, setDockUsed] = useState(false);
  const hub = useHubStatus();
  useTheme(state.settings.theme);
  const { layout, toggleRail, toggleDock, hideDock, closeDrawer, toggleFocus } = useLayout(route, () => setSearch(true));
  const openSettings = () => { setSettingsUsed(true); setSettings(true); };

  useEffect(() => { consumePairingHash(); startAutoSync(); }, []);
  // leaving a page silences anything it was still playing (melodies, scales, rhythms)
  useEffect(() => onLeave(() => stopAllSound()), []);
  useVolumeKeys(); // − / + and M: app volume from any page
  // After the first page is up: the mic-lending banner and the routine strip, then the other chunks.
  useEffect(() => {
    const h = idle(() => setBooted(true), 1500);
    const stop = preloadOnIdle();
    const onClick = (e) => { lastTap = { el: e.target, at: performance.now() }; };
    document.addEventListener("click", onClick, true);
    return () => { (window.cancelIdleCallback || clearTimeout)(h); stop(); document.removeEventListener("click", onClick, true); };
  }, []);
  // The practice dock only exists ≥1100px; once shown it stays mounted (a running metronome survives a resize).
  useEffect(() => { if (wide) setDockUsed(true); }, [wide]);

  // the tab title follows the page (history, bookmarks, the tab strip)
  useEffect(() => {
    const t = setTimeout(syncTitle, 0);
    return () => clearTimeout(t);
  }, [route]);

  const head = route.split("/")[0];
  const tabIdx = tabOf(head);
  const mainClass = view.dir === "load" ? `pg-load${view.first ? " pg-first" : ""}` : `pg-${view.dir}${view.first ? " pg-first" : ""}${view.vt ? " pg-vt" : ""}`;

  return (
    <>
      {loading && <div className="route-progress" role="progressbar" aria-label="Loading page" />}
      <div className="shell" data-tier={tierOf(head)} data-head={head}>
        <header className="topbar">
          <div className="brand" onClick={() => goTab("today")} style={{ cursor: "pointer" }}>
            <div className="brand-mark">🎻</div>
            <div className="brand-name">Violin Sheet</div>
          </div>
          <button className="top-search" onClick={() => setSearch(true)} onPointerEnter={warmSearch} onFocus={warmSearch} aria-label="search" title="Search (/)">
            <Icon name="search" size={16} />
            <span className="grow">Search lessons, songs, exercises…</span>
            <kbd>/</kbd>
          </button>
          <TimerChip />
          <button className="icon-btn top-narrow" onClick={() => setSearch(true)} onTouchStart={warmSearch} aria-label="search"><Icon name="search" size={18} /></button>
          {layout.focus ? (
            <button className="focus-exit" onClick={toggleFocus} aria-pressed="true" aria-label="Exit focus mode" title="Exit focus mode (Esc)">
              <Icon name="unfocus" size={15} /> Exit focus <kbd>Esc</kbd>
            </button>
          ) : (
            <button className="icon-btn top-wide" onClick={toggleFocus} aria-pressed="false" aria-label="Focus mode" title="Focus mode — hide the side panels (F)">
              <Icon name="focus" size={18} />
            </button>
          )}
          <VolumeButton />
          <button className="icon-btn top-settings" onClick={openSettings} onPointerEnter={warmSettings} onTouchStart={warmSettings} aria-label="settings"><Icon name="settings" size={18} /></button>
        </header>
        {hub.state === "unpaired" && (
          <button className="pair-banner" onClick={() => setPairOpen(true)}>
            <Icon name="sync" size={15} /> <span className="grow">This copy isn't syncing yet — tap to pair it with your hub</span><Icon name="right" size={14} />
          </button>
        )}
        {booted && <Suspense fallback={null}><MicBanner route={route} /></Suspense>}
        {booted && <Suspense fallback={null}><RoutineStrip /></Suspense>}
        <main key={route} className={mainClass}>
          <PageBoundary>
            <Suspense fallback={<PageSkeleton />}>
              <PageView route={route} />
            </Suspense>
          </PageBoundary>
        </main>
      </div>

      <button className={`fab ${recOpen ? "recording" : ""}`} onClick={openRecorder} aria-label="record">
        <Icon name="mic" size={24} />
      </button>

      <nav className="nav" aria-label="Sections">
        <div className="nav-brand" onClick={() => goTab("today")} title="Violin Sheet">
          <div className="brand-mark">🎻</div>
          <div className="brand-name">Violin Sheet</div>
        </div>
        <div className="nav-inner">
          <div className="nav-pill" style={{ transform: `translateX(${tabIdx * 100}%)` }} />
          {TABS.map((t, i) => (
            <button key={t.id} className={`nav-item ${i === tabIdx ? "active" : ""}`} onClick={() => goTab(t.id)}
              onPointerEnter={warm(t.id)} onFocus={warm(t.id)} onTouchStart={warm(t.id)}
              aria-current={i === tabIdx ? "page" : undefined} data-tip={t.label}>
              <Icon name={t.icon} size={21} />
              <span className="nav-label">{t.label}</span>
            </button>
          ))}
        </div>
        <button className="nav-item nav-collapse" onClick={toggleRail} aria-expanded={!layout.rail}
          aria-label={layout.rail ? "Expand sidebar" : "Collapse sidebar"} data-tip="Expand sidebar ([)" title={layout.rail ? undefined : "Collapse sidebar ([)"}>
          <Icon name={layout.rail ? "chevronsRight" : "chevronsLeft"} size={19} />
          <span className="nav-label">Collapse</span>
        </button>
      </nav>

      {(wide || dockUsed) && (
        <Suspense fallback={null}>
          <PracticeDock drawer={layout.drawer} onHide={hideDock} onSync={() => { closeDrawer(); setPairOpen(true); }} />
        </Suspense>
      )}
      {layout.drawer && <div className="dock-scrim" onClick={closeDrawer} />}
      <button className="dock-handle" onClick={toggleDock} aria-label="Show practice dock" title="Practice dock — timer, metronome, tanpura (])">
        <Icon name="chevronsLeft" size={14} />
        <span>Dock</span>
      </button>
      <SyncSheet open={pairOpen} onClose={() => setPairOpen(false)} />
      <RecorderSheet />
      {search && <Suspense fallback={null}><SearchPanel onClose={() => setSearch(false)} /></Suspense>}
      {settingsUsed && <Suspense fallback={null}><SettingsSheet open={settings} onClose={() => setSettings(false)} /></Suspense>}
      <Toasts />
      <VolumeHud />
    </>
  );
}
