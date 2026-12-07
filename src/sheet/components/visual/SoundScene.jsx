// How the violin makes sound: Helmholtz stick–slip motion, the bridge and
// body, string length → pitch, and four tappable open strings.

import React, { useEffect, useRef, useState } from "react";
import { playMidi, playPluck } from "../../lib/audio.js";
import { midiToHz } from "../../lib/notation.js";
import { Seg } from "../ui.jsx";
import { useFrame, useReducedMotion, useMusic, noteLabel, Slider, PlayBtn, Spot, WoodDefs } from "./kit.jsx";

export const steps = [
  { title: "Stick… and slip", mode: "string", text: "Rosin makes the hair grippy. The bow drags the string along (stick) until it snaps free and flies back (slip), then grabs it again. The bright kink racing round is the real shape of a bowed string, slowed down hundreds of times." },
  { title: "Faster bow, louder note", mode: "string", amp: 1, text: "A faster bow drags the string further before it slips, so the swing gets wider and the note louder. The kink still takes the same time to go round — the pitch doesn't change." },
  { title: "A sawtooth full of overtones", mode: "string", scope: true, text: "The string pulls the bridge slowly one way, then snaps back: a sawtooth wave. That jagged shape is packed with overtones, which is why a violin sounds rich rather than like a pure whistle." },
  { title: "The bridge rocks", mode: "body", spot: "bridge", text: "A string alone moves almost no air. It rocks the bridge side to side, and the bridge's two feet pump the top plate." },
  { title: "Sound post & bass bar", mode: "body", spot: "post", text: "Under the treble foot stands the sound post, a small pillar wedged between top and back, so that foot barely moves and the bass foot does the pumping. The bass bar under the bass foot spreads the vibration along the top." },
  { title: "The f-holes breathe", mode: "body", spot: "f", text: "As the top moves, air puffs in and out of the f-holes. The body is a little speaker cabinet; the air inside resonates close to the open D string." },
  { title: "Shorter string, higher note", mode: "length", text: "Your finger shortens the part of the string that vibrates. Half the length sounds an octave higher, and the semitones crowd closer together as you go up. Drag the slider to hear it." },
  { title: "Four strings, four voices", mode: "strings", text: "Thicker, heavier strings vibrate more slowly, so they sound lower. Tap each string to pluck it — they're tuned to your setting." },
];

const NUT = 24;
const BRIDGE = 336;
const LEN = BRIDGE - NUT;
const Y0 = 92;
const UB = 0.86; // bow contact point, as a fraction from the nut

/** Helmholtz corner at phase φ (0..1): position u (0 nut → 1 bridge) and y offset. */
function corner(phi, h) {
  const out = phi < 0.5;
  const u = out ? 2 * phi : 2 - 2 * phi;
  const y = h * 4 * u * (1 - u) * (out ? -1 : 1);
  return { u, y };
}
const stringPath = (phi, h) => {
  const c = corner(phi, h);
  return `M${NUT},${Y0} L${(NUT + c.u * LEN).toFixed(1)},${(Y0 + c.y).toFixed(1)} L${BRIDGE},${Y0}`;
};
const bowPointY = (phi, h) => {
  const c = corner(phi, h);
  if (c.u <= UB) return c.y * ((1 - UB) / Math.max(1e-6, 1 - c.u));
  return c.y * (UB / Math.max(1e-6, c.u));
};
const lensPath = (h, sign) => {
  let d = "";
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    d += `${i ? "L" : "M"}${(NUT + u * LEN).toFixed(1)},${(Y0 + sign * h * 4 * u * (1 - u)).toFixed(1)}`;
  }
  return d;
};
const sawPath = (phi, w = 300, x0 = 40, y0 = 196, hgt = 22) => {
  // last two periods of the bridge force, newest at the right
  let d = "";
  for (let i = 0; i <= 160; i++) {
    const p = phi - 2 * (1 - i / 160);
    const v = (((p + 0.5) % 1) + 1) % 1;
    d += `${i ? "L" : "M"}${(x0 + (i / 160) * w).toFixed(1)},${(y0 - v * hgt).toFixed(1)}`;
  }
  return d;
};

// ---------- string (Helmholtz) ----------
function StringView({ playing, period, amp, scope }) {
  const pathRef = useRef(null);
  const kinkRef = useRef(null);
  const bowPt = useRef(null);
  const hairRef = useRef(null);
  const stickRef = useRef(null);
  const slipRef = useRef(null);
  const sawRef = useRef(null);
  const phase = useRef(0.3);
  const hairOff = useRef(0);
  const h = 10 + 26 * amp;

  const draw = (phi) => {
    const c = corner(phi, h);
    pathRef.current?.setAttribute("d", stringPath(phi, h));
    kinkRef.current?.setAttribute("transform", `translate(${(NUT + c.u * LEN).toFixed(1)} ${(Y0 + c.y).toFixed(1)})`);
    bowPt.current?.setAttribute("cy", (Y0 + bowPointY(phi, h)).toFixed(1));
    const slip = c.u > UB;
    stickRef.current?.setAttribute("class", `vis-pill ${slip ? "" : "on good"}`);
    slipRef.current?.setAttribute("class", `vis-pill ${slip ? "on hot" : ""}`);
    if (sawRef.current) sawRef.current.setAttribute("d", sawPath(phi));
    hairRef.current?.setAttribute("stroke-dashoffset", hairOff.current.toFixed(1));
  };
  useEffect(() => draw(phase.current));
  useFrame((t, dt) => {
    phase.current = (phase.current + dt / period) % 1;
    // the hair moves at the stick velocity: the bow point travels 2A while sticking (UB of a period)
    const A = h * 4 * UB * (1 - UB);
    hairOff.current += ((2 * A) / (UB * period)) * dt;
    draw(phase.current);
  }, playing);

  const xb = NUT + UB * LEN;
  return (
    <g>
      <rect x={NUT - 6} y={Y0 - 50} width="6" height="100" rx="2" fill="var(--ink-2)" opacity="0.5" />
      <path d={`M${BRIDGE},${Y0 - 6} l10,40 h-20 z`} fill="#fde68a" stroke="#92400e" strokeWidth="1.5" />
      <text x={NUT - 3} y={Y0 + 66} className="vis-lbl" textAnchor="middle">nut</text>
      <text x={BRIDGE} y={Y0 + 50} className="vis-lbl" textAnchor="middle">bridge</text>
      <path d={lensPath(h, -1)} className="vis-lens" />
      <path d={lensPath(h, 1)} className="vis-lens" />
      {/* bow, seen end-on crossing the string: the hair texture scrolls with the bow */}
      <rect x={xb - 7} y={Y0 - 62} width="14" height="124" rx="4" fill="url(#snd-stick)" opacity="0.9" />
      <line ref={hairRef} x1={xb} y1={Y0 - 60} x2={xb} y2={Y0 + 60} stroke="#f5f0e1" strokeWidth="6" strokeDasharray="2 5" opacity="0.85" />
      <path ref={pathRef} d={stringPath(phase.current, h)} className="vis-string" />
      <circle ref={bowPt} cx={xb} cy={Y0} r="4" fill="var(--info)" />
      <g ref={kinkRef}><circle r="9" fill="var(--accent)" opacity="0.25" /><circle r="4" fill="var(--accent)" /></g>
      <text x={xb + 12} y={Y0 - 52} className="vis-lbl">bow ↑</text>
      <g transform="translate(40 12)">
        <g ref={stickRef} className="vis-pill on good"><rect width="52" height="20" rx="10" /><text x="26" y="14" textAnchor="middle">STICK</text></g>
        <g ref={slipRef} className="vis-pill" transform="translate(58 0)"><rect width="46" height="20" rx="10" /><text x="23" y="14" textAnchor="middle">SLIP</text></g>
      </g>
      <g className={scope ? "vis-scope hot" : "vis-scope"}>
        <rect x="34" y="166" width="312" height="38" rx="8" />
        <path ref={sawRef} d={sawPath(phase.current)} />
        <text x="40" y="162" className="vis-lbl">pull on the bridge over time</text>
      </g>
    </g>
  );
}

// ---------- body cross-section ----------
const yTop = (x) => 150 - 52 * (1 - ((x - 180) / 150) ** 2);
const yBack = (x) => 178 + 22 * (1 - ((x - 180) / 150) ** 2);
const topPath = (d) => {
  let p = "";
  for (let i = 0; i <= 60; i++) {
    const x = 30 + i * 5;
    const bump = Math.exp(-(((x - 150) / 42) ** 2)) - 0.35 * Math.exp(-(((x - 255) / 50) ** 2));
    p += `${i ? "L" : "M"}${x},${(yTop(x) + d * bump).toFixed(1)}`;
  }
  return p;
};
const backPath = () => {
  let p = "";
  for (let i = 0; i <= 60; i++) { const x = 30 + i * 5; p += `${i ? "L" : "M"}${x},${yBack(x).toFixed(1)}`; }
  return p;
};
const bez = (t, a, b, c) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c;

function BodyView({ playing, spot }) {
  const topRef = useRef(null);
  const bridgeRef = useRef(null);
  const puffs = [useRef(null), useRef(null), useRef(null), useRef(null)];
  const t = useRef(0.2);
  const draw = (tt) => {
    const w = Math.sin(2 * Math.PI * 0.9 * tt);
    topRef.current?.setAttribute("d", topPath(3.2 * w));
    bridgeRef.current?.setAttribute("transform", `rotate(${(2.6 * w).toFixed(2)} 210 100)`);
    const k = (((0.9 * tt) % 1) + 1) % 1;
    [k, (k + 0.5) % 1].forEach((kk, i) => {
      for (const side of [0, 1]) {
        const el = puffs[i * 2 + side].current;
        if (!el) continue;
        el.setAttribute("r", (3 + 20 * kk).toFixed(1));
        el.setAttribute("opacity", (0.55 * (1 - kk)).toFixed(2));
      }
    });
  };
  useEffect(() => draw(t.current));
  useFrame((tt, dt) => { t.current += dt; draw(t.current); }, playing);

  const strs = [0.14, 0.38, 0.62, 0.86].map((u) => [bez(u, 148, 180, 212), bez(u, 58, 34, 58)]);
  return (
    <g>
      <path d={`${backPath()} L330,150 M30,150 L30,178`} fill="none" stroke="url(#snd-wood)" strokeWidth="5" strokeLinecap="round" />
      <line x1="330" y1="150" x2="330" y2="178" stroke="url(#snd-wood)" strokeWidth="5" strokeLinecap="round" />
      <path ref={topRef} d={topPath(0)} fill="none" stroke="url(#snd-wood)" strokeWidth="5" strokeLinecap="round" />
      {/* f-holes + air puffs */}
      {[97, 263].map((x, side) => (
        <g key={x}>
          <rect x={x - 6} y={yTop(x) - 3} width="12" height="6" rx="3" fill="#1c1917" />
          {[0, 1].map((i) => <circle key={i} ref={puffs[i * 2 + side]} cx={x} cy={yTop(x) - 8} r="4" className="vis-puff" opacity="0" />)}
        </g>
      ))}
      {/* sound post & bass bar */}
      <rect x="207" y={yTop(210) + 3} width="6" height={yBack(210) - yTop(210) - 6} rx="2" fill="#e7c08b" stroke="#92400e" />
      <rect x="138" y={yTop(150) + 2} width="24" height="8" rx="2" fill="#e7c08b" stroke="#92400e" />
      <g ref={bridgeRef}>
        <path d="M146,100 L154,100 L161,80 L199,80 L206,100 L214,100 L213,60 Q180,32 147,60 Z" fill="#fde68a" stroke="#92400e" strokeWidth="1.5" />
        <circle cx="180" cy="66" r="5" fill="var(--bg-2)" />
        {strs.map(([x, y], i) => <circle key={i} cx={x} cy={y - 1} r={3.2 - i * 0.45} fill="var(--ink)" />)}
      </g>
      <text x="180" y="22" className="vis-lbl" textAnchor="middle">bridge (end view)</text>
      <text x="234" y="140" className="vis-lbl">sound post</text>
      <text x="58" y="122" className="vis-lbl">bass bar</text>
      <line x1="104" y1="118" x2="137" y2="106" stroke="var(--muted)" strokeWidth="1" />
      <text x="40" y="214" className="vis-lbl">back</text>
      <text x="296" y="214" className="vis-lbl">f-hole ↑ air</text>
      <text x="40" y="96" className="vis-lbl">G side</text>
      <text x="290" y="96" className="vis-lbl">E side</text>
      {spot === "bridge" && <Spot x={180} y={64} r={30} />}
      {spot === "post" && <><Spot x={210} y={150} r={20} /><Spot x={150} y={106} r={16} tone="info" /></>}
      {spot === "f" && <><Spot x={97} y={yTop(97) - 6} r={18} /><Spot x={263} y={yTop(263) - 6} r={18} /></>}
    </g>
  );
}

// ---------- length → pitch ----------
const xAtSemi = (n) => NUT + LEN * (1 - Math.pow(2, -n / 12));
function LengthView({ semi, openMidi, playing, saMidi, notation }) {
  const waveRef = useRef(null);
  const t = useRef(0);
  const xf = xAtSemi(semi);
  const draw = (tt) => {
    const f = 1.3 * Math.pow(2, semi / 12);
    const a = 9 * Math.cos(2 * Math.PI * f * tt);
    let d = "";
    for (let i = 0; i <= 40; i++) {
      const s = i / 40;
      d += `${i ? "L" : "M"}${(xf + s * (BRIDGE - xf)).toFixed(1)},${(Y0 + a * Math.sin(Math.PI * s)).toFixed(1)}`;
    }
    waveRef.current?.setAttribute("d", d);
  };
  useEffect(() => draw(t.current));
  useFrame((tt, dt) => { t.current += dt; draw(t.current); }, playing);
  const ratio = Math.pow(2, -semi / 12);
  return (
    <g>
      <rect x={NUT} y={Y0 + 6} width={LEN * 0.8} height="14" rx="4" fill="url(#snd-ebony)" />
      <rect x={NUT - 6} y={Y0 - 30} width="6" height="56" rx="2" fill="var(--ink-2)" opacity="0.5" />
      <path d={`M${BRIDGE},${Y0 - 4} l9,34 h-18 z`} fill="#fde68a" stroke="#92400e" strokeWidth="1.5" />
      {Array.from({ length: 13 }, (_, n) => (
        <g key={n}>
          <line x1={xAtSemi(n)} x2={xAtSemi(n)} y1={Y0 + 26} y2={Y0 + (n % 12 === 0 || n === 7 || n === 5 ? 38 : 32)} stroke={n === semi ? "var(--accent)" : "var(--muted)"} strokeWidth={n === semi ? 2.5 : 1.2} />
          {(n === 0 || n === 5 || n === 7 || n === 12) && (
            <text x={xAtSemi(n)} y={Y0 + 50} className="vis-lbl" textAnchor="middle">{n === 0 ? "open" : n === 12 ? "octave (½)" : n === 7 ? "fifth (⅔)" : "fourth (¾)"}</text>
          )}
        </g>
      ))}
      <line x1={NUT} y1={Y0} x2={xf} y2={Y0} className="vis-string dead" />
      <path ref={waveRef} className="vis-string" d={`M${xf},${Y0} L${BRIDGE},${Y0}`} />
      {semi > 0 && (
        <g transform={`translate(${xf} ${Y0})`} className="vis-finger">
          <path d="M-9,-52 C-10,-20 -9,-8 0,-3 C9,-8 10,-20 9,-52 Z" fill="url(#snd-skin)" stroke="#b07a58" />
          <circle r="4" fill="var(--accent)" />
        </g>
      )}
      <line x1={xf} x2={BRIDGE} y1={Y0 - 40} y2={Y0 - 40} stroke="var(--accent)" strokeWidth="1.5" markerEnd="url(#snd-arrow)" markerStart="url(#snd-arrow)" />
      <text x={(xf + BRIDGE) / 2} y={Y0 - 46} className="vis-lbl hot" textAnchor="middle">vibrating length {Math.round(ratio * 100)}%</text>
      <text x="180" y="196" className="vis-big" textAnchor="middle">{noteLabel(openMidi + semi, saMidi, notation)}</text>
      <text x="180" y="214" className="vis-lbl" textAnchor="middle">{semi === 0 ? "open string" : `+${semi} semitone${semi > 1 ? "s" : ""} · pitch × ${(1 / ratio).toFixed(2)}`}</text>
    </g>
  );
}

// ---------- four open strings ----------
function StringsView({ strings, saMidi, notation, sound }) {
  const refs = [useRef(null), useRef(null), useRef(null), useRef(null)];
  const hits = useRef([-9, -9, -9, -9]);
  const clock = useRef(0);
  const [live, setLive] = useState(false);
  const rows = [3, 2, 1, 0];
  const yOf = (si) => 40 + rows.indexOf(si) * 40;
  const x0 = 62;
  const draw = () => {
    strings.forEach((m, si) => {
      const age = clock.current - hits.current[si];
      const a = age < 2.2 ? 14 * Math.exp(-2.2 * age) * Math.cos(2 * Math.PI * 2.6 * (midiToHz(m) / 196) * age) : 0;
      let d = "";
      for (let i = 0; i <= 30; i++) {
        const s = i / 30;
        d += `${i ? "L" : "M"}${(x0 + s * (BRIDGE - x0)).toFixed(1)},${(yOf(si) + a * Math.sin(Math.PI * s)).toFixed(1)}`;
      }
      refs[si].current?.setAttribute("d", d);
    });
  };
  useEffect(() => draw());
  useFrame((t, dt) => {
    clock.current += dt;
    draw();
    if (hits.current.every((h) => clock.current - h > 2.3)) setLive(false);
  }, live);
  const pluck = (si) => {
    hits.current[si] = clock.current;
    setLive(true);
    if (sound === "pluck") playPluck(midiToHz(strings[si]), { vel: 0.6 });
    else playMidi(strings[si], 1.1);
  };
  return (
    <g>
      <path d={`M${BRIDGE},26 l12,178 h-24 z`} fill="#fde68a" stroke="#92400e" strokeWidth="1.5" opacity="0.9" />
      {strings.map((m, si) => (
        <g key={si} className="vis-tap" onClick={() => pluck(si)}>
          <rect x="0" y={yOf(si) - 18} width="360" height="36" fill="transparent" />
          <text x="8" y={yOf(si) + 5} className="vis-lbl strong">{noteLabel(m, saMidi, notation)}</text>
          <path ref={refs[si]} d={`M${x0},${yOf(si)} L${BRIDGE},${yOf(si)}`} className="vis-string" style={{ strokeWidth: 1.2 + si * 0.7 }} />
        </g>
      ))}
      <text x="200" y="214" className="vis-lbl" textAnchor="middle">tap a string · thicker = slower = lower</text>
    </g>
  );
}

export function SoundScene({ data, narration }) {
  const reduce = useReducedMotion();
  const music = useMusic();
  const [mode, setMode] = useState(data.mode);
  const [playing, setPlaying] = useState(true);
  const [period, setPeriod] = useState(1.8);
  const [amp, setAmp] = useState(0.45);
  const [semi, setSemi] = useState(5);
  const [sound, setSound] = useState("pluck");
  useEffect(() => { setMode(data.mode); if (data.amp != null) setAmp(data.amp); }, [data]);
  useEffect(() => { if (reduce) setPlaying(false); }, [reduce]);

  const openMidi = music.strings[1];
  const realHz = midiToHz(music.strings[1]);
  return (
    <>
      <div className="vis-stage">
        <svg viewBox="0 0 360 220" className="vis-svg" role="img" aria-label="how a violin makes sound">
          <WoodDefs id="snd" />
          <defs>
            <marker id="snd-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
            </marker>
          </defs>
          {mode === "string" && <StringView playing={playing} period={period} amp={amp} scope={!!data.scope} />}
          {mode === "body" && <BodyView playing={playing} spot={data.spot} />}
          {mode === "length" && <LengthView semi={semi} openMidi={openMidi} playing={playing} saMidi={music.saMidi} notation={music.notation} />}
          {mode === "strings" && <StringsView strings={music.strings} saMidi={music.saMidi} notation={music.notation} sound={sound} />}
        </svg>
      </div>
      {narration}
      <div className="card stack-sm vis-controls">
        <div className="row between wrap">
          <Seg value={mode} onChange={setMode} options={[["string", "String"], ["body", "Body"], ["length", "Length"], ["strings", "Strings"]]} />
          {(mode === "string" || mode === "body" || mode === "length") && <PlayBtn on={playing} onClick={() => setPlaying(!playing)} label="Animate" stopLabel="Pause" primary={false} />}
        </div>
        {mode === "string" && (
          <>
            <Slider label="Slow motion" value={period} min={0.7} max={4} step={0.1} onChange={setPeriod}
              format={(v) => `≈${Math.round(v * realHz).toLocaleString()}× slower`} />
            <Slider label="Bow speed" value={amp} min={0} max={1} onChange={setAmp} format={(v) => (v < 0.33 ? "slow · soft" : v < 0.7 ? "medium" : "fast · loud")} />
          </>
        )}
        {mode === "length" && (
          <>
            <Slider label="Finger position" value={semi} min={0} max={12} step={1}
              onChange={(v) => { setSemi(v); playMidi(openMidi + v, 0.8); }}
              format={(v) => (v === 0 ? "open" : `${v} semitone${v > 1 ? "s" : ""} up`)} left="nut" right="halfway" />
            <button className="btn small" onClick={() => playMidi(openMidi + semi, 1)}>Hear it</button>
          </>
        )}
        {mode === "strings" && (
          <div className="row between wrap">
            <span className="small muted">Sound</span>
            <Seg value={sound} onChange={setSound} options={[["pluck", "Plucked"], ["bow", "Bowed"]]} />
          </div>
        )}
        {mode === "body" && <p className="small muted" style={{ margin: 0 }}>Shown from the tailpiece end, slowed right down. The real rocking happens hundreds of times a second.</p>}
      </div>
    </>
  );
}
