// Shifting: the hand glides from 1st to 3rd position with the guide finger
// on the string and the thumb travelling with it. Audible glide via the live
// voice; a "thumb left behind" mistake view; octave check with the open string.

import React, { useEffect, useRef, useState } from "react";
import { getCtx, createLiveVoice, playMidi } from "../../lib/audio.js";
import { midiToHz } from "../../lib/notation.js";
import { Seg } from "../ui.jsx";
import { useFrame, useReducedMotion, useMusic, noteLabel, Slider, PlayBtn, useCleanup, easeInOut, Spot } from "./kit.jsx";

export const steps = [
  { title: "Positions", still: true, text: "A position is named by where your 1st finger lands. In 3rd position the same fingers and the same frame simply sit higher up the neck." },
  { title: "The guide finger", text: "The finger you're on slides along the string to the new note. It's your guide: your hand learns the distance through it." },
  { title: "The thumb travels too", mistake: true, text: "The thumb moves with the hand, at the same moment, as one unit. A thumb left behind (shown in red) pulls the hand out of shape and the note lands out of tune." },
  { title: "Lighten, slide, land", slide: 0.9, audible: true, text: "Release the pressure (don't lift), glide, then press again. Practise slowly with the slide audible, so your ear learns the distance." },
  { title: "Check with the open string", check: true, slide: 0.5, text: "The 1st finger in 3rd position on the A string (D) is exactly an octave above your open D string, so the two ring together — in Sa–Pa tuning it's Sa' on the Pa string. Use open strings to check where a shift lands." },
  { title: "Then hide the slide", slide: 0.16, audible: false, text: "In performance the shift is quick and light, nearly silent. In Hindustani music the slow, sung glide becomes meend — a feature, not a fault." },
];

const NUT = 34;
const LPX = 620;
const xAt = (n) => NUT + LPX * (1 - Math.pow(2, -n / 12));
const SY = 100; // string height
const HOLD = 1.2;
const LIGHT = 0.15;
const OFFS = [0, 2, 4, 5]; // finger offsets from the 1st finger (2–3 together)
const VARIANTS = {
  one: { name: "1st finger", finger: 1, from: 2, to: 5 },
  two: { name: "2nd finger", finger: 2, from: 4, to: 7 },
};

/** Where the guiding finger is (semitones from the open string) at time t of the loop. */
function timeline(t, slide, v) {
  const T = 2 * (HOLD + LIGHT + slide);
  const u = ((t % T) + T) % T;
  const legs = [[HOLD, "play", v.from], [LIGHT, "light", v.from], [slide, "slide", null], [HOLD, "play", v.to], [LIGHT, "light", v.to], [slide, "slideBack", null]];
  let acc = 0;
  for (const [d, kind, at] of legs) {
    if (u < acc + d) {
      const k = (u - acc) / d;
      if (kind === "slide") return { n: v.from + (v.to - v.from) * easeInOut(k), kind, k };
      if (kind === "slideBack") return { n: v.to + (v.from - v.to) * easeInOut(k), kind, k };
      return { n: at, kind, k };
    }
    acc += d;
  }
  return { n: v.from, kind: "play", k: 0 };
}

export function ShiftScene({ data, narration }) {
  const reduce = useReducedMotion();
  const music = useMusic();
  const [variant, setVariant] = useState("one");
  const [slide, setSlide] = useState(0.5);
  const [audible, setAudible] = useState(true);
  const [mistake, setMistake] = useState(false);
  const [animating, setAnimating] = useState(true);
  const [sounding, setSounding] = useState(false);
  const [phase, setPhase] = useState({ n: 2, kind: "play" });
  const clock = useRef(0);
  const voice = useRef(null);
  const run = useRef(null); // { t0, scheduled }
  const thumbLag = useRef(2);

  useEffect(() => {
    if (data.slide) setSlide(data.slide);
    if (data.audible != null) setAudible(data.audible);
    setMistake(!!data.mistake);
    setAnimating(!data.still && !reduce);
  }, [data, reduce]);

  const v = VARIANTS[variant];
  const open = music.strings[2];
  const T = 2 * (HOLD + LIGHT + slide);

  const stopAudio = () => { voice.current?.stop(); voice.current = null; run.current = null; setSounding(false); };
  useCleanup(stopAudio);
  const startAudio = () => {
    const c = getCtx();
    voice.current = createLiveVoice({ freq: midiToHz(open + v.from), level: 0.15 });
    voice.current.set({ vibRate: 5.5, vibWidth: 12 });
    run.current = { t0: c.currentTime + 0.1, scheduled: 0 };
    clock.current = 0;
    setSounding(true);
    setAnimating(true);
  };
  useEffect(() => { if (sounding) { stopAudio(); setTimeout(startAudio, 30); } /* eslint-disable-next-line */ }, [variant, slide, audible]);

  const scheduleLoop = (k) => {
    const vo = voice.current;
    const r = run.current;
    if (!vo || !r) return;
    const base = r.t0 + k * T;
    const f1 = midiToHz(open + v.from);
    const f2 = midiToHz(open + v.to);
    const lvl = 0.15;
    const quiet = audible ? lvl * 0.8 : lvl * 0.18;
    const p = vo.pitch;
    const g = vo.gain;
    const legs = [[0, f1, f2], [HOLD + LIGHT + slide, f2, f1]];
    for (const [off, a, b] of legs) {
      const s0 = base + off + HOLD; // lighten
      const s1 = s0 + LIGHT; // slide start
      const s2 = s1 + slide; // land
      p.setValueAtTime(a, base + off);
      p.setValueAtTime(a, s1);
      p.exponentialRampToValueAtTime(b, s2);
      g.setValueAtTime(lvl, base + off + 0.02);
      g.setValueAtTime(lvl, s0);
      g.linearRampToValueAtTime(quiet, s1);
      g.setValueAtTime(quiet, s2 - 0.01);
      g.linearRampToValueAtTime(lvl, s2 + 0.06);
    }
  };

  useFrame((t, dt) => {
    let time;
    const r = run.current;
    if (r) {
      const c = getCtx();
      while (r.t0 + r.scheduled * T < c.currentTime + 0.4) { scheduleLoop(r.scheduled); r.scheduled++; }
      time = Math.max(0, c.currentTime - r.t0);
    } else {
      clock.current += dt;
      time = clock.current;
    }
    const ph = timeline(time, slide, v);
    // the thumb: with the hand, or (mistake) lagging behind and catching up late
    const lagTarget = ph.n;
    thumbLag.current = mistake ? thumbLag.current + (lagTarget - thumbLag.current) * Math.min(1, dt * 1.6) : lagTarget;
    setPhase(ph);
  }, animating || sounding);

  // geometry for this frame
  const fingerN = phase.n; // semitone where the guide finger is
  const firstN = fingerN - OFFS[v.finger - 1];
  const hx = xAt(firstN);
  const thumbX = mistake ? xAt(thumbLag.current - OFFS[v.finger - 1]) : hx;
  const lifted = phase.kind === "light" || phase.kind === "slide" || phase.kind === "slideBack";
  const sliding = phase.kind === "slide" || phase.kind === "slideBack";
  const at3rd = !sliding && Math.abs(fingerN - v.to) < 0.01;
  const label = (m) => noteLabel(m, music.saMidi, music.notation);
  const west = (m) => noteLabel(m, music.saMidi, "western").replace(/-?\d+$/, "");

  const tips = OFFS.map((o, i) => {
    const n = firstN + o;
    const down = i + 1 === v.finger || (i + 1 < v.finger);
    return { x: xAt(n), y: down ? SY - (lifted && i + 1 === v.finger ? 2 : 0) : SY - 18, down, i };
  });

  return (
    <>
      <div className="vis-stage">
        <svg viewBox="0 0 360 220" className="vis-svg" role="img" aria-label="shifting positions">
          <defs>
            <linearGradient id="sh-wood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#b45309" /><stop offset="1" stopColor="#7c2d12" /></linearGradient>
          </defs>
          {/* scroll, neck, body shoulder, fingerboard */}
          <circle cx="16" cy="112" r="13" fill="url(#sh-wood)" />
          <path d="M16,103 a7,7 0 1,1 -5,10" fill="none" stroke="#431407" strokeWidth="1.6" />
          <path d={`M${NUT - 4},112 L294,112 C306,114 318,132 360,138 L360,160 C322,156 300,140 290,128 L${NUT - 4},128 Z`} fill="url(#sh-wood)" />
          <rect x={NUT} y={SY + 3} width={360 - NUT} height="9" rx="2" fill="#1c1917" />
          <rect x={NUT - 4} y={SY - 4} width="5" height="16" rx="1" fill="#e7e5e4" />
          {/* thumb under the neck */}
          <g>
            <path d={`M${thumbX + 46},206 L${thumbX + 22},172 L${thumbX + 8},137`} fill="none" stroke={mistake && Math.abs(thumbX - hx) > 6 ? "var(--danger)" : "#b98463"} strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M${thumbX + 46},206 L${thumbX + 22},172 L${thumbX + 8},137`} fill="none" stroke="#ebb894" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {/* position marks, on the neck */}
          {[[2, "1st"], [3.5, "2nd"], [5, "3rd"]].map(([n, lbl]) => {
            const on = (lbl === "1st" && Math.abs(firstN - 2) < 0.2) || (lbl === "3rd" && Math.abs(firstN - 5) < 0.2);
            return (
              <g key={lbl}>
                <line x1={xAt(n)} x2={xAt(n)} y1="113" y2="117" stroke="#fde68a" strokeWidth="1.5" />
                <text x={xAt(n)} y="126" textAnchor="middle" style={{ fontSize: 9, fontWeight: 900, fill: on ? "#fff7d6" : "#f5d9a8", opacity: on ? 1 : 0.75 }}>{lbl} pos.</text>
              </g>
            );
          })}
          {/* strings: the bowed A string + the D string for the octave check */}
          <line x1={NUT} x2="360" y1={SY + 6} y2={SY + 6} stroke={data.check && at3rd ? "var(--good)" : "#a8a29e"} strokeWidth={data.check && at3rd ? 2.4 : 1.2} opacity={data.check && at3rd ? 0.9 : 0.4} />
          <line x1={NUT} x2="360" y1={SY} y2={SY} stroke="#e7e5e4" strokeWidth="1.6" />
          {/* guide trail */}
          {sliding && <line x1={xAt(phase.kind === "slide" ? v.from : v.to)} x2={xAt(fingerN)} y1={SY} y2={SY} stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" opacity="0.55" />}
          {/* hand: palm above, fingers arching down to the string */}
          <g>
            <path d={`M${hx + 14},58 C${hx + 10},34 ${hx + 40},18 ${hx + 80},18 C${hx + 110},18 ${hx + 124},34 ${hx + 120},54 Z`} fill="#ebb894" stroke="#b98463" strokeWidth="1.5" />
            <path d={`M${hx + 100},22 L${hx + 140},-12 L${hx + 170},-12 L${hx + 122},50 Z`} fill="#ebb894" stroke="#b98463" strokeWidth="1.5" />
            {tips.map((tp) => {
              const kx = hx + 26 + tp.i * 22;
              const d = `M${kx},52 Q${kx + 2},${tp.y - 26} ${tp.x},${tp.y - 4}`;
              return (
                <g key={tp.i} opacity={tp.down ? 1 : 0.75}>
                  <path d={d} fill="none" stroke="#b98463" strokeWidth="13" strokeLinecap="round" />
                  <path d={d} fill="none" stroke="#ebb894" strokeWidth="10.5" strokeLinecap="round" />
                </g>
              );
            })}
            {tips.map((tp) => (
              <g key={`n${tp.i}`} transform={`translate(${tp.x} ${tp.y - 4})`}>
                <circle r="7" fill={tp.i + 1 === v.finger ? "var(--accent)" : "var(--card)"} stroke="#b98463" strokeWidth="1" opacity={tp.down ? 1 : 0.6} />
                <text y="3.5" textAnchor="middle" style={{ fontSize: 9, fontWeight: 900, fill: tp.i + 1 === v.finger ? "var(--accent-ink)" : "var(--ink)" }}>{tp.i + 1}</text>
              </g>
            ))}
            {lifted && <circle cx={xAt(fingerN)} cy={SY - 4} r="12" fill="none" stroke="var(--info)" strokeWidth="1.5" strokeDasharray="2 3" />}
          </g>
          <text x="10" y="196" className="vis-mid">{sliding ? "sliding…" : phase.kind === "light" ? "lighten" : label(open + Math.round(fingerN))}</text>
          <text x="10" y="212" className="vis-lbl">{sliding ? (audible ? "audible glide (practice)" : "quick, light, nearly silent") : at3rd ? "3rd position" : "1st position"}{data.check && at3rd ? ` · rings with open ${west(music.strings[1])} ✓` : ""}</text>
          {mistake && Math.abs(thumbX - hx) > 6 && <text x={thumbX + 30} y="216" className="vis-lbl bad">thumb left behind ✗</text>}
          {data.still && <Spot x={xAt(2)} y={122} r={15} />}
          {data.still && <Spot x={xAt(5)} y={122} r={15} />}
        </svg>
      </div>
      {narration}
      <div className="card stack-sm vis-controls">
        <div className="row between wrap">
          <Seg value={variant} onChange={setVariant} options={Object.entries(VARIANTS).map(([k, x]) => [k, `${x.name} ${west(open + x.from)} → ${west(open + x.to)}`])} />
        </div>
        <Slider label="Slide speed" value={slide} min={0.12} max={1.2} step={0.01} onChange={setSlide} format={(s) => `${s.toFixed(2)} s`} left="quick" right="slow" />
        <div className="row between wrap">
          <Seg value={audible} onChange={setAudible} options={[[true, "Audible glide"], [false, "Hidden slide"]]} />
          <Seg value={mistake} onChange={setMistake} options={[[false, "Thumb with hand"], [true, "✗ Thumb behind"]]} />
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <PlayBtn on={sounding} onClick={sounding ? stopAudio : startAudio} label="Hear the shift" />
          <button className="btn small ghost" onClick={() => setAnimating(!animating)}>{animating ? "Pause" : "Animate"}</button>
          <button className="btn small ghost" onClick={() => { playMidi(open + 5, 1.2); setTimeout(() => playMidi(music.strings[1], 1.2), 50); }}>Octave check</button>
        </div>
      </div>
    </>
  );
}
