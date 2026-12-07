import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { parseLine, toEvents, lineStarts, swaraToWestern, nameToMidi, swaraMidi, SWARA_LONG } from "../lib/notation.js";
import { MelodyPlayer, playMidi, getCtx } from "../lib/audio.js";
import { cursorAt } from "../lib/staffText.js";
import { bowPlan, bowCaption } from "../lib/bowing.js";
import { Tanpura } from "../../audio/tanpura.js";
import { TAALS, isVibhagStart, vibhagOf } from "../../audio/taals.js";
import { Icon, Seg, Stepper, toast } from "./ui.jsx";
import "../styles/notation-motion.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

// ---------------- play-along motion (shared by NotationView and SongStaff) ----------------

// The playing NotationPlayer publishes a playhead: the beat position on the
// audio clock. Views of the same `parsed` follow it with one gliding cursor.
let playheadNow = null;
const playheadSubs = new Set();
function setPlayhead(v) { playheadNow = v; playheadSubs.forEach((f) => f()); }
const subscribePlayhead = (f) => { playheadSubs.add(f); return () => playheadSubs.delete(f); };

/** The playhead while `parsed` is playing: { now() → beat, spb } (beats on the audio clock, output latency included), else null. */
export function usePlayhead(parsed) {
  const ph = useSyncExternalStore(subscribePlayhead, () => playheadNow, () => null);
  return ph && ph.parsed === parsed ? ph : null;
}

/** prefers-reduced-motion, live. */
export function useReducedMotion() {
  const q = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null);
  const [reduced, setReduced] = useState(() => !!q()?.matches);
  useEffect(() => {
    const m = q();
    if (!m) return undefined;
    const on = () => setReduced(m.matches);
    on();
    m.addEventListener?.("change", on);
    return () => m.removeEventListener?.("change", on);
  }, []);
  return reduced;
}

// Auto-follow pauses for a few seconds whenever the reader scrolls by hand.
const FOLLOW_PAUSE = 4000;
let manualAt = -Infinity;
let autoUntil = 0;
let followReady = false;
function initFollow() {
  if (followReady || typeof window === "undefined") return;
  followReady = true;
  const manual = () => { manualAt = performance.now(); autoUntil = 0; };
  addEventListener("wheel", manual, { passive: true });
  addEventListener("touchmove", manual, { passive: true });
  addEventListener("keydown", (e) => { if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) manual(); });
  // scrollbar drags etc.: any scroll we didn't start
  addEventListener("scroll", () => { if (performance.now() > autoUntil) manualAt = performance.now(); }, { passive: true, capture: true });
}

/** The part of the viewport not covered by the sticky top bar / play-along bar / bottom nav. */
function viewBand() {
  let top = 0;
  let bottom = innerHeight;
  for (const el of document.querySelectorAll(".topbar, .follow-board, .player, .nav")) {
    const pos = getComputedStyle(el).position;
    if (pos !== "fixed" && pos !== "sticky") continue;
    const r = el.getBoundingClientRect();
    if (r.height <= 0 || r.bottom <= 0 || r.top >= innerHeight) continue;
    if (r.top < innerHeight * 0.4 && r.bottom < innerHeight * 0.5) top = Math.max(top, r.bottom);
    else if (r.top > innerHeight * 0.5) bottom = Math.min(bottom, r.top);
  }
  return bottom - top < 120 ? { top: 0, bottom: innerHeight } : { top, bottom };
}

function scrollParent(el) {
  for (let n = el.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
    const oy = getComputedStyle(n).overflowY;
    if ((oy === "auto" || oy === "scroll") && n.scrollHeight > n.clientHeight + 4) return n;
  }
  return null;
}

/**
 * Keep the playing line comfortably in view: nothing happens while it sits in
 * the upper three quarters of the visible area; once it gets low (or off
 * screen) it scrolls up to just below the top, so the lines ahead show.
 * Paused for a few seconds after the reader scrolls by hand.
 */
export function followIntoView(el, reduced = false) {
  if (!el?.getBoundingClientRect || typeof window === "undefined") return;
  initFollow();
  const now = performance.now();
  if (now - manualAt < FOLLOW_PAUSE) return;
  const box = scrollParent(el);
  const r = el.getBoundingClientRect();
  let { top, bottom } = viewBand();
  if (box) { const b = box.getBoundingClientRect(); top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom); }
  const h = bottom - top;
  if (r.top >= top + 6 && r.bottom <= top + h * 0.78) return;
  const target = top + Math.max(6, Math.min(h * 0.16, (h - r.height) / 2));
  const dy = r.top - target;
  if (Math.abs(dy) < 4) return;
  autoUntil = now + 1200;
  (box || window).scrollBy({ top: dy, behavior: reduced ? "auto" : "smooth" });
}

/**
 * Drive one cursor element along a timeline on the playhead's clock
 * (requestAnimationFrame; transform + opacity only). `measure()` returns
 * { timeline: [{ t, end, x, y, w, h, row }], baseW, baseH } in the cursor's
 * offset-parent pixels; it re-runs when `deps` change or `rootRef` resizes.
 */
export function useGlide(ph, cursorRef, rootRef, measure, deps) {
  const geo = useRef(null);
  useIsoLayoutEffect(() => {
    if (!ph) { geo.current = null; return undefined; }
    const remeasure = () => {
      try { geo.current = measure(); } catch { geo.current = null; }
      const el = cursorRef.current;
      if (el && geo.current) { el.style.width = `${geo.current.baseW}px`; el.style.height = `${geo.current.baseH}px`; }
    };
    remeasure();
    const ro = typeof ResizeObserver !== "undefined" && rootRef.current ? new ResizeObserver(remeasure) : null;
    if (ro) ro.observe(rootRef.current);
    document.fonts?.ready?.then(remeasure);
    return () => ro?.disconnect();
  }, [ph, ...deps]);
  useEffect(() => {
    if (!ph) return undefined;
    let raf = 0;
    let shown = null;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const el = cursorRef.current;
      const g = geo.current;
      if (!el || !g || !g.timeline.length) return;
      const f = cursorAt(g.timeline, ph.now(), 0.16 / ph.spb);
      if (!f) return;
      const key = `${f.x.toFixed(1)} ${f.y.toFixed(1)} ${f.w.toFixed(1)} ${f.h.toFixed(1)} ${f.o.toFixed(2)}`;
      if (key === shown) return;
      shown = key;
      el.style.transform = `translate3d(${f.x}px, ${f.y}px, 0) scale(${f.w / g.baseW}, ${f.h / g.baseH})`;
      el.style.opacity = String(f.o);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [ph]);
  return geo;
}

const DISPLAY = ["S", "R", "R", "G", "G", "M", "M", "P", "D", "D", "N", "N"];
const KOMAL = new Set([1, 3, 8, 10]);

/** Parse every section; returns { sections:[{name, lines:[parsed]}], flat:[parsed], error } */
export function useParsed(sections) {
  return useMemo(() => parseSections(sections), [sections]);
}

export function parseSections(sections) {
  try {
    const out = sections.map((s) => ({ name: s.name, lines: s.lines.map(parseLine), lyrics: s.lyrics || [] }));
    return { sections: out, flat: out.flatMap((s) => s.lines), error: null };
  } catch (e) {
    return { sections: [], flat: [], error: e.message };
  }
}

/** One swara / hold / rest. `state` is "", "active" (now sounding) or "lit" (held). */
/** Violin bow signs: ⊓ down-bow (frog → tip), V up-bow (tip → frog). */
const BowGlyph = ({ dir }) => (dir === "dn"
  ? <><path d="M1.6 10.5V2.2h8.8v8.3" fill="none" stroke="currentColor" strokeWidth="1.5" /><rect x="0.9" y="1" width="10.2" height="2.9" fill="currentColor" stroke="none" /></>
  : <path d="M1.3 1.2 6 10.2l4.7-9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />);
export const BowSign = ({ dir, className = "" }) => (
  <svg className={`bow-sign ${className}`} viewBox="0 0 12 11" width="12" height="11" aria-hidden="true"><BowGlyph dir={dir} /></svg>
);

function Swara({ part, saName, display, state, onTap, cell, bow }) {
  const west = part.kind === "note" ? swaraToWestern(part.idx, part.oct, saName) : null;
  const showWest = display === "both";
  let glyph;
  // Hold/rest glyphs must never resemble a swara (Bhatkhande's avagraha "ऽ"
  // renders like a small S in common fonts, so it is not used).
  if (part.kind === "hold") glyph = <span className="n-sw n-hold">–</span>;
  else if (part.kind === "rest") glyph = <span className="n-sw n-rest">𝄽</span>;
  else {
    const dots = Math.abs(part.oct);
    glyph = (
      <span className="n-sw">
        {part.oct > 0 && <i className={`n-dot-up ${dots > 1 ? "two" : ""}`} />}
        {display === "western" ? west : (
          <span style={KOMAL.has(part.idx) ? { textDecoration: "underline", textUnderlineOffset: 3, textDecorationThickness: 2 } : undefined}>
            {DISPLAY[part.idx]}{part.idx === 6 && <sup style={{ fontSize: 10, marginLeft: 1 }}>ˈ</sup>}
          </span>
        )}
        {part.oct < 0 && <i className={`n-dot-dn ${dots > 1 ? "two" : ""}`} />}
      </span>
    );
  }
  return (
    <span
      className={`n-part ${state}`}
      data-k={cell}
      onClick={onTap}
      title={part.kind === "note" ? `${SWARA_LONG[part.idx]}${part.oct > 0 ? " (taar)" : part.oct < 0 ? " (mandra)" : ""} · ${west}${bow ? ` · ${bow === "dn" ? "down-bow" : "up-bow"}` : ""}` : undefined}
    >
      {glyph}
      {showWest && <span className="n-west">{west || " "}</span>}
    </span>
  );
}

/**
 * Bhatkhande-style sargam view.
 * marks: "taal" → ×/2/0/3 above vibhag starts · "bars" → bar numbers · null → none
 * active: { head: cellKey, cells: Set<cellKey> } | null
 */
/** Lyric syllables for one line: one token per beat; "_" leaves a beat empty; "|" bar marks are just for the writer's eye. */
export const lyricTokens = (text) => (text ? String(text).trim().split(/\s+/).filter((t) => t !== "|").map((t) => (t === "_" ? "" : t)) : []);

/**
 * Bowing drawn over a NotationView: ⊓ / V above each bow's first swara and an arc over the
 * swaras that share one bow (bowing.js), measured from the laid-out beats so every sign sits
 * at the same height; a bow that wraps onto the next row gets one arc per row.
 */
function BowArcs({ plan, deps }) {
  const [drawn, setDrawn] = useState({ arcs: [], signs: [] });
  // the overlay finds its NotationView through its own element: a child's layout effect runs
  // before the parent's ref is attached, so the parent's rootRef is still null on mount
  const svgRef = useRef(null);
  useIsoLayoutEffect(() => {
    const root = svgRef.current?.closest(".notation");
    if (!root) return undefined;
    const measure = () => {
      const R = root.getBoundingClientRect();
      const els = new Map();
      root.querySelectorAll("[data-k]").forEach((el) => els.set(el.dataset.k, el));
      const at = (k) => {
        const el = els.get(k);
        if (!el) return null;
        const r = (el.querySelector(".n-sw") || el).getBoundingClientRect();
        const beat = (el.closest(".n-beat") || el).getBoundingClientRect();
        return { x: r.left + r.width / 2 - R.left, top: beat.top - R.top };
      };
      const arcs = [];
      for (const keys of plan.slurs) {
        let row = [];
        const flush = () => {
          if (row.length > 1) {
            const y = Math.min(...row.map((p) => p.top)) - 19;
            const a = row[0].x;
            const b = row[row.length - 1].x;
            const h = Math.min(9, 4 + (b - a) / 14);
            arcs.push(`M${a.toFixed(1)} ${y.toFixed(1)}C${(a + (b - a) * 0.2).toFixed(1)} ${(y - h).toFixed(1)} ${(b - (b - a) * 0.2).toFixed(1)} ${(y - h).toFixed(1)} ${b.toFixed(1)} ${y.toFixed(1)}`);
          }
          row = [];
        };
        for (const k of keys) {
          const p = at(k);
          if (!p) continue;
          if (row.length && Math.abs(p.top - row[0].top) > 14) flush();
          row.push(p);
        }
        flush();
      }
      const signs = [];
      for (const [k, dir] of plan.dir) { const p = at(k); if (p) signs.push({ dir, x: p.x - 6, y: p.top - 37 }); }
      setDrawn({ arcs, signs });
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(root);
    document.fonts?.ready?.then(measure);
    return () => ro?.disconnect();
  }, [plan, ...deps]);
  return (
    <svg className="n-arcs" aria-hidden="true" ref={svgRef}>
      {drawn.arcs.map((d, i) => <path key={i} d={d} className="n-arc" />)}
      {drawn.signs.map((g, i) => <g key={`s${i}`} transform={`translate(${g.x.toFixed(1)} ${g.y.toFixed(1)})`}><BowGlyph dir={g.dir} /></g>)}
    </svg>
  );
}

export function NotationView({ parsed, saName, display = "both", taalId, marks = "taal", active, fromLine, onLineTap, playingLine, legend = true, showLyrics = true, bowing = null }) {
  const taal = taalId ? TAALS[taalId] : null;
  const saMidi = useMemo(() => { try { return nameToMidi(saName); } catch { return 62; } }, [saName]);
  const lineRefs = useRef([]);
  const rootRef = useRef(null);
  const cursorRef = useRef(null);
  const reduced = useReducedMotion();
  const ph = usePlayhead(parsed);
  const gliding = !!ph && !reduced && !parsed.error;
  // bowing (exercises): ⊓ / V on each bow's first note, an arc over the notes that share it, a sentence per line
  const bows = useMemo(() => { try { return bowing && !parsed.error ? bowPlan(parsed.flat, bowing) : null; } catch { return null; } }, [parsed, bowing]);
  const hasGroups = useMemo(() => !parsed.error && parsed.flat.some((l) => l.bars.some((b) => b.some((beat) => beat.parts.length > 1))), [parsed]);

  // One cursor glides from swara to swara on the audio clock (positions measured once per layout).
  useGlide(gliding ? ph : null, cursorRef, rootRef, () => {
    const root = rootRef.current;
    const R = root.getBoundingClientRect();
    const els = new Map();
    root.querySelectorAll("[data-k]").forEach((el) => els.set(el.dataset.k, el));
    const timeline = [];
    let row = 0;
    let prev = null;
    for (const ev of toEvents(parsed.flat).events) {
      const el = els.get(ev.cells[0]);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const e = { t: ev.t, end: ev.t + ev.dur, x: r.left - R.left - 2, y: r.top - R.top - 2, w: r.width + 4, h: r.height + 4 };
      if (prev && Math.abs(e.y + e.h / 2 - (prev.y + prev.h / 2)) > Math.max(e.h, prev.h) * 0.6) row++;
      e.row = row;
      timeline.push(e);
      prev = e;
    }
    const ws = timeline.map((e) => e.w).sort((a, b) => a - b);
    const hs = timeline.map((e) => e.h).sort((a, b) => a - b);
    return { timeline, baseW: ws[ws.length >> 1] || 24, baseH: hs[hs.length >> 1] || 32 };
  }, [parsed, display, showLyrics]);

  // Keep the playing line comfortably in view (and the reader's own scrolling respected).
  useEffect(() => {
    if (playingLine == null) return;
    followIntoView(lineRefs.current[playingLine], reduced);
  }, [playingLine, reduced]);

  if (parsed.error) return <div className="callout warn">Notation error: {parsed.error}</div>;
  const nowBar = active?.head ? active.head.split(":").slice(0, 2).join(":") : null;

  let li = -1;
  let barNo = 0;
  return (
    <div className={`notation ${gliding ? "gliding" : ""} ${bows ? "bowed" : ""}`} ref={rootRef}>
      {parsed.sections.map((sec, si) => (
        <div key={si}>
          {sec.name && <div className="n-section-name">{sec.name}</div>}
          <div className="stack-sm">
            {sec.lines.map((line, lineIdx) => {
              li++;
              const myLine = li;
              let beatInLine = 0;
              const words = showLyrics ? lyricTokens(sec.lyrics?.[lineIdx]) : [];
              const caption = bows ? bowCaption(bows.lines[myLine] || {}) : "";
              const lineEl = (
                <div
                  key={myLine}
                  ref={(el) => { lineRefs.current[myLine] = el; }}
                  className={`n-line ${fromLine === myLine ? "from" : ""} ${playingLine === myLine ? "playing" : ""} ${words.length ? "has-lyrics" : ""}`}
                  onClick={() => onLineTap?.(myLine)}
                >
                  {line.bars.map((bar, bi) => {
                    barNo++;
                    const thisBar = barNo;
                    return (
                      <div className={`n-bar ${nowBar === `${myLine}:${bi}` ? "now" : ""}`} key={bi}>
                        {bar.map((beat, ki) => {
                          const matra = beatInLine++;
                          let mark = null;
                          if (marks === "taal" && taal) {
                            const m = matra % taal.matras;
                            if (isVibhagStart(taal, m)) mark = taal.marks[vibhagOf(taal, m)];
                          } else if (marks === "bars" && ki === 0) {
                            mark = thisBar;
                          }
                          return (
                            <div className={`n-beat ${beat.parts.length > 1 ? "group" : ""}`} key={ki}>
                              {mark != null && <span className="n-mark">{mark}</span>}
                              {words[matra] && <span className="n-lyric">{words[matra]}</span>}
                              {beat.parts.map((p, pi) => {
                                const key = `${myLine}:${bi}:${ki}:${pi}`;
                                const state = !active ? "" : active.head === key ? "active" : active.cells.has(key) ? "lit" : "";
                                return (
                                  <Swara key={pi} part={p} saName={saName} display={display} state={state} cell={key} bow={bows?.dir.get(key)}
                                    onTap={p.kind === "note" ? (e) => { e.stopPropagation(); playMidi(swaraMidi(p.idx, p.oct, saMidi), 0.6); } : undefined} />
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              );
              if (!caption) return lineEl;
              return (
                <div key={myLine} className="n-bowed">
                  <div className="n-bowtext"><b>{parsed.flat.length > 1 ? `Line ${myLine + 1}` : "Bowing"}</b> · {caption}</div>
                  {lineEl}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {bows && <BowArcs plan={bows} deps={[display, showLyrics]} />}
      {gliding && <div className="n-cursor" ref={cursorRef} aria-hidden="true" />}
      {legend && (
        <div className="small muted" style={{ lineHeight: 1.6 }}>
          <span style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>R</span> komal · M<sup>ˈ</sup> tivra · dot above taar · dot below mandra · – hold · <span style={{ fontFamily: "var(--music)" }}>𝄽</span> rest
          {marks === "taal" && taal ? " · × sam · 0 khali" : ""}
          {hasGroups && <> · <span className="n-legend-beat" aria-hidden="true" /> under = notes sharing one beat</>}
          {bows && <> · <BowSign dir="dn" className="n-legend-bow" /> down-bow · <BowSign dir="up" className="n-legend-bow" /> up-bow · <span className="n-legend-arc" aria-hidden="true" /> over = one bow</>}
          {" "}· tap a swara to hear it · tap a line to start there
        </div>
      )}
    </div>
  );
}

/**
 * Transport for a notation: Listen (melody + accompaniment) or Play along
 * (count-in, accompaniment and highlighting; the melody is a quiet guide or silent).
 */
/** Tempo of repeater round n (1-based): a little faster each round if asked, capped at 300. */
const roundBpm = (r, n) => Math.min(300, r.bpm0 + (n - 1) * (r.step || 0));

export function NotationPlayer({ parsed, saName, defaultBpm, taalId, accDefault = "click", fromLine, onActive, onPlayingLine, countIn = 4, bpmOverride, onBpm }) {
  const player = useRef(null);
  const [mode, setMode] = useState(null); // null | "listen" | "along"
  const [bpmState, setBpmState] = useState(defaultBpm);
  const bpm = bpmOverride ?? bpmState;
  const setBpm = (v) => { setBpmState(v); onBpm?.(v); };
  // Repeater: repeat a range of lines N times (or until stopped), optionally a little faster each round
  const [repOn, setRepOn] = useState(false);
  const [repRange, setRepRange] = useState({ from: null, to: null }); // line indexes; null = start / end of the piece
  // count: count-in clicks "every" round · "first" round only · "off" (older saves had gap: true/false)
  const [repCfg, setRepCfgState] = useState(() => {
    const d = { times: 3, step: 0, count: "every" };
    try {
      const v = JSON.parse(localStorage.getItem("violin-sheet.repeat.v1") || "{}");
      if (!v.count && typeof v.gap === "boolean") v.count = v.gap ? "every" : "first";
      delete v.gap;
      return { ...d, ...v };
    } catch { return d; }
  });
  const setRepCfg = (patch) => setRepCfgState((c) => { const n = { ...c, ...patch }; try { localStorage.setItem("violin-sheet.repeat.v1", JSON.stringify(n)); } catch { /* blocked */ } return n; });
  const [round, setRound] = useState(null); // { n, of, bpm } while repeating
  const [repPanel, setRepPanel] = useState(false); // settings open (folds away while playing)
  const runRef = useRef(null);
  const [acc, setAcc] = useState(accDefault);
  const [guide, setGuide] = useState(0.25);
  const [tick, setTick] = useState(0);
  const [countdown, setCountdown] = useState(null);
  const [more, setMore] = useState(false); // tempo/beat controls hidden so the bar stays slim
  const [countBars, setCountBars] = useState(1);
  const [drone, setDrone] = useState(() => { try { return localStorage.getItem("violin-sheet.drone") === "1"; } catch { return false; } });
  const tanpura = useRef(null);
  const stopDrone = () => { tanpura.current?.stop(); tanpura.current = null; };
  useEffect(() => () => stopDrone(), []);

  useEffect(() => setBpmState(defaultBpm), [defaultBpm]);
  useEffect(() => { if (fromLine != null) setRepRange({ from: fromLine, to: fromLine }); }, [fromLine]);
  useEffect(() => () => player.current?.stop(), []);

  const { events, totalBeats, starts } = useMemo(() => {
    const { events, totalBeats } = toEvents(parsed.flat);
    return { events, totalBeats, starts: lineStarts(parsed.flat) };
  }, [parsed]);
  const saMidi = useMemo(() => { try { return nameToMidi(saName); } catch { return 62; } }, [saName]);
  const lineLabels = useMemo(() => {
    const out = [];
    (parsed.sections || []).forEach((sec) => (sec.lines || []).forEach((_, k) => out.push(`${out.length + 1}${k === 0 && sec.name ? ` · ${sec.name}` : ""}`)));
    while (out.length < starts.length) out.push(String(out.length + 1));
    return out.slice(0, starts.length);
  }, [parsed, starts]);
  const repLabel = () => {
    const a = repRange.from, b = repRange.to;
    if (a == null && b == null) return "the whole piece";
    const A = a == null ? 1 : a + 1, B = b == null ? starts.length : b + 1;
    return A === B ? `line ${A}` : `lines ${A}–${B}`;
  };

  const myPlayhead = useRef(null);
  const dropPlayhead = () => { if (myPlayhead.current && playheadNow === myPlayhead.current) setPlayhead(null); myPlayhead.current = null; };
  useEffect(() => () => dropPlayhead(), []);

  const stop = () => {
    player.current?.stop();
    runRef.current = null;
    setRound(null);
    dropPlayhead();
    stopDrone();
    setMode(null);
    setCountdown(null);
    onActive?.(null);
    onPlayingLine?.(null);
  };

  // "Back to 124" on the toast after a speeding-up run
  const backTo = (r) => (r.reached !== r.bpm0 ? { label: `Back to ${r.bpm0}`, run: () => setBpm(r.bpm0) } : undefined);
  // the Stop buttons: a speeding-up run stopped part-way keeps the tempo it reached (with a way back)
  const userStop = () => {
    const cur = runRef.current;
    stop();
    if (cur?.step && cur.reached !== cur.bpm0) toast(`Stopped at ${cur.reached} BPM`, backTo(cur));
  };

  // Settings changed mid-play → stop rather than drift out of sync.
  const change = (fn) => (v) => { fn(v); if (mode) stop(); };

  const start = (m) => {
    if (!events.length) return;
    setRepPanel(false);
    if (repOn) {
      const a = repRange.from != null ? Math.min(repRange.from, starts.length - 1) : 0;
      const b = repRange.to != null ? Math.max(a, Math.min(repRange.to, starts.length - 1)) : starts.length - 1;
      const r = { of: repCfg.times || 0, bpm0: bpm, step: repCfg.step || 0, count: repCfg.count, reached: bpm };
      runRef.current = r;
      setRound({ n: 1, of: r.of, bpm });
      // the player asks for each next round shortly before the current one ends and starts it
      // exactly on the beat — the theka never stumbles between rounds
      run(m, {
        bpm, from: starts[a] ?? 0, to: starts[b + 1] ?? totalBeats,
        countInBeats: m === "along" && r.count !== "off" ? countIn * Math.max(1, countBars) : 0,
        next: (n) => {
          const cur = runRef.current;
          if (!cur || (cur.of && n >= cur.of)) return null;
          return { bpm: roundBpm(cur, n + 1), countIn: cur.count === "every" ? countIn : 0 };
        },
        // a faster round moves the tempo itself (an exercise's working tempo), so the next
        // play — and "Clean at …" — carry on from where the rounds got to
        onRound: (n, b) => { setRound({ n, of: r.of, bpm: b }); if (r.step) { r.reached = b; setBpm(b); } },
        onEnd: () => {
          const cur = runRef.current;
          stop();
          if (!cur?.of) return;
          if (cur.step) toast(`Repeated ${cur.of}× — now at ${cur.reached} BPM`, backTo(cur));
          else toast(`Repeated ${cur.of}× — nice and steady`);
        },
      });
      return;
    }
    const sel = fromLine != null && fromLine < starts.length ? fromLine : null;
    run(m, { bpm, from: sel != null ? starts[sel] : 0, to: totalBeats, countInBeats: m === "along" ? countIn * countBars : 0, onEnd: stop });
  };

  const run = (m, { bpm, from, to, countInBeats, onEnd, next, onRound }) => {
    if (!player.current) player.current = new MelodyPlayer();
    setMode(m);
    if (drone && !tanpura.current) {
      const t = new Tanpura(getCtx(), getCtx().destination, 440 * Math.pow(2, (saMidi - 69) / 12));
      t.setVolume(0.13);
      t.start();
      tanpura.current = t;
    }
    // the playhead views glide on: beats on the audio clock, re-anchored whenever the player reports a position
    const ctx = getCtx();
    const spb = 60 / bpm;
    const lat = () => Math.min(0.3, Math.max(0, ctx.outputLatency || 0));
    const ph = {
      parsed, spb, b0: from - 0.25 / spb - countInBeats, t0: ctx.currentTime,
      anchor(beat) { this.b0 = beat; this.t0 = ctx.currentTime; },
      now() { return this.b0 + (ctx.currentTime - lat() - this.t0) / this.spb; },
    };
    dropPlayhead();
    myPlayhead.current = ph;
    setPlayhead(ph);
    player.current.play({
      events, totalBeats, saMidi, bpm, from, to, loop: false,
      melodyVol: m === "listen" ? 1 : guide,
      accompaniment: acc === "off" ? null : { taalId: taalId || "teentaal", sound: acc },
      countIn: countInBeats,
      next,
      onRound: (n, b) => { ph.spb = 60 / b; onRound?.(n, b); },
      onBeat: (b) => { setTick((t) => t + 1); setCountdown(b < 0 ? -b : null); },
      onPos: (ev, beat) => {
        if (Number.isFinite(beat)) ph.anchor(beat);
        if (!ev) { onActive?.(null); return; }
        onActive?.({ head: ev.cells[0], cells: new Set(ev.cells) });
        onPlayingLine?.(ev.line);
      },
      onEnd,
    });
  };

  const pct = Math.round((bpm / defaultBpm) * 100);
  const status = mode === "listen" ? "Listening"
    : mode === "along" ? (countdown ? `Count-in… ${countdown}` : "Your turn — play along")
    : "Listen, or play along";

  return (
    <div className="player">
      <div className="row">
        <button className="play-main" onClick={() => (mode ? userStop() : start("listen"))} aria-label={mode ? "stop" : "listen"}>
          <Icon name={mode ? "stop" : "play"} size={22} />
        </button>
        <div className="grow">
          <div className="row" style={{ gap: 8 }}>
            <strong style={{ fontSize: 14 }}>{status}</strong>
            {mode && <span key={tick} className="beat-led on pop" />}
          </div>
          <div className="small muted">
            {round ? <><b className="rep-round">Round {round.n}{round.of ? ` of ${round.of}` : ""}</b> · {round.bpm} BPM<span className="rep-range"> · {repLabel()}</span></>
              : repOn ? <>Repeat {repLabel()} · {repCfg.times ? `${repCfg.times}×` : "until you stop"} · {bpm} BPM</>
              : <>{fromLine != null ? `from line ${fromLine + 1}` : "whole piece"} · {bpm} BPM</>}
          </div>
        </div>
        <button className={`btn small ${mode === "along" ? "primary" : ""}`} onClick={() => (mode === "along" ? userStop() : start("along"))}>
          <Icon name="violin" size={16} /> {mode === "along" ? "Stop" : <><span className="pa-long">Play along</span><span className="pa-short">Along</span></>}
        </button>
        <button className={`icon-btn ${repOn ? "rep-on" : "ghost"}`}
          onClick={() => { if (!repOn) { if (mode) stop(); setRepOn(true); setRepPanel(true); } else setRepPanel(!repPanel); }}
          aria-pressed={repOn} aria-expanded={repPanel} aria-label="repeat" title="Repeat a passage"><Icon name="loop" size={17} /></button>
        <button className="icon-btn ghost" onClick={() => setMore(!more)} aria-label={more ? "fewer controls" : "tempo and beat controls"}
          style={{ transform: more ? "rotate(90deg)" : "rotate(-90deg)", transition: "transform .2s" }}>
          <Icon name="right" size={16} />
        </button>
      </div>
      {repOn && repPanel && (
        <div className="rep-panel pop">
          <div className="rep-row">
            <span className="rep-lbl">Repeat</span>
            <select value={repRange.from ?? ""} onChange={(e) => { if (mode) stop(); const v = e.target.value === "" ? null : +e.target.value; setRepRange((r) => ({ from: v, to: v != null && r.to != null && r.to < v ? v : r.to })); }} aria-label="from line">
              <option value="">from the start</option>
              {lineLabels.map((l, i) => <option key={i} value={i}>from line {l}</option>)}
            </select>
            <select value={repRange.to ?? ""} onChange={(e) => { if (mode) stop(); const v = e.target.value === "" ? null : +e.target.value; setRepRange((r) => ({ ...r, to: v })); }} aria-label="to line">
              <option value="">to the end</option>
              {lineLabels.map((l, i) => (repRange.from == null || i >= repRange.from) && <option key={i} value={i}>to line {l}</option>)}
            </select>
          </div>
          <div className="rep-row">
            <span className="rep-lbl">Times</span>
            <Seg value={repCfg.times} onChange={(v) => { if (mode) stop(); setRepCfg({ times: v }); }} options={[[2, "2×"], [3, "3×"], [5, "5×"], [10, "10×"], [0, "∞"]]} />
          </div>
          <div className="rep-row">
            <span className="rep-lbl">Each round</span>
            <Seg value={repCfg.step} onChange={(v) => { if (mode) stop(); setRepCfg({ step: v }); }} options={[[0, "same speed"], [2, "+2 BPM"], [4, "+4 BPM"]]} />
          </div>
          {repCfg.step > 0 && <div className="small muted rep-note">The tempo climbs with the rounds and stays where you stop — the next play starts from there.</div>}
          <div className="rep-row">
            <span className="rep-lbl">Count-in</span>
            <Seg value={repCfg.count} onChange={(v) => { setRepCfg({ count: v }); if (runRef.current) runRef.current.count = v; }}
              options={[["every", "Every round"], ["first", "First round only"], ["off", "Off"]]} />
          </div>
          <div className="small muted rep-note">
            {repCfg.count === "every" ? `A bar of ${countIn} clicks before each round — time to breathe and reset.`
              : repCfg.count === "first" ? "Clicks before round 1 only; after that each round follows straight on, on the beat."
              : "No clicks — rounds follow straight on, on the beat."}
          </div>
          <div className="rep-row rep-foot">
            <span className="small muted rep-tip">Tip: tap a line of the notation to repeat just that line.</span>
            <button className="btn small ghost" onClick={() => { if (mode) stop(); setRepOn(false); setRepPanel(false); }}>Repeat off</button>
            <button className="btn small tonal" onClick={() => setRepPanel(false)}>Done</button>
          </div>
        </div>
      )}
      {more && <div className="pop">
      <div className="row" style={{ marginTop: 10, gap: 10 }}>
        <input type="range" min="30" max="240" value={bpm} aria-label="tempo" className="grow"
          onChange={(e) => setBpm(+e.target.value)} onPointerUp={() => mode && stop()} onKeyUp={() => mode && stop()} />
      </div>
      <div className="row wrap" style={{ marginTop: 8, gap: 8 }}>
        <Stepper value={bpm} onChange={change(setBpm)} step={4} min={30} max={300} unit="BPM" />
        <div className="chip-row" style={{ padding: 0 }}>
          {bpmOverride == null && [50, 75, 100].map((p) => (
            <button key={p} className={`chip ${pct === p ? "on" : ""}`} onClick={() => change(setBpm)(Math.round((defaultBpm * p) / 100))}>{p}%</button>
          ))}
        </div>
      </div>
      <div className="row wrap" style={{ marginTop: 8, gap: 10 }}>
        <Seg value={acc} onChange={change(setAcc)} options={[["off", "No beat"], ["click", "Click"], ["tabla", "Tabla"]]} />
        <button className={`chip ${drone ? "on" : ""}`} onClick={() => {
          const v = !drone;
          setDrone(v);
          try { localStorage.setItem("violin-sheet.drone", v ? "1" : "0"); } catch { /* blocked */ }
          if (mode) stop();
        }}>🪕 Tanpura</button>
        <label className="row small muted" style={{ gap: 6 }}>
          count-in
          <Seg value={countBars} onChange={setCountBars} options={[[0, "Off"], [1, `${countIn}`], [2, `${countIn * 2}`]]} />
        </label>
        <label className="row small muted" style={{ gap: 6 }}>
          guide
          <input type="range" min="0" max="0.6" step="0.05" value={guide} style={{ width: 90 }}
            onChange={(e) => { const v = +e.target.value; setGuide(v); if (mode === "along") player.current?.setMelodyVolume(v); }} />
        </label>
      </div>
      </div>}
    </div>
  );
}
