import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { STEADY_FRAC, SLOP_FRAC } from "../analysis/rhythm";
import { IN_TUNE_CENTS, hzToSwara, SWARA_SHORT } from "../analysis/sur";
import { playSlice, stopPlayback, subscribePlayback } from "./playback";
import appCss from "../App.css?raw";

const SERIES = "var(--series)";
const GRID = "var(--grid)";
const AXIS = "var(--axis)";
const INK2 = "var(--ink-2)";
const MUTED = "var(--muted)";
const SURFACE = "#020617"; // card-deep: ring/gap color on marks

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const PlayBtn = ({ audio, t }) =>
  audio ? (
    <button className="play-btn no-export" title="listen" onClick={() => playSlice(audio, t)}>▶</button>
  ) : null;

// Animated count-up for stat-tile values.
function useCountUp(value, ms = 700) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf, t0;
    const tick = (now) => {
      if (!t0) t0 = now;
      const p = Math.min(1, (now - t0) / ms);
      const ease = 1 - Math.pow(1 - p, 3);
      setV(value * ease);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return v;
}

const Tile = ({ label, value, decimals = 0, suffix = "", sub, delay = 0 }) => {
  const v = useCountUp(value);
  return (
    <div className="tile rise" style={{ animationDelay: `${delay}ms` }}>
      <div className="label">{label}</div>
      <div className="value">{v.toFixed(decimals)}{suffix}</div>
      <div className="sub">{sub}</div>
    </div>
  );
};

function useTooltip() {
  const [tip, setTip] = useState(null);
  return {
    tip,
    show: (e, content) => {
      const r = e.currentTarget.closest(".chart-wrap").getBoundingClientRect();
      setTip({ x: e.clientX - r.left, y: e.clientY - r.top, content });
    },
    hide: () => setTip(null),
  };
}

const Tip = ({ tip }) => (tip ? <div className="tooltip" style={{ left: tip.x, top: tip.y }}>{tip.content}</div> : null);

// Vertical playhead over a chart during listen-back; positioned imperatively.
function Playhead({ duration, L, W, R }) {
  const ref = useRef(null);
  useEffect(() => subscribePlayback((t) => {
    const el = ref.current;
    if (!el) return;
    if (t == null || t > duration) { el.style.opacity = 0; return; }
    el.style.opacity = 1;
    el.style.left = `${((L + (t / duration) * (W - L - R)) / W) * 100}%`;
  }), [duration, L, W, R]);
  return <div ref={ref} className="playhead no-export" />;
}

function xTicks(duration) {
  const steps = [5, 10, 15, 30, 60, 120, 300];
  const step = steps.find((s) => duration / s <= 8) || 600;
  const ticks = [];
  for (let t = 0; t <= duration; t += step) ticks.push(t);
  return ticks;
}

// ---------- Timing chart: interval error per onset over the clip ----------
const TimingChart = memo(function TimingChart({ rhythm, duration, audio }) {
  const tt = useTooltip();
  const { events, summary } = rhythm;
  const W = 720, H = 240, L = 50, R = 54, T = 16, B = 30;
  const steadyMs = summary.targetMs * STEADY_FRAC;
  const slopMs = summary.targetMs * SLOP_FRAC;

  const yMax = useMemo(() => {
    const errs = events.map((e) => Math.abs(e.errorMs)).sort((a, b) => a - b);
    const p95 = errs.length ? errs[Math.floor(errs.length * 0.95)] : 0;
    return Math.max(slopMs * 1.4, p95 * 1.15, 40);
  }, [events, slopMs]);

  const x = (t) => L + (t / duration) * (W - L - R);
  const y = (err) => {
    const c = Math.max(-yMax, Math.min(yMax, err));
    return T + ((yMax - c) / (2 * yMax)) * (H - T - B);
  };

  if (!events.length) return <div className="hint">No intervals to score — fewer than two onsets were detected.</div>;

  const guide = (v, label, color) => (
    <g key={label}>
      <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={color} strokeWidth="1" />
      <text x={W - R + 6} y={y(v) + 3} fontSize="10" fill={MUTED}>{label}</text>
    </g>
  );

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`}>
        <text x={L} y={10} fontSize="10" fill={MUTED}>interval error (ms) · above 0 = late / dragging, below = early / rushing</text>
        {guide(slopMs, `+15%`, GRID)}
        {guide(steadyMs, `+6%`, GRID)}
        {guide(-steadyMs, `−6%`, GRID)}
        {guide(-slopMs, `−15%`, GRID)}
        <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke={AXIS} strokeWidth="1" />
        {[yMax, 0, -yMax].map((v) => (
          <text key={v} x={L - 6} y={y(v) + 3} fontSize="10" fill={MUTED} textAnchor="end">
            {v > 0 ? `+${v.toFixed(0)}` : v.toFixed(0)}
          </text>
        ))}
        {xTicks(duration).map((t) => (
          <text key={t} x={x(t)} y={H - 10} fontSize="10" fill={MUTED} textAnchor="middle">{fmtTime(t)}</text>
        ))}
        {events.map((e, i) => (
          <circle
            key={i}
            className="dot-in"
            style={{ animationDelay: `${Math.min(i * 18, 900)}ms`, cursor: audio ? "pointer" : undefined }}
            cx={x(e.t)} cy={y(e.errorMs)} r="4.5"
            fill={e.beats > 1 ? MUTED : SERIES}
            stroke={SURFACE} strokeWidth="2"
            onClick={() => playSlice(audio, e.t)}
            onMouseMove={(ev) =>
              tt.show(ev, `${fmtTime(e.t)} · ${e.errorMs > 0 ? "+" : ""}${e.errorMs.toFixed(0)}ms · ${e.verdict}${e.beats > 1 ? ` (${e.beats}-beat gap)` : ""}${audio ? "\n(tap to listen)" : ""}`)}
            onMouseLeave={tt.hide}
          />
        ))}
      </svg>
      <Playhead duration={duration} L={L} W={W} R={R} />
      <Tip tip={tt.tip} />
    </div>
  );
});

// ---------- Pitch chart: cents from Sa over time, swara lattice behind ----------
const PitchChart = memo(function PitchChart({ pitchFrames, saHz, duration, audio }) {
  const tt = useTooltip();
  const pts = useMemo(
    () => pitchFrames.filter(Boolean).map((f) => ({ t: f.t, cents: 1200 * Math.log2(f.freq / saHz) })),
    [pitchFrames, saHz]
  );
  if (pts.length < 4) return <div className="hint">Not enough voiced audio for a pitch track.</div>;

  const sorted = pts.map((p) => p.cents).sort((a, b) => a - b);
  const lo = Math.floor(sorted[Math.floor(sorted.length * 0.02)] / 100) * 100 - 100;
  const hi = Math.ceil(sorted[Math.floor(sorted.length * 0.98)] / 100) * 100 + 100;

  const W = 720, H = 280, L = 44, R = 16, T = 12, B = 30;
  const x = (t) => L + (t / duration) * (W - L - R);
  const y = (c) => T + ((hi - c) / (hi - lo)) * (H - T - B);

  // Split the line on unvoiced gaps.
  const segs = [];
  let cur = [];
  let lastT = -1;
  for (const f of pitchFrames) {
    if (!f) { if (cur.length > 1) segs.push(cur); cur = []; continue; }
    const c = 1200 * Math.log2(f.freq / saHz);
    if (lastT >= 0 && f.t - lastT > 0.2 && cur.length > 1) { segs.push(cur); cur = []; }
    cur.push([x(f.t), y(Math.max(lo, Math.min(hi, c)))]);
    lastT = f.t;
  }
  if (cur.length > 1) segs.push(cur);

  const lattice = [];
  for (let c = lo; c <= hi; c += 100) {
    const k = ((Math.round(c / 100) % 12) + 12) % 12;
    const oct = Math.floor(Math.round(c / 100) / 12);
    const name = SWARA_SHORT[k] + (oct > 0 ? "ʼ" : oct < 0 ? "ˌ" : "");
    lattice.push({ c, name, isSa: k === 0 });
  }

  const hover = (e) => {
    const svg = e.currentTarget;
    const r = svg.getBoundingClientRect();
    const t = ((e.clientX - r.left) / r.width * W - L) / (W - L - R) * duration;
    let best = null;
    for (const p of pts) if (!best || Math.abs(p.t - t) < Math.abs(best.t - t)) best = p;
    if (best && Math.abs(best.t - t) < 1) {
      const s = hzToSwara(saHz * Math.pow(2, best.cents / 1200), saHz);
      tt.show(e, `${fmtTime(best.t)} · ${s.name} ${s.devCents > 0 ? "+" : ""}${s.devCents.toFixed(0)}¢${audio ? "\n(tap to listen)" : ""}`);
    } else tt.hide();
  };

  const click = (e) => {
    if (!audio) return;
    const r = e.currentTarget.getBoundingClientRect();
    const t = ((e.clientX - r.left) / r.width * W - L) / (W - L - R) * duration;
    if (t > 0 && t < duration) playSlice(audio, t);
  };

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} onMouseMove={hover} onMouseLeave={tt.hide} onClick={click}
        style={audio ? { cursor: "pointer" } : undefined}>
        {lattice.map(({ c, name, isSa }) => (
          <g key={c}>
            <line x1={L} x2={W - R} y1={y(c)} y2={y(c)} stroke={isSa ? AXIS : GRID} strokeWidth="1" />
            <text x={L - 6} y={y(c) + 3} fontSize="10" fill={isSa ? INK2 : MUTED} textAnchor="end">{name}</text>
          </g>
        ))}
        {xTicks(duration).map((t) => (
          <text key={t} x={x(t)} y={H - 10} fontSize="10" fill={MUTED} textAnchor="middle">{fmtTime(t)}</text>
        ))}
        {segs.map((s, i) => (
          <polyline
            key={i}
            className="line-draw"
            pathLength="1"
            style={{ animationDelay: `${Math.min(i * 90, 800)}ms` }}
            points={s.map((p) => p.join(",")).join(" ")}
            fill="none" stroke={SERIES} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
          />
        ))}
      </svg>
      <Playhead duration={duration} L={L} W={W} R={R} />
      <Tip tip={tt.tip} />
    </div>
  );
});

// ---------- Per-swara intonation bars ----------
const SwaraBars = memo(function SwaraBars({ perSwara }) {
  const tt = useTooltip();
  if (!perSwara.length) return null;
  const W = 720, L = 70, R = 70, ROW = 30, BAR = 16;
  const H = perSwara.length * ROW + 34;
  const maxDev = Math.max(30, ...perSwara.map((p) => p.meanAbsDev)) * 1.1;
  const x = (v) => L + (v / maxDev) * (W - L - R);

  const barPath = (x0, yc, w, h, r) => {
    if (w <= r) return `M${x0},${yc} h${Math.max(w, 1)} v${h} h-${Math.max(w, 1)} z`;
    return `M${x0},${yc} h${w - r} a${r},${r} 0 0 1 ${r},${r} v${h - 2 * r} a${r},${r} 0 0 1 -${r},${r} h-${w - r} z`;
  };

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`}>
        <text x={L} y={12} fontSize="10" fill={MUTED}>mean deviation from the swara (¢), duration-weighted</text>
        <line x1={x(IN_TUNE_CENTS)} x2={x(IN_TUNE_CENTS)} y1={20} y2={H - 14} stroke={GRID} strokeWidth="1" />
        <text x={x(IN_TUNE_CENTS)} y={H - 2} fontSize="10" fill={MUTED} textAnchor="middle">±{IN_TUNE_CENTS}¢ limit</text>
        {perSwara.map((p, i) => {
          const yc = 24 + i * ROW;
          const w = Math.max(1, x(p.meanAbsDev) - L);
          return (
            <g
              key={p.name}
              onMouseMove={(e) => tt.show(e, `${p.longName} · held ${p.durSec.toFixed(1)}s over ${p.count} notes\nmean ${p.meanDev > 0 ? "+" : ""}${p.meanDev.toFixed(1)}¢ (${p.meanDev > 2 ? "sharp" : p.meanDev < -2 ? "flat" : "centered"})`)}
              onMouseLeave={tt.hide}
            >
              <text x={L - 8} y={yc + BAR - 3} fontSize="12" fill={INK2} textAnchor="end" fontWeight="700">{p.name}</text>
              <path className="bar-grow" style={{ animationDelay: `${i * 60}ms`, transformOrigin: `${L}px 0` }} d={barPath(L, yc, w, BAR, 4)} fill={SERIES} />
              <text x={L + w + 8} y={yc + BAR - 3} fontSize="11" fill={INK2}>
                {p.meanAbsDev.toFixed(0)}¢{Math.abs(p.meanDev) > 2 ? (p.meanDev > 0 ? " sharp" : " flat") : ""}
              </text>
            </g>
          );
        })}
      </svg>
      <Tip tip={tt.tip} />
    </div>
  );
});

// ---------- live-swara HUD during listen-back ----------
function PlaybackHUD({ report }) {
  const [visible, setVisible] = useState(false);
  const swaraRef = useRef(null);
  const subRef = useRef(null);
  const dotRef = useRef(null);
  const barRef = useRef(null);
  const timeRef = useRef(null);
  const lastNameRef = useRef("");

  useEffect(() => subscribePlayback((t, st) => {
    if (t == null) { setVisible(false); lastNameRef.current = ""; return; }
    setVisible(true); // same-value updates bail out, so this is per-frame safe
    const bar = barRef.current;
    if (!bar) return;
    bar.style.width = `${(((t - st.t0) / st.dur) * 100).toFixed(1)}%`;
    if (timeRef.current) timeRef.current.textContent = fmtTime(t);

    // pitch frames are uniform: t_i ≈ (i+1) · hop
    const hop = report.pitchHopSec;
    const i = Math.round(t / hop - 1);
    const f = report.pitchFrames[Math.max(0, Math.min(report.pitchFrames.length - 1, i))];
    const swaraEl = swaraRef.current, subEl = subRef.current, dotEl = dotRef.current;
    if (!swaraEl) return;
    if (f) {
      const s = hzToSwara(f.freq, report.saHz);
      const name = s.name + (s.octave > 0 ? "ʼ" : s.octave < 0 ? "ˌ" : "");
      if (name !== lastNameRef.current) {
        lastNameRef.current = name;
        swaraEl.textContent = name;
        swaraEl.classList.remove("pop");
        void swaraEl.offsetWidth; // retrigger animation
        swaraEl.classList.add("pop");
      }
      swaraEl.classList.toggle("off", Math.abs(s.devCents) > IN_TUNE_CENTS);
      subEl.textContent = `${s.longName} · ${s.devCents > 0 ? "+" : ""}${s.devCents.toFixed(0)}¢`;
      dotEl.style.left = `${50 + Math.max(-50, Math.min(50, s.devCents))}%`;
      dotEl.style.background = Math.abs(s.devCents) <= IN_TUNE_CENTS ? "#10b981" : "#ef4444";
      dotEl.style.opacity = 1;
    } else {
      if (lastNameRef.current !== "·") {
        lastNameRef.current = "·";
        swaraEl.textContent = "·";
        swaraEl.classList.remove("off");
      }
      subEl.textContent = "—";
      dotEl.style.opacity = 0.2;
    }
  }), [report]);

  if (!visible) return null;
  return (
    <div className="play-hud no-export">
      <div className="play-hud-swara pop" ref={swaraRef}>·</div>
      <div className="play-hud-mid">
        <div className="play-hud-sub" ref={subRef}>—</div>
        <div className="meter-track">
          <div className="meter-mark" style={{ left: "50%" }} />
          <div className="meter-dot" ref={dotRef} style={{ left: "50%" }} />
        </div>
        <div className="play-hud-progress"><div className="play-hud-bar" ref={barRef} /></div>
      </div>
      <div className="play-hud-right">
        <div className="play-hud-time" ref={timeRef}>0:00</div>
        <button className="play-btn" onClick={stopPlayback}>■</button>
      </div>
    </div>
  );
}

// ---------- The report ----------
export default function Report({ report }) {
  const { rhythm, sur, durationSec, bpm, saHz, clipName, matraBpm, laya } = report;
  const rs = rhythm.summary;
  const ss = sur.summary;
  const offEvents = rhythm.events.filter((e) => e.verdict !== "steady").slice(0, 100);

  useEffect(() => () => stopPlayback(), []); // leaving the report stops audio

  const rootRef = useRef(null);

  const download = (content, type, ext) => {
    const blob = new Blob([content], { type });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `riyaz-report-${(clipName || "clip").replace(/\.[^.]+$/, "")}.${ext}`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const exportJson = () =>
    download(JSON.stringify({ ...report, audio: undefined }, null, 1), "application/json", "json");

  // Self-contained snapshot of the rendered report (tooltips excluded; the
  // native <details> tables still open). Shareable as a single file.
  const exportHtml = () => {
    const body = rootRef.current?.outerHTML || "";
    download(
      `<!doctype html><html><head><meta charset="utf-8">` +
      `<meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<title>Riyaz report — ${clipName}</title>` +
      `<style>${appCss}\nbody{padding:20px;display:flex;justify-content:center}` +
      `\n.card{max-width:860px;width:100%}\n.no-export{display:none}</style>` +
      `</head><body>${body}</body></html>`,
      "text/html", "html"
    );
  };

  const layaNote = laya && laya > 1 ? ` (${matraBpm} × ${laya} laya)` : "";
  const bpmNote = report.detectedBpm
    ? `detected ~${report.detectedBpm.toFixed(0)} BPM`
    : `target ${bpm} BPM${layaNote}`;

  return (
    <div className="card report" ref={rootRef}>
      <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span>Report — {clipName} · {fmtTime(durationSec)} · {bpmNote} · Sa {saHz.toFixed(1)} Hz</span>
        <span className="chips no-export">
          <button className="chip" onClick={exportHtml}>⬇ HTML</button>
          <button className="chip" onClick={exportJson}>⬇ JSON</button>
        </span>
      </div>

      {report.warnings?.length > 0 && (
        <div className="warn-card">
          {report.warnings.map((w, i) => <div key={i}>⚠️ {w}</div>)}
        </div>
      )}

      <div className="tiles">
        <Tile label="Taal accuracy" value={rs.steadyPct} suffix="%" sub={`${rs.scoredCount} intervals within ±6%`} />
        <Tile label="Mean timing error" value={rs.meanAbsErrMs} suffix="ms" delay={60}
          sub={`tendency: ${Math.abs(rs.medianErrMs) < 3 ? "even" : rs.medianErrMs > 0 ? `dragging +${rs.medianErrMs.toFixed(0)}ms` : `rushing ${rs.medianErrMs.toFixed(0)}ms`}`} />
        <Tile label="Played tempo" value={rs.estBpm} decimals={1} delay={120}
          sub={report.detectedBpm ? "pulse detected from playing" : `target ${bpm} BPM`} />
        <Tile label="Sur in tune" value={ss.inTunePct} suffix="%" delay={180} sub={`${ss.noteCount} notes, ±${IN_TUNE_CENTS}¢`} />
        <Tile label="Pitch tendency" value={ss.overallDevCents} suffix="¢" delay={240}
          sub={Math.abs(ss.overallDevCents) < 5 ? "centered" : ss.overallDevCents > 0 ? "tending sharp" : "tending flat"} />
      </div>

      {report.sequence && (
        <>
          <div className="section-title">
            Exercise — {report.exerciseName} · {report.sequence.accuracyPct.toFixed(0)}% correct
            ({report.sequence.matches} right, {report.sequence.mistakes.length} mistakes
            {report.sequence.reps > 1 ? ` over ~${report.sequence.reps} repetitions` : ""})
          </div>
          {report.sequence.mistakes.length > 0 ? (
            <details open={report.sequence.mistakes.length <= 12}>
              <summary>Sequence mistakes ({report.sequence.mistakes.length})</summary>
              <table>
                <thead><tr><th>time</th><th>what happened</th><th></th></tr></thead>
                <tbody>
                  {report.sequence.mistakes.slice(0, 100).map((mk, i) => (
                    <tr key={i}>
                      <td>{fmtTime(mk.t)}</td>
                      <td>{mk.text}</td>
                      <td><PlayBtn audio={report.audio} t={mk.t} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          ) : (
            <div className="hint">Every note matched the pattern. 🏆</div>
          )}
        </>
      )}

      <div className="section-title">Taal — interval error over the clip{report.audio ? " · tap a dot to listen" : ""}</div>
      <TimingChart rhythm={rhythm} duration={durationSec} audio={report.audio} />

      <div className="section-title">Sur — pitch track on the swara lattice{report.audio ? " · tap anywhere to listen" : ""}</div>
      <PitchChart pitchFrames={report.pitchFrames} saHz={saHz} duration={durationSec} audio={report.audio} />

      <div className="section-title">Sur — intonation by swara</div>
      <SwaraBars perSwara={sur.perSwara} />

      {report.varjit && (
        <>
          <div className="section-title">
            Raga check — {report.varjit.ragaName}:{" "}
            {report.varjit.count === 0
              ? "no varjit swaras 🏆"
              : `${report.varjit.count} varjit note${report.varjit.count === 1 ? "" : "s"} (${report.varjit.pctTime.toFixed(1)}% of played time)`}
          </div>
          {report.varjit.count > 0 && (
            <details open={report.varjit.count <= 10}>
              <summary>Varjit swaras ({report.varjit.count})</summary>
              <table>
                <thead><tr><th>time</th><th>swara</th><th>held</th><th></th></tr></thead>
                <tbody>
                  {report.varjit.notes.slice(0, 100).map((n, i) => (
                    <tr key={i}>
                      <td>{fmtTime(n.t)}</td>
                      <td>{n.longName}{n.octave > 0 ? " (taar)" : n.octave < 0 ? " (mandra)" : ""}</td>
                      <td>{n.durSec.toFixed(2)}s</td>
                      <td><PlayBtn audio={report.audio} t={n.t} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
        </>
      )}

      {sur.worst.length > 0 && (
        <details>
          <summary>Worst-held notes ({sur.worst.length})</summary>
          <table>
            <thead><tr><th>time</th><th>swara</th><th>deviation</th><th>held</th><th></th></tr></thead>
            <tbody>
              {sur.worst.map((n, i) => (
                <tr key={i}>
                  <td>{fmtTime(n.t)}</td>
                  <td>{n.longName}{n.octave > 0 ? " (taar)" : n.octave < 0 ? " (mandra)" : ""}</td>
                  <td>{n.meanDev > 0 ? "+" : ""}{n.meanDev.toFixed(0)}¢ {n.meanDev > 0 ? "sharp" : "flat"}</td>
                  <td>{n.durSec.toFixed(2)}s</td>
                  <td><PlayBtn audio={report.audio} t={n.t} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}

      {offEvents.length > 0 && (
        <details>
          <summary>Off-beat moments ({offEvents.length}{rhythm.events.length > 100 ? " shown" : ""})</summary>
          <table>
            <thead><tr><th>time</th><th>error</th><th>verdict</th><th></th></tr></thead>
            <tbody>
              {offEvents.map((e, i) => (
                <tr key={i}>
                  <td>{fmtTime(e.t)}</td>
                  <td>{e.errorMs > 0 ? "+" : ""}{e.errorMs.toFixed(0)}ms</td>
                  <td>{e.verdict}{e.beats > 1 ? ` (${e.beats}-beat gap)` : ""}</td>
                  <td><PlayBtn audio={report.audio} t={e.t} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}

      <PlaybackHUD report={report} />
    </div>
  );
}
