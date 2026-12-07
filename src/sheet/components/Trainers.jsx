import React, { useEffect, useMemo, useRef, useState } from "react";
import { useStore, setTrainerStat, recordQuiz } from "../lib/store.js";
import { go, goBack } from "../lib/session.js";
import { FromBar } from "./Flow.jsx";
import { getCtx, playMidi } from "../lib/audio.js";
import { useSound } from "../lib/useSound.js";
import { nameToMidi, midiToHz, midiToName, SWARA_NAMES, SWARA_LONG, parseLine } from "../lib/notation.js";
import { openStrings, fingerFor } from "../lib/fingering.js";
import { spellSwara } from "../lib/staffConvert.js";
import { playClick } from "../../audio/tabla.js";
import { Tanpura, SteadySa } from "../../audio/tanpura.js";
import { TaalScheduler } from "../../audio/scheduler.js";
import { TAALS, TAAL_IDS, isVibhagStart, vibhagOf } from "../../audio/taals.js";
import { RAAGS } from "../data/reference.js";
import { Icon, PageHead, Seg, Chips, Sheet, Portal, NotFound, confetti, toast } from "./ui.jsx";
import { Staff, parseStaff, soundEvents, keySigList, keyCount, RELATIVE_MINOR, timeInfo, packRows, playPlan } from "./Staff.jsx";
import {
  RHYTHM_LEVELS, genRhythm, genRhythmPattern, clickPattern, genMelody, sightLevel, SIGHT_KEYS, SIGHT_RANGES, SIGHT_RHYTHMS, SIGHT_TIMES,
  SIGHT_PRESETS, SIGHT_LEVEL_NAMES,
} from "../lib/readingGen.js";
import { useWidth } from "./SongStaff.jsx";
import { AnswerWith, ListenBar, ViolinAnswer, useListener, useListenSource, usePref, noteNamer } from "./Listen.jsx";
import "../styles/trainers.css";
import "../styles/session.css";
import { TRAINERS, NOTE_SETS } from "../data/trainers.js";
export { TRAINERS, NOTE_SETS };

/** Music-reading and ear trainers. Each: { id, title, blurb, emoji }. Route: #/train/<id> */

// ---------------- shared helpers ----------------
const rnd = (n) => Math.floor(Math.random() * n);
const pickOne = (a) => a[rnd(a.length)];
function pickWeighted(items, weight, avoidId) {
  const pool = items.length > 1 && avoidId != null ? items.filter((x) => x.id !== avoidId) : items;
  if (!pool.length) return null;
  const ws = pool.map(weight);
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) return pool[i]; }
  return pool[pool.length - 1];
}
/** Missed items come back more often; new items get a small boost. */
const errWeight = (st) => {
  const s = st?.s || 0;
  const w = st?.w || 0;
  return 0.6 + 3 * ((w + 0.5) / (s + 1)) + (s < 2 ? 0.8 : 0);
};
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const pretty = (n) => n.replace("#", "♯").replace(/^([A-G])bb/, "$1𝄫").replace(/^([A-G])b/, "$1♭").replace(/^([A-G])x/, "$1𝄪");
const KOMAL = new Set([1, 3, 8, 10]);
const SW_DISPLAY = ["S", "R", "R", "G", "G", "M", "M", "P", "D", "D", "N", "N"];

/** Record one answer for an item in a trainer's stats. */
function logAnswer(trainer, key, ok, streak = 0) {
  setTrainerStat(trainer, (p) => {
    const it = p.items?.[key] || { s: 0, w: 0 };
    return {
      ...p,
      answered: (p.answered || 0) + 1,
      correct: (p.correct || 0) + (ok ? 1 : 0),
      bestStreak: Math.max(p.bestStreak || 0, streak),
      items: { ...(p.items || {}), [key]: { s: it.s + 1, w: it.w + (ok ? 0 : 1) } },
    };
  });
}
const confettiFrom = (e) => {
  const r = e?.currentTarget?.getBoundingClientRect?.();
  if (r) confetti(r.left + r.width / 2, r.top);
};

function Swara({ idx, small }) {
  return (
    <span className={`tr-sw ${small ? "small" : ""}`}>
      <span style={KOMAL.has(idx) ? { textDecoration: "underline", textUnderlineOffset: 3, textDecorationThickness: 2 } : undefined}>{SW_DISPLAY[idx]}</span>
      {idx === 6 && <sup>ˈ</sup>}
    </span>
  );
}

// =====================================================================
// Session mode — a focused run of a trainer: the app chrome steps away
// (html.vs-session, styles/session.css), a slim bar shows progress, score
// and the combo; × or Esc finishes with a summary card.
// =====================================================================
const ROUND = 20; // a soft goal for one practice run (the bar fills toward it)
const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const COMBO_STEPS = [0, 5, 10, 20];
const comboTier = (n) => (n >= 20 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0);

/** A "+1" that floats up from the answer you tapped (or from the exercise). Skipped with reduced motion. */
function floatPlus(e, text = "+1") {
  if (typeof document === "undefined" || reducedMotion()) return;
  const from = e?.currentTarget?.getBoundingClientRect ? e.currentTarget : document.querySelector(".tr-live");
  const r = from?.getBoundingClientRect();
  if (!r || !r.width) return;
  const el = document.createElement("span");
  el.className = "tr-plus";
  el.textContent = text;
  el.setAttribute("aria-hidden", "true");
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${Math.max(72, r.top + Math.min(r.height / 2, 36))}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

const ZERO = { right: 0, total: 0, streak: 0, best: 0 };

/**
 * One run of answers. record() starts a practice run if none is going and
 * returns the new streak; finish() freezes the run into `summary`.
 * Log entries: { ok, item, label, score?, parts?: [{ item, label, ok }], t }.
 */
function useSession({ round = ROUND, focus = false } = {}) {
  const [run, setRun] = useState(null);
  const ref = useRef(null);
  const [summary, setSummary] = useState(null);
  const put = (r) => { ref.current = r; setRun(r); };
  const fresh = (kind, meta) => ({ kind, at: Date.now(), log: [], right: 0, total: 0, streak: 0, best: 0, round, ...meta });
  return {
    on: !!run,
    run,
    focus,
    score: run || ZERO,
    current: () => ref.current,
    summary,
    closeSummary: () => setSummary(null),
    start(kind = "practice", meta) { setSummary(null); put(fresh(kind, meta)); },
    record({ ok, item, label, score, parts, e }) {
      const r = ref.current || fresh("practice");
      if (!ref.current) setSummary(null);
      const streak = ok ? r.streak + 1 : 0;
      const next = {
        ...r, right: r.right + (ok ? 1 : 0), total: r.total + 1, streak, best: Math.max(r.best, streak),
        log: [...r.log, { ok, item, label, score, parts, t: Date.now() - r.at }],
      };
      put(next);
      if (ok) floatPlus(e);
      if (focus && next.kind === "practice" && next.total === round) toast(`${round} done — keep going, or tap × for your summary`);
      return streak;
    },
    finish(meta) {
      const r = ref.current;
      put(null);
      setSummary(r && r.total ? { ...r, ...meta, ms: Date.now() - r.at } : null);
    },
  };
}

/** 🔥 streak with a meter toward the next colour (5 · 10 · 20 in a row). */
function Combo({ streak }) {
  const tier = comboTier(streak);
  const from = COMBO_STEPS[tier];
  const to = COMBO_STEPS[tier + 1];
  const fill = to ? (streak - from) / (to - from) : 1;
  return (
    <span className={`combo t${tier}`} role="img" aria-label={`${streak} in a row`}
      title={to ? `${streak} in a row — ${to - streak} more to the next colour` : `${streak} in a row!`}>
      <span key={tier} className={`combo-n ${tier ? "up" : ""}`}>🔥 {streak}</span>
      <span className="combo-meter" aria-hidden="true"><i style={{ width: `${fill * 100}%` }} /></span>
    </span>
  );
}

function ScoreLine({ score, extra }) {
  return (
    <div className="tr-score">
      <span><strong>{score.right}</strong>/{score.total}</span>
      <Combo streak={score.streak} />
      {extra}
    </div>
  );
}

/** The slim session bar (portaled: fixed bars must not live inside animated pages). Sets html.vs-session while mounted. */
function SessionBar({ progress, label, streak, done, onClose }) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("vs-session");
    // the whole exercise should sit below the bar — scroll only if it doesn't fit
    const card = document.querySelector(".tr-live");
    const r = card?.getBoundingClientRect();
    if (r && r.bottom > window.innerHeight - 8) {
      window.scrollBy({ top: Math.max(0, Math.min(r.top - 76, r.bottom - window.innerHeight + 16)), behavior: reducedMotion() ? "auto" : "smooth" });
    }
    const onKey = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.repeat) return;
      if (document.querySelector(".scrim, .search-panel, .viewer")) return; // an open sheet owns Esc
      e.preventDefault();
      close.current();
    };
    window.addEventListener("keydown", onKey);
    return () => { root.classList.remove("vs-session"); window.removeEventListener("keydown", onKey); };
  }, []);
  const p = Math.max(0, Math.min(1, progress || 0));
  return (
    <Portal>
      <div className="sess-bar" role="region" aria-label="Practice session">
        <div className="sess-inner">
          <button className="sess-x" onClick={onClose} aria-label="Finish session" title="Finish session (Esc)"><Icon name="x" size={20} /></button>
          <div className={`sess-prog ${done ? "done" : ""}`} role="progressbar" aria-label="Session progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}>
            <div style={{ width: `${p * 100}%` }} />
          </div>
          <span className="sess-label" aria-live="polite">{label}</span>
          <Combo streak={streak} />
        </div>
      </div>
    </Portal>
  );
}

/** Accuracy through the session: per attempt when answers carry a score, per 10 s in a sprint, else in groups of answers. */
function accuracySeries(sum) {
  const log = sum.log;
  if (!log.length) return [];
  if (log.some((x) => x.score != null)) {
    const tail = log.slice(-12);
    const first = log.length - tail.length;
    return tail.map((x, i) => { const v = x.score ?? (x.ok ? 100 : 0); return { v, label: `Try ${first + i + 1}: ${v}%` }; });
  }
  if (sum.kind === "sprint") {
    return Array.from({ length: 6 }, (_, k) => {
      const part = log.filter((x) => Math.min(5, Math.floor(x.t / 10000)) === k);
      const right = part.filter((x) => x.ok).length;
      return { v: part.length ? (100 * right) / part.length : null, label: `${k * 10}–${k * 10 + 10} s: ${part.length ? `${right} of ${part.length} right` : "no answers"}` };
    });
  }
  const size = Math.max(3, Math.ceil(log.length / 10));
  const out = [];
  for (let i = 0; i < log.length; i += size) {
    const part = log.slice(i, i + size);
    const right = part.filter((x) => x.ok).length;
    out.push({ v: (100 * right) / part.length, label: `Answers ${i + 1}–${i + part.length}: ${right} of ${part.length} right` });
  }
  return out;
}

/** Items missed this session, worst first. */
function weakest(log, n = 4) {
  const m = new Map();
  for (const x of log) {
    for (const p of x.parts || (x.item != null ? [x] : [])) {
      const k = String(p.item);
      const e = m.get(k) || { label: p.label ?? k, s: 0, w: 0 };
      e.s += 1;
      if (!p.ok) e.w += 1;
      m.set(k, e);
    }
  }
  return [...m.values()].filter((e) => e.w > 0).sort((a, b) => b.w / b.s - a.w / a.s || b.w - a.w).slice(0, n);
}

/** Tiny single-series bar chart: one bar per slice, rounded data ends on a shared baseline, hover titles. */
function AccuracyBars({ series, from, to }) {
  const W = 300, H = 84, B = 62, TOP = 8;
  const n = series.length;
  const gap = 2;
  const bw = Math.min(26, (W - 40 - gap * (n - 1)) / n);
  const x0 = (W - (bw * n + gap * (n - 1))) / 2;
  const hOf = (v) => (v == null ? 0 : Math.max(2, (v / 100) * (B - TOP)));
  const bar = (x, h) => {
    const r = Math.min(4, bw / 2, h);
    return `M${x},${B}V${B - h + r}Q${x},${B - h} ${x + r},${B - h}H${x + bw - r}Q${x + bw},${B - h} ${x + bw},${B - h + r}V${B}Z`;
  };
  const vals = series.filter((s) => s.v != null).map((s) => Math.round(s.v));
  const desc = `Accuracy over the session: ${vals.map((v) => `${v}%`).join(", ")}`;
  return (
    <figure className="acc-chart">
      <figcaption className="kicker">Accuracy as you went</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={desc}>
        <line x1={x0 - 6} x2={x0 + n * (bw + gap) + 4} y1={TOP} y2={TOP} className="acc-guide" />
        <text x={x0 - 10} y={TOP + 3} textAnchor="end" className="acc-lbl">100%</text>
        {series.map((s, i) => {
          const x = x0 + i * (bw + gap);
          return (
            <g key={i} className="acc-slot">
              <title>{s.label}</title>
              <rect x={x - gap / 2} y={0} width={bw + gap} height={B + 2} fill="transparent" />
              {s.v == null ? <line x1={x + 3} x2={x + bw - 3} y1={B - 1} y2={B - 1} className="acc-none" /> : <path d={bar(x, hOf(s.v))} className="acc-bar" />}
            </g>
          );
        })}
        <line x1={x0 - 6} x2={x0 + n * (bw + gap) + 4} y1={B} y2={B} className="acc-base" />
        <text x={x0} y={B + 16} className="acc-lbl">{from}</text>
        <text x={x0 + n * (bw + gap) - gap} y={B + 16} textAnchor="end" className="acc-lbl">{to}</text>
      </svg>
    </figure>
  );
}

const fmtDur = (ms) => { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/** End-of-session card: the headline number, accuracy, best streak, accuracy over time, weakest items. */
function SessionSummary({ sum, title, big, bigLabel, note, stats, from, to, children }) {
  const acc = pct(sum.right, sum.total);
  const series = accuracySeries(sum);
  const weak = weakest(sum.log);
  const ref = useRef(null);
  useEffect(() => { ref.current?.querySelector("[data-autofocus]")?.focus({ preventScroll: true }); }, []);
  const xs = sum.kind === "sprint" && !sum.log.some((x) => x.score != null) ? ["0 s", "60 s"] : [from || "start", to || "now"];
  return (
    <div ref={ref} className="card stack tr-summary tr-live pop">
      <div className="kicker">{title || "Session done"}</div>
      <div className="sum-head">
        <div className="sum-big">
          <div className="tr-big">{big ?? `${acc}%`}</div>
          <div className="small muted">{bigLabel ?? `${sum.right} of ${sum.total} right`}</div>
        </div>
        <div className="sum-stats">
          {(stats || [[`${acc}%`, "accuracy"], [`🔥 ${sum.best}`, "best streak"], [fmtDur(sum.ms), "time"]]).map(([v, l]) => (
            <div key={l}><b>{v}</b><span>{l}</span></div>
          ))}
        </div>
      </div>
      {note}
      {series.length > 1 && <AccuracyBars series={series} from={xs[0]} to={xs[1]} />}
      {weak.length > 0 ? (
        <div className="stack-sm">
          <div className="kicker">Weakest this time</div>
          <div className="tags">{weak.map((w) => <span key={w.label} className="tag">{w.label} · {w.s - w.w}/{w.s}</span>)}</div>
          <div className="small muted">They come up more often until you get them right.</div>
        </div>
      ) : sum.total >= 3 && <div className="small sum-clean">No misses — a clean session.</div>}
      <div className="row wrap sum-actions">{children}</div>
    </div>
  );
}

// ---------------- settings: one summary row → a sheet ----------------
const MODE_NAMES = { letters: "Letters", sargam: "Sargam", board: "Fingerboard", violin: "🎻 Violin", names: "Names" };
/** Short mic word for the settings row. */
function micState(L, source) {
  if (source === "self") return { tone: "", text: "no mic — check yourself" };
  if (L.status === "live") return { tone: "live", text: source === "phone" ? "phone mic" : "mic on" };
  if (L.status === "starting") return { tone: "", text: "mic starting…" };
  if (L.status === "waiting") return { tone: "wait", text: "waiting for the phone" };
  if (L.status === "off") return { tone: "", text: source === "phone" ? "phone mic" : "mic" };
  return { tone: "bad", text: L.status === "denied" ? "mic blocked" : L.status === "offline" ? "hub offline" : "no mic" };
}
/** Until the mic is actually listening, its picker + status stay on the page (setup needs them); then they fold into the row. */
const micSetup = (L, source) => source !== "self" && L.status !== "live";

function SetBlock({ label, children }) {
  return <div className="stack-sm"><div className="field-label">{label}</div>{children}</div>;
}

/** "S R G P · Fingerboard · phone mic ✎" — tap to change; the controls live in a sheet. */
function SettingsRow({ title, parts, mic, actions, children }) {
  const [open, setOpen] = useState(false);
  const text = parts.filter(Boolean).join(" · ");
  return (
    <>
      <div className="tr-setrow">
        <button className="tr-setchip" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`Settings: ${text}${mic ? `, ${mic.text}` : ""}. Change`}>
          <span className="tr-setchip-text">
            {text}
            {mic && <span className={`tr-mic ${mic.tone}`}> · {mic.tone === "live" && <i className="tr-mic-dot" />}{mic.text}</span>}
          </span>
          <span className="tr-setchip-edit" aria-hidden="true"><Icon name="edit" size={15} /></span>
        </button>
        {actions}
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={`${title} settings`}>
        <div className="tr-settings stack">
          {children}
          <button className="btn primary block" onClick={() => setOpen(false)}>Done</button>
        </div>
      </Sheet>
    </>
  );
}

/** One-line summary of a trainer's best result, for cards. */
export function trainerSummary(id, st) {
  if (!st) return null;
  if (id === "notes") {
    const best = Math.max(0, ...Object.values(st.best || {}));
    return best ? `best sprint ${best} · ${pct(st.correct, st.answered)}%` : st.answered ? `${pct(st.correct, st.answered)}% of ${st.answered}` : null;
  }
  if (id === "rhythm") {
    const best = Math.max(0, ...Object.values(st.best || {}));
    return st.attempts ? `best ${best}% · ${st.attempts} tries` : null;
  }
  if (id === "sight") return st.tried ? `${st.clean || 0} clean of ${st.tried}${st.top ? ` · up to level ${st.top}` : ""}` : null;
  return st.answered ? `${pct(st.correct, st.answered)}% · ${st.answered} answered` : null;
}

export function TrainerCards({ ids, compact = false }) {
  const s = useStore();
  const list = ids ? TRAINERS.filter((t) => ids.includes(t.id)) : TRAINERS;
  return (
    <div className={`tr-cards ${compact ? "compact" : ""} stagger`}>
      {list.map((t) => {
        const sum = trainerSummary(t.id, s.trainers?.[t.id]);
        return (
          <button key={t.id} className="tr-card" onClick={() => go(`train/${t.id}`)} style={{ "--hue": t.hue }}>
            <span className="tr-emoji">{t.emoji}</span>
            <span className="tr-card-body">
              <span className="tr-card-title">{t.title}</span>
              {!compact && <span className="tr-card-blurb">{t.blurb}</span>}
              {sum && <span className="tr-card-stat">{sum}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// =====================================================================
// Note reader
// =====================================================================
const KEY_POOL = ["G", "D", "A", "F", "Bb", "E", "Eb"];
const MAJOR_DEG = [0, 2, 4, 5, 7, 9, 11];

function parseName(name) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(name);
  return { letter: m[1], acc: m[2] || "", oct: Number(m[3]), midi: nameToMidi(name) };
}

function buildNotePool(setId, mode, tuning, saMidi) {
  const set = NOTE_SETS.find((x) => x.id === setId) || NOTE_SETS[1];
  let pool;
  if (set.keyed) {
    pool = [];
    for (const key of set.keys || KEY_POOL) {
      for (let oct = -1; oct <= 1; oct++) {
        for (const idx of MAJOR_DEG) {
          const sp = spellSwara(idx, oct, `${key}4`);
          if (sp.midi < 55 || sp.midi > 83) continue;
          const name = `${sp.letter}${sp.acc}${sp.oct}`;
          pool.push({ id: `${key}:${name}`, name, key });
        }
      }
    }
  } else {
    pool = set.notes.map((name) => ({ id: name, name, key: set.key }));
  }
  if (mode === "board") pool = pool.filter((p) => { const f = fingerFor(nameToMidi(p.name), tuning, saMidi); return f && !f.shift; });
  return pool.map((p) => ({ ...p, ...parseName(p.name) }));
}
const noteLabel = (q) => `${pretty(q.name)}${q.key ? ` in ${pretty(q.key)}` : ""}`;

/** First-position fingerboard you can tap: rows = semitones above each open string. Rows ≈ 44 px on a phone. */
function MiniBoard({ strings, marks, onTap, disabled }) {
  const W = 262, TOP = 34, ROW = 35, X0 = 66, DX = 56;
  const H = TOP + ROW * 7 + 24;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mini-board">
      <rect x={X0 - 20} y={TOP - 12} width={DX * 3 + 40} height={ROW * 7 + 24} rx="10" fill="#1c1917" />
      <rect x={X0 - 20} y={TOP - 14} width={DX * 3 + 40} height="5" rx="2" fill="#e7e5e4" />
      {["open", "", "1", "", "2", "3", "", "4"].map((t, r) => (
        <text key={r} x={8} y={TOP + r * ROW + 4} fontSize="10" fontWeight="700" fill="var(--muted)">{t}</text>
      ))}
      {strings.map((m, si) => (
        <g key={si}>
          <line x1={X0 + si * DX} x2={X0 + si * DX} y1={TOP - 8} y2={TOP + ROW * 7 + 8} stroke="#d6d3d1" strokeWidth={2.4 - si * 0.4} />
          <text x={X0 + si * DX} y={TOP - 18} textAnchor="middle" fontSize="12" fontWeight="800" fill="var(--ink-2)">{midiToName(m).replace(/-?\d+$/, "").replace("#", "♯")}</text>
          {Array.from({ length: 8 }, (_, semis) => {
            const k = `${si}-${semis}`;
            const mk = marks?.[k];
            return (
              <g key={semis} className={`mb-cell ${mk || ""}`} onClick={disabled ? undefined : (e) => onTap(m + semis, k, e)}>
                <rect x={X0 + si * DX - DX / 2 + 2} y={TOP + semis * ROW - ROW / 2} width={DX - 4} height={ROW} fill="transparent" />
                <circle cx={X0 + si * DX} cy={TOP + semis * ROW} r={mk ? 12 : 6.5}
                  fill={mk === "right" || mk === "reveal" ? "var(--good)" : mk === "wrong" ? "var(--danger)" : mk === "start" ? "var(--info)" : mk === "pick" ? "var(--accent)" : "#57534e"}
                  opacity={mk ? 1 : 0.55} />
                {mk === "start" && <text x={X0 + si * DX} y={TOP + semis * ROW + 4} textAnchor="middle" fontSize="10" fontWeight="900" fill="#0b1020" pointerEvents="none">1st</text>}
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

export function NoteReader({ focus = false }) {
  const s = useStore();
  const stats = s.trainers?.notes || {};
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const [setId, setSetId] = useState("staff");
  const [mode, setMode] = usePref("ans.notes", "letters");
  const [source, setSource] = useListenSource();
  const L = useListener(source, mode === "violin");
  const [openAt, setOpenAt] = useState(0);
  const [q, setQ] = useState(null);
  const [accSel, setAccSel] = useState("");
  const [fb, setFb] = useState(null);
  const [sprint, setSprint] = useState(null); // { endsAt, left } while a sprint runs
  const sess = useSession({ focus });
  const score = sess.score;
  const pending = useRef(0);
  const tickRef = useRef(0);
  const tuning = s.settings.tuning;
  const userSa = s.settings.saName;
  const userSaMidi = useMemo(() => nameToMidi(userSa), [userSa]);
  const pool = useMemo(() => buildNotePool(setId, mode, tuning, userSaMidi), [setId, mode, tuning, userSaMidi]);
  const poolRef = useRef(pool);
  poolRef.current = pool;
  const set = NOTE_SETS.find((x) => x.id === setId);
  const needsAcc = set.keyed || pool.some((p) => p.acc);

  const next = (avoid) => {
    const n = pickWeighted(poolRef.current, (x) => errWeight(statsRef.current.items?.[x.id]), avoid);
    setQ(n);
    setAccSel("");
    setFb(null);
    setOpenAt(performance.now() + 250);
  };
  const stopTimers = () => { clearTimeout(pending.current); clearInterval(tickRef.current); };
  useEffect(() => { clearTimeout(pending.current); next(); }, [pool]);
  useEffect(() => stopTimers, []);

  const qSaName = q?.key ? `${q.key}4` : userSa;
  const qSaMidi = nameToMidi(qSaName);
  const sprintKey = `${setId}-${mode}`;
  const best = stats.best?.[sprintKey] || 0;

  const answer = (ok, tapped, e, violinRes) => {
    if (fb || !q) return;
    if (mode !== "violin" || !ok) playMidi(q.midi, 0.6);
    const streak = sess.record({ ok, item: q.id, label: noteLabel(q), e });
    recordQuiz(ok, streak);
    logAnswer("notes", q.id, ok, streak);
    setFb({ ok, tapped, violin: violinRes });
    if (ok && streak > 0 && streak % 10 === 0) confettiFrom(e);
    const id = q.id;
    pending.current = setTimeout(() => next(id), ok ? (sprint ? 260 : 700) : (sprint ? 1000 : 1700));
  };

  const startSprint = () => {
    stopTimers();
    const endsAt = Date.now() + 60000;
    const key = sprintKey;
    sess.start("sprint", { sprintKey: key });
    setSprint({ endsAt, left: 60 });
    next();
    tickRef.current = setInterval(() => {
      const left = Math.max(0, (endsAt - Date.now()) / 1000);
      if (left > 0) { setSprint((sp) => (sp ? { ...sp, left } : sp)); return; }
      stopTimers();
      const right = sess.current()?.right || 0;
      const prevBest = statsRef.current.best?.[key] || 0;
      const newBest = right > prevBest;
      setTrainerStat("notes", (p) => ({ ...p, sprints: (p.sprints || 0) + 1, best: { ...(p.best || {}), [key]: Math.max(prevBest, right) } }));
      setSprint(null);
      setFb(null);
      sess.finish({ newBest, prevBest });
      if (newBest && right > 0) setTimeout(() => confetti(window.innerWidth / 2, window.innerHeight / 3, 40), 50);
    }, 100);
  };
  /** × / Esc: stop where you are and see the summary (a stopped sprint doesn't count as a best). */
  const finish = () => {
    stopTimers();
    const stopped = !!sprint;
    setSprint(null);
    setFb(null);
    sess.finish(stopped ? { stopped: true } : undefined);
  };
  const practice = () => { sess.closeSummary(); next(); };

  const finger = q ? fingerFor(q.midi, tuning, userSaMidi) : null;
  const strings = openStrings(tuning, userSaMidi);
  const swIdx = q ? (((q.midi - qSaMidi) % 12) + 12) % 12 : 0;
  const reveal = q && fb ? (
    <>
      <strong>{pretty(q.name)}</strong> · {SWARA_LONG[swIdx]} (Sa = {pretty(qSaName.replace(/\d/, ""))})
      {finger && !finger.shift && <> · {midiToName(strings[finger.string]).replace(/-?\d+$/, "").replace("#", "♯")} string, {finger.text}</>}
    </>
  ) : null;

  const boardMarks = {};
  if (mode === "board" && q && fb) {
    strings.forEach((m, si) => { const semis = q.midi - m; if (semis >= 0 && semis <= 7) boardMarks[`${si}-${semis}`] = "reveal"; });
    if (!fb.ok && fb.tapped) boardMarks[fb.tapped] = "wrong";
    if (fb.ok && fb.tapped) boardMarks[fb.tapped] = "right";
  }

  const weak = Object.entries(stats.items || {})
    .filter(([k, v]) => v.s >= 3 && pool.some((p) => p.id === k))
    .map(([k, v]) => ({ k, acc: 1 - v.w / v.s }))
    .sort((a, b) => a.acc - b.acc)
    .slice(0, 5)
    .filter((x) => x.acc < 0.95);

  const sum = sess.summary;
  return (
    <div className="stack">
      <SettingsRow title="Note reader" parts={[set.name, MODE_NAMES[mode]]} mic={mode === "violin" ? micState(L, source) : null}
        actions={<button className={`btn tr-sprint-btn ${sprint ? "primary" : ""}`} onClick={startSprint}>⚡ {sprint ? "Restart" : "60-s sprint"}</button>}>
        <SetBlock label="Notes">
          <Chips value={setId} onChange={setSetId} options={NOTE_SETS.map((x) => [x.id, x.name])} />
        </SetBlock>
        <SetBlock label="Answer with">
          <Seg value={mode} onChange={setMode} options={[["letters", "Letters"], ["sargam", "Sargam"], ["board", "Fingerboard"], ["violin", "🎻 Violin"]]} />
        </SetBlock>
        {mode === "violin" && <ListenBar source={source} setSource={setSource} L={L} />}
      </SettingsRow>
      {mode === "violin" && micSetup(L, source) && <div className="card flat"><ListenBar source={source} setSource={setSource} L={L} /></div>}
      {!pool.length && (
        <div className="callout tip small">These notes are beyond first position, and the fingerboard drawing covers first position only — answer with Letters, Sargam or 🎻 Violin instead.</div>
      )}

      {focus && sess.on && (
        <SessionBar progress={sprint ? sprint.left / 60 : score.total / ROUND} done={!sprint && score.total >= ROUND}
          label={sprint ? `${Math.ceil(sprint.left)} s · ${score.right} ✓` : `${score.right}/${score.total}`} streak={score.streak} onClose={finish} />
      )}
      {sprint && !focus && (
        <div className="sprint-bar"><div style={{ width: `${(sprint.left / 60) * 100}%` }} /><span>{Math.ceil(sprint.left)} s</span></div>
      )}

      {sum ? (
        sum.kind === "sprint" && !sum.stopped ? (
          <SessionSummary sum={sum} title="Sprint finished" big={sum.right} bigLabel={`notes in 60 seconds · ${set.name} · ${MODE_NAMES[mode]}`}
            stats={[[`${pct(sum.right, sum.total)}%`, "accuracy"], [`🔥 ${sum.best}`, "best streak"], [sum.total, "answered"]]}
            note={(
              <div className={`sum-best ${sum.newBest ? "new" : ""}`}>
                {sum.newBest ? (sum.prevBest ? `New best! (was ${sum.prevBest})` : "First sprint logged — beat it next time") : `Best: ${best}`}
              </div>
            )}>
            <button className="btn primary" data-autofocus onClick={startSprint}>⚡ Go again</button>
            <button className="btn" onClick={practice}>Practice mode</button>
          </SessionSummary>
        ) : (
          <SessionSummary sum={sum} title={sum.stopped ? "Sprint stopped" : "Session done"}>
            <button className="btn primary" data-autofocus onClick={practice}>Keep practising</button>
            <button className="btn" onClick={startSprint}>⚡ 60-s sprint</button>
          </SessionSummary>
        )
      ) : q && (
        <div className="card stack tr-live">
          <div className="row between">
            <ScoreLine score={score} extra={best ? <span className="muted small">best sprint {best}</span> : null} />
            {q.key && <span className="tag info">{pretty(q.key)} major</span>}
          </div>
          <div key={q.id + (fb ? "f" : "")} className={`staff-wrap tr-q ${fb ? (fb.ok ? "ok" : "bad") : "pop"}`}>
            <Staff notes={`${q.name}:w`} keySig={q.key || "C"} height={mode === "board" ? 128 : 150} />
          </div>

          {mode === "letters" && (
            <>
              <div className="ans-grid seven">
                {["C", "D", "E", "F", "G", "A", "B"].map((l) => {
                  const cls = fb ? (l === q.letter ? "right" : fb.tapped === l ? "wrong" : "dim") : "";
                  return (
                    <button key={l} className={`ans-btn ${cls}`} onClick={(e) => answer(l === q.letter && accSel === q.acc, l, e)}>
                      {l}{accSel === "#" ? "♯" : accSel === "b" ? "♭" : ""}
                    </button>
                  );
                })}
              </div>
              {needsAcc && <Seg value={accSel} onChange={setAccSel} options={[["b", "♭ flat"], ["", "♮ natural"], ["#", "♯ sharp"]]} />}
            </>
          )}
          {mode === "sargam" && (
            <>
              <div className="small muted">Sa = <strong>{pretty(qSaName.replace(/\d/, ""))}</strong>{q.key ? " (the key's home note)" : " (your Sa — change it in Settings)"}</div>
              <div className="ans-grid six">
                {SWARA_NAMES.map((n, i) => {
                  const cls = fb ? (i === swIdx ? "right" : fb.tapped === i ? "wrong" : "dim") : "";
                  return (
                    <button key={n} className={`ans-btn ${cls}`} onClick={(e) => answer(i === swIdx, i, e)}>
                      <Swara idx={i} />
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {mode === "board" && (
            <div className="fb-wrap">
              <MiniBoard strings={strings} marks={boardMarks} disabled={!!fb} onTap={(midi, k, e) => answer(midi === q.midi, k, e)} />
            </div>
          )}
          {mode === "violin" && (
            <ViolinAnswer key={q.id + (sprint?.endsAt || "")} L={L} source={source} targets={[q.midi]} octave="exact" openAt={openAt}
              name={(m) => pretty(midiToName(m))} holdMs={sprint ? 350 : 450}
              onResult={(r) => answer(r.ok, null, null, r)} onReveal={() => playMidi(q.midi, 0.8)} prompt="Play this note — hold it" />
          )}

          <div className={`tr-feedback ${fb ? (fb.ok ? "ok" : "bad") : ""}`}>
            {fb ? <>{fb.ok ? "✓ " : "✗ That was "}{reveal}</>
              : mode === "violin" ? "Read it, then play it on the violin."
              : mode === "letters" ? (needsAcc ? "Name the note — set ♯/♭ first if it has one (watch the key signature)." : "Which note is this?")
              : mode === "sargam" ? "Which swara is this?"
              : "Tap where you'd play it (first position)."}
          </div>
        </div>
      )}

      {weak.length > 0 && !sess.on && (
        <div className="card flat stack-sm tr-extra">
          <div className="kicker">Your trickiest notes here</div>
          <div className="row wrap" style={{ gap: 6 }}>
            {weak.map((w) => <span key={w.k} className="tag">{pretty(w.k.split(":").pop())}{w.k.includes(":") ? ` in ${pretty(w.k.split(":")[0])}` : ""} · {Math.round(w.acc * 100)}%</span>)}
          </div>
          <div className="small muted">They come up more often until you get them right.</div>
        </div>
      )}
    </div>
  );
}

// =====================================================================
// Rhythm tapper
// =====================================================================
// Levels and the generator live in lib/readingGen.js (plain JS, tested); re-exported here.
export { RHYTHM_LEVELS, genRhythm, genMelody };

/**
 * Score taps against written onsets — interval-based, so constant latency
 * cancels out. Matching walks the notes in order and predicts each tap from
 * the previous matched tap plus the written interval (tolerates drift).
 * @param {number[]} onsets  note starts in beats
 * @param {number[]} taps    tap times in ms (any time base)
 * @param {number} spb       seconds per beat
 */
export function scoreTaps(onsets, taps, spb) {
  const E = onsets.map((b) => b * spb * 1000);
  const n = E.length;
  const gapAt = (i) => Math.min(i > 0 ? E[i] - E[i - 1] : Infinity, i < n - 1 ? E[i + 1] - E[i] : Infinity);
  const attempt = (firstNote, firstTap) => {
    const match = new Array(n).fill(-1);
    match[firstNote] = firstTap;
    let lastN = firstNote;
    let lastT = firstTap;
    let err = 0;
    for (let i = firstNote + 1; i < n; i++) {
      const predicted = taps[lastT] + (E[i] - E[lastN]);
      const win = Math.max(70, Math.min(0.45 * gapAt(i), 450));
      let bj = -1;
      let bd = Infinity;
      for (let j = lastT + 1; j < taps.length; j++) {
        const d = Math.abs(taps[j] - predicted);
        if (d < bd) { bd = d; bj = j; }
        if (taps[j] > predicted + win) break;
      }
      if (bj >= 0 && bd <= win) { match[i] = bj; lastN = i; lastT = bj; err += bd; }
    }
    return { match, count: match.filter((m) => m >= 0).length, err };
  };
  let best = null;
  for (let fn = 0; fn < Math.min(2, n); fn++) {
    for (let ft = 0; ft < Math.min(2, taps.length); ft++) {
      const a = attempt(fn, ft);
      if (!best || a.count > best.count || (a.count === best.count && a.err < best.err)) best = a;
    }
  }
  const match = best ? best.match : new Array(n).fill(-1);
  const notes = [];
  let lastN = -1;
  let total = 0;
  const ratios = [];
  for (let i = 0; i < n; i++) {
    if (match[i] < 0) { notes.push({ status: "miss" }); continue; }
    if (lastN < 0) { notes.push({ status: "good", first: true }); total += 1; lastN = i; continue; }
    const U = taps[match[i]] - taps[match[lastN]];
    const X = E[i] - E[lastN];
    const err = U - X;
    ratios.push(U / X);
    const good = Math.max(40, 0.12 * X);
    const close = Math.max(85, 0.26 * X);
    const status = Math.abs(err) <= good ? "good" : Math.abs(err) <= close ? (err < 0 ? "early" : "late") : (err < 0 ? "rushed" : "dragged");
    total += status === "good" ? 1 : Math.abs(err) <= close ? 0.6 : 0.25;
    notes.push({ status, err: Math.round(err) });
    lastN = i;
  }
  const used = match.filter((m) => m >= 0).length;
  const extras = Math.max(0, taps.length - used);
  const accuracy = n ? Math.round((100 * total) / n * (n / (n + 0.5 * extras))) : 0;
  const feel = ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : 1;
  return { notes, accuracy, extras, missed: n - used, feel, match };
}

const STATUS_COLOR = { good: "#15803d", early: "#d97706", late: "#d97706", rushed: "#dc2626", dragged: "#dc2626", miss: "#9ca3af" };
const STATUS_LABEL = { good: "✓", early: "early", late: "late", rushed: "early!", dragged: "late!", miss: "miss" };

function TapRibbon({ onsets, total, taps, match, spb }) {
  const W = 320;
  const X = (beat) => 10 + (beat / total) * (W - 20);
  const first = match.findIndex((m) => m >= 0);
  const anchor = first >= 0 ? taps[match[first]] - onsets[first] * spb * 1000 : null;
  return (
    <svg viewBox={`0 0 ${W} 44`} className="tap-ribbon">
      <line x1={10} x2={W - 10} y1={22} y2={22} stroke="var(--line-2)" strokeWidth="2" />
      {Array.from({ length: Math.round(total) + 1 }, (_, b) => <line key={b} x1={X(b)} x2={X(b)} y1={16} y2={28} stroke="var(--line-2)" />)}
      {onsets.map((o, i) => <circle key={i} cx={X(o)} cy={22} r="5" fill="var(--bg-2)" stroke="var(--muted)" strokeWidth="1.5" />)}
      {anchor != null && taps.map((t, j) => {
        const beat = (t - anchor) / (spb * 1000);
        if (beat < -0.5 || beat > total + 0.5) return null;
        const matched = match.includes(j);
        return <rect key={j} x={X(beat) - 1.5} y={8} width="3" height="28" rx="1.5" fill={matched ? "var(--accent)" : "var(--danger)"} className="tap-mark" />;
      })}
    </svg>
  );
}

export function RhythmTapper({ focus = false }) {
  const s = useStore();
  const stats = s.trainers?.rhythm || {};
  const [level, setLevel] = useState(() => Math.min(RHYTHM_LEVELS.length - 1, stats.level || 0));
  const [pat, setPat] = useState(() => genRhythmPattern(Math.min(RHYTHM_LEVELS.length - 1, stats.level || 0)));
  const pattern = pat.str;
  const [bpm, setBpm] = useState(72);
  const [count, setCount] = useState(true);
  const [clickOn, setClickOn] = useState(true);
  const [phase, setPhase] = useState("idle"); // idle | listen | countin | tapping | result
  const [countdown, setCountdown] = useState(null);
  const [hl, setHl] = useState(-1);
  const [result, setResult] = useState(null);
  const [ripples, setRipples] = useState([]);
  const sess = useSession({ focus, round: 5 });
  const taps = useRef([]);
  const timers = useRef([]);
  const window0 = useRef(0);
  const resultRef = useRef(null);
  const L = RHYTHM_LEVELS[level];
  const items = useMemo(() => parseStaff(pattern), [pattern]);
  const { sounds, starts, total } = useMemo(() => soundEvents(items), [items]);
  const onsets = sounds.map((x) => x.start);
  const meter = timeInfo(pat.time);
  const unit = meter.beat >= 1 ? meter.beat : 1;
  const { clicks: barClicks, barLen } = clickPattern(pat.time);
  const spb = 60 / bpm;

  const snd = useSound();
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; snd.stop(); };
  useEffect(() => () => clear(), []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  // the score and the Next buttons appear below the pad: bring them into view
  useEffect(() => {
    const el = resultRef.current;
    if (!result || !el) return;
    const r = el.getBoundingClientRect();
    if (r.bottom > window.innerHeight - 8) el.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "end" });
  }, [result]);

  const schedule = (withNotes) => {
    clear();
    const c = getCtx();
    const g = snd.fresh();
    const lead = 0.3;
    const t0 = c.currentTime + lead + barLen * spb;
    // clicks on each beat group (1-2-3 of 3+2+2 in 7/8 = the Rupak shape), sam accented; one bar counts in
    const bars = clickOn || withNotes ? Math.ceil(total / barLen - 1e-6) : 0;
    for (let b = -1; b < bars; b++) {
      barClicks.forEach((off, k) => {
        const at = (b * barLen + off) * spb;
        g.click(t0 + at, k === 0 ? "sam" : "beat");
        if (b < 0) later(() => setCountdown(barClicks.length - k), (lead + barLen * spb + at) * 1000);
      });
    }
    later(() => setCountdown(null), (t0 - c.currentTime) * 1000 - 20);
    if (withNotes) {
      for (const x of sounds) g.voice(440, t0 + x.start * spb, Math.max(0.08, x.dur * spb * 0.85), 0.2);
      items.forEach((it, i) => {
        if (it.type === "bar") return;
        later(() => setHl(it.type === "note" ? i : -1), (t0 - c.currentTime + starts[i] * spb) * 1000);
      });
    }
    return (t0 - c.currentTime) * 1000;
  };

  const listen = () => {
    setResult(null);
    setPhase("listen");
    const ms = schedule(true);
    later(() => { setHl(-1); setPhase("idle"); }, ms + total * spb * 1000 + 300);
  };

  const evaluate = () => {
    const tp = taps.current.filter((t) => t >= window0.current - 0.4 * spb * 1000);
    const r = scoreTaps(onsets, tp, spb);
    setResult({ ...r, taps: tp });
    setPhase("result");
    sess.record({ ok: r.accuracy >= 85, item: level, label: `Level ${level + 1}`, score: r.accuracy });
    setTrainerStat("rhythm", (p) => ({
      ...p,
      attempts: (p.attempts || 0) + 1,
      level,
      best: { ...(p.best || {}), [level]: Math.max(p.best?.[level] || 0, r.accuracy) },
    }));
    if (r.accuracy >= 90) setTimeout(() => confetti(window.innerWidth / 2, window.innerHeight / 2.5, 30), 60);
  };

  const attempt = () => {
    if (!sess.on) sess.start();
    setResult(null);
    setHl(-1);
    taps.current = [];
    setPhase("countin");
    const ms = schedule(false);
    window0.current = performance.now() + ms;
    later(() => setPhase("tapping"), ms - 200);
    later(evaluate, ms + (total + unit) * spb * 1000);
  };

  const tap = (e) => {
    if (phase !== "countin" && phase !== "tapping") return;
    const t = e?.timeStamp > 0 && Math.abs(e.timeStamp - performance.now()) < 1000 ? e.timeStamp : performance.now();
    taps.current.push(t);
    const c = getCtx();
    playClick(c, c.destination, c.currentTime + 0.001, "vibhag");
    const id = Math.random();
    setRipples((r) => [...r.slice(-4), id]);
    setTimeout(() => setRipples((r) => r.filter((x) => x !== id)), 600);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.key === "Escape" || e.key === "Tab") return;
      if (phase === "countin" || phase === "tapping") { e.preventDefault(); tap(e); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const newPattern = (lv = level) => { clear(); setPhase("idle"); setResult(null); setHl(-1); setCountdown(null); setPat(genRhythmPattern(lv)); };
  const finish = () => { clear(); setPhase("idle"); setHl(-1); setCountdown(null); sess.finish(); };
  const noteIdx = [];
  items.forEach((it, i) => { if (it.type === "note") noteIdx.push(i); });
  const noteStyle = result ? (i, it) => {
    if (it.type !== "note") return {};
    const k = noteIdx.indexOf(i);
    const st = result.notes[k]?.status;
    return st ? { color: STATUS_COLOR[st], label: STATUS_LABEL[st], labelColor: STATUS_COLOR[st] } : {};
  } : undefined;
  const best = stats.best?.[level] || 0;
  const busy = phase === "listen" || phase === "countin" || phase === "tapping";
  const sc = sess.score;
  const avg = (log) => (log.length ? Math.round(log.reduce((a, x) => a + (x.score || 0), 0) / log.length) : 0);
  const sum = sess.summary;

  return (
    <div className="stack">
      <SettingsRow title="Rhythm tapper" parts={[`Level ${level + 1} · ${L.name}`, `${bpm} BPM`, clickOn ? "click" : "no click", count ? "counts shown" : null]}>
        <SetBlock label="Level">
          <Chips value={level} onChange={(v) => { setLevel(v); newPattern(v); }} options={RHYTHM_LEVELS.map((l, i) => [i, `${i + 1}. ${l.name}`])} />
        </SetBlock>
        <SetBlock label="Tempo">
          <label className="row small muted" style={{ gap: 10 }}>
            <span style={{ fontWeight: 800, color: "var(--ink)", minWidth: 62 }}>{bpm} BPM</span>
            <input type="range" min="40" max="140" value={bpm} disabled={busy} onChange={(e) => setBpm(+e.target.value)} style={{ flex: 1 }} aria-label="tempo" />
          </label>
        </SetBlock>
        <SetBlock label="Help">
          <div className="row wrap" style={{ gap: 8 }}>
            <button className={`chip ${count ? "on" : ""}`} onClick={() => setCount(!count)} aria-pressed={count}>1 e & a counts</button>
            <button className={`chip ${clickOn ? "on" : ""}`} onClick={() => setClickOn(!clickOn)} aria-pressed={clickOn}>click while tapping</button>
          </div>
        </SetBlock>
      </SettingsRow>

      {focus && sess.on && (
        <SessionBar progress={sc.total / 5} done={sc.total >= 5} streak={sc.streak} onClose={finish}
          label={sc.total ? `${sc.total} tried · avg ${avg(sess.run.log)}%` : "Tap it!"} />
      )}

      {sum ? (
        <SessionSummary sum={sum} title="Session done" big={`${avg(sum.log)}%`} bigLabel={`average timing over ${sum.total} rhythm${sum.total > 1 ? "s" : ""}`}
          stats={[[`${Math.max(...sum.log.map((x) => x.score || 0))}%`, "best try"], [`${sum.right}/${sum.total}`, "85% or better"], [fmtDur(sum.ms), "time"]]}
          from="1st try" to="last">
          <button className="btn primary" data-autofocus onClick={() => { sess.closeSummary(); newPattern(); }}>Go again</button>
          <button className="btn" onClick={sess.closeSummary}>Done</button>
        </SessionSummary>
      ) : (
        <>
          <div className="card stack tr-live">
            <div className="row between">
              <div className="kicker">Level {level + 1} · {pat.time === "C|" ? "¢ (2/2)" : pat.time}{meter.groups.length > 1 && new Set(meter.groups).size > 1 ? ` · ${meter.groups.map((g) => g * 2).join("+")}` : ""}</div>
              <span className="small muted">{best ? `best ${best}%` : "no score yet"}</span>
            </div>
            <div className="staff-wrap" key={pattern}>
              <div className="pop"><Staff notes={pattern} rhythm time={pat.time} count={count && !result} highlight={hl} noteStyle={noteStyle} /></div>
            </div>
            <div className="row wrap tr-actions">
              <button className="btn" onClick={listen} disabled={busy}><Icon name="headphones" size={16} /> Listen</button>
              <button className="btn primary" onClick={attempt} disabled={busy}><Icon name="target" size={16} /> Tap it</button>
              <button className="btn ghost" onClick={() => newPattern()} disabled={busy}><Icon name="loop" size={16} /> New</button>
            </div>
          </div>

          <button className={`tap-pad ${phase === "tapping" ? "live" : ""} ${phase === "countin" ? "ready" : ""}`}
            onPointerDown={(e) => { e.preventDefault(); tap(e); }} aria-label="tap pad">
            {ripples.map((id) => <span key={id} className="tap-ripple" />)}
            <span className="tap-label">
              {phase === "countin" ? (countdown ? <span key={countdown} className="tap-count pop">{countdown}</span> : "Go!")
                : phase === "tapping" ? "TAP"
                : phase === "listen" ? "listening…"
                : "Press “Tap it”, wait for the count-in, then tap here (or any key)"}
            </span>
          </button>

          {result && (
            <div ref={resultRef} className="card stack-sm pop">
              <div className="row between">
                <div>
                  <div className="tr-big" style={{ color: result.accuracy >= 85 ? "var(--good)" : result.accuracy >= 60 ? "var(--accent)" : "var(--danger)" }}>{result.accuracy}%</div>
                  <div className="small muted">timing between your taps vs. the written rhythm</div>
                </div>
                <div className="small" style={{ textAlign: "right", lineHeight: 1.6 }}>
                  {result.missed > 0 && <div>{result.missed} missed</div>}
                  {result.extras > 0 && <div>{result.extras} extra tap{result.extras > 1 ? "s" : ""}</div>}
                  <div className="muted">{result.feel < 0.95 ? `rushing ${Math.round((1 - result.feel) * 100)}%` : result.feel > 1.05 ? `dragging ${Math.round((result.feel - 1) * 100)}%` : "steady tempo"}</div>
                </div>
              </div>
              <TapRibbon onsets={onsets} total={total} taps={result.taps} match={result.match} spb={spb} />
              <div className="small muted">Circles = written notes · bars = your taps. Colours on the staff: green on time, amber slightly off, red well off.</div>
              <div className="row wrap tr-actions">
                <button className="btn" onClick={attempt}>Try again</button>
                <button className="btn primary" onClick={() => newPattern()}>Next rhythm</button>
                {result.accuracy >= 85 && level < RHYTHM_LEVELS.length - 1 && (
                  <button className="btn good" onClick={() => { setLevel(level + 1); newPattern(level + 1); }}>Level {level + 2} →</button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// =====================================================================
// Sight-reading (generator: lib/readingGen.js)
// =====================================================================
const SIGHT_DEFAULT = { key: "D", range: "da", rhythm: 0, time: "4/4", chroma: false, bars: 4 };
const keyLabel = (k) => (k.endsWith("m") ? `${pretty(k.slice(0, -1))} min` : pretty(k));
/** Remembered settings, with anything stale (renamed keys/ranges) replaced by the default. */
function cleanSightCfg(c) {
  const o = { ...SIGHT_DEFAULT, ...(c && typeof c === "object" ? c : {}) };
  if (!SIGHT_KEYS.some(([k]) => k === o.key)) o.key = SIGHT_DEFAULT.key;
  if (!SIGHT_RANGES.some((r) => r.id === o.range)) o.range = SIGHT_DEFAULT.range;
  if (!SIGHT_RHYTHMS[o.rhythm]) o.rhythm = 0;
  if (!SIGHT_TIMES.some(([t]) => t === o.time)) o.time = "4/4";
  o.bars = o.bars === 8 ? 8 : 4;
  o.chroma = !!o.chroma;
  return o;
}
const LABEL_NAMES = { letters: "ABC names", sargam: "sargam names", both: "ABC + sargam" };

export function SightReader({ focus = false }) {
  const s = useStore();
  const stats = s.trainers?.sight || {};
  const [cfgRaw, setCfgRaw] = usePref("sight.cfg", SIGHT_DEFAULT);
  const cfg = cleanSightCfg(cfgRaw);
  const [labels, setLabels] = useState("none");
  const [bpm, setBpm] = useState(72);
  const [mel, setMel] = useState(() => genMelody(cfg));
  const [hl, setHl] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [checked, setChecked] = useState(null);
  const timers = useRef([]);
  const [ref, width] = useWidth();
  const [micOn, setMicOn] = usePref("sight.mic", false);
  const [source, setSource] = useListenSource();
  const L = useListener(source, micOn);
  const [openAt, setOpenAt] = useState(0);
  const [micRes, setMicRes] = useState(null);
  const [micTry, setMicTry] = useState(0);
  const sess = useSession({ focus, round: 5 });
  const lv = sightLevel(cfg);
  const snd = useSound();
  const nextT = useRef(0); // "played it clean" → the next melody arrives on its own
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; snd.stop(); setPlaying(false); setHl(-1); };
  useEffect(() => () => { stop(); clearTimeout(nextT.current); }, []);
  const regen = (o = {}) => {
    clearTimeout(nextT.current);
    stop(); setChecked(null); setMicRes(null);
    const next = cleanSightCfg({ ...cfg, ...o });
    setCfgRaw(next);
    setMel(genMelody(next));
  };

  // the whole melody as one item list; rows are slices of it (bars packed to the screen width)
  const items = useMemo(() => parseStaff(mel.bars.join(" | ")), [mel]);
  const notesBefore = useMemo(() => { let n = 0; return items.map((it) => { const k = n; if (it.type === "note") n++; return k; }); }, [items]);
  const targets = useMemo(() => items.filter((it) => it.type === "note").map((it) => it.midi), [items]);
  const tight = width < 520;
  // one sheet of balanced rows; draw a little smaller on phones when that fits more bars per line (fewest rows wins)
  const sheetW = Math.max(200, width - 30);
  const { rows, zoom } = useMemo(() => {
    let best = null;
    for (const z of tight ? [1, 0.92, 0.84] : [1]) {
      const r = packRows(items, { keySig: mel.key, time: mel.time, width: sheetW / z, tight, maxBars: 4, balance: true });
      if (!best || r.length < best.rows.length) best = { rows: r, zoom: z };
    }
    return best;
  }, [items, mel, sheetW, tight]);

  const micStyle = (k) => {
    const p = micRes?.seq?.perTarget[k];
    if (!p) return null;
    return p.ok ? { color: "#15803d" } : { color: "#dc2626", label: p.played != null ? pretty(midiToName(Math.round(p.played))).replace(/-?\d+$/, "") : "✗", labelColor: "#dc2626" };
  };

  const play = () => {
    stop(); // listening back isn't an answer: no session starts here
    const c = getCtx();
    const g = snd.fresh();
    const spb = 60 / bpm;
    const { clicks, barLen } = clickPattern(mel.time);
    const t0 = c.currentTime + 0.3 + barLen * spb;
    clicks.forEach((off, k) => g.click(t0 + (off - barLen) * spb, k === 0 ? "sam" : "beat"));
    const plan = playPlan(items, { bpm, keySig: mel.key, time: mel.time });
    for (const e of plan.events) g.voice(midiToHz(e.midi), t0 + e.t, e.dur, e.vel);
    for (const h of plan.hl) timers.current.push(setTimeout(() => setHl(h.i), (t0 - c.currentTime + h.t) * 1000));
    setPlaying(true);
    timers.current.push(setTimeout(stop, (t0 - c.currentTime + plan.total) * 1000 + 300));
    // the mic must not grade the playback itself
    if (micOn && !micRes) setOpenAt(performance.now() + (t0 - c.currentTime + plan.total + (c.outputLatency || 0)) * 1000 + 450);
  };

  const mark = (clean, e, autoNext = true) => {
    setChecked(clean);
    clearTimeout(nextT.current);
    if (clean && autoNext) nextT.current = setTimeout(() => regen(), 1400);
    sess.record({ ok: clean, item: `L${lv}`, label: `Level ${lv}`, e });
    setTrainerStat("sight", (p) => ({
      ...p,
      tried: (p.tried || 0) + 1,
      clean: (p.clean || 0) + (clean ? 1 : 0),
      triedAt: { ...(p.triedAt || {}), [lv]: (p.triedAt?.[lv] || 0) + 1 },
      cleanAt: { ...(p.cleanAt || {}), [lv]: (p.cleanAt?.[lv] || 0) + (clean ? 1 : 0) },
      top: Math.max(p.top || 0, clean ? lv : 0),
    }));
  };
  const finish = () => { stop(); sess.finish(); };
  const cleanHere = Object.entries(stats.cleanAt || {}).filter(([k]) => +k >= lv).reduce((a, [, v]) => a + v, 0);
  const sig = keySigList(mel.key);
  const range = SIGHT_RANGES.find((r) => r.id === cfg.range);
  const sc = sess.score;
  const sum = sess.summary;

  return (
    <div className="stack">
      <SettingsRow title="Sight-reading" parts={[`Level ${lv} · ${SIGHT_LEVEL_NAMES[lv]}`, `${keyLabel(cfg.key)}${cfg.key.endsWith("m") ? "" : " major"}`, range?.name, `${cfg.time} · ${cfg.bars} bars`, LABEL_NAMES[labels]]}
        mic={micOn ? micState(L, source) : null}>
        <SetBlock label="Level">
          <div className="chip-row tr-wrap">
            {SIGHT_PRESETS.map((p) => (
              <button key={p.lv} className={`chip ${lv === p.lv ? "on" : ""}`} onClick={() => regen(p.make())}>{p.lv}. {SIGHT_LEVEL_NAMES[p.lv]}</button>
            ))}
          </div>
          <div className="small muted">{SIGHT_PRESETS[lv - 1]?.desc} — each tap deals a fresh mix at that level; fine-tune below.</div>
        </SetBlock>
        <SetBlock label="Key"><Chips value={cfg.key} onChange={(v) => regen({ key: v })} options={SIGHT_KEYS.map(([k]) => [k, keyLabel(k)])} /></SetBlock>
        <SetBlock label="Range"><Chips value={cfg.range} onChange={(v) => regen({ range: v })} options={SIGHT_RANGES.map((r) => [r.id, r.name])} /></SetBlock>
        <SetBlock label="Rhythm"><Chips value={cfg.rhythm} onChange={(v) => regen({ rhythm: v })} options={SIGHT_RHYTHMS.map((r, i) => [i, r.name])} /></SetBlock>
        <SetBlock label="Time & length">
          <div className="row wrap" style={{ gap: 8 }}>
            <Seg value={cfg.time} onChange={(v) => regen({ time: v })} options={SIGHT_TIMES.map(([t]) => [t, t])} />
            <Seg value={cfg.bars} onChange={(v) => regen({ bars: v })} options={[[4, "4 bars"], [8, "8 bars"]]} />
            <button className={`chip ${cfg.chroma ? "on" : ""}`} onClick={() => regen({ chroma: !cfg.chroma })} aria-pressed={cfg.chroma} title="Chromatic neighbour notes and ♭7 passing notes">♯♭ accidentals</button>
          </div>
        </SetBlock>
        <SetBlock label="Note names on the staff">
          <Seg value={labels} onChange={setLabels} options={[["none", "None"], ["letters", "ABC"], ["sargam", "S R G"], ["both", "Both"]]} />
        </SetBlock>
        <SetBlock label="Playback tempo">
          <label className="row small muted" style={{ gap: 10 }}>
            <span style={{ fontWeight: 800, color: "var(--ink)", minWidth: 62 }}>{bpm} BPM</span>
            <input type="range" min="40" max="160" value={bpm} onChange={(e) => setBpm(+e.target.value)} style={{ flex: 1 }} aria-label="playback tempo" />
          </label>
        </SetBlock>
        {micOn && <ListenBar source={source} setSource={setSource} L={L} allowSelf={false} />}
      </SettingsRow>
      {micOn && micSetup(L, source) && <div className="card flat"><ListenBar source={source} setSource={setSource} L={L} allowSelf={false} /></div>}

      {focus && sess.on && (
        <SessionBar progress={sc.total / 5} done={sc.total >= 5} streak={sc.streak} onClose={finish}
          label={sc.total ? `${sc.right} clean of ${sc.total}` : `Level ${lv}`} />
      )}

      {sum ? (
        <SessionSummary sum={sum} title="Session done" big={`${sum.right}/${sum.total}`} bigLabel={`melod${sum.total > 1 ? "ies" : "y"} played clean`}
          stats={[[`${pct(sum.right, sum.total)}%`, "clean"], [`🔥 ${sum.best}`, "clean in a row"], [fmtDur(sum.ms), "time"]]} from="1st" to="last">
          <button className="btn primary" data-autofocus onClick={() => { sess.closeSummary(); regen(); }}>Go again</button>
          <button className="btn" onClick={sess.closeSummary}>Done</button>
        </SessionSummary>
      ) : (
        <div className="card stack tr-live" ref={ref}>
          <div className="row between" style={{ gap: 6 }}>
            <span className="tag info">{mel.minor ? `${pretty(mel.key.slice(0, -1))} minor` : `${pretty(mel.key)} major`} · {sig.length ? `${sig.length}${sig[0].acc === "#" ? "♯" : "♭"}` : "no ♯/♭"} · {mel.time} · Sa = {pretty(mel.saName.replace(/\d/, ""))}</span>
            {sc.total > 0 && <Combo streak={sc.streak} />}
          </div>
          <div className="small muted">
            Before you play: find the highest and lowest note{mel.minor ? ", watch for the raised 7th" : ""} and any rhythm you'd need to count.
          </div>
          <div key={mel.bars.join()} className="staff-wrap stack-sm pop">
            {rows.map(({ from, to }, ri) => {
              const rowItems = items.slice(from, to);
              return (
                <div key={ri}>
                  <Staff items={rowItems} keySig={mel.key} time={ri === 0 ? mel.time : null} meter={mel.time} width={sheetW / zoom} zoom={zoom} tight={tight}
                    names={labels === "letters" || labels === "both"} sargam={labels === "sargam" || labels === "both" ? mel.saName : undefined}
                    highlight={(i) => hl === from + i}
                    noteStyle={micRes ? (i, it) => (it.type === "note" ? micStyle(notesBefore[from + i]) : null) : undefined}
                    onNoteTap={(i, it) => playMidi(it.midi, 0.6)} />
                </div>
              );
            })}
          </div>
          {micOn ? (
            <div className="stack-sm">
              <ViolinAnswer key={mel.bars.join() + micTry} L={L} source={source} targets={targets} octave="exact" openAt={openAt}
                name={(m) => pretty(midiToName(m))} holdMs={700} silenceMs={3000} stopOnCount={false}
                prompt="Play the melody — every note gets marked on the staff (repeated and tied notes count once)"
                onResult={(r) => { setMicRes(r); if (checked == null) mark(r.ok, undefined, false); }} />
              {micRes && <button className="btn small" onClick={() => { setMicRes(null); setMicTry((n) => n + 1); }}><Icon name="loop" size={14} /> Play it again</button>}
            </div>
          ) : (
            // the buttons never leave: "clean" shows Logged until the next melody arrives (1.4 s),
            // "not yet" keeps them so another go can be marked too
            <div className="row wrap tr-actions">
              <button className={`btn good ${checked === true ? "sr-logged" : ""}`} disabled={checked === true} onClick={(e) => mark(true, e)}>
                <Icon name="check" size={16} /> {checked === true ? "Logged — next…" : "Played it clean"}
              </button>
              <button className="btn" disabled={checked === true} onClick={(e) => mark(false, e)}>Not yet</button>
              <span className="small muted sr-status" aria-live="polite">
                {checked === false ? "Logged. Play it once more, slowly — then mark it again or take a new one." : ""}
              </span>
            </div>
          )}
          <div className="row wrap tr-actions">
            <button className="btn" onClick={playing ? stop : play}><Icon name={playing ? "stop" : "play"} size={16} /> {playing ? "Stop" : "Play it back"}</button>
            <button className="btn primary" onClick={() => regen()}><Icon name="sparkle" size={16} /> New melody</button>
            <button className={`btn ${micOn ? "good" : ""}`} onClick={() => { setMicOn(!micOn); setMicRes(null); }} aria-pressed={!!micOn}><Icon name="mic" size={16} /> {micOn ? "Mic check on" : "Mic check"}</button>
          </div>
          {!micOn && !sess.on && (
            <div className="small muted tr-extra">Play it on the violin <strong>first</strong>, counting one bar in and not stopping for slips — then “Play it back” to check yourself.</div>
          )}
          {stats.tried > 0 && (
            <div className="small muted tr-extra">
              {cleanHere} clean at level {lv}{lv < 4 ? " or above" : ""} · {stats.clean || 0} clean of {stats.tried} in all{stats.top ? ` · highest level read clean: ${stats.top}` : ""}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// Swara ear trainer
// =====================================================================
const EAR_LEVELS = [
  { id: "srgp", name: "S R G P", set: [0, 2, 4, 7] },
  { id: "spa", name: "S R G m P", set: [0, 2, 4, 5, 7] },
  { id: "shuddh", name: "7 shuddh", set: [0, 2, 4, 5, 7, 9, 11] },
  { id: "all", name: "All 12", set: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { id: "raag", name: "In a raag", raag: true },
  { id: "phrase", name: "Phrases", raag: true, phrase: true },
];

export function raagSet(r) {
  const set = new Set();
  for (const str of [r.aroh, r.avroh]) {
    try { for (const bar of parseLine(str).bars) for (const beat of bar) for (const p of beat.parts) if (p.kind === "note") set.add(p.idx); } catch { /* skip */ }
  }
  return [...set].sort((a, b) => a - b);
}

export function SwaraEar({ focus = false }) {
  const s = useStore();
  const snd = useSound(); // questions/replays: a new one silences the last; leaving silences all
  const stats = s.trainers?.swara || {};
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const [lv, setLv] = useState("srgp");
  const [raagId, setRaagId] = useState("yaman");
  const [, setDrone] = useState(false); // re-render when the background starts/stops
  const [q, setQ] = useState(null); // { id, notes: [idx] }
  const [ans, setAns] = useState([]);
  const [taps, setTaps] = useState([]); // fingerboard cells tapped, in order
  const [fb, setFb] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const sess = useSession({ focus });
  const score = sess.score;
  const [answerWith, setAnswerWith] = usePref("ans.swara", "names");
  const [source, setSource] = useListenSource();
  const violin = answerWith === "violin";
  const L = useListener(source, violin);
  const [openAt, setOpenAt] = useState(0);
  const tan = useRef(null);
  const timers = useRef([]);
  const mids = useRef([]); // exact notes of this answer (fingerboard taps)
  const saName = s.settings.saName;
  const saMidi = nameToMidi(saName);
  const strings = openStrings(s.settings.tuning, saMidi);
  const level = EAR_LEVELS.find((l) => l.id === lv);
  const raag = RAAGS.find((r) => r.id === raagId) || RAAGS[0];
  const set = level.raag ? raagSet(raag) : level.set;
  const droneVol = violin ? 0.05 : 0.11; // quieter while the mic listens
  const swName = (m) => SWARA_LONG[(((m - saMidi) % 12) + 12) % 12];

  // the sound under the questions: none, one steady Sa (clearest), or the full tanpura (Sa + Pa, plucked)
  const [bg, setBg] = usePref("ear.bg", "sa");
  const stopDrone = () => { tan.current?.stop(); tan.current = null; setDrone(false); };
  const startDrone = (mode = bg) => {
    if (mode === "off") return;
    if (tan.current?.kind === mode) return;
    tan.current?.stop();
    const c = getCtx();
    const t = mode === "tanpura" ? new Tanpura(c, c.destination, midiToHz(saMidi)) : new SteadySa(c, c.destination, midiToHz(saMidi));
    t.kind = mode;
    if (mode === "tanpura") t.first = set.includes(7) ? "P" : set.includes(5) ? "m" : "N";
    t.setVolume(droneVol);
    t.start();
    tan.current = t;
    setDrone(true);
  };
  const pickBg = (m) => { setBg(m); if (m === "off") stopDrone(); else startDrone(m); };
  useEffect(() => () => { tan.current?.stop(); timers.current.forEach(clearTimeout); }, []);
  useEffect(() => { if (tan.current) tan.current.setSa(midiToHz(saMidi)); }, [saMidi]);
  useEffect(() => { tan.current?.setVolume(droneVol); }, [droneVol]);

  /** Sound swaras (Sa-relative idx) or exact MIDI notes; returns when the last one ends (performance.now ms). */
  const playNotes = (notes, delay = 0.15, exact = false) => {
    const c = getCtx();
    const g = snd.fresh();
    notes.forEach((x, k) => g.voice(midiToHz(exact ? x : saMidi + x), c.currentTime + delay + k * 0.75, 0.68, 0.24));
    const lat = (c.outputLatency || 0) + (c.baseLatency || 0);
    return performance.now() + (delay + (notes.length - 1) * 0.75 + 0.68 + lat) * 1000;
  };
  /** Play something while a question is open: in 🎻 mode, listening restarts after it. */
  const cue = (notes) => {
    const end = playNotes(notes);
    if (violin && q && !fb) setOpenAt(end + 350);
  };

  const newQ = (avoid) => {
    timers.current.forEach(clearTimeout);
    if (!sess.on) sess.start();
    let notes;
    if (level.phrase) {
      const len = 2 + rnd(2);
      notes = [pickOne(set)];
      while (notes.length < len) {
        const i = set.indexOf(notes[notes.length - 1]);
        const step = pickOne([-2, -1, -1, 1, 1, 2]);
        notes.push(set[Math.max(0, Math.min(set.length - 1, i + step))]);
      }
    } else {
      const items = set.map((idx) => ({ id: String(idx), idx }));
      notes = [pickWeighted(items, (x) => errWeight(statsRef.current.items?.[x.id]), avoid != null ? String(avoid) : null).idx];
    }
    const nq = { id: Math.random(), notes };
    setQ(nq);
    setAns([]);
    setTaps([]);
    mids.current = [];
    setFb(null);
    setRevealed(false);
    setOpenAt(performance.now() + 600000); // set for real once the question sounds
    const had = !!tan.current;
    startDrone(); // only the background you chose ("No drone" stays off)
    const wait = bg === "off" ? 900 : had ? 50 : 1000; // a fresh drone gets a moment to settle first
    timers.current.push(setTimeout(() => { const end = playNotes(notes); setOpenAt(end + 350); }, wait));
  };

  /** Score one question. perNote: right/wrong per swara; replay(): play "yours" first, returns when it ends. */
  const settle = (ok, perNote, e, replay) => {
    const streak = sess.record({
      ok, e, item: q.notes.join(" "), label: q.notes.map((n) => SWARA_LONG[n]).join(" "),
      parts: q.notes.map((n, i) => ({ item: n, label: SWARA_LONG[n], ok: perNote[i] })),
    });
    q.notes.forEach((n, i) => logAnswer("swara", String(n), perNote[i], streak));
    if (ok) {
      if (streak % 10 === 0) confettiFrom(e);
      timers.current.push(setTimeout(() => newQ(q.notes.length === 1 ? q.notes[0] : null), violin ? 1900 : 1100));
    } else if (replay) {
      const end = replay();
      timers.current.push(setTimeout(() => playNotes(q.notes, 0.05), Math.max(0, end - performance.now()) + 400));
    }
  };

  const answer = (idx, e, midi = null) => {
    if (!q || fb) return;
    const nextAns = [...ans, idx];
    const nextMids = [...mids.current, midi ?? saMidi + idx];
    mids.current = nextMids;
    setAns(nextAns);
    if (nextAns.length < q.notes.length) { playNotes([nextMids[nextMids.length - 1]], 0.02, true); return; }
    const perNote = q.notes.map((n, i) => nextAns[i] === n);
    const ok = perNote.every(Boolean);
    setFb({ ok });
    if (ok) playNotes([nextMids[nextMids.length - 1]], 0.02, true);
    settle(ok, perNote, e, ok ? null : () => playNotes(nextMids, 0.05, true));
  };

  const tapBoard = (midi, k, e) => {
    if (!q || fb) return;
    setTaps((t) => [...t, k]);
    answer((((midi - saMidi) % 12) + 12) % 12, e, midi);
  };

  const onViolin = (r) => {
    if (!q || fb) return;
    const perNote = r.self ? q.notes.map(() => r.ok) : r.note ? [r.ok] : q.notes.map((_, i) => !!r.seq.perTarget[i]?.ok);
    const ok = r.ok && perNote.every(Boolean);
    setFb({ ok, violin: r });
    settle(ok, perNote, null, ok || r.self || !r.played.length ? null : () => playNotes(r.played.map((m) => Math.round(m)), 0.4, true));
  };
  const finish = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    stopDrone();
    setQ(null);
    setFb(null);
    sess.finish();
  };

  const cellsOf = (midi) => strings.flatMap((m, si) => (midi - m >= 0 && midi - m <= 7 ? [`${si}-${midi - m}`] : []));
  const boardMarks = {};
  if (q && answerWith === "board") {
    if (fb && !fb.ok) q.notes.forEach((n, i) => { if (ans[i] !== n) cellsOf(saMidi + n).forEach((k) => { boardMarks[k] = "reveal"; }); });
    taps.forEach((k, i) => { boardMarks[k] = fb ? (ans[i] === q.notes[i] ? "right" : "wrong") : "pick"; });
  }
  const showAnswer = !!fb || revealed;
  const status = violin
    ? (fb ? (fb.ok ? "✓ Right!" : fb.violin?.self ? "Logged — keep going." : "✗ Listen: what you played, then the real one.") : `Tap the orb to hear it again${q?.notes.length > 1 ? ` · ${q.notes.length} notes` : ""}`)
    : fb ? (fb.ok ? "✓ Right!" : "✗ Listen: your answer, then the real one.")
    : answerWith === "board" ? `Tap where you'd play it${q?.notes.length > 1 ? ` — ${q.notes.length} notes, in order` : ""}`
    : `Tap the orb to hear it again${q?.notes.length > 1 ? ` · ${q.notes.length} notes` : ""}`;
  const sum = sess.summary;

  return (
    <div className="stack">
      <SettingsRow title="Swara ear" parts={[`${level.name}${level.raag ? ` · ${raag.name}` : ""}`, MODE_NAMES[answerWith], `Sa ${pretty(saName.replace(/\d/, ""))}`]}
        mic={violin ? micState(L, source) : null}>
        <SetBlock label="Swaras">
          <Chips value={lv} onChange={(v) => { setLv(v); setQ(null); setFb(null); }} options={EAR_LEVELS.map((l) => [l.id, l.name])} />
        </SetBlock>
        {level.raag && <SetBlock label="Raag"><Chips value={raagId} onChange={(v) => { setRaagId(v); setQ(null); }} options={RAAGS.map((r) => [r.id, r.name])} /></SetBlock>}
        <AnswerWith value={answerWith} onChange={(v) => { setAnswerWith(v); setQ(null); setFb(null); timers.current.forEach(clearTimeout); }}
          hints={{ names: "Tap the swara you heard.", board: "No violin needed — tap where you'd play it (any octave counts).", violin: "Play it on your violin, any octave — the mic checks the swara and how in tune it is." }} />
        {violin && <ListenBar source={source} setSource={setSource} L={L} />}
        <div className="small muted">Sa = <strong style={{ color: "var(--ink)" }}>{pretty(saName.replace(/\d/, ""))}</strong> — change your Sa in Settings.</div>
      </SettingsRow>
      {violin && micSetup(L, source) && <div className="card flat"><ListenBar source={source} setSource={setSource} L={L} /></div>}

      {focus && sess.on && (
        <SessionBar progress={score.total / ROUND} done={score.total >= ROUND} streak={score.streak} onClose={finish}
          label={score.total ? `${score.right}/${score.total}` : "Listen…"} />
      )}

      {sum ? (
        <SessionSummary sum={sum}>
          <button className="btn primary" data-autofocus onClick={() => newQ()}>Go again</button>
          <button className="btn" onClick={sess.closeSummary}>Done</button>
        </SessionSummary>
      ) : (
        <div className="card stack tr-live" style={{ textAlign: "center" }}>
          <ScoreLine score={score} />
          <div className="row wrap tr-tools">
            <button className="btn small" onClick={() => cue([0])}>Hear Sa</button>
            <button className="btn small" onClick={() => cue(set.length > 8 ? [0, 2, 4, 5, 7, 9, 11, 12] : [...set, 12])}>Hear the set</button>
            <span className="ear-bg" title="A sound under the questions that keeps your home note (Sa) in your ear">
              <Seg value={bg} onChange={pickBg} options={[["off", "No drone"], ["sa", "Steady Sa"], ["tanpura", "Tanpura"]]} />
            </span>
          </div>
          {!q ? (
            <button className="btn primary block" onClick={() => newQ()}><Icon name="play" size={16} /> Start — {level.phrase ? "a short phrase" : "one swara"}{bg === "sa" ? " over a steady Sa" : bg === "tanpura" ? " over the tanpura" : ""}</button>
          ) : (
            <>
              <div className="ear-orb-wrap">
                <button key={q.id} className={`ear-orb ${fb ? (fb.ok ? "ok" : "bad") : ""}`} onClick={() => cue(q.notes)} aria-label="play again">
                  <Icon name="volume" size={30} />
                </button>
              </div>
              <div className="small muted" aria-live="polite">{status}</div>
              {q.notes.length > 1 && !violin && (
                <div className="row" style={{ justifyContent: "center", gap: 8 }}>
                  {q.notes.map((n, i) => (
                    <span key={i} className={`ear-slot ${ans[i] != null ? "filled" : ""} ${fb ? (ans[i] === n ? "ok" : "bad") : ""}`}>
                      {ans[i] != null ? <Swara idx={ans[i]} /> : "?"}
                    </span>
                  ))}
                </div>
              )}
              {answerWith === "names" && (
                <div className={`ans-grid ${set.length > 8 ? "six" : "four"}`}>
                  {set.map((idx) => {
                    const isAns = fb && q.notes.length === 1 && idx === q.notes[0];
                    const wrong = fb && !fb.ok && q.notes.length === 1 && ans[0] === idx;
                    return (
                      <button key={idx} className={`ans-btn tall ${isAns ? "right" : wrong ? "wrong" : fb && q.notes.length === 1 ? "dim" : ""}`} onClick={(e) => answer(idx, e)}>
                        <Swara idx={idx} />
                        <span className="ans-sub">{SWARA_LONG[idx]}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              {answerWith === "board" && (
                <div className="fb-wrap"><MiniBoard strings={strings} marks={boardMarks} disabled={!!fb} onTap={tapBoard} /></div>
              )}
              {violin && (
                <ViolinAnswer key={q.id} L={L} source={source} targets={q.notes.map((n) => saMidi + n)} octave="any" openAt={openAt} name={swName}
                  onResult={onViolin} onReveal={() => { setRevealed(true); playNotes(q.notes, 0.05); }}
                  prompt={q.notes.length > 1 ? `Play the ${q.notes.length} swaras` : "Play the swara — hold it"} />
              )}
              {violin && showAnswer && (fb?.violin?.self || revealed) && (
                <div className="row" style={{ justifyContent: "center", gap: 8 }}>{q.notes.map((n, i) => <span key={i} className="ear-slot filled"><Swara idx={n} /></span>)}</div>
              )}
              <div className="swara-strip">
                {SWARA_NAMES.map((n, i) => (
                  <span key={n} className={`${set.includes(i) ? "in" : ""} ${showAnswer && q.notes.includes(i) ? "lit" : ""} ${fb && !fb.ok && ans.includes(i) && !q.notes.includes(i) ? "miss" : ""}`}><Swara idx={i} small /></span>
                ))}
              </div>
              {fb && !fb.ok && <button className="btn primary block tr-next" onClick={() => newQ()}>Next <Icon name="right" size={16} /></button>}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// Interval trainer
// =====================================================================
export const INTERVALS = [
  [1, "m2", "minor 2nd", 1], [2, "M2", "major 2nd", 2], [3, "m3", "minor 3rd", 3], [4, "M3", "major 3rd", 4],
  [5, "P4", "perfect 4th", 5], [6, "TT", "tritone", 6], [7, "P5", "perfect 5th", 7], [8, "m6", "minor 6th", 8],
  [9, "M6", "major 6th", 9], [10, "m7", "minor 7th", 10], [11, "M7", "major 7th", 11], [12, "P8", "octave", 12],
];
const INT_SETS = [["easy", "Easy", [2, 4, 5, 7, 12]], ["mid", "Medium", [2, 3, 4, 5, 7, 8, 9, 12]], ["all", "All 12", INTERVALS.map((i) => i[0])]];
const INT_DIRS = [["up", "↑ rising"], ["down", "↓ falling"], ["both", "together"], ["mixed", "mixed"]];
const intSargam = (n) => (n === 12 ? "S → S'" : `S → ${SWARA_NAMES[n]}`);

export function IntervalTrainer({ focus = false }) {
  const snd = useSound();
  const [setId, setSetId] = useState("easy");
  const [dir, setDir] = useState("up");
  const [q, setQ] = useState(null);
  const [fb, setFb] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const sess = useSession({ focus });
  const score = sess.score;
  const s = useStore();
  const statsRef = useRef(s.trainers?.intervals || {});
  statsRef.current = s.trainers?.intervals || {};
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const [answerWith, setAnswerWith] = usePref("ans.intervals", "names");
  const [source, setSource] = useListenSource();
  const violin = answerWith === "violin";
  const L = useListener(source, violin);
  const [openAt, setOpenAt] = useState(0);
  const saMidi = nameToMidi(s.settings.saName);
  const strings = openStrings(s.settings.tuning, saMidi);
  const allowed = INT_SETS.find((x) => x[0] === setId)[2];
  const letter = noteNamer("letters", saMidi);
  const partner = (qq) => (qq.dir === "down" ? qq.root - qq.n : qq.root + qq.n);
  const cellsOf = (midi) => strings.flatMap((m, si) => (midi - m >= 0 && midi - m <= 7 ? [`${si}-${midi - m}`] : []));
  const boardMidis = useMemo(() => [...new Set(strings.flatMap((m) => Array.from({ length: 8 }, (_, k) => m + k)))], [strings.join()]);

  /** Play the question; returns when it ends (performance.now ms). */
  const sound = (qq) => {
    const c = getCtx();
    const g = snd.fresh();
    const t = c.currentTime + 0.1;
    const a = qq.root;
    const b = partner(qq);
    let len;
    if (qq.dir === "both") {
      g.voice(midiToHz(a), t, 1.5, 0.17);
      g.voice(midiToHz(b), t, 1.5, 0.17);
      len = 1.5;
    } else {
      g.voice(midiToHz(a), t, 0.75, 0.22);
      g.voice(midiToHz(b), t + 0.85, 0.9, 0.22);
      len = 1.75;
    }
    return performance.now() + (0.1 + len + (c.outputLatency || 0) + (c.baseLatency || 0)) * 1000;
  };
  const cue = (qq) => { const end = sound(qq); if (violin && !fb) setOpenAt(end + 350); };

  const newQ = (avoid) => {
    timers.current.forEach(clearTimeout);
    if (!sess.on) sess.start();
    const items = allowed.map((n) => ({ id: String(n), n }));
    const n = pickWeighted(items, (x) => errWeight(statsRef.current.items?.[x.id]), avoid != null ? String(avoid) : null).n;
    const d = dir === "mixed" ? pickOne(["up", "down", "both"]) : dir;
    const other = (r) => (d === "down" ? r - n : r + n);
    let root;
    if (answerWith === "board") {
      root = pickOne(boardMidis.filter((r) => boardMidis.includes(other(r))));
    } else if (violin) {
      const lo = strings[0];
      const hi = strings[3] + 7; // first position: both notes playable without shifting
      const roots = [];
      for (let r = lo; r <= hi; r++) if (other(r) >= lo && other(r) <= hi) roots.push(r);
      root = pickOne(roots);
    }
    if (root == null) root = d === "down" ? 62 + rnd(14) : 55 + rnd(14);
    const qq = { n, dir: d, root, id: Math.random() };
    setQ(qq);
    setFb(null);
    setRevealed(false);
    const end = sound(qq);
    setOpenAt(end + 350);
  };

  const finishQ = (ok, e, extra = {}) => {
    const [, short, long] = INTERVALS[q.n - 1];
    const streak = sess.record({ ok, e, item: String(q.n), label: `${short} (${long})` });
    logAnswer("intervals", String(q.n), ok, streak);
    setFb({ ok, ...extra });
    if (ok && streak % 10 === 0) confettiFrom(e);
    if (ok) timers.current.push(setTimeout(() => newQ(q.n), violin ? 1900 : 1000));
    else if (!extra.violin?.self) timers.current.push(setTimeout(() => sound(q), violin ? 900 : 300));
  };
  const answer = (n, e) => { if (q && !fb) finishQ(n === q.n, e, { tapped: n }); };
  const tapBoard = (midi, k, e) => {
    if (!q || fb) return;
    playMidi(midi, 0.6);
    finishQ(midi === partner(q), e, { cell: k });
  };
  const onViolin = (r) => { if (q && !fb) finishQ(r.ok, null, { violin: r }); };
  const finish = () => { timers.current.forEach(clearTimeout); timers.current = []; setQ(null); setFb(null); sess.finish(); };

  const marks = {};
  if (q && answerWith === "board") {
    const start = cellsOf(q.root);
    if (start.length) marks[start[start.length - 1]] = "start";
    if (fb) {
      cellsOf(partner(q)).forEach((k) => { marks[k] = "reveal"; });
      if (fb.cell) marks[fb.cell] = fb.ok ? "right" : "wrong";
    }
  }
  const motion = q ? (q.dir === "both" ? "Played together" : q.dir === "down" ? "Falling" : "Rising") : "";
  const ask = answerWith === "board"
    ? `${motion} — the 1st note is marked; tap the ${q?.dir === "both" ? "upper" : "2nd"} one`
    : violin ? `${motion} — play both notes back${q?.dir === "both" ? ", low then high" : ""}`
    : `${motion} — tap the orb to replay`;
  const sum = sess.summary;

  return (
    <div className="stack">
      <SettingsRow title="Intervals" parts={[INT_SETS.find((x) => x[0] === setId)[1], INT_DIRS.find((x) => x[0] === dir)[1], MODE_NAMES[answerWith]]}
        mic={violin ? micState(L, source) : null}>
        <SetBlock label="Intervals"><Seg value={setId} onChange={(v) => { setSetId(v); setQ(null); }} options={INT_SETS.map((x) => [x[0], x[1]])} /></SetBlock>
        <SetBlock label="Direction"><Seg value={dir} onChange={(v) => { setDir(v); setQ(null); }} options={INT_DIRS} /></SetBlock>
        <AnswerWith value={answerWith} onChange={(v) => { setAnswerWith(v); setQ(null); setFb(null); timers.current.forEach(clearTimeout); }}
          hints={{ names: "Name the distance.", board: "No violin needed — the first note is marked on the fingerboard; tap where the second one is.", violin: "Play both notes back on your violin — the shape counts (start anywhere you like)." }} />
        {violin && <ListenBar source={source} setSource={setSource} L={L} />}
      </SettingsRow>
      {violin && micSetup(L, source) && <div className="card flat"><ListenBar source={source} setSource={setSource} L={L} /></div>}

      {focus && sess.on && (
        <SessionBar progress={score.total / ROUND} done={score.total >= ROUND} streak={score.streak} onClose={finish}
          label={score.total ? `${score.right}/${score.total}` : "Listen…"} />
      )}

      {sum ? (
        <SessionSummary sum={sum}>
          <button className="btn primary" data-autofocus onClick={() => newQ()}>Go again</button>
          <button className="btn" onClick={sess.closeSummary}>Done</button>
        </SessionSummary>
      ) : (
        <div className="card stack tr-live" style={{ textAlign: "center" }}>
          <ScoreLine score={score} />
          {!q ? (
            <button className="btn primary block" onClick={() => newQ()}><Icon name="play" size={16} /> Start</button>
          ) : (
            <>
              <div className="ear-orb-wrap">
                <button key={q.id} className={`ear-orb ${fb ? (fb.ok ? "ok" : "bad") : ""}`} onClick={() => cue(q)} aria-label="play again"><Icon name="volume" size={30} /></button>
              </div>
              <div className="small muted" aria-live="polite">
                {fb || revealed ? <>{fb ? (fb.ok ? "✓ " : "✗ It was ") : "It's a "}<strong>{INTERVALS[q.n - 1][2]} ({intSargam(q.n)})</strong>{answerWith !== "names" && <> · {letter(q.root)} → {letter(partner(q))}</>}</> : ask}
              </div>
              {answerWith === "names" && (
                <div className="ans-grid three">
                  {allowed.map((n) => {
                    const [, short, long] = INTERVALS[n - 1];
                    const cls = fb ? (n === q.n ? "right" : fb.tapped === n ? "wrong" : "dim") : "";
                    return (
                      <button key={n} className={`ans-btn tall ${cls}`} onClick={(e) => answer(n, e)}>
                        <span style={{ fontWeight: 900 }}>{short}</span>
                        <span className="ans-sub">{long} · {intSargam(n)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              {answerWith === "board" && <div className="fb-wrap"><MiniBoard strings={strings} marks={marks} disabled={!!fb} onTap={tapBoard} /></div>}
              {violin && (
                <ViolinAnswer key={q.id} L={L} source={source} targets={[q.root, partner(q)]} interval openAt={openAt} name={letter}
                  onResult={onViolin} onReveal={() => { setRevealed(true); sound(q); }} prompt="Play both notes back" />
              )}
              {fb && !fb.ok && <button className="btn primary block tr-next" onClick={() => newQ()}>Next <Icon name="right" size={16} /></button>}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// Key-signature trainer
// =====================================================================
const KEYS_EASY = ["C", "G", "D", "A", "F", "Bb", "Eb"];
const KEYS_SIX = ["C", "G", "D", "A", "E", "B", "F#", "F", "Bb", "Eb", "Ab", "Db", "Gb"];
const KEYS_ALL = ["C", "G", "D", "A", "E", "B", "F#", "C#", "F", "Bb", "Eb", "Ab", "Db", "Gb", "Cb"];
const MINOR_STEPS = [0, 2, 3, 5, 7, 8, 10];
const minorOf = (k) => RELATIVE_MINOR[k];

function KeyInfo({ k, minor }) {
  const sig = keySigList(k);
  const tonic = minor ? minorOf(k) : k;
  const steps = minor ? MINOR_STEPS : MAJOR_DEG;
  const scale = steps.map((idx) => { const sp = spellSwara(idx, 0, `${tonic}4`); return `${sp.letter}${sp.acc}`; });
  const lead = minor ? (() => { const sp = spellSwara(11, 0, `${tonic}4`); return `${sp.letter}${sp.acc}`; })() : null;
  const snd = useSound();
  const play = () => {
    const c = getCtx();
    const g = snd.fresh();
    const base = nameToMidi(`${tonic}4`) - (nameToMidi(`${tonic}4`) > 69 ? 12 : 0);
    [...steps, 12].forEach((idx, i) => g.voice(midiToHz(base + idx), c.currentTime + 0.1 + i * 0.32, 0.3, 0.2));
  };
  return (
    <div className="callout tip pop" style={{ textAlign: "left" }}>
      <div style={{ fontWeight: 900, fontSize: 16 }}>
        {minor ? `${pretty(tonic)} minor · relative major ${pretty(k)} major` : `${pretty(k)} major · relative minor ${pretty(minorOf(k))} minor`}
      </div>
      <div className="small" style={{ marginTop: 4 }}>
        {sig.length ? `${sig.length}${sig[0].acc === "#" ? "♯" : "♭"}: ${sig.map((x) => pretty(x.letter + x.acc)).join(" ")}` : "no sharps or flats"} — in that order, always.
      </div>
      <div className="small" style={{ marginTop: 4 }}>
        As sargam with Sa = {pretty(tonic)}: {scale.map((n, i) => <span key={i} style={{ marginRight: 6 }}><strong>{SWARA_NAMES[steps[i]]}</strong> {pretty(n)}</span>)}
      </div>
      {minor && (
        <div className="small" style={{ marginTop: 4 }}>
          Natural minor = Asavari thaat (komal g d n). Minor-key music usually raises the 7th to <strong>{pretty(lead)}</strong> (N) leading back to Sa — written as an accidental, never in the signature.
        </div>
      )}
      <button className="btn small" style={{ marginTop: 8 }} onClick={play}><Icon name="play" size={14} /> Play the {minor ? "natural minor" : ""} scale</button>
    </div>
  );
}

const KEY_MODES = [["name", "Signature → key"], ["find", "Key → signature"]];
const KEY_KINDS = [["major", "Major"], ["minor", "Minor"], ["both", "Major + minor"]];
const KEY_RANGES = [["easy", "Up to 3 ♯/♭"], ["six", "Up to 6"], ["all", "All 15"]];

export function KeyTrainer({ focus = false }) {
  const [mode, setMode] = useState("name");
  const [range, setRange] = useState("easy");
  const [kind, setKind] = useState("major");
  const [q, setQ] = useState(null); // { key, minor, options }
  const [fb, setFb] = useState(null);
  const sess = useSession({ focus });
  const score = sess.score;
  const s = useStore();
  const statsRef = useRef(s.trainers?.keys || {});
  statsRef.current = s.trainers?.keys || {};
  const keys = range === "easy" ? KEYS_EASY : range === "six" ? KEYS_SIX : KEYS_ALL;
  const statId = (k, minor) => (minor ? `${minorOf(k)}m` : k);

  const newQ = (avoid) => {
    const pool = keys.flatMap((k) => (kind === "major" ? [{ k, minor: false }] : kind === "minor" ? [{ k, minor: true }] : [{ k, minor: false }, { k, minor: true }]))
      .map((x) => ({ ...x, id: statId(x.k, x.minor) }));
    const pick = pickWeighted(pool, (x) => errWeight(statsRef.current.items?.[x.id]), avoid);
    const others = keys.filter((x) => x !== pick.k).sort(() => Math.random() - 0.5).slice(0, 3);
    const options = [pick.k, ...others].sort(() => Math.random() - 0.5);
    setQ({ key: pick.k, minor: pick.minor, options, id: pick.id });
    setFb(null);
  };
  useEffect(() => { newQ(); }, [mode, range, kind]);

  const answer = (k, e) => {
    if (!q || fb) return;
    const ok = k === q.key;
    const streak = sess.record({ ok, e, item: q.id, label: q.minor ? `${pretty(minorOf(q.key))} minor` : `${pretty(q.key)} major` });
    logAnswer("keys", q.id, ok, streak);
    setFb({ ok, tapped: k });
    if (ok && streak % 10 === 0) confettiFrom(e);
  };
  const nameOf = (k) => (q?.minor ? `${pretty(minorOf(k))}m` : pretty(k));
  const finish = () => { sess.finish(); newQ(); };
  const sum = sess.summary;

  return (
    <div className="stack">
      <SettingsRow title="Key signatures" parts={[KEY_MODES.find((x) => x[0] === mode)[1], KEY_KINDS.find((x) => x[0] === kind)[1], KEY_RANGES.find((x) => x[0] === range)[1]]}>
        <SetBlock label="Question"><Seg value={mode} onChange={setMode} options={KEY_MODES} /></SetBlock>
        <SetBlock label="Keys"><Seg value={kind} onChange={setKind} options={KEY_KINDS} /></SetBlock>
        <SetBlock label="How many sharps or flats"><Seg value={range} onChange={setRange} options={KEY_RANGES} /></SetBlock>
      </SettingsRow>

      {focus && sess.on && (
        <SessionBar progress={score.total / ROUND} done={score.total >= ROUND} streak={score.streak} onClose={finish}
          label={`${score.right}/${score.total}`} />
      )}

      {sum ? (
        <SessionSummary sum={sum}>
          <button className="btn primary" data-autofocus onClick={sess.closeSummary}>Go again</button>
        </SessionSummary>
      ) : q && (
        <div className="card stack tr-live" style={{ textAlign: "center" }}>
          <ScoreLine score={score} />
          {mode === "name" ? (
            <>
              <div key={q.id + score.total} className={`staff-wrap tr-q ${fb ? (fb.ok ? "ok" : "bad") : "pop"}`} style={{ display: "flex", justifyContent: "center" }}>
                <Staff notes="" keySig={q.key} height={110} />
              </div>
              <div className="small muted">Which <strong>{q.minor ? "minor" : "major"}</strong> key has this signature?{q.minor ? " (a minor 3rd below the major key)" : ""}</div>
              <div className={`ans-grid ${keys.length > 8 ? "five" : "four"}`}>
                {keys.map((k) => {
                  const cls = fb ? (k === q.key ? "right" : fb.tapped === k ? "wrong" : "dim") : "";
                  return <button key={k} className={`ans-btn ${cls}`} onClick={(e) => answer(k, e)}>{nameOf(k)}</button>;
                })}
              </div>
            </>
          ) : (
            <>
              <div className="tr-big" style={{ fontSize: 30 }}>{q.minor ? `${pretty(minorOf(q.key))} minor` : `${pretty(q.key)} major`}</div>
              <div className="small muted">Tap its key signature{q.minor ? " (minor keys share their relative major's signature)" : ""}.</div>
              <div className="ans-grid two">
                {q.options.map((k) => {
                  const cls = fb ? (k === q.key ? "right" : fb.tapped === k ? "wrong" : "dim") : "";
                  return (
                    <button key={k} className={`ans-btn staff-opt ${cls}`} onClick={(e) => answer(k, e)}>
                      <Staff notes="" keySig={k} height={90} />
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {fb && <button className="btn primary block tr-next" onClick={() => newQ(q.id)}>Next <Icon name="right" size={16} /></button>}
          {fb && <KeyInfo k={q.key} minor={q.minor} />}
        </div>
      )}
      <div className="small muted tr-extra">Order of sharps: F C G D A E B · order of flats: B E A D G C F. The last sharp is a half-step below the major key; the second-last flat <em>is</em> the key. The relative minor is a minor 3rd lower (three half-steps): D major ↔ B minor.</div>
    </div>
  );
}

// =====================================================================
// Name that taal
// =====================================================================
const TAAL_BPM = { teentaal: [70, 110], keherwa: [80, 120], dadra: [100, 150], jhaptaal: [70, 110], rupak: [80, 120], ektaal: [60, 96] };

export function TaalNamer({ focus = false }) {
  const s = useStore();
  const statsRef = useRef(s.trainers?.taal || {});
  statsRef.current = s.trainers?.taal || {};
  const [q, setQ] = useState(null); // { taalId, bpm }
  const [fb, setFb] = useState(null);
  const [beat, setBeat] = useState(-1);
  const [pulse, setPulse] = useState(0);
  const [showCount, setShowCount] = useState(false);
  const sess = useSession({ focus });
  const score = sess.score;
  const sched = useRef(null);
  const saHz = midiToHz(nameToMidi(s.settings.saName));
  const stop = () => { sched.current?.stop(); sched.current = null; setBeat(-1); };
  useEffect(() => stop, []);

  const start = (qq) => {
    stop();
    const sc = new TaalScheduler(getCtx(), { taalId: qq.taalId, bpm: qq.bpm, sound: "tabla", dayanHz: saHz, onMatra: (i) => { setBeat(i); setPulse((p) => p + 1); } });
    sc.start();
    sched.current = sc;
  };
  const newQ = (avoid) => {
    if (!sess.on) sess.start();
    const id = pickWeighted(TAAL_IDS.map((t) => ({ id: t })), (x) => errWeight(statsRef.current.items?.[x.id]), avoid).id;
    const [lo, hi] = TAAL_BPM[id] || [80, 110];
    const qq = { taalId: id, bpm: lo + rnd(hi - lo) };
    setQ(qq);
    setFb(null);
    start(qq);
  };
  const answer = (id, e) => {
    if (!q || fb) return;
    const ok = id === q.taalId;
    const streak = sess.record({ ok, e, item: q.taalId, label: TAALS[q.taalId].name });
    logAnswer("taal", q.taalId, ok, streak);
    setFb({ ok, tapped: id });
    if (ok && streak % 5 === 0) confettiFrom(e);
  };
  const finish = () => { stop(); setQ(null); setFb(null); sess.finish(); };
  const taal = q ? TAALS[q.taalId] : null;
  const sum = sess.summary;

  return (
    <div className="stack">
      {focus && sess.on && (
        <SessionBar progress={score.total / ROUND} done={score.total >= ROUND} streak={score.streak} onClose={finish}
          label={score.total ? `${score.right}/${score.total}` : "Listen…"} />
      )}
      {sum ? (
        <SessionSummary sum={sum}>
          <button className="btn primary" data-autofocus onClick={() => newQ()}>Go again</button>
          <button className="btn" onClick={sess.closeSummary}>Done</button>
        </SessionSummary>
      ) : (
        <div className="card stack tr-live" style={{ textAlign: "center" }}>
          <ScoreLine score={score} extra={<button className={`chip ${showCount ? "on" : ""}`} onClick={() => setShowCount(!showCount)} aria-pressed={showCount}>hint: count</button>} />
          {!q ? (
            <button className="btn primary block" onClick={() => newQ()}><Icon name="play" size={16} /> Play a theka</button>
          ) : (
            <>
              <div className="ear-orb-wrap">
                <button key={pulse} className={`ear-orb beat ${beat === 0 && fb ? "sam" : ""} ${fb ? (fb.ok ? "ok" : "bad") : ""}`} onClick={() => (sched.current ? stop() : start(q))} aria-label="play or stop">
                  {sched.current ? (showCount || fb ? <span className="tr-count">{beat + 1}</span> : <Icon name="volume" size={28} />) : <Icon name="play" size={28} />}
                </button>
              </div>
              <div className="small muted">{q.bpm} BPM · listen for the heavy sam and the open, bass-less khali</div>
              <div className="ans-grid three">
                {TAAL_IDS.map((id) => {
                  const cls = fb ? (id === q.taalId ? "right" : fb.tapped === id ? "wrong" : "dim") : "";
                  return (
                    <button key={id} className={`ans-btn tall ${cls}`} onClick={(e) => answer(id, e)}>
                      <span style={{ fontWeight: 900 }}>{TAALS[id].name}</span>
                      {fb && <span className="ans-sub">{TAALS[id].matras} matras</span>}
                    </button>
                  );
                })}
              </div>
              {fb && <button className="btn primary block tr-next" onClick={() => newQ(q.taalId)}>Next theka <Icon name="right" size={16} /></button>}
              {fb && taal && (
                <div className="theka-grid pop" style={{ justifyContent: "center" }}>
                  {taal.vibhags.map((len, v) => {
                    const startIdx = taal.vibhags.slice(0, v).reduce((a, b) => a + b, 0);
                    return (
                      <div key={v} className="vib">
                        {Array.from({ length: len }, (_, k) => {
                          const i = startIdx + k;
                          return (
                            <div key={i} className={`bol ${i === beat ? "on" : ""}`}>
                              {isVibhagStart(taal, i) && <span className="m">{taal.marks[vibhagOf(taal, i)]}</span>}
                              {taal.bols[i].label}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}
      <div className="small muted tr-extra">Clues: count the beats between two heavy sams; where the bass drops out is khali (0). Rupak is the odd one — it starts on khali.</div>
    </div>
  );
}

// =====================================================================
// page
// =====================================================================
const COMPONENTS = {
  notes: NoteReader, rhythm: RhythmTapper, sight: SightReader, swara: SwaraEar,
  intervals: IntervalTrainer, keys: KeyTrainer, taal: TaalNamer,
};

export function TrainerPage({ id }) {
  const t = TRAINERS.find((x) => x.id === id);
  if (!t) return <NotFound what="trainer" onBack={() => goBack("path/read")} backLabel="Read music" onHome={() => go("today")} />;
  const C = COMPONENTS[t.id];
  const others = TRAINERS.filter((x) => x.id !== t.id).map((x) => x.id);
  return (
    <div className="page detail stack tr-page">
      <FromBar />
      <PageHead kicker={`Trainer · ${t.emoji}`} title={t.title} onBack={() => goBack("path/read")} />
      <C focus />
      <div className="stack-sm tr-extra">
        <p className="sub tr-blurb">{t.blurb}</p>
        <div className="kicker" style={{ marginTop: 8 }}>More trainers</div>
        <TrainerCards ids={others} compact />
      </div>
    </div>
  );
}

export { keyCount };
