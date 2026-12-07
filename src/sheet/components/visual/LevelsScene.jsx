// String levels & crossings: end-on view of the arched bridge, the bow
// rotating to each of the 7 levels (4 strings + 3 double stops), an elbow
// height gauge, and crossing patterns that move early and small.

import React, { useEffect, useRef, useState } from "react";
import { getCtx, getBus, playVoice, playMidi } from "../../lib/audio.js";
import { midiToHz } from "../../lib/notation.js";
import { playClick } from "../../../audio/tabla.js";
import { Chips } from "../ui.jsx";
import { useFrame, useMusic, noteLabel, Slider, PlayBtn, useCleanup, easeInOut, useTween } from "./kit.jsx";

const LEVELS = [
  { id: "G", ang: -33, s: [0] }, { id: "GD", ang: -22, s: [0, 1] }, { id: "D", ang: -11, s: [1] },
  { id: "DA", ang: 0, s: [1, 2] }, { id: "A", ang: 11, s: [2] }, { id: "AE", ang: 22, s: [2, 3] }, { id: "E", ang: 33, s: [3] },
];
const L = Object.fromEntries(LEVELS.map((l, i) => [l.id, i]));
// [levelIndex, beats]
const PATTERNS = {
  singles: { name: "4 levels", seq: [["G", 2], ["D", 2], ["A", 2], ["E", 2], ["A", 2], ["D", 2]] },
  doubles: { name: "Double stops", seq: [["GD", 2], ["DA", 2], ["AE", 2], ["DA", 2]] },
  tour: { name: "All 7 levels", seq: [["G", 2], ["GD", 2], ["D", 2], ["DA", 2], ["A", 2], ["AE", 2], ["E", 2], ["AE", 2], ["A", 2], ["DA", 2], ["D", 2], ["GD", 2]] },
  cross: { name: "D–A crossing", seq: [["D", 1], ["A", 1], ["D", 1], ["A", 1]] },
  arp: { name: "Arpeggio", seq: [["G", 1], ["D", 1], ["A", 1], ["E", 1], ["A", 1], ["D", 1]] },
};

export const steps = [
  { title: "An arched bridge", pattern: null, level: "DA", text: "The bridge is arched so the bow can play one string at a time. Each string has its own bow angle — its level. Tap a string or a level on the gauge to try it." },
  { title: "Four string levels", pattern: "singles", text: "G, D, A, E: four angles. Settle the bow's weight into each one, and the neighbouring strings stay silent." },
  { title: "Three double-stop levels", pattern: "doubles", text: "Halfway between two strings the bow rests on both at once. That's a double stop: seven levels in total." },
  { title: "Lead with the upper arm", pattern: "tour", text: "The whole arm changes height: high elbow for the G string, low for the E. The hand and wrist follow, staying relaxed." },
  { title: "Cross early, cross small", pattern: "cross", bpm: 96, text: "Arrive at the new level just before its note, using the smallest motion that works. Late, big crossings make bumps and stray notes." },
  { title: "Arpeggio", pattern: "arp", text: "G–D–A–E and back: one smooth, rolling arm motion, like a wave. Keep the bow on the string; only the angle changes." },
];

const CX = 150;
const CY = 215;
const R = 110;
const STR_ANG = [-33, -11, 11, 33];
const rad = (d) => (d * Math.PI) / 180;
const onArc = (deg, r = R) => [CX + r * Math.sin(rad(deg)), CY - r * Math.cos(rad(deg))];
const GAUGE_X = 338;
const gaugeY = (i) => 38 + i * 26;

function angleAt(seq, beat) {
  // hold each level, then move in the last 30% of the previous note ("prepare early")
  let acc = 0;
  for (let i = 0; i < seq.length; i++) {
    const [lv, beats] = seq[i];
    if (beat < acc + beats) {
      const k = (beat - acc) / beats;
      const here = LEVELS[L[lv]].ang;
      const nxt = LEVELS[L[seq[(i + 1) % seq.length][0]]].ang;
      const m = k < 0.68 ? 0 : k > 0.95 ? 1 : easeInOut((k - 0.68) / 0.27);
      return { ang: here + (nxt - here) * m, i };
    }
    acc += beats;
  }
  return { ang: LEVELS[L[seq[0][0]]].ang, i: 0 };
}

export function LevelsScene({ data, narration }) {
  const music = useMusic();
  const [pattern, setPattern] = useState(data.pattern || "singles");
  const [level, setLevel] = useState(L[data.level || "DA"]);
  const [bpm, setBpm] = useState(72);
  const [playing, setPlaying] = useState(false);
  const [noteIdx, setNoteIdx] = useState(0);
  const run = useRef(null);
  const bowRef = useRef(null);
  const armRef = useRef(null);
  const elbowRef = useRef(null);
  const staticAng = useTween(LEVELS[level].ang, 350);

  useEffect(() => {
    if (data.pattern) setPattern(data.pattern);
    if (data.level) setLevel(L[data.level]);
    if (data.bpm) setBpm(data.bpm);
  }, [data]);

  const seq = PATTERNS[pattern].seq;
  const loopBeats = seq.reduce((a, s) => a + s[1], 0);
  const starts = seq.reduce((a, s, i) => [...a, i ? a[i - 1] + seq[i - 1][1] : 0], []);

  const draw = (ang) => {
    const [px, py] = onArc(ang, R + 4);
    bowRef.current?.setAttribute("transform", `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${ang.toFixed(2)})`);
    const d = [Math.cos(rad(ang)), Math.sin(rad(ang))];
    const hx = px + 118 * d[0];
    const hy = py + 118 * d[1];
    const ey = 38 + ((ang + 33) / 66) * 156;
    armRef.current?.setAttribute("d", `M${hx.toFixed(1)},${(hy - 6).toFixed(1)} L${GAUGE_X},${ey.toFixed(1)}`);
    elbowRef.current?.setAttribute("transform", `translate(${GAUGE_X} ${ey.toFixed(1)})`);
  };
  useEffect(() => { if (!playing) draw(staticAng); });

  const start = () => {
    run.current = { t0: getCtx().currentTime + 0.15, spb: 60 / bpm, next: 0 };
    setPlaying(true);
  };
  const stop = () => { run.current = null; setPlaying(false); };
  useCleanup(stop);
  useEffect(() => {
    const r = run.current;
    if (!r) return;
    const c = getCtx();
    const eb = (c.currentTime - r.t0) / r.spb;
    r.spb = 60 / bpm;
    r.t0 = c.currentTime - eb * r.spb;
  }, [bpm]);
  useEffect(() => { if (run.current) run.current = { t0: getCtx().currentTime + 0.1, spb: 60 / bpm, next: 0 }; }, [pattern]);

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
        const [lv, beats] = seq[si];
        LEVELS[L[lv]].s.forEach((sIdx) => playVoice(getBus(), midiToHz(music.strings[sIdx]), at, beats * r.spb * 0.95, 0.17));
      }
      r.next++;
    }
    const eb = (c.currentTime - r.t0) / r.spb;
    const { ang, i } = angleAt(seq, Math.max(0, eb) % loopBeats);
    draw(ang);
    if (i !== noteIdx) setNoteIdx(i);
  }, playing);

  const activeLevel = playing ? L[seq[noteIdx][0]] : level;
  const lv = LEVELS[activeLevel];
  const pick = (i) => {
    if (playing) stop();
    setLevel(i);
    LEVELS[i].s.forEach((sIdx) => playMidi(music.strings[sIdx], 0.9));
  };
  const strLabel = (i) => noteLabel(music.strings[i], music.saMidi, music.notation === "both" ? "western" : music.notation).replace(/-?\d+$/, "");

  return (
    <>
      <div className="vis-stage">
        <svg viewBox="0 0 360 220" className="vis-svg" role="img" aria-label="string levels">
          {/* faint planes for all 7 levels */}
          {LEVELS.map((l, i) => {
            const [px, py] = onArc(l.ang, R + 4);
            return <g key={l.id} transform={`translate(${px} ${py}) rotate(${l.ang})`}><line x1="-120" x2="96" y1="0" y2="0" stroke={i === activeLevel ? "var(--accent)" : "var(--line-2)"} strokeDasharray="3 5" strokeWidth="1" /></g>;
          })}
          {/* bridge (end view) */}
          <path d="M79,131 A108,108 0 0 1 221,131 L214,170 L208,205 L192,205 L188,190 Q150,176 112,190 L108,205 L92,205 L86,170 Z" fill="#fde68a" stroke="#92400e" strokeWidth="1.5" />
          <circle cx="150" cy="160" r="7" fill="var(--bg-2)" />
          <line x1="20" y1="206" x2="300" y2="206" stroke="#b45309" strokeWidth="4" strokeLinecap="round" />
          {/* strings */}
          {STR_ANG.map((a, i) => {
            const [x, y] = onArc(a, R);
            const on = lv.s.includes(i);
            return (
              <g key={i} className="vis-tap" onClick={() => pick(L[["G", "D", "A", "E"][i]])}>
                <circle cx={x} cy={y} r="16" fill="transparent" />
                <circle cx={x} cy={y} r={4.6 - i * 0.6} fill={on ? "var(--accent)" : "var(--ink)"} />
                {on && <circle cx={x} cy={y} r="9" fill="none" stroke="var(--accent)" strokeWidth="1.5" opacity="0.6" />}
                <text x={x} y={y + 26} className={`vis-lbl ${on ? "hot" : ""}`} textAnchor="middle">{strLabel(i)}</text>
              </g>
            );
          })}
          {/* bow */}
          <g ref={bowRef}>
            <line x1="-150" x2="118" y1="0" y2="0" stroke="#f5f0e1" strokeWidth="5" strokeLinecap="round" />
            <line x1="-150" x2="112" y1="-8" y2="-8" stroke="#8a4520" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M96,-10 L120,-10 L120,4 C114,10 102,10 96,4 Z" fill="#1c1917" />
          </g>
          {/* arm → elbow gauge */}
          <path ref={armRef} d="M0,0" stroke="#ebb894" strokeWidth="9" strokeLinecap="round" opacity="0.85" />
          <line x1={GAUGE_X} x2={GAUGE_X} y1={gaugeY(0)} y2={gaugeY(6)} stroke="var(--line-2)" strokeWidth="3" strokeLinecap="round" />
          {LEVELS.map((l, i) => (
            <g key={l.id} className="vis-tap" onClick={() => pick(i)}>
              <rect x={GAUGE_X - 34} y={gaugeY(i) - 10} width="56" height="20" fill="transparent" />
              <circle cx={GAUGE_X} cy={gaugeY(i)} r={i % 2 ? 2.5 : 3.5} fill={i === activeLevel ? "var(--accent)" : "var(--muted)"} />
              <text x={GAUGE_X - 12} y={gaugeY(i) + 3.5} className={`vis-lbl ${i === activeLevel ? "hot" : ""}`} textAnchor="end">
                {l.s.map(strLabel).join("+")}
              </text>
            </g>
          ))}
          <g ref={elbowRef}><circle r="8" fill="#ebb894" stroke="#b98463" strokeWidth="1.5" /></g>
          <text x={GAUGE_X} y="16" className="vis-lbl" textAnchor="middle">elbow</text>
          <text x="10" y="18" className="vis-mid">{lv.s.length > 1 ? "Double stop" : "Single string"} · {lv.s.map(strLabel).join(" + ")}</text>
        </svg>
      </div>
      {narration}
      <div className="card stack-sm vis-controls">
        <Chips value={pattern} onChange={(p) => { setPattern(p); }} options={Object.entries(PATTERNS).map(([k, v]) => [k, v.name])} />
        <Slider label="Tempo" value={bpm} min={40} max={140} step={1} onChange={setBpm} format={(v) => `${v} BPM`} />
        <div className="row between wrap">
          <PlayBtn on={playing} onClick={playing ? stop : start} label="Play pattern" />
          <span className="small muted">Tap a string or a gauge level to hear it</span>
        </div>
      </div>
    </>
  );
}
