import React, { useEffect, useState } from "react";
import "../styles/visual.css";
import { useStore, setDone } from "../lib/store.js";
import { go, goBack } from "../lib/session.js";
import { FromBar } from "./Flow.jsx";
import { ALL_LESSONS } from "../data/lessons.js";
import { Icon, Check, PageHead, NotFound, toast } from "./ui.jsx";
import { SoundScene, steps as soundSteps } from "./visual/SoundScene.jsx";
import { BowHoldScene, steps as bowHoldSteps } from "./visual/BowHoldScene.jsx";
import { LaneScene, steps as laneSteps } from "./visual/LaneScene.jsx";
import { DistributionScene, steps as distSteps } from "./visual/DistributionScene.jsx";
import { LevelsScene, steps as levelSteps } from "./visual/LevelsScene.jsx";
import { FrameScene, steps as frameSteps } from "./visual/FrameScene.jsx";
import { VibratoScene, steps as vibratoSteps } from "./visual/VibratoScene.jsx";
import { IntonationScene, steps as intonationSteps } from "./visual/IntonationScene.jsx";
import { ShiftScene, steps as shiftSteps } from "./visual/ShiftScene.jsx";
import { OrnamentScene, steps as ornamentSteps } from "./visual/OrnamentScene.jsx";
import { PostureScene, steps as postureSteps } from "./visual/PostureScene.jsx";
import { VISUAL_META } from "../data/visuals.js";

// ---------------- thumbnails (tiny looping art for cards) ----------------
const T = {
  sound: (
    <svg viewBox="0 0 120 100">
      <line x1="10" y1="50" x2="110" y2="50" className="th-ink" strokeWidth="1.5" opacity="0.35" />
      <g className="th-bob"><path d="M10,50 L84,26 L110,50" fill="none" className="th-acc" strokeWidth="3" strokeLinejoin="round" /></g>
      <g className="th-bob" style={{ animationDelay: "-0.8s" }}><path d="M10,50 L60,74 L110,50" fill="none" className="th-ink" strokeWidth="2" strokeLinejoin="round" opacity="0.6" /></g>
      <rect x="88" y="16" width="7" height="68" rx="3" fill="#8b4513" opacity="0.85" />
    </svg>
  ),
  posture: (
    <svg viewBox="0 0 120 100">
      <circle cx="78" cy="28" r="12" className="th-fill" opacity="0.9" />
      <path d="M70,46 L92,46 L96,100 L66,100 Z" className="th-fill" opacity="0.55" />
      <g className="th-bob" style={{ animationDuration: "2.4s" }}><path d="M84,46 L18,34" className="th-acc" strokeWidth="6" strokeLinecap="round" /></g>
      <path d="M78,52 L52,72 L26,40" fill="none" className="th-ink" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
      <line x1="8" x2="70" y1="24" y2="24" className="th-ink" strokeDasharray="3 4" strokeWidth="1.2" opacity="0.5" />
    </svg>
  ),
  bowHold: (
    <svg viewBox="0 0 120 100">
      <line x1="4" x2="116" y1="58" y2="58" stroke="#8b4513" strokeWidth="5" strokeLinecap="round" />
      <rect x="80" y="60" width="26" height="14" rx="3" className="th-fill" opacity="0.8" />
      {[44, 58, 72].map((x, i) => <path key={x} d={`M${x},26 q-2,18 ${2 + i},44`} fill="none" stroke="#ebb894" strokeWidth="8" strokeLinecap="round" />)}
      <path d="M86,30 q10,4 8,26" fill="none" stroke="#ebb894" strokeWidth="7" strokeLinecap="round" className="th-pulse" />
      <path d="M92,96 L74,78 L70,62" fill="none" stroke="#f4cfb0" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  lanes: (
    <svg viewBox="0 0 120 100">
      {[0, 1, 2, 3, 4].map((k) => <rect key={k} x="14" y={14 + k * 15} width="92" height="13" rx="3" className="th-fill" opacity={k % 2 ? 0.08 : 0.16} />)}
      {[38, 54, 70, 86].map((x) => <line key={x} x1={x} x2={x - 4 + (x - 62) * 0.15} y1="8" y2="92" className="th-ink" strokeWidth="1.5" opacity="0.7" />)}
      <rect x="20" y="88" width="80" height="6" rx="2" fill="#fde68a" />
      <g className="th-slide"><rect x="2" y="46" width="116" height="8" rx="2" fill="#f5f0e1" /><rect x="2" y="41" width="116" height="4" rx="2" fill="#8b4513" /></g>
    </svg>
  ),
  dist: (
    <svg viewBox="0 0 120 100">
      <line x1="60" y1="8" x2="60" y2="58" className="th-ink" strokeWidth="2" />
      <g className="th-slide"><rect x="10" y="30" width="100" height="6" rx="2" fill="#f5f0e1" /><rect x="10" y="25" width="100" height="4" rx="2" fill="#8b4513" /><rect x="96" y="25" width="14" height="14" rx="2" fill="#1c1917" /></g>
      <rect x="12" y="70" width="48" height="10" rx="4" fill="hsl(200 70% 55% / .35)" />
      <rect x="60" y="70" width="48" height="10" rx="4" fill="hsl(25 85% 55% / .4)" />
      <g className="th-slide" style={{ animationDuration: "2.2s" }}><rect x="58" y="64" width="4" height="22" rx="2" className="th-accf" /></g>
    </svg>
  ),
  levels: (
    <svg viewBox="0 0 120 100">
      <path d="M22,70 A52,52 0 0 1 98,70 L92,96 L28,96 Z" fill="#fde68a" stroke="#92400e" />
      {[-33, -11, 11, 33].map((d) => <circle key={d} cx={60 + 50 * Math.sin((d * Math.PI) / 180)} cy={102 - 50 * Math.cos((d * Math.PI) / 180) - 2} r="3.2" className="th-fill" />)}
      <g className="th-sway" style={{ transformOrigin: "60px 102px" }}><line x1="6" x2="114" y1="46" y2="46" stroke="#f5f0e1" strokeWidth="4" strokeLinecap="round" /><line x1="6" x2="110" y1="41" y2="41" stroke="#8b4513" strokeWidth="3" strokeLinecap="round" /></g>
    </svg>
  ),
  frame: (
    <svg viewBox="0 0 120 100">
      <rect x="6" y="20" width="108" height="60" rx="4" fill="#1c1917" />
      {[34, 50, 66].map((y) => <line key={y} x1="6" x2="114" y1={y} y2={y} stroke="#a8a29e" strokeWidth="1" opacity="0.6" />)}
      {[["var(--info)", 32], ["var(--good)", 58], ["var(--accent)", 70], ["#c084fc", 96]].map(([c, x], i) => (
        <circle key={i} cx={x} cy="50" r="7" fill={c} className="th-pulse" style={{ animationDelay: `${i * 0.25}s` }} />
      ))}
    </svg>
  ),
  intonation: (
    <svg viewBox="0 0 120 100">
      <line x1="8" x2="112" y1="50" y2="50" className="th-ink" strokeWidth="1.5" opacity="0.3" />
      <path d="M8,50 C16,30 26,30 34,50 C42,70 52,70 60,50 C66,38 72,38 78,50 C82,57 86,57 90,50 L112,50" fill="none" className="th-acc th-draw" strokeWidth="3" />
      <path d="M8,50 C16,70 26,70 34,50 C42,30 52,30 60,50 C66,62 72,62 78,50 C82,43 86,43 90,50 L112,50" fill="none" className="th-acc" strokeWidth="2" opacity="0.45" />
      <circle cx="104" cy="80" r="9" fill="none" stroke="var(--good)" strokeWidth="3" />
      <path d="M99,80 l4,4 l7,-8" fill="none" stroke="var(--good)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  vibrato: (
    <svg viewBox="0 0 120 100">
      <line x1="6" x2="114" y1="34" y2="34" stroke="var(--good)" strokeDasharray="4 3" strokeWidth="1.5" />
      <path d="M6,34 Q14,58 22,34 T38,34 T54,34 T70,34 T86,34 T102,34 T118,34" fill="none" className="th-acc th-draw" strokeWidth="3" />
      <g className="th-rock" style={{ transformOrigin: "60px 92px" }}><path d="M60,92 L66,72 L78,60" fill="none" stroke="#ebb894" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /></g>
      <line x1="20" x2="100" y1="93" y2="93" className="th-ink" strokeWidth="2" opacity="0.6" />
    </svg>
  ),
  shift: (
    <svg viewBox="0 0 120 100">
      <rect x="4" y="54" width="112" height="7" rx="2" fill="#1c1917" />
      <rect x="4" y="61" width="100" height="8" rx="2" fill="#92400e" />
      <line x1="4" x2="116" y1="52" y2="52" stroke="#e7e5e4" strokeWidth="1.4" />
      <g className="th-slide"><path d="M46,48 C42,24 72,14 86,26 C92,32 88,44 82,48 Z" fill="#ebb894" /><circle cx="50" cy="50" r="4" className="th-accf" /></g>
    </svg>
  ),
  orn: (
    <svg viewBox="0 0 120 100">
      {[24, 46, 68, 84].map((y) => <line key={y} x1="10" x2="114" y1={y} y2={y} className="th-ink" strokeWidth="1" opacity="0.25" />)}
      <path d="M10,24 L36,24 C54,24 58,84 78,84 L114,84" fill="none" className="th-acc th-draw" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  ),
};

/**
 * Registry. Each: { id, title, blurb, emoji, hue, mins, Scene, steps, thumb }.
 * Steps drive the narration; scenes read `data` (= steps[k]) to set presets.
 */
const SCENES = {
  "sound": { Scene: SoundScene, steps: soundSteps, thumb: T.sound },
  "posture": { Scene: PostureScene, steps: postureSteps, thumb: T.posture },
  "bow-hold": { Scene: BowHoldScene, steps: bowHoldSteps, thumb: T.bowHold },
  "sounding-point": { Scene: LaneScene, steps: laneSteps, thumb: T.lanes },
  "bow-distribution": { Scene: DistributionScene, steps: distSteps, thumb: T.dist },
  "string-levels": { Scene: LevelsScene, steps: levelSteps, thumb: T.levels },
  "finger-patterns": { Scene: FrameScene, steps: frameSteps, thumb: T.frame },
  "intonation": { Scene: IntonationScene, steps: intonationSteps, thumb: T.intonation },
  "vibrato": { Scene: VibratoScene, steps: vibratoSteps, thumb: T.vibrato },
  "shifting": { Scene: ShiftScene, steps: shiftSteps, thumb: T.shift },
  "ornaments": { Scene: OrnamentScene, steps: ornamentSteps, thumb: T.orn },
};

export const VISUALS = VISUAL_META.map((v) => ({ ...v, ...SCENES[v.id] }));

export const visualById = (id) => VISUALS.find((v) => v.id === id);
const doneKey = (id) => `vis-${id}`;
const lessonsWith = (id) => ALL_LESSONS.filter((l) => (Array.isArray(l.visual) ? l.visual : [l.visual]).includes(id));

// ---------------- narration ----------------
function readSeconds(text) {
  return Math.max(6, Math.min(14, 2.5 + text.length / 17));
}

function Narration({ steps, step, setStep, auto, setAuto }) {
  const st = steps[step];
  const last = step === steps.length - 1;
  const secs = readSeconds(st.text);
  useEffect(() => {
    if (!auto) return undefined;
    const t = setTimeout(() => {
      if (last) setAuto(false);
      else setStep(step + 1);
    }, secs * 1000);
    return () => clearTimeout(t);
  }, [auto, step, last, secs, setStep, setAuto]);

  return (
    <div className="card vis-narr">
      <div className="vn-head">
        <div className="vis-dots" role="tablist" aria-label="steps">
          {steps.map((s, i) => (
            <button key={i} className={`${i === step ? "on" : ""} ${i < step ? "seen" : ""}`} onClick={() => setStep(i)} aria-label={`step ${i + 1}: ${s.title}`} />
          ))}
        </div>
        <span className="small muted" style={{ fontWeight: 800, whiteSpace: "nowrap" }}>{step + 1} / {steps.length}</span>
      </div>
      <div key={step} className="vn-body">
        <div className="vn-title">{st.title}</div>
        <p className="vn-text">{st.text}</p>
      </div>
      <div className="row between" style={{ marginTop: 12 }}>
        <button className="btn small" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0} aria-label="previous step"><Icon name="left" size={16} /></button>
        <button className={`btn small ${auto ? "primary" : "ghost"}`} onClick={() => setAuto(!auto)}>
          <Icon name={auto ? "pause" : "play"} size={14} /> {auto ? "Auto-playing" : "Autoplay"}
        </button>
        <button className="btn small primary" onClick={() => setStep(Math.min(steps.length - 1, step + 1))} disabled={last}>
          Next <Icon name="right" size={16} />
        </button>
      </div>
      {auto && <div key={`bar${step}`} className="vis-auto-bar run" style={{ width: "100%", animationDuration: `${secs}s` }} />}
    </div>
  );
}

// ---------------- cards ----------------
export function VisualTile({ v }) {
  const s = useStore();
  return (
    <button className="vis-tile" style={{ "--h": v.hue }} onClick={() => go(`visual/${v.id}`)}>
      <div className="vt-art">
        {v.thumb || <span style={{ fontSize: 40 }}>{v.emoji}</span>}
        {s.done[doneKey(v.id)] && <span className="vt-done"><Icon name="check" size={14} stroke={3} /></span>}
      </div>
      <div className="vt-body">
        <div className="vt-title">{v.emoji} {v.title}</div>
        <div className="vt-blurb">{v.blurb}</div>
      </div>
    </button>
  );
}

/** Horizontal, swipeable rail of every visual lesson. */
export function VisualCarousel() {
  const s = useStore();
  const seen = VISUALS.filter((v) => s.done[doneKey(v.id)]).length;
  return (
    <div className="stack-sm">
      <div className="row between">
        <div className="kicker">Watch & play · visual lessons</div>
        <span className="small muted">{seen}/{VISUALS.length} watched</span>
      </div>
      <div className="vis-rail">
        {VISUALS.map((v) => <VisualTile key={v.id} v={v} />)}
      </div>
    </div>
  );
}

/** Prominent "Watch it" card for a lesson page. */
export function WatchCard({ id }) {
  const v = visualById(id);
  const s = useStore();
  if (!v) return null;
  const done = !!s.done[doneKey(v.id)];
  return (
    <button className="vis-watch" style={{ "--h": v.hue }} onClick={() => go(`visual/${v.id}`)}>
      <span className="vw-art">{v.thumb || <span style={{ fontSize: 30 }}>{v.emoji}</span>}</span>
      <span className="grow">
        <span className="kicker" style={{ display: "block" }}>{done ? "Watched ✓ · watch again" : "Watch it · animated"}</span>
        <span style={{ display: "block", fontWeight: 800, fontSize: 16, color: "var(--ink)", marginTop: 2 }}>{v.title}</span>
        <span className="small muted" style={{ display: "block", marginTop: 2, lineHeight: 1.4 }}>{v.blurb}</span>
      </span>
      <span className="vw-play"><Icon name="play" size={16} /></span>
    </button>
  );
}

// ---------------- page ----------------
export function VisualPage({ id }) {
  const s = useStore();
  const idx = VISUALS.findIndex((x) => x.id === id);
  const v = VISUALS[idx];
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(false);
  useEffect(() => { setStep(0); setAuto(false); }, [id]);
  if (!v) return <NotFound what="visual lesson" onBack={() => goBack("path")} backLabel="Learn" onHome={() => go("today")} />;

  const Scene = v.Scene;
  const prev = VISUALS[idx - 1];
  const next = VISUALS[idx + 1];
  const related = lessonsWith(v.id);
  const narration = <Narration steps={v.steps} step={step} setStep={setStep} auto={auto} setAuto={setAuto} />;

  return (
    <div className="page detail stack vis-page" style={{ "--vis-hue": v.hue }}>
      <FromBar />
      <PageHead kicker={`Visual lesson · ${v.mins} min`} title={`${v.emoji} ${v.title}`} sub={v.blurb} onBack={() => goBack("path")} />
      <Scene key={v.id} data={v.steps[step]} step={step} narration={narration} />

      {related.length > 0 && (
        <div className="stack-sm">
          <div className="kicker">Practise it in</div>
          {related.map((l) => (
            <button key={l.id} className="link-row" onClick={() => go(`lesson/${l.id}`)} style={{ textAlign: "left" }}>
              <span className="lk-icon"><Icon name="path" size={16} /></span>
              <span className="grow">{l.title}<span className="small muted" style={{ display: "block" }}>{l.levelTitle}</span></span>
              <Icon name="right" size={14} />
            </button>
          ))}
        </div>
      )}

      <div className="row between wrap">
        <Check done={!!s.done[doneKey(v.id)]} label="Got it" doneLabel="Understood"
          onToggle={() => { const on = setDone(doneKey(v.id)); if (on) toast(`Visual lesson done: ${v.title}`); }} />
        <div className="row">
          {prev && <button className="btn small" onClick={() => go(`visual/${prev.id}`)} aria-label={`previous: ${prev.title}`}><Icon name="left" size={16} /></button>}
          {next && <button className="btn small primary" onClick={() => go(`visual/${next.id}`)}>{next.emoji} Next <Icon name="right" size={16} /></button>}
        </div>
      </div>
    </div>
  );
}
