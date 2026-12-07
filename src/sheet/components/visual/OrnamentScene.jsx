// Meend, kan, andolan, gamak, murki: each ornament is a pitch-over-time curve
// drawn on a swara grid; a playhead traces it while the live voice sings the
// exact same curve on the user's Sa. "Plain" shows the unornamented phrase.

import React, { useEffect, useMemo, useRef, useState } from "react";
import { getCtx, createLiveVoice } from "../../lib/audio.js";
import { midiToHz } from "../../lib/notation.js";
import { Chips, Seg } from "../ui.jsx";
import { useFrame, useMusic, noteLabel, PlayBtn, useCleanup, easeInOut } from "./kit.jsx";

// segment: [dur, from, to, shape, extra] — shapes: hold | glide | osc
const hold = (d, a) => ({ d, a, b: a, s: "hold" });
const glide = (d, a, b) => ({ d, a, b, s: "glide" });
const osc = (d, a, amp, rate) => ({ d, a, b: a, s: "osc", amp, rate });

function build(segs) {
  const starts = [];
  let total = 0;
  for (const g of segs) { starts.push(total); total += g.d; }
  const fn = (t) => {
    const tt = Math.max(0, Math.min(total - 1e-6, t));
    let i = segs.length - 1;
    for (let j = 0; j < segs.length; j++) if (tt < starts[j] + segs[j].d) { i = j; break; }
    const g = segs[i];
    const tau = tt - starts[i];
    const k = tau / g.d;
    let v;
    if (g.s === "glide") v = g.a + (g.b - g.a) * easeInOut(k);
    else if (g.s === "osc") v = g.a + g.amp * (0.5 - 0.5 * Math.cos(2 * Math.PI * g.rate * tau));
    else v = g.a;
    // a quick portamento from the previous note, as the finger lands
    if (i > 0 && g.s !== "glide") {
      const prev = segs[i - 1];
      const pEnd = prev.s === "osc" ? prev.a : prev.b;
      if (pEnd !== g.a && tau < 0.03) v = pEnd + (v - pEnd) * easeInOut(tau / 0.03);
    }
    return v;
  };
  return { total, fn };
}

const ORN = {
  meend: {
    name: "Meend", mark: "G ⌒ S", grid: [0, 2, 4, 5],
    orn: [hold(0.7, 4), glide(1.3, 4, 0), hold(0.9, 0)],
    plain: [hold(0.95, 4), hold(0.95, 2), hold(1.0, 0)],
  },
  kan: {
    name: "Kan", mark: "S  R  ᵐG  R  S", grid: [0, 2, 4, 5],
    orn: [hold(0.55, 0), hold(0.55, 2), hold(0.07, 5), hold(1.05, 4), hold(0.5, 2), hold(0.8, 0)],
    plain: [hold(0.55, 0), hold(0.55, 2), hold(1.12, 4), hold(0.5, 2), hold(0.8, 0)],
  },
  andolan: {
    name: "Andolan", mark: "R  g~  R  S   (Darbari)", grid: [0, 2, 3, 5],
    orn: [hold(0.6, 2), osc(2.6, 3, -0.6, 0.85), hold(0.5, 2), hold(0.8, 0)],
    plain: [hold(0.6, 2), hold(2.6, 3), hold(0.5, 2), hold(0.8, 0)],
  },
  gamak: {
    name: "Gamak", mark: "m  P≈  m  G", grid: [4, 5, 7, 9],
    orn: [hold(0.5, 5), osc(1.55, 7, 2, 4.5), hold(0.5, 7), hold(0.5, 5), hold(0.7, 4)],
    plain: [hold(0.5, 5), hold(2.05, 7), hold(0.5, 5), hold(0.7, 4)],
  },
  murki: {
    name: "Murki", mark: "G  (DPmP)P  m  G", grid: [4, 5, 7, 9],
    orn: [hold(0.6, 4), hold(0.09, 9), hold(0.09, 7), hold(0.09, 5), hold(0.09, 7), hold(0.85, 7), hold(0.5, 5), hold(0.7, 4)],
    plain: [hold(0.6, 4), hold(1.21, 7), hold(0.5, 5), hold(0.7, 4)],
  },
};

export const steps = [
  { title: "Between the notes", orn: "meend", text: "Hindustani music lives between the notes. The same swaras sung plainly or with ornaments sound like different music. Each curve is pitch over time — press Play to hear it on your Sa." },
  { title: "Meend — the glide", orn: "meend", text: "A meend glides from one swara to another, touching every pitch in between. On the violin: keep the finger pressed and slide it, in one bow. It's written with an arc: G⌒S." },
  { title: "Kan — the touch", orn: "kan", text: "A kan is a grace note so quick it's felt more than heard — here Ma brushes Ga. On the violin, flick the upper finger lightly as the note begins. It's written small, before the note: ᵐG." },
  { title: "Andolan — the sway", orn: "andolan", text: "A slow, gentle sway on a note, dipping toward its lower neighbour. Darbari's komal Ga is the famous example: wider and slower than vibrato, and always in the raag's character." },
  { title: "Gamak — the shake", orn: "gamak", text: "A strong, deliberate oscillation between neighbouring swaras, each wave clearly articulated. On the violin it comes from a firm finger and wrist motion, often with a pulsing bow." },
  { title: "Murki — the turn", orn: "murki", text: "A quick, light cluster of notes curling around a swara, like a sung turn. The fingers flick fast in a single bow; keep it delicate." },
];

const DISPLAY = ["S", "R", "R", "G", "G", "M", "M", "P", "D", "D", "N", "N"];
const KOMAL = new Set([1, 3, 8, 10]);
const X0 = 54;
const X1 = 350;
const Y0 = 30;
const Y1 = 186;

export function OrnamentScene({ data, narration }) {
  const music = useMusic();
  const [orn, setOrn] = useState(data.orn || "meend");
  const [which, setWhich] = useState("orn");
  const [speed, setSpeed] = useState(1);
  const [prog, setProg] = useState(null);
  const voice = useRef(null);
  const run = useRef(null);
  useEffect(() => { setOrn(data.orn || "meend"); stop(); /* eslint-disable-next-line */ }, [data]);

  const o = ORN[orn];
  const curves = useMemo(() => ({ orn: build(o.orn), plain: build(o.plain) }), [o]);
  const cur = curves[which];
  const lo = Math.min(...o.grid) - 1;
  const hi = Math.max(...o.grid) + 1;
  const yOf = (semi) => Y1 - ((semi - lo) / (hi - lo)) * (Y1 - Y0);
  const total = Math.max(curves.orn.total, curves.plain.total);
  const xOf = (t) => X0 + (t / total) * (X1 - X0);
  const pathFor = (c) => {
    let d = "";
    const n = 260;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * c.total;
      d += `${i ? "L" : "M"}${xOf(t).toFixed(1)},${yOf(c.fn(t)).toFixed(1)}`;
    }
    return d;
  };

  function stop() {
    voice.current?.stop(0.15);
    voice.current = null;
    run.current = null;
    setProg(null);
  }
  useCleanup(stop);
  const play = (w = which) => {
    stop();
    setWhich(w);
    const c = curves[w];
    const dur = c.total / speed;
    const vo = createLiveVoice({ freq: midiToHz(music.saMidi + c.fn(0)), level: 0.17 });
    vo.set({ vibWidth: 0, cutoff: midiToHz(music.saMidi) * 8 });
    const hz = [];
    const nPts = Math.max(50, Math.round(dur * 120));
    for (let i = 0; i <= nPts; i++) hz.push(midiToHz(music.saMidi + c.fn((i / nPts) * c.total)));
    const at = vo.curve(hz, dur);
    vo.gain.setValueAtTime(0.17, at + dur - 0.05);
    vo.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.12);
    voice.current = vo;
    run.current = { at, dur, total: c.total };
    setProg(0);
  };
  useFrame(() => {
    const r = run.current;
    if (!r) return;
    const k = (getCtx().currentTime - r.at) / r.dur;
    if (k >= 1.05) { stop(); return; }
    setProg(Math.max(0, Math.min(1, k)));
  }, prog != null);

  const phT = prog != null ? prog * cur.total : null;
  const swName = (semi) => DISPLAY[((semi % 12) + 12) % 12];
  return (
    <>
      <div className="vis-stage">
        <svg viewBox="0 0 360 220" className="vis-svg" role="img" aria-label={`${o.name} pitch curve`}>
          {/* swara grid */}
          {o.grid.map((semi) => {
            const y = yOf(semi);
            const idx = ((semi % 12) + 12) % 12;
            return (
              <g key={semi}>
                <line x1={X0} x2={X1} y1={y} y2={y} stroke="var(--line-2)" />
                <text x="8" y={y + 5} className="vis-mid" style={{ fontSize: 15 }}>{swName(semi)}{idx === 6 ? "ˈ" : ""}</text>
                {KOMAL.has(idx) && <line x1="8" x2="19" y1={y + 8} y2={y + 8} stroke="var(--ink)" strokeWidth="1.6" />}
                <text x="24" y={y + 4} className="vis-lbl" style={{ fontSize: 8.5 }}>{noteLabel(music.saMidi + semi, music.saMidi, "western").replace(/-?\d+$/, "")}</text>
              </g>
            );
          })}
          <text x={X1} y="16" className="vis-lbl" textAnchor="end">time →</text>
          <text x={X0} y="16" className="vis-mid" style={{ fontFamily: "var(--music), var(--sans)" }}>{o.name}: {o.mark}</text>
          {/* the other version, faint */}
          <path d={pathFor(which === "orn" ? curves.plain : curves.orn)} fill="none" stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="3 4" opacity="0.6" />
          {/* this version: full faint + revealed portion */}
          <path d={pathFor(cur)} fill="none" stroke="var(--accent)" strokeWidth="3" opacity="0.28" strokeLinejoin="round" />
          <path d={pathFor(cur)} pathLength="1" fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"
            strokeDasharray="1 1" strokeDashoffset={prog == null ? 0 : 1 - prog} />
          {phT != null && (
            <g transform={`translate(${xOf(phT).toFixed(1)} ${yOf(cur.fn(phT)).toFixed(1)})`}>
              <circle r="10" fill="var(--accent)" opacity="0.25" />
              <circle r="5" fill="var(--accent)" />
            </g>
          )}
          {phT != null && <line x1={xOf(phT)} x2={xOf(phT)} y1={Y0 - 6} y2={Y1 + 6} stroke="var(--accent)" strokeWidth="1" opacity="0.4" />}
          <text x={X0} y="208" className="vis-lbl">{which === "orn" ? "ornamented (solid) · plain (dashed)" : "plain (solid) · ornamented (dashed)"}</text>
        </svg>
      </div>
      {narration}
      <div className="card stack-sm vis-controls">
        <Chips value={orn} onChange={(k) => { stop(); setOrn(k); }} options={Object.entries(ORN).map(([k, v]) => [k, v.name])} />
        <div className="row between wrap">
          <Seg value={speed} onChange={setSpeed} options={[[0.5, "½ speed"], [1, "Normal"]]} />
          <span className="small muted">on your Sa ({noteLabel(music.saMidi, music.saMidi, "western")})</span>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <PlayBtn on={prog != null && which === "orn"} onClick={() => (prog != null && which === "orn" ? stop() : play("orn"))} label={`Play ${o.name.toLowerCase()}`} />
          <PlayBtn on={prog != null && which === "plain"} onClick={() => (prog != null && which === "plain" ? stop() : play("plain"))} label="Play it plain" primary={false} />
        </div>
      </div>
    </>
  );
}
