// Sounding-point lab: speed × weight × contact point. A simplified Schelleng
// model gives the window of bow weight that makes a clean tone for the chosen
// speed and lane; a live synth voice turns crushed / airy / clear to match.

import React, { useEffect, useRef, useState } from "react";
import { createLiveVoice } from "../../lib/audio.js";
import { midiToHz } from "../../lib/notation.js";
import { useFrame, useReducedMotion, useMusic, noteLabel, Slider, PlayBtn, clamp, useCleanup } from "./kit.jsx";

export const steps = [
  { title: "Three dials, one tone", preset: { lane: 3, speed: 0.5, weight: 0.45 }, text: "Tone comes from three things you control: bow speed, bow weight and the contact point (how far from the bridge). Change one and the others must rebalance. Press “Bow it” to hear the result live." },
  { title: "Five lanes", preset: { lane: 3, speed: 0.5, weight: 0.45 }, showLanes: true, text: "Picture five lanes between the bridge and the fingerboard. Lane 1 hugs the bridge: brilliant and powerful, but it needs a heavy, slow bow. Lane 5 by the fingerboard is soft and veiled, needing a light, fast bow." },
  { title: "Too much weight: crushed", preset: { lane: 3, speed: 0.3, weight: 0.95 }, text: "Press too hard for the speed and the string can't vibrate freely: a crushed, scratchy sound. Fix it by lightening, bowing faster, or moving toward the bridge." },
  { title: "Too little: airy and whistly", preset: { lane: 2, speed: 0.8, weight: 0.15 }, text: "Too light for the speed and lane, and the hair skates on the surface: airy, whistly, no core. Add weight, slow down, or move toward the fingerboard." },
  { title: "Slow bow? Go to the bridge", preset: { lane: 2, speed: 0.22, weight: 0.62 }, text: "Long, slow notes sound best close to the bridge with plenty of weight. Watch the green window: slow speed shifts it toward lanes 1–2." },
  { title: "Fast bow? Go to the fingerboard", preset: { lane: 4, speed: 0.9, weight: 0.35 }, text: "Quick, light strokes belong further from the bridge. A fast bow by the bridge with little weight just whistles." },
  { title: "Your turn", preset: null, text: "Find three different good tones: a brilliant lane-1 sound, a round lane-3 sound and a soft lane-5 sound. Then try the same on your violin — your ear is the judge." },
];

const BETA = (lane) => 0.04 + (lane - 1) * 0.04;
const LANE_TONE = ["", "brilliant and projecting", "bright and clear", "full and round", "soft and warm", "veiled, flute-like"];

/** Window of bow weight (0..1 scale) that gives a stable tone. */
export function weightWindow(lane, speed) {
  const v = 0.1 + 0.9 * speed;
  const b = BETA(lane);
  return { min: (0.0055 * v) / (b * b), max: (0.17 * v) / b, v };
}

export function verdict(lane, speed, weight) {
  const { min, max, v } = weightWindow(lane, speed);
  if (weight > max) return { kind: "crushed", over: clamp(((weight - max) / max) * 2, 0, 1), v, min, max };
  if (weight < min) return { kind: "airy", under: clamp((min - weight) / min, 0, 1), v, min, max };
  const q = clamp((Math.log(weight) - Math.log(min)) / (Math.log(max) - Math.log(min) || 1), 0, 1);
  return { kind: "good", q, v, min, max };
}

const FB = [112, 156, 200, 244];
const BR = [98, 149, 200, 251];
const Y_FB = 24;
const Y_BR = 196;
const laneY = (lane) => Y_BR - 14 - (lane - 1) * 33; // lane centres, 1 nearest the bridge
const strX = (i, y) => FB[i] + (BR[i] - FB[i]) * ((y - Y_FB) / (Y_BR - Y_FB));

export function LaneScene({ data, narration }) {
  const reduce = useReducedMotion();
  const music = useMusic();
  const [lane, setLane] = useState(3);
  const [speed, setSpeed] = useState(0.5);
  const [weight, setWeight] = useState(0.45);
  const [sounding, setSounding] = useState(false);
  const voice = useRef(null);
  const hairRef = useRef(null);
  const lensRef = useRef(null);
  const off = useRef(0);
  useEffect(() => {
    if (data.preset) { setLane(data.preset.lane); setSpeed(data.preset.speed); setWeight(data.preset.weight); }
  }, [data]);

  const res = verdict(lane, speed, weight);
  const midi = music.strings[1];
  const f = midiToHz(midi);
  const y = laneY(lane);
  const sx = strX(1, y);

  // live sound follows the dials
  useEffect(() => {
    const vo = voice.current;
    if (!vo) return;
    if (res.kind === "good") {
      vo.set({ tone: 1, noise: 0.03 + 0.05 * (1 - res.q), whistle: 0, drive: 0, rasp: 0, cutoff: f * (2.6 + 2.2 * (6 - lane)), level: 0.07 + 0.13 * res.v * (0.6 + 0.4 * res.q) });
    } else if (res.kind === "crushed") {
      vo.set({ tone: 1, noise: 0.18, whistle: 0, drive: 0.35 + 0.65 * res.over, rasp: 0.45 + 0.55 * res.over, cutoff: f * 10, level: 0.15 });
    } else {
      vo.set({ tone: 0.2 + 0.5 * (1 - res.under), noise: 0.2 + 0.3 * res.under, whistle: 0.3 + 0.5 * res.under, drive: 0, rasp: 0, cutoff: f * 12, level: 0.1 });
    }
  });
  const stopVoice = () => { voice.current?.stop(); voice.current = null; setSounding(false); };
  useCleanup(stopVoice);
  const toggle = () => {
    if (voice.current) { stopVoice(); return; }
    voice.current = createLiveVoice({ freq: f, level: 0.12 });
    voice.current.set({ vibRate: 5.5, vibWidth: 0, vibBelow: true });
    setSounding(true);
  };

  const lensPath = (amp, jag = 0) => {
    let d = "";
    for (let i = 0; i <= 24; i++) {
      const yy = Y_FB + ((Y_BR - Y_FB) * i) / 24;
      const env = Math.sin((Math.PI * i) / 24);
      const j = jag ? (Math.random() - 0.5) * jag * env : 0;
      d += `${i ? "L" : "M"}${(strX(1, yy) + amp * env + j).toFixed(1)},${yy.toFixed(1)}`;
    }
    for (let i = 24; i >= 0; i--) {
      const yy = Y_FB + ((Y_BR - Y_FB) * i) / 24;
      const env = Math.sin((Math.PI * i) / 24);
      const j = jag ? (Math.random() - 0.5) * jag * env : 0;
      d += `L${(strX(1, yy) - amp * env + j).toFixed(1)},${yy.toFixed(1)}`;
    }
    return `${d}Z`;
  };
  const ampFor = (t) => {
    if (res.kind === "good") return 3 + 9 * res.v * (0.7 + 0.3 * res.q);
    if (res.kind === "airy") return 1.5 + 1.2 * Math.abs(Math.sin(t * 23));
    return 4;
  };
  useFrame((t, dt) => {
    off.current -= (30 + 240 * res.v) * dt;
    hairRef.current?.setAttribute("stroke-dashoffset", off.current.toFixed(1));
    lensRef.current?.setAttribute("d", lensPath(ampFor(t), res.kind === "crushed" ? 10 : 0));
  }, !reduce || sounding);

  const tone = res.kind === "good" ? "good" : res.kind === "crushed" ? "bad" : "warn";
  const lensColor = res.kind === "good" ? "var(--accent)" : res.kind === "crushed" ? "var(--danger)" : "var(--info)";
  const pct = (x) => `${clamp(x, 0, 1) * 100}%`;

  return (
    <>
      <div className="vis-stage">
        <svg viewBox="0 0 360 220" className="vis-svg" role="img" aria-label="sounding point lanes">
          <defs>
            <linearGradient id="ln-fb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2a2622" /><stop offset="1" stopColor="#14110f" /></linearGradient>
            <linearGradient id="ln-stick" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#a0522d" /><stop offset="1" stopColor="#5b2a12" /></linearGradient>
          </defs>
          {/* lanes */}
          {[1, 2, 3, 4, 5].map((k) => (
            <g key={k} className="vis-tap" onClick={() => setLane(k)}>
              <rect x="60" y={laneY(k) - 16.5} width="240" height="33" fill={k === lane ? "var(--accent)" : k % 2 ? "var(--line)" : "transparent"} opacity={k === lane ? 0.16 : 1} rx="4" />
              <text x="330" y={laneY(k) + 4} className={`vis-lbl ${k === lane ? "hot" : ""}`}>{k}</text>
            </g>
          ))}
          <path d="M84,0 L276,0 L268,24 L92,24 Z" fill="url(#ln-fb)" />
          <text x="180" y="15" className="vis-lbl" textAnchor="middle" style={{ fill: "#cbbfae" }}>end of fingerboard</text>
          <rect x="70" y={Y_BR} width="220" height="10" rx="3" fill="#fde68a" stroke="#92400e" strokeWidth="1.2" />
          <text x="180" y="218" className="vis-lbl" textAnchor="middle">bridge</text>
          {/* vibration envelope on the bowed string */}
          <path ref={lensRef} d={lensPath(ampFor(0))} fill={lensColor} opacity="0.22" stroke={lensColor} strokeWidth="1" />
          {FB.map((x, i) => (
            <line key={i} x1={x} y1={Y_FB} x2={BR[i]} y2={Y_BR} stroke={i === 1 ? "var(--ink)" : "var(--ink-2)"} strokeWidth={2.6 - i * 0.45} opacity={i === 1 ? 1 : 0.55} />
          ))}
          {/* the bow crossing at the chosen lane */}
          <g style={{ transform: `translateY(${y}px)`, transition: "transform 0.35s cubic-bezier(0.3,1.3,0.5,1)" }}>
            <rect x="34" y="-14" width="290" height="7" rx="3" fill="url(#ln-stick)" />
            <rect x="34" y="-5" width="290" height="10" rx="2" fill="#f5f0e1" opacity="0.92" />
            <line ref={hairRef} x1="34" y1="0" x2="324" y2="0" stroke="#d6cfbd" strokeWidth="10" strokeDasharray="1.5 7" />
            <text x="40" y="20" className="vis-lbl strong">⊓ down-bow →</text>
          </g>
          {res.kind === "airy" && <text x={sx + 16} y={y - 22} className="vis-lbl" style={{ fill: "var(--info)", fontSize: 14 }}>~ ~</text>}
          {res.kind === "crushed" && <text x={sx + 16} y={y - 22} className="vis-lbl bad" style={{ fontSize: 13 }}>✕✕</text>}
          <text x="4" y={y + 4} className="vis-lbl strong">{noteLabel(midi, music.saMidi, music.notation === "both" ? "western" : music.notation)}</text>
        </svg>
      </div>
      {narration}
      <div className="card stack-sm vis-controls">
        <div className={`vis-verdict ${tone}`}>
          <span className="vv-emoji">{res.kind === "good" ? "🎻" : res.kind === "crushed" ? "😖" : "🌬️"}</span>
          <span className="grow">
            <strong>{res.kind === "good" ? `Clean tone — ${LANE_TONE[lane]}` : res.kind === "crushed" ? "Crushed, scratchy" : "Airy, whistly surface sound"}</strong>
            <span className="small" style={{ color: "var(--ink-2)" }}>
              {res.kind === "good"
                ? res.q < 0.25 ? "A little more weight would add core." : res.q > 0.8 ? "Right on the edge — a touch lighter is safer." : "Right in the sweet spot."
                : res.kind === "crushed" ? "Lighten, bow faster, or move toward the bridge." : "Add weight, slow the bow, or move toward the fingerboard."}
            </span>
          </span>
        </div>
        <div className="stack-sm" aria-label="weight window">
          <div className="row between small"><span style={{ fontWeight: 800 }}>Weight window</span><span className="muted">green = clean tone at this speed &amp; lane</span></div>
          <div style={{ position: "relative", height: 16, borderRadius: 8, background: "linear-gradient(90deg, rgba(96,165,250,.25), rgba(239,68,68,.25))" }}>
            <div style={{ position: "absolute", top: 0, bottom: 0, left: pct(res.min), width: pct(Math.min(1, res.max) - Math.min(1, res.min)), background: "var(--good)", opacity: 0.75, borderRadius: 8, transition: "left .25s ease, width .25s ease" }} />
            <div style={{ position: "absolute", top: -4, bottom: -4, width: 4, marginLeft: -2, left: pct(weight), background: "var(--ink)", borderRadius: 2, transition: "left .15s ease" }} />
          </div>
          <div className="row between small muted"><span>airy</span><span>crushed</span></div>
        </div>
        <Slider label="Bow speed" value={speed} min={0} max={1} onChange={setSpeed} format={(v) => (v < 0.3 ? "slow" : v < 0.7 ? "medium" : "fast")} />
        <Slider label="Bow weight" value={weight} min={0.02} max={1} onChange={setWeight} format={(v) => (v < 0.3 ? "light" : v < 0.7 ? "medium" : "heavy")} />
        <Slider label="Contact point" value={lane} min={1} max={5} step={1} onChange={setLane} format={(v) => `lane ${v}`} left="bridge" right="fingerboard" />
        <div className="row between wrap">
          <PlayBtn on={sounding} onClick={toggle} label="Bow it (sound)" stopLabel="Stop sound" />
          <span className="small muted">Open {noteLabel(midi, music.saMidi, "western")} string</span>
        </div>
      </div>
    </>
  );
}
