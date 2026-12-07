// Left-hand frame & finger patterns: a fingerboard with tapes, the four
// fingers placed per pattern on the chosen string, half/whole-step markers,
// and an animated scale that keeps fingers down going up.

import React, { useEffect, useRef, useState } from "react";
import { getCtx, playMidi } from "../../lib/audio.js";
import { useSound } from "../../lib/useSound.js";
import { midiToHz } from "../../lib/notation.js";
import { Chips, Seg } from "../ui.jsx";
import { useMusic, noteLabel, Slider, PlayBtn, useCleanup, useFrame } from "./kit.jsx";

const PATTERNS = {
  p23: { name: "2–3 together", semis: [2, 4, 5, 7] },
  p12: { name: "1–2 together", semis: [2, 3, 5, 7] },
  p34: { name: "3–4 together", semis: [2, 4, 6, 7] },
  p01: { name: "0–1 together", semis: [1, 3, 5, 7] },
  bhairav: { name: "Bhairav  S r G m", semis: [1, 4, 5, 7] },
};

export const steps = [
  { title: "The frame", pattern: "p23", frame: true, text: "Your hand forms a frame: the 1st finger a whole step above the open string, the 4th finger a perfect fourth above the 1st — exactly the next string's open note. “Check the frame” plays both: they should ring as one." },
  { title: "2–3 together", pattern: "p23", text: "The 2nd and 3rd fingers touch (a half step). On the Sa string this gives S R G m — the major, Bilawal shape." },
  { title: "1–2 together", pattern: "p12", text: "The 2nd finger moves back to touch the 1st: low 2. S R g m — the komal ga shape you hear in Kafi." },
  { title: "3–4 together", pattern: "p34", text: "The 3rd finger stretches up to touch the 4th: S R G M, with tivra Ma, the colour of Yaman." },
  { title: "0–1 together", pattern: "p01", text: "The 1st finger slides back toward the nut, a half step above the open string: S r g m." },
  { title: "The Bhairav shape", pattern: "bhairav", text: "Low 1st, high 2nd: a wide gap between them. S r G m — the sound of Bhairav. The frame stays put; only the fingers move." },
  { title: "Fingers stay down", pattern: "p23", play: true, text: "Going up, leave each finger on the string; coming down, lift one at a time. Less motion, steadier frame, better intonation. Press “Play the pattern”." },
];

const NUT = 40;
const LPX = 872; // string length in px, so the 4th finger (7 semitones) lands near the right edge
const xAt = (n) => NUT + LPX * (1 - Math.pow(2, -n / 12));
const rowY = (si) => 54 + (3 - si) * 34; // E at the top, G at the bottom
const FCOL = ["", "var(--info)", "var(--good)", "var(--accent)", "#c084fc"];
const SEQ = [0, 1, 2, 3, 4, 3, 2, 1, 0];

export function FrameScene({ data, narration }) {
  const music = useMusic();
  const [pattern, setPattern] = useState(data.pattern || "p23");
  const [str, setStr] = useState(1);
  const [bpm, setBpm] = useState(80);
  const [placed, setPlaced] = useState(4); // how many fingers are down (0..4)
  const [cur, setCur] = useState(-1); // sounding finger (0 = open)
  const [playing, setPlaying] = useState(false);
  const [ring, setRing] = useState(false);
  const run = useRef(null);
  useEffect(() => { setPattern(data.pattern || "p23"); setPlaced(4); setCur(-1); }, [data]);

  const semis = PATTERNS[pattern].semis;
  const open = music.strings[str];
  const midiOf = (f) => open + (f === 0 ? 0 : semis[f - 1]);
  const label = (m) => noteLabel(m, music.saMidi, music.notation === "both" ? "sargam" : music.notation);
  const west = (m) => noteLabel(m, music.saMidi, "western").replace(/-?\d+$/, "");

  const snd = useSound();
  const stop = () => { run.current = null; snd.stop(); setPlaying(false); setCur(-1); setPlaced(4); };
  useCleanup(stop);
  const playScale = () => {
    const c = getCtx();
    const g = snd.fresh();
    const spb = 60 / bpm;
    const t0 = c.currentTime + 0.12;
    SEQ.forEach((f, i) => g.voice(midiToHz(midiOf(f)), t0 + i * spb, spb * 0.92, 0.2));
    run.current = { t0, spb };
    setPlaying(true);
  };
  useFrame(() => {
    const r = run.current;
    if (!r) return;
    const i = Math.floor((getCtx().currentTime - r.t0) / r.spb);
    if (i >= SEQ.length) { stop(); return; }
    const f = i < 0 ? -1 : SEQ[i];
    // up the scale every finger stays down; coming down, the one just played is the highest still down
    if (f !== cur) setCur(f);
    if (Math.max(0, f) !== placed) setPlaced(Math.max(0, f));
  }, playing);

  const checkFrame = () => {
    if (str >= 3) return;
    const c = getCtx();
    const g = snd.fresh();
    const t = c.currentTime + 0.05;
    const f4 = midiOf(4);
    const nextOpen = music.strings[str + 1];
    g.voice(midiToHz(f4), t, 0.7, 0.2);
    g.voice(midiToHz(nextOpen), t + 0.8, 0.7, 0.2);
    g.voice(midiToHz(f4), t + 1.6, 1.2, 0.16);
    g.voice(midiToHz(nextOpen), t + 1.6, 1.2, 0.16);
    setRing(true);
    setTimeout(() => setRing(false), 2900);
  };

  const y = rowY(str);
  const shownFingers = playing ? placed : 4;
  return (
    <>
      <div className="vis-stage">
        <svg viewBox="0 0 360 220" className="vis-svg" role="img" aria-label="left-hand finger pattern">
          <defs>
            <linearGradient id="fr-eb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2a2622" /><stop offset="1" stopColor="#0f0d0b" /></linearGradient>
          </defs>
          <path d={`M${NUT},30 L352,26 L352,176 L${NUT},172 Z`} fill="url(#fr-eb)" />
          <rect x={NUT - 7} y="28" width="7" height="146" rx="2" fill="#e7e5e4" />
          <text x={NUT - 4} y="190" className="vis-lbl" textAnchor="middle">nut</text>
          {/* tapes */}
          {[2, 4, 5, 7].map((n) => <rect key={n} x={xAt(n) - 2} y="29" width="4" height="146" fill="#fef3c7" opacity="0.22" />)}
          <text x={xAt(2)} y="20" className="vis-lbl" textAnchor="middle">tapes</text>
          {/* semitone grid on the active string */}
          {Array.from({ length: 8 }, (_, n) => (
            <g key={n} className="vis-tap" onClick={() => playMidi(open + n, 0.6)}>
              <rect x={xAt(n) - 16} y={y - 15} width="32" height="30" fill="transparent" />
              <line x1={xAt(n)} x2={xAt(n)} y1={y - 5} y2={y + 5} stroke="#a8a29e" strokeWidth="1" opacity="0.6" />
            </g>
          ))}
          {/* strings */}
          {music.strings.map((m, si) => (
            <g key={si} className="vis-tap" onClick={() => setStr(si)}>
              <rect x="0" y={rowY(si) - 15} width={NUT - 8} height="30" fill="transparent" />
              <line x1={NUT} x2="352" y1={rowY(si)} y2={rowY(si)} stroke={si === str ? "#f5f5f4" : "#a8a29e"} strokeWidth={1 + (3 - si) * 0.25 + (si === str ? 0.6 : 0)} opacity={si === str ? 1 : 0.55} />
              <text x="4" y={rowY(si) + 4} className={`vis-lbl ${si === str ? "hot" : ""}`}>{west(m)}</text>
            </g>
          ))}
          {/* step markers between fingers */}
          {[0, 1, 2, 3].map((k) => {
            const a = k === 0 ? 0 : semis[k - 1];
            const b = semis[k];
            const half = b - a === 1;
            const x = (xAt(a) + xAt(b)) / 2;
            return (
              <g key={k}>
                <text x={x} y={y - 22} className={`vis-lbl ${half ? "hot" : ""}`} textAnchor="middle">{half ? "½ · together" : b - a === 3 ? "1½" : "1"}</text>
                {half && <path d={`M${xAt(a) + 8},${y - 13} Q${x},${y - 20} ${xAt(b) - 8},${y - 13}`} fill="none" stroke="var(--accent)" strokeWidth="1.5" />}
              </g>
            );
          })}
          {/* frame bracket */}
          {data.frame && (
            <g>
              <path d={`M${xAt(semis[0])},${y + 34} v6 H${xAt(semis[3])} v-6`} fill="none" stroke="var(--info)" strokeWidth="1.5" />
              <text x={(xAt(semis[0]) + xAt(semis[3])) / 2} y={y + 52} className="vis-lbl" textAnchor="middle" style={{ fill: "var(--info)" }}>frame: 1st → 4th = perfect 4th</text>
            </g>
          )}
          {ring && str < 3 && (
            <g>
              <circle cx={xAt(7)} cy={y} r="18" fill="none" stroke="var(--good)" strokeWidth="2" className="vis-spot-ring" />
              <line x1={NUT} x2="352" y1={rowY(str + 1)} y2={rowY(str + 1)} stroke="var(--good)" strokeWidth="2.5" opacity="0.8" />
            </g>
          )}
          {/* fingers */}
          {[1, 2, 3, 4].map((f) => {
            const down = f <= shownFingers;
            const x = xAt(semis[f - 1]);
            const sounding = cur === f;
            return (
              <g key={f} className="vis-tap" onClick={() => playMidi(midiOf(f), 0.7)}
                style={{ transform: `translate(${x}px, ${down ? y : y - 30}px)`, transition: "transform .22s cubic-bezier(.3,1.4,.5,1)" }}>
                <circle r={sounding ? 14 : 11.5} fill={FCOL[f]} opacity={down ? 1 : 0.28} stroke={sounding ? "#fff" : "none"} strokeWidth="2" style={{ transition: "r .15s ease" }} />
                <text y="4.5" textAnchor="middle" style={{ fontSize: 12, fontWeight: 900, fill: "#10131c" }}>{f}</text>
                {down && <text y="29" textAnchor="middle" className="vis-lbl strong" style={{ fill: "#f5f5f4", fontSize: 11 }}>{label(midiOf(f))}</text>}
              </g>
            );
          })}
          <text x={NUT + 8} y={y + 29} className="vis-lbl strong" style={{ fill: cur === 0 ? "var(--accent)" : "#d6d3d1", fontSize: 11 }}>{label(open)}</text>
          <text x="352" y="206" className="vis-lbl" textAnchor="end">{PATTERNS[pattern].name} · on the {west(open)} string</text>
        </svg>
      </div>
      {narration}
      <div className="card stack-sm vis-controls">
        <Chips value={pattern} onChange={setPattern} options={Object.entries(PATTERNS).map(([k, v]) => [k, v.name])} />
        <div className="row between wrap">
          <span className="small" style={{ fontWeight: 800 }}>String</span>
          <Seg value={str} onChange={setStr} options={music.strings.map((m, i) => [i, west(m)])} />
        </div>
        <Slider label="Tempo" value={bpm} min={50} max={140} step={1} onChange={setBpm} format={(v) => `${v} BPM`} />
        <div className="row wrap" style={{ gap: 8 }}>
          <PlayBtn on={playing} onClick={playing ? stop : playScale} label="Play the pattern" />
          <button className="btn small" onClick={checkFrame} disabled={str >= 3}>Check the frame</button>
        </div>
        <p className="small muted" style={{ margin: 0 }}>Tap any finger or spot on the string to hear it. Labels follow your Sa and notation setting.</p>
      </div>
    </>
  );
}
