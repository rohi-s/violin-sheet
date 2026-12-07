// Vibrato: a fingertip rocking back toward the scroll, linked to a scrolling
// pitch trace that dips below the note and returns. Free mode (rate/width) and
// rhythmic mode (1–4 rocks per click) with audible synth vibrato.

import React, { useEffect, useRef, useState } from "react";
import { getCtx, createLiveVoice } from "../../lib/audio.js";
import { midiToHz } from "../../lib/notation.js";
import { playClick } from "../../../audio/tabla.js";
import { Seg } from "../ui.jsx";
import { useFrame, useReducedMotion, useMusic, noteLabel, Slider, PlayBtn, useCleanup, Spot } from "./kit.jsx";

export const steps = [
  { title: "What vibrato is", mode: "free", rate: 5.5, width: 35, text: "Vibrato is a regular wobble in pitch that makes a note sing. The finger rocks on its pad; the pitch dips and comes back. Press Play to hear it." },
  { title: "Rock back from the note", mode: "free", rate: 4.5, width: 40, spot: "target", text: "Roll the finger back toward the scroll and return. The pitch dips below the note and comes back up to it — never above it, or the note sounds sharp." },
  { title: "Start slow, in rhythm", mode: "rhythm", perBeat: 1, bpm: 60, width: 45, text: "Begin with one slow, exaggerated rock per click: wide and even. This builds the motion before it becomes automatic. Play along on your violin." },
  { title: "Then 2, 3, 4 per click", mode: "rhythm", perBeat: 2, bpm: 60, width: 40, text: "Double up: two rocks per click, then three, then four. Move on only when the motion stays even and relaxed." },
  { title: "Speed and width", mode: "free", rate: 6.2, width: 22, text: "Narrow and fast sounds nervous; wide and slow sounds wobbly. Most players settle around 5–7 rocks a second at a moderate width, then vary it for expression." },
  { title: "Loose thumb, free wrist", mode: "free", rate: 5.5, width: 35, spot: "thumb", text: "Tension kills vibrato. The thumb stays soft against the neck and the base of the finger never squeezes. If it locks up, stop and shake the hand out." },
];

const K = [78, 146]; // fingertip contact on the string
const yc = (c) => 70 - 1.6 * c; // cents → y in the trace panel
const N = 150; // samples in the still picture
const WINDOW = 1.4; // seconds of pitch history shown while animating

export function VibratoScene({ data, narration }) {
  const reduce = useReducedMotion();
  const music = useMusic();
  const [mode, setMode] = useState("free");
  const [rate, setRate] = useState(5.5);
  const [width, setWidth] = useState(35);
  const [perBeat, setPerBeat] = useState(1);
  const [bpm, setBpm] = useState(60);
  const [hear, setHear] = useState("both");
  const [animating, setAnimating] = useState(true);
  const [sounding, setSounding] = useState(false);
  const voice = useRef(null);
  const audio = useRef(null); // { tStart, f, nextBeat, spb }
  const phase = useRef(0);
  const hist = useRef([]);
  const clockT = useRef(0);
  const fingerRef = useRef(null);
  const traceRef = useRef(null);
  const dotRef = useRef(null);

  useEffect(() => {
    setMode(data.mode);
    if (data.rate) setRate(data.rate);
    if (data.width) setWidth(data.width);
    if (data.perBeat) setPerBeat(data.perBeat);
    if (data.bpm) setBpm(data.bpm);
  }, [data]);
  useEffect(() => { if (reduce) setAnimating(false); }, [reduce]);

  const midi = music.strings[2] + 5; // 3rd finger on the 3rd string
  const f = mode === "rhythm" ? (perBeat * bpm) / 60 : rate;
  const thetaMax = 6 + 0.25 * width;

  const stopAudio = () => { voice.current?.stop(); voice.current = null; audio.current = null; setSounding(false); };
  useCleanup(stopAudio);
  const startAudio = () => {
    const c = getCtx();
    if (hear !== "click") {
      voice.current = createLiveVoice({ freq: midiToHz(midi), level: 0.16 });
      voice.current.set({ vibRate: f, vibWidth: width, vibBelow: true, cutoff: midiToHz(midi) * 6 });
    }
    // the voice's LFO starts now with sin = 0; the pitch is back on the note when sin = 1
    const tStart = c.currentTime;
    audio.current = { tStart, nextBeat: 0, spb: 60 / bpm, f };
    phase.current = 0;
    setSounding(true);
  };
  // live changes: free mode just retunes; rhythmic changes restart so clicks stay locked
  useEffect(() => { voice.current?.set({ vibWidth: width }); }, [width]);
  useEffect(() => {
    if (!sounding) return;
    if (mode === "free") { voice.current?.set({ vibRate: rate }); if (audio.current) audio.current.f = rate; }
    else { stopAudio(); setTimeout(startAudio, 30); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, rate, perBeat, bpm, hear]);

  const drawStatic = (cents) => {
    const a = (cents / Math.max(1, width)) * thetaMax;
    fingerRef.current?.setAttribute("transform", `rotate(${a.toFixed(2)} ${K[0]} ${K[1]})`);
    dotRef.current?.setAttribute("cy", yc(cents).toFixed(1));
  };
  useEffect(() => {
    if (!animating && !sounding) {
      // a still picture of two cycles
      const pts = Array.from({ length: N }, (_, i) => -width / 2 + (width / 2) * Math.sin((i / N) * 4 * Math.PI));
      traceRef.current?.setAttribute("d", pts.map((c, i) => `${i ? "L" : "M"}${(172 + (i / (N - 1)) * 178).toFixed(1)},${yc(c).toFixed(1)}`).join(""));
      drawStatic(-width / 2);
    }
  });

  useFrame((t, dt) => {
    const c = getCtx;
    let ph;
    const a = audio.current;
    if (a && mode === "rhythm") {
      const ctx = c();
      ph = 2 * Math.PI * a.f * (ctx.currentTime - a.tStart);
      const first = a.tStart + 0.25 / a.f;
      while (first + a.nextBeat * a.spb < ctx.currentTime + 0.2) {
        playClick(ctx, ctx.destination, first + a.nextBeat * a.spb, a.nextBeat % 4 === 0 ? "sam" : "beat");
        a.nextBeat++;
      }
    } else {
      phase.current += 2 * Math.PI * f * dt;
      ph = phase.current;
    }
    const cents = -width / 2 + (width / 2) * Math.sin(ph);
    // a fixed time window, so the picture is the same at 60 or 120 Hz
    clockT.current += dt;
    const now = clockT.current;
    const h = hist.current;
    h.push([now, cents]);
    while (h.length && now - h[0][0] > WINDOW) h.shift();
    traceRef.current?.setAttribute("d", h.map(([ti, cv], i) => `${i ? "L" : "M"}${(350 - ((now - ti) / WINDOW) * 178).toFixed(1)},${yc(cv).toFixed(1)}`).join(""));
    drawStatic(cents);
  }, animating || sounding);

  const note = noteLabel(midi, music.saMidi, music.notation);
  return (
    <>
      <div className="vis-stage">
        <svg viewBox="0 0 360 220" className="vis-svg" role="img" aria-label="vibrato motion and pitch">
          {/* finger on the string (side view) */}
          <rect x="6" y="150" width="150" height="10" rx="3" fill="#1c1917" />
          <line x1="6" y1="146" x2="156" y2="146" stroke="#d6d3d1" strokeWidth="1.6" />
          <path d="M101,167 L113,188 L138,230" fill="none" stroke="#b98463" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M101,167 L113,188 L138,230" fill="none" stroke="#ebb894" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M97,170 l3,-6" stroke="#f6d2b8" strokeWidth="4" strokeLinecap="round" />
          <g ref={fingerRef}>
            <path d="M134,86 L148,48 L152,-10" fill="none" stroke="#b98463" strokeWidth="37" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M134,86 L148,48 L152,-10" fill="none" stroke="#ebb894" strokeWidth="34" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M78,146 L88,118 L110,96 L140,84" fill="none" stroke="#b98463" strokeWidth="19" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M78,146 L88,118 L110,96 L140,84" fill="none" stroke="#ebb894" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M85,136 l5,-12" stroke="#f6d2b8" strokeWidth="5" strokeLinecap="round" />
          </g>
          <circle cx={K[0]} cy={K[1]} r="3" fill="var(--accent)" />
          <path d="M60,96 A40,40 0 0 1 96,70" fill="none" stroke="var(--accent)" strokeWidth="1.8" markerStart="url(#vb-arr)" />
          <defs>
            <marker id="vb-arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" /></marker>
          </defs>
          <text x="22" y="92" className="vis-lbl hot">rock back</text>
          <text x="6" y="176" className="vis-lbl">← scroll</text>
          <text x="158" y="176" className="vis-lbl" textAnchor="end">bridge →</text>
          {data.spot === "thumb" && <Spot x={100} y={170} r={16} />}

          {/* pitch trace */}
          <rect x="166" y="22" width="188" height="170" rx="10" fill="var(--bg)" stroke="var(--line-2)" />
          <rect x="168" y={yc(0)} width="184" height={1.6 * width} fill="var(--accent)" opacity="0.1" style={{ transition: "height .2s ease" }} />
          {[20, -20, -40, -60].map((cv) => (
            <g key={cv}>
              <line x1="168" x2="352" y1={yc(cv)} y2={yc(cv)} stroke="var(--line)" />
              <text x="172" y={yc(cv) - 2} className="vis-lbl" style={{ fontSize: 8 }}>{cv > 0 ? `+${cv}` : cv}¢</text>
            </g>
          ))}
          <line x1="168" x2="352" y1={yc(0)} y2={yc(0)} stroke="var(--good)" strokeWidth="1.5" strokeDasharray="5 3" />
          <text x="348" y={yc(0) - 4} className="vis-lbl good" textAnchor="end">the note · {note}</text>
          <path ref={traceRef} d="M172,70" fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinejoin="round" />
          <circle ref={dotRef} cx="350" cy={yc(0)} r="4.5" fill="var(--accent)" />
          <text x="260" y="186" className="vis-lbl" textAnchor="middle">pitch over time →</text>
          {data.spot === "target" && <Spot x={300} y={yc(0)} r={16} tone="info" />}
          <text x="10" y="18" className="vis-mid">{mode === "rhythm" ? `${perBeat} per click · ${bpm} BPM` : `${f.toFixed(1)} rocks/s`} · {Math.round(width)}¢ wide</text>
        </svg>
      </div>
      {narration}
      <div className="card stack-sm vis-controls">
        <div className="row between wrap">
          <Seg value={mode} onChange={setMode} options={[["free", "Free"], ["rhythm", "With clicks"]]} />
          <button className="btn small ghost" onClick={() => setAnimating(!animating)}>{animating ? "Freeze picture" : "Animate"}</button>
        </div>
        {mode === "free" ? (
          <Slider label="Speed" value={rate} min={3} max={8} step={0.1} onChange={setRate} format={(v) => `${v.toFixed(1)} rocks per second`} left="slow, wobbly" right="fast, nervous" />
        ) : (
          <>
            <div className="row between wrap">
              <span className="small" style={{ fontWeight: 800 }}>Rocks per click</span>
              <Seg value={perBeat} onChange={setPerBeat} options={[[1, "1"], [2, "2"], [3, "3"], [4, "4"]]} />
            </div>
            <Slider label="Tempo" value={bpm} min={50} max={100} step={1} onChange={setBpm} format={(v) => `${v} BPM`} />
          </>
        )}
        <Slider label="Width" value={width} min={10} max={80} step={1} onChange={setWidth} format={(v) => `${v} cents below`} left="narrow" right="wide" />
        <div className="row between wrap">
          <PlayBtn on={sounding} onClick={sounding ? stopAudio : startAudio} label="Play" />
          {mode === "rhythm" && <Seg value={hear} onChange={setHear} options={[["both", "Tone + click"], ["click", "Click only"]]} />}
        </div>
      </div>
    </>
  );
}
