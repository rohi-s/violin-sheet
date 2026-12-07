// Bow distribution: the bow slides through the string in time with a click,
// a map shows which part of the bow each stroke uses, and a speed meter (and
// the note's loudness) shows why long and short notes need matched bow speed.

import React, { useEffect, useRef, useState } from "react";
import { getCtx, getBus, playVoice } from "../../lib/audio.js";
import { midiToHz } from "../../lib/notation.js";
import { playClick } from "../../../audio/tabla.js";
import { Chips } from "../ui.jsx";
import { useFrame, useMusic, Slider, PlayBtn, useCleanup, easeInOut, noteLabel } from "./kit.jsx";

// strokes: [beats, from, to, label] — positions 0 = frog, 1 = tip
const PATTERNS = {
  whole: { name: "Whole bows", strokes: [[4, 0, 1, "WB"], [4, 1, 0, "WB"]] },
  lower: { name: "Lower half", strokes: [[2, 0, 0.5, "LH"], [2, 0.5, 0, "LH"]] },
  upper: { name: "Upper half", strokes: [[2, 0.5, 1, "UH"], [2, 1, 0.5, "UH"]] },
  middle: { name: "Middle", strokes: [[1, 0.36, 0.64, "M"], [1, 0.64, 0.36, "M"]] },
  longshort: { name: "Long + short", strokes: [[2, 0, 1, "half note · WB"], [1, 1, 0.5, "quarter · UH"], [1, 0.5, 1, "quarter · UH"], [2, 1, 0, "half note · WB"], [1, 0, 0.5, "quarter · LH"], [1, 0.5, 0, "quarter · LH"]] },
  mistake: { name: "✗ Same bow", strokes: [[2, 0.25, 0.75, "half note · ½ bow"], [1, 0.75, 0.25, "quarter · ½ bow — too fast!"], [1, 0.25, 0.75, "quarter · ½ bow — too fast!"], [2, 0.75, 0.25, "half note · ½ bow"], [1, 0.25, 0.75, "quarter · ½ bow — too fast!"], [1, 0.75, 0.25, "quarter · ½ bow — too fast!"]] },
};

export const steps = [
  { title: "Map the bow", pattern: "whole", map: true, text: "The bow has regions with their own feel: heavy at the frog, light at the tip. Players name them frog, lower half, middle, upper half and tip, and write WB for whole bow." },
  { title: "Whole bows", pattern: "whole", text: "Four beats down, four beats up. Spread the bow evenly — about a quarter of it per beat — so the speed bar stays level and the tone stays even to the very tip." },
  { title: "Lower half", pattern: "lower", text: "Near the frog the bow's own weight is heavy. Let the arm carry some of it and keep the stroke compact and controlled." },
  { title: "Upper half", pattern: "upper", text: "Toward the tip the bow gets light. Lean in through the index finger to keep the sound full." },
  { title: "The middle", pattern: "middle", text: "Short, quick notes live in the middle, where the bow balances best and needs the least effort." },
  { title: "Long + short: match the speed", pattern: "longshort", text: "A half note gets the whole bow, a quarter gets half the bow. The bow speed is the same, so every note has the same weight — no accidental accents." },
  { title: "The classic mistake", pattern: "mistake", text: "Use the same amount of bow for long and short notes and the short ones travel twice as fast: they bulge out as accents. Listen for the bumps, then switch back." },
];

const STR_X = 180;
const BOW_L = 264;
const MAP_X0 = 30;
const MAP_W = 300;
const mapX = (b) => MAP_X0 + MAP_W - b * MAP_W; // frog on the right, tip on the left

function strokeAt(strokes, beatInLoop) {
  let acc = 0;
  for (let i = 0; i < strokes.length; i++) {
    const [beats] = strokes[i];
    if (beatInLoop < acc + beats) return { i, k: (beatInLoop - acc) / beats };
    acc += beats;
  }
  return { i: strokes.length - 1, k: 1 };
}
const posOf = (s, k) => {
  // constant speed with a tiny settle at each bow change
  const e = k < 0.06 ? easeInOut(k / 0.06) * 0.06 : k > 0.94 ? 0.94 + easeInOut((k - 0.94) / 0.06) * 0.06 : k;
  return s[1] + (s[2] - s[1]) * e;
};
const speedOf = (s) => Math.abs(s[2] - s[1]) / s[0];

export function DistributionScene({ data, narration }) {
  const music = useMusic();
  const [pattern, setPattern] = useState(data.pattern || "whole");
  const [bpm, setBpm] = useState(72);
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState({ i: 0, beat: -1 });
  const bowRef = useRef(null);
  const markRef = useRef(null);
  const run = useRef(null); // { t0, spb, next, starts, loopBeats }
  useEffect(() => { setPattern(data.pattern || "whole"); }, [data]);

  const strokes = PATTERNS[pattern].strokes;
  const loopBeats = strokes.reduce((a, s) => a + s[0], 0);
  const starts = strokes.reduce((a, s, i) => [...a, i ? a[i - 1] + strokes[i - 1][0] : 0], []);
  const midi = music.strings[2];

  const place = (b) => {
    bowRef.current?.setAttribute("transform", `translate(${(STR_X + b * BOW_L - BOW_L).toFixed(1)} 0)`);
    markRef.current?.setAttribute("transform", `translate(${mapX(b).toFixed(1)} 0)`);
  };
  useEffect(() => { if (!playing) place(strokes[0][1]); });

  const start = () => {
    const c = getCtx();
    run.current = { t0: c.currentTime + 0.15, spb: 60 / bpm, next: 0 };
    setPlaying(true);
  };
  const stop = () => { run.current = null; setPlaying(false); setCur({ i: 0, beat: -1 }); };
  useCleanup(stop);
  // re-anchor on tempo change so the bow doesn't jump
  useEffect(() => {
    const r = run.current;
    if (!r) return;
    const c = getCtx();
    const eb = (c.currentTime - r.t0) / r.spb;
    r.spb = 60 / bpm;
    r.t0 = c.currentTime - eb * r.spb;
  }, [bpm]);
  // pattern change → restart from its first stroke
  useEffect(() => { if (run.current) { const c = getCtx(); run.current = { t0: c.currentTime + 0.1, spb: 60 / bpm, next: 0 }; } }, [pattern]);

  useFrame(() => {
    const r = run.current;
    if (!r) return;
    const c = getCtx();
    while (r.t0 + r.next * r.spb < c.currentTime + 0.25) {
      const at = r.t0 + r.next * r.spb;
      const inLoop = r.next % loopBeats;
      playClick(c, c.destination, at, inLoop === 0 ? "sam" : "beat");
      const si = starts.indexOf(inLoop);
      if (si >= 0) {
        const s = strokes[si];
        const vel = 0.08 + 0.28 * Math.min(1, speedOf(s) / 0.5);
        playVoice(getBus(), midiToHz(midi), at, s[0] * r.spb * 0.97, vel);
      }
      r.next++;
    }
    const eb = (c.currentTime - r.t0) / r.spb;
    if (eb < 0) { place(strokes[0][1]); return; }
    const inLoop = eb % loopBeats;
    const { i, k } = strokeAt(strokes, inLoop);
    place(posOf(strokes[i], k));
    const beat = Math.floor(inLoop);
    if (beat !== cur.beat || i !== cur.i) setCur({ i, beat });
  }, playing);

  const s = strokes[cur.i] || strokes[0];
  const down = s[2] > s[1];
  const spd = speedOf(s);
  const lo = Math.min(s[1], s[2]);
  const hi = Math.max(s[1], s[2]);

  return (
    <>
      <div className="vis-stage">
        <svg viewBox="0 0 360 220" className="vis-svg" role="img" aria-label="bow distribution">
          <defs>
            <linearGradient id="bd-stick" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#a0522d" /><stop offset="1" stopColor="#5b2a12" /></linearGradient>
          </defs>
          {/* string + bow (top view) */}
          <line x1={STR_X} y1="6" x2={STR_X} y2="112" className="vis-string" />
          <g ref={bowRef}>
            <path d={`M0,50 L${BOW_L},44`} stroke="url(#bd-stick)" strokeWidth="6" strokeLinecap="round" />
            <rect x="2" y="54" width={BOW_L - 26} height="9" rx="2" fill="#f5f0e1" />
            {[0.12, 0.33, 0.5, 0.67, 0.88].map((m) => <line key={m} x1={BOW_L - m * BOW_L} x2={BOW_L - m * BOW_L} y1="54" y2="63" stroke="var(--accent)" strokeWidth={m === 0.5 ? 2 : 1} opacity="0.7" />)}
            <path d={`M${BOW_L - 30},45 L${BOW_L - 2},44 L${BOW_L - 2},66 C${BOW_L - 10},72 ${BOW_L - 24},70 ${BOW_L - 30},64 Z`} fill="#1c1917" />
            <circle cx={BOW_L - 16} cy="58" r="3" fill="#e0e7ff" />
            <path d="M0,50 L-4,48 L-2,64 L4,63 Z" fill="#e7e5e4" />
          </g>
          <text x={STR_X + 14} y="30" className="vis-big" style={{ fontFamily: "var(--music), var(--sans)" }}>{down ? "⊓" : "∨"}</text>
          <text x={STR_X + 40} y="28" className="vis-lbl strong">{down ? "down-bow" : "up-bow"}</text>
          <text x={STR_X - 14} y="30" className="vis-lbl" textAnchor="end">{playing ? s[3] : PATTERNS[pattern].name}</text>

          {/* bow map */}
          <g>
            <text x={MAP_X0} y="128" className="vis-lbl">tip</text>
            <text x={MAP_X0 + MAP_W} y="128" className="vis-lbl" textAnchor="end">frog</text>
            <rect x={MAP_X0} y="134" width={MAP_W / 2} height="14" rx="4" fill="hsl(200 70% 55% / 0.18)" />
            <rect x={MAP_X0 + MAP_W / 2} y="134" width={MAP_W / 2} height="14" rx="4" fill="hsl(25 85% 55% / 0.2)" />
            <text x={MAP_X0 + MAP_W / 4} y="145" className="vis-lbl" textAnchor="middle">upper half (UH)</text>
            <text x={MAP_X0 + (3 * MAP_W) / 4} y="145" className="vis-lbl" textAnchor="middle">lower half (LH)</text>
            {[["tip", 0.88, 1], ["middle (M)", 0.36, 0.64], ["frog", 0, 0.12]].map(([n, a, b]) => (
              <g key={n}>
                <rect x={mapX(b)} y="152" width={(b - a) * MAP_W} height="14" rx="4" fill="var(--line-2)" />
                <text x={(mapX(a) + mapX(b)) / 2} y="163" className="vis-lbl" textAnchor="middle">{n}</text>
              </g>
            ))}
            <rect x={mapX(hi)} y="131" width={(hi - lo) * MAP_W} height="38" rx="6" fill="var(--accent)" opacity="0.16" stroke="var(--accent)" strokeDasharray="3 3" style={{ transition: "all .3s ease" }} />
            <g ref={markRef}><line y1="128" y2="172" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" /><circle cy="128" r="4" fill="var(--accent)" /></g>
          </g>

          {/* beats + speed */}
          <g transform="translate(30 186)">
            {Array.from({ length: loopBeats }, (_, b) => (
              <circle key={b} cx={b * (Math.min(150, 18 * loopBeats) / loopBeats) + 6} cy="8" r="5"
                fill={playing && b === cur.beat ? "var(--accent)" : starts.includes(b) ? "var(--ink-2)" : "var(--line-2)"} />
            ))}
            <text x="0" y="30" className="vis-lbl">beats</text>
            <text x="190" y="12" className="vis-lbl">bow speed</text>
            <rect x="190" y="18" width="110" height="10" rx="5" fill="var(--line)" />
            <rect x="190" y="18" width={Math.min(110, (spd / 0.5) * 110)} height="10" rx="5"
              fill={pattern === "mistake" && s[0] === 1 ? "var(--danger)" : "var(--accent)"} style={{ transition: "width .2s ease" }} />
          </g>
        </svg>
      </div>
      {narration}
      <div className="card stack-sm vis-controls">
        <Chips value={pattern} onChange={setPattern} options={Object.entries(PATTERNS).map(([k, v]) => [k, v.name])} />
        <Slider label="Tempo" value={bpm} min={40} max={120} step={1} onChange={setBpm} format={(v) => `${v} BPM`} />
        <div className="row between wrap">
          <PlayBtn on={playing} onClick={playing ? stop : start} label="Play with click" />
          <span className="small muted">{loopBeats} beats per loop · open {noteLabel(midi, music.saMidi, music.notation)} string</span>
        </div>
        <p className="small muted" style={{ margin: 0 }}>Each note's loudness follows its bow speed, so uneven distribution is audible as bumps.</p>
      </div>
    </>
  );
}
