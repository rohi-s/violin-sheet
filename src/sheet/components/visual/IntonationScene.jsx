// In tune or not? Two perfectly steady tones — the drone (Sa) and "your note" —
// so the only movement you hear is the wobble (beating) between them. The band
// pulses at exactly that speed; a slider plays the finger; "Show me" slides the
// note into tune so the wobble slows and stops. Pa and high Sa are tuned pure
// (3:2, 2:1), the way a tanpura is, so they go fully still too.

import React, { useEffect, useRef, useState } from "react";
import { getCtx } from "../../lib/audio.js";
import { midiToHz } from "../../lib/notation.js";
import { Seg } from "../ui.jsx";
import { useFrame, useReducedMotion, useMusic, Slider, PlayBtn, useCleanup, easeOut } from "./kit.jsx";

export const steps = [
  { title: "Your home note", note: false, which: "S", cents: 0, text: "The drone is one steady sound: your Sa. It never changes. Think of it as home — every note you play gets compared with it. Press Play to hear it." },
  { title: "Same note, in tune", note: true, which: "S", cents: 0, text: "Now a second sound joins in: the same Sa. In tune, the two melt into one smooth, still sound. Nothing moves." },
  { title: "A tiny bit too high", note: true, which: "S", cents: 18, text: "Now the second Sa is a tiny bit too high. Hear the wobble — wah-wah-wah? That wobble is your ear saying: not in tune." },
  { title: "Further off = faster wobble", note: true, which: "S", cents: 40, text: "The further off the note, the faster it wobbles. Close to the right spot, the wobble slows right down." },
  { title: "Slide into tune", note: true, which: "S", cents: 40, glide: true, text: "This is what your finger does: it moves a tiny bit. Listen — the wobble slows… and stops. Stop there. That is in tune." },
  { title: "Which way?", note: true, which: "S", cents: -15, text: "A wobble tells you THAT you're off, not which way. Move a little higher: if the wobble gets faster, go lower instead. Try it with the “Your finger” slider." },
  { title: "Pa and high Sa too", note: true, which: "P", cents: 14, text: "Pa and high Sa also go still against the drone when they're in tune. Other notes (Re, Ga…) give a much fainter signal — for those, use the tuner or the swara ear trainer." },
  { title: "Now on your violin", note: false, which: "S", cents: 0, text: "Turn on the tanpura or a steady Sa. Bow a long, slow Sa. Wobble? Move your finger a hair until it goes still. Then Pa, then high Sa." },
];

// your note: which swara (pure ratio to Sa) and which partials of the two tones beat
const NOTES = {
  S: { name: "Sa", ratio: 1, n: 1, m: 1 },        // note f vs drone f
  P: { name: "Pa", ratio: 1.5, n: 2, m: 3 },      // 2 × Pa vs 3 × Sa
  "S'": { name: "high Sa", ratio: 2, n: 1, m: 2 }, // high Sa vs 2 × Sa
};
const HARM = [1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.13, 0.11, 0.09, 0.08]; // the drone: rich, so Pa and high Sa can beat against it
const HARM_NOTE = [1, 0.35, 0.14, 0.06]; // your note: mellow, so the Sa-against-Sa wobble dips deep

/** Two steady tones on the app's output. */
function makePair(c, droneHz, noteHz) {
  const waveOf = (h) => {
    const imag = new Float32Array(h.length + 1);
    h.forEach((a, i) => { imag[i + 1] = a; });
    return c.createPeriodicWave(new Float32Array(h.length + 1), imag);
  };
  const now = c.currentTime;
  const out = c.createGain();
  out.gain.setValueAtTime(0, now);
  out.gain.setTargetAtTime(1, now, 0.05);
  out.connect(c.destination);
  const tone = (hz, level, cutoff, harm) => {
    const o = c.createOscillator();
    o.setPeriodicWave(waveOf(harm));
    o.frequency.value = hz;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = cutoff;
    const g = c.createGain();
    g.gain.value = 0;
    o.connect(lp).connect(g).connect(out);
    o.start(now);
    return { o, g, level };
  };
  // same level and colour for both, so the wobble between them is deep and easy to hear
  const drone = tone(droneHz, 0.11, 2600, HARM);
  const note = tone(noteHz, 0.11, 2600, HARM_NOTE);
  drone.g.gain.setTargetAtTime(drone.level, now, 0.08);
  return {
    setNote(on) { note.g.gain.setTargetAtTime(on ? note.level : 0, c.currentTime, 0.06); },
    setNoteHz(hz) { note.o.frequency.setTargetAtTime(hz, c.currentTime, 0.015); },
    setDroneHz(hz) { drone.o.frequency.setTargetAtTime(hz, c.currentTime, 0.015); },
    stop() {
      const t = c.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.setTargetAtTime(0, t, 0.05);
      drone.o.stop(t + 0.4);
      note.o.stop(t + 0.4);
      setTimeout(() => { try { out.disconnect(); } catch { /* gone */ } }, 600);
    },
  };
}

/** Plain words for how far off. */
function verdict(cents, beat, noteOn) {
  const a = Math.abs(cents);
  if (!noteOn) return { word: "One steady sound", sub: "just the drone — your home note", tone: "info" };
  if (a < 2.5) return { word: "Still — in tune ✓", sub: "the two sounds melt into one", tone: "good" };
  const per = beat < 1 ? "less than once a second" : `about ${Math.round(beat)} time${Math.round(beat) === 1 ? "" : "s"} a second`;
  if (a < 8) return { word: "Slow wobble — very close", sub: `wobbling ${per}`, tone: "warn" };
  if (a < 22) return { word: "Wobbling — a bit off", sub: `wobbling ${per}`, tone: "warn" };
  return { word: "Fast wobble — far off", sub: `wobbling ${per}`, tone: "bad" };
}
const fingerWord = (c) => {
  const a = Math.abs(c);
  if (a < 2.5) return "right on";
  const dir = c > 0 ? "high" : "low";
  return a < 8 ? `a hair ${dir}` : a < 22 ? `a little ${dir}` : a < 38 ? `quite ${dir}` : `far too ${dir}`;
};

const X0 = 16, X1 = 344, MID = 112, WIN = 2; // band: last 2 seconds, newest at the right

export function IntonationScene({ data, narration }) {
  const reduce = useReducedMotion();
  const music = useMusic();
  const saHz = midiToHz(music.saMidi);
  const [which, setWhich] = useState("S");
  const [cents, setCents] = useState(0);
  const [noteOn, setNoteOn] = useState(false);
  const [sounding, setSounding] = useState(false);
  const pair = useRef(null);
  const glide = useRef(null); // { from, to, t0, dur }
  const clock = useRef(0);
  const bandRef = useRef(null);

  const N = NOTES[which];
  const noteHz = saHz * N.ratio * Math.pow(2, cents / 1200);
  const beat = Math.abs(N.n * noteHz - N.m * saHz);

  // narration presets
  useEffect(() => {
    setWhich(data.which || "S");
    setNoteOn(!!data.note);
    glide.current = null;
    setCents(data.cents ?? 0);
    if (data.glide) glide.current = { from: data.cents ?? 40, to: 0, t0: null, dur: 6 };
  }, [data]);

  // keep the sound in step with the controls
  useEffect(() => { pair.current?.setNoteHz(noteHz); }, [noteHz]);
  useEffect(() => { pair.current?.setNote(noteOn); }, [noteOn]);
  useEffect(() => { pair.current?.setDroneHz(saHz); }, [saHz]);

  const startAudio = () => {
    if (pair.current) return;
    pair.current = makePair(getCtx(), saHz, noteHz);
    pair.current.setNote(noteOn);
    if (glide.current) glide.current.t0 = null; // a waiting glide starts with the sound
    setSounding(true);
  };
  const stopAudio = () => { pair.current?.stop(); pair.current = null; setSounding(false); };
  useCleanup(stopAudio);

  const showMe = () => {
    setNoteOn(true);
    glide.current = { from: cents && Math.abs(cents) > 10 ? cents : 40, to: 0, t0: null, dur: 6 };
    if (!pair.current) startAudio();
  };

  useFrame((t) => {
    clock.current = t;
    const g = glide.current;
    if (g && sounding) {
      // real time, not the frame clock: slow or busy frames must not stretch the slide
      const now = performance.now() / 1000;
      if (g.t0 == null) g.t0 = now;
      const k = Math.min(1, (now - g.t0) / g.dur);
      setCents(Math.round((g.from + (g.to - g.from) * easeOut(k)) * 10) / 10);
      if (k >= 1) glide.current = null;
    }
    // the band: its height pulses at the beat rate (steady when in tune / note off)
    const el = bandRef.current;
    if (!el) return;
    const steps = 110;
    const top = [];
    const bot = [];
    for (let i = 0; i <= steps; i++) {
      const x = X0 + ((X1 - X0) * i) / steps;
      const tx = (reduce ? 0 : t) - ((X1 - x) / (X1 - X0)) * WIN;
      let h;
      if (!noteOn) h = 13;
      else if (beat < 0.25) h = 30;
      else h = 7 + 23 * Math.abs(Math.cos(Math.PI * beat * tx));
      top.push(`${x.toFixed(1)},${(MID - h).toFixed(1)}`);
      bot.push(`${x.toFixed(1)},${(MID + h).toFixed(1)}`);
    }
    el.setAttribute("d", `M${top.join(" L")} L${bot.reverse().join(" L")} Z`);
  }, true);

  const v = verdict(cents, beat, noteOn);
  const col = v.tone === "good" ? "var(--good)" : v.tone === "bad" ? "var(--danger)" : v.tone === "warn" ? "var(--accent)" : "var(--info)";
  const dim = (on) => (on ? 1 : 0.35);

  return (
    <>
      <div className="vis-stage">
        <svg viewBox="0 0 360 230" className="vis-svg" role="img" aria-label={`${v.word}: ${v.sub}`}>
          <defs>
            <linearGradient id="in-band" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor={col} stopOpacity="0.15" />
              <stop offset="1" stopColor={col} stopOpacity="0.75" />
            </linearGradient>
          </defs>
          {/* what is sounding, labelled */}
          <g opacity={dim(sounding)}>
            <circle cx="24" cy="22" r="5" fill="var(--info)" />
            <text x="36" y="26" style={{ fontSize: 12, fontWeight: 800, fill: "var(--ink)" }}>Drone — Sa, steady</text>
          </g>
          <g opacity={dim(sounding && noteOn)}>
            <circle cx="24" cy="42" r="5" fill={col} />
            <text x="36" y="46" style={{ fontSize: 12, fontWeight: 800, fill: "var(--ink)" }}>
              Your note — {N.name}{noteOn ? (Math.abs(cents) < 2.5 ? ", right on" : `, ${fingerWord(cents)}`) : " (off)"}
            </text>
          </g>
          <text x={X1} y="66" textAnchor="end" style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: "0.06em", fill: "var(--muted)" }}>WHAT YOU HEAR →</text>
          {/* the sound as a band: thick-thin-thick = the wobble */}
          <line x1={X0} x2={X1} y1={MID} y2={MID} stroke="var(--line-2)" strokeWidth="1" />
          <path ref={bandRef} fill="url(#in-band)" stroke={col} strokeWidth="1.2" opacity={sounding ? 1 : 0.45} />
          <text x="180" y="174" textAnchor="middle" style={{ fontSize: 19, fontWeight: 900, fill: col, fontFamily: "var(--serif)" }}>{v.word}</text>
          <text x="180" y="194" textAnchor="middle" style={{ fontSize: 12, fontWeight: 700, fill: "var(--muted)" }}>{sounding ? v.sub : "press Play to hear it"}</text>
        </svg>
      </div>
      {narration}
      <div className="card stack-sm vis-controls">
        <div className="row wrap" style={{ gap: 8 }}>
          <PlayBtn on={sounding} onClick={sounding ? stopAudio : startAudio} label="Play" />
          <button className="btn small" onClick={showMe}>Show me: slide into tune</button>
          <button className={`chip ${noteOn ? "on" : ""}`} onClick={() => setNoteOn(!noteOn)} aria-pressed={noteOn}>Your note {noteOn ? "on" : "off"}</button>
        </div>
        <div className="row between wrap">
          <span className="small muted" style={{ fontWeight: 800 }}>Your note</span>
          <Seg value={which} onChange={(w) => { glide.current = null; setWhich(w); setNoteOn(true); }}
            options={Object.entries(NOTES).map(([k, x]) => [k, x.name])} />
        </div>
        <Slider label="Your finger" value={cents} min={-50} max={50} step={1}
          onChange={(c) => { glide.current = null; setCents(c); setNoteOn(true); }}
          format={fingerWord} left="← lower" right="higher →" />
      </div>
    </>
  );
}
