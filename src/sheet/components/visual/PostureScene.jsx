// Posture & setup: a side-profile player with violin and shoulder rest, an
// interactive 8-point checklist, "show the mistake" pose morphs per point,
// and the no-hands test.

import React, { useEffect, useState } from "react";
import { setDone, useStore } from "../../lib/store.js";
import { confetti, toast, Icon } from "../ui.jsx";
import { useTween, lerpPose, Spot } from "./kit.jsx";

const ITEMS = [
  { id: "feet", label: "Feet & balance", text: "Feet about shoulder-width apart, weight even, knees soft — never locked.", bad: "Feet together and locked knees make the whole body stiff and wobbly." },
  { id: "collar", label: "On the collarbone", text: "The violin's end rests on your collarbone, close to the neck — not out on the shoulder.", bad: "Resting it out on the shoulder pushes the violin sideways and strains the left arm." },
  { id: "head", label: "Head rests, doesn't clamp", text: "Let the head's weight settle on the chinrest. Jaw relaxed, neck long.", bad: "Clamping down and craning the neck forward builds tension in neck and shoulders." },
  { id: "shoulders", label: "Shoulders down", text: "Both shoulders low and loose. Nothing lifts to grip the violin.", bad: "A hunched shoulder squeezing up to hold the violin tires you fast and kills vibrato." },
  { id: "rest", label: "Shoulder rest fills the gap", text: "A shoulder rest (or a cloth) fills the space between violin and shoulder, so nothing has to lift.", bad: "Without support the shoulder creeps up to fill the gap." },
  { id: "scroll", label: "Scroll up", text: "Violin roughly level, scroll about as high as your nose, pointing a little to the left.", bad: "A drooping scroll makes the bow slide toward the fingerboard and the tone goes weak." },
  { id: "elbow", label: "Elbow under the violin", text: "The left elbow hangs under the violin and swings to reach the different strings.", bad: "An elbow tucked back against the ribs leaves the fingers short of the higher strings." },
  { id: "wrist", label: "Straight wrist", text: "A straight line from forearm to knuckles; the palm doesn't touch the neck.", bad: "A collapsed wrist with the palm on the neck blocks the fingers and shifting." },
];

export const steps = [
  { title: "Set up before you play", focus: null, text: "Good posture makes everything else easier. Tap each point on the figure (or in the list) and check it on yourself; flip “Show the mistake” to see what to avoid." },
  ...ITEMS.map((it) => ({ title: it.label, focus: it.id, text: it.text })),
  { title: "The no-hands test", focus: null, noHands: true, text: "Hold the violin with just the head and collarbone, then let the left hand drop. If it stays up, your setup is balanced — the hand is free to move." },
];

const GOOD = {
  head: [226, 58], headRot: [0, 0], shoulder: [240, 106], collar: [218, 104],
  elbow: [182, 160], wristOff: [14, 18], pivot: [242, 97], vRot: [8, 0], rest: [1, 0], feet: [1, 0], free: [0, 0],
};
const BAD = {
  feet: { feet: [0.15, 0] },
  collar: { pivot: [262, 92], vRot: [4, 0] },
  head: { head: [216, 64], headRot: [16, 0] },
  shoulders: { shoulder: [242, 90], collar: [220, 94], pivot: [242, 88] },
  rest: { rest: [0, 0], shoulder: [242, 92], collar: [220, 96], pivot: [242, 90] },
  scroll: { vRot: [-11, 0] },
  elbow: { elbow: [214, 168] },
  wrist: { wristOff: [5, 3] },
};
const NO_HANDS = { elbow: [226, 196], free: [1, 0] };

const SKIN = "#ebb894";
const EDGE = "#b98463";
const SHIRT = "#56637a";
const SHIRT_EDGE = "#3c475a";
const rad = (d) => (d * Math.PI) / 180;

export function PostureScene({ data, narration }) {
  const s = useStore();
  const [focus, setFocus] = useState(null);
  const [showBad, setShowBad] = useState(false);
  const [checked, setChecked] = useState({});
  useEffect(() => { setFocus(data.focus); setShowBad(false); }, [data]);

  const badK = useTween(showBad && focus ? 1 : 0, 650);
  const freeK = useTween(data.noHands ? 1 : 0, 900);
  const target = focus && BAD[focus] ? { ...GOOD, ...BAD[focus] } : GOOD;
  const p = lerpPose(lerpPose(GOOD, target, badK), { ...GOOD, ...NO_HANDS }, freeK);

  // violin axis: from the end button (pivot) toward the scroll, tilted up by vRot
  const a = rad(p.vRot[0]);
  const along = (d, off = 0) => [p.pivot[0] - d * Math.cos(a) - off * Math.sin(a), p.pivot[1] - d * Math.sin(a) + off * Math.cos(a)];
  const neckPt = along(146, -6);
  const scrollPt = along(180, -2);
  const hangPt = [208, 214];
  const hand = [neckPt[0] + (hangPt[0] - neckPt[0]) * p.free[0], neckPt[1] + 10 + (hangPt[1] - neckPt[1] - 10) * p.free[0]];
  const wrist = [hand[0] + p.wristOff[0] * (1 - p.free[0]), hand[1] + p.wristOff[1] * (1 - p.free[0]) - 14 * p.free[0]];
  const sh = p.shoulder;

  const toggleCheck = (id) => {
    const next = { ...checked, [id]: !checked[id] };
    setChecked(next);
    if (ITEMS.every((it) => next[it.id])) {
      confetti(window.innerWidth / 2, window.innerHeight / 3);
      toast("Posture check complete 🎻");
      setDone("vis-posture-check");
    }
  };
  const spotAt = {
    feet: [323, 190], collar: [p.collar[0] - 6, p.collar[1] + 6], head: [p.head[0] - 12, p.head[1] + 22], shoulders: [sh[0] + 6, sh[1] - 8],
    rest: [p.pivot[0] - 4, p.pivot[1] + 21], scroll: scrollPt, elbow: p.elbow, wrist,
  };
  const item = ITEMS.find((it) => it.id === focus);
  const allDone = ITEMS.filter((it) => checked[it.id]).length;

  return (
    <>
      <div className="vis-stage">
        <svg viewBox="0 0 360 220" className="vis-svg" role="img" aria-label="violin posture">
          <defs>
            <linearGradient id="ps-wood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#d97706" /><stop offset="1" stopColor="#7c2d12" /></linearGradient>
          </defs>
          {/* level guide at nose height */}
          <line x1="20" x2="210" y1={p.head[1]} y2={p.head[1]} stroke="var(--info)" strokeDasharray="4 5" opacity={focus === "scroll" ? 0.8 : 0.25} />
          <text x="22" y={p.head[1] - 5} className="vis-lbl" style={{ fill: "var(--info)", opacity: focus === "scroll" ? 1 : 0.6 }}>nose height</text>

          {/* torso */}
          <path d={`M${p.collar[0]},${p.collar[1]} C${p.collar[0] - 6},${p.collar[1] + 40} 212,170 214,224 L264,224 L264,150 C265,${sh[1] + 12} ${sh[0] + 20},${sh[1] - 2} ${sh[0]},${sh[1]} Q230,${sh[1] - 8} ${p.collar[0]},${p.collar[1]} Z`}
            fill={SHIRT} stroke={SHIRT_EDGE} strokeWidth="1.5" />
          {/* neck + head */}
          <path d={`M${(p.collar[0] + sh[0]) / 2 + 2},${Math.min(p.collar[1], sh[1]) + 2} L${p.head[0] + 6},${p.head[1] + 14}`} stroke={SKIN} strokeWidth="19" strokeLinecap="round" />
          <g transform={`translate(${p.head[0]} ${p.head[1]}) rotate(${p.headRot[0]})`}>
            <circle r="23" fill={SKIN} stroke={EDGE} strokeWidth="1.5" />
            <path d="M-21,-4 L-29,6 L-21,9" fill={SKIN} stroke={EDGE} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M-6,-24 C10,-30 28,-18 24,4 C20,-6 12,-12 2,-14 C-4,-15 -8,-18 -6,-24 Z" fill="#3f2a1d" />
            <circle cx="-12" cy="-4" r="2" fill="#3f2a1d" />
            <path d="M-19,15 q4,2 7,0" stroke={EDGE} strokeWidth="1.4" fill="none" />
            <ellipse cx="9" cy="2" rx="4" ry="6" fill="#e2a982" stroke={EDGE} />
            {focus === "head" && showBad && <path d="M18,22 l6,-4 M14,26 l7,-2" stroke="var(--danger)" strokeWidth="1.6" />}
          </g>

          {/* left arm (behind the violin) */}
          <path d={`M${sh[0] - 4},${sh[1] + 8} L${p.elbow[0]},${p.elbow[1]} L${wrist[0]},${wrist[1]}`} fill="none" stroke={SHIRT_EDGE} strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M${sh[0] - 4},${sh[1] + 8} L${p.elbow[0]},${p.elbow[1]} L${wrist[0]},${wrist[1]}`} fill="none" stroke={SHIRT} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M${wrist[0]},${wrist[1]} L${hand[0] + 4},${hand[1]}`} stroke={SKIN} strokeWidth="12" strokeLinecap="round" />

          {/* violin, side profile */}
          <g transform={`translate(${p.pivot[0]} ${p.pivot[1]}) rotate(${p.vRot[0]})`}>
            <g opacity={p.rest[0]}>
              <path d="M-34,9 C-26,15 -8,15 2,9" fill="none" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
              <line x1="-30" y1="12" x2="-30" y2="19" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
              <line x1="-2" y1="12" x2="-2" y2="19" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
            </g>
            <path d="M0,-7 C-6,-10 -20,-10 -30,-9 L-94,-8 L-94,8 L-30,9 C-20,10 -6,10 0,7 Z" fill="url(#ps-wood)" stroke="#431407" strokeWidth="1.2" />
            <rect x="-26" y="-14" width="22" height="6" rx="3" fill="#1c1917" />
            <rect x="-48" y="-15" width="3" height="7" fill="#fde68a" />
            <path d="M-94,-5 L-160,-4 L-160,3 L-94,4 Z" fill="#92400e" />
            <rect x="-152" y="-11" width="112" height="4" rx="1.5" fill="#1c1917" />
            <line x1="-8" y1="-12" x2="-160" y2="-9" stroke="#e7e5e4" strokeWidth="0.8" />
            <rect x="-176" y="-7" width="18" height="10" rx="2" fill="#92400e" />
            <circle cx="-180" cy="-3" r="7" fill="#92400e" stroke="#431407" />
            <path d="M-180,-7 a4,4 0 1,1 -3,6" fill="none" stroke="#431407" strokeWidth="1.2" />
          </g>
          {/* fingers over the neck */}
          {p.free[0] < 0.5 && [0, 1, 2].map((i) => (
            <path key={i} d={`M${hand[0] + 2 - i * 9},${hand[1] - 2} q-3,-14 ${-8 - i * 2},${-14 - i}`} stroke={SKIN} strokeWidth="6" strokeLinecap="round" fill="none" opacity={1 - p.free[0] * 2} />
          ))}
          <circle cx={hand[0]} cy={hand[1]} r="7" fill={SKIN} stroke={EDGE} strokeWidth="1.2" />

          {/* feet inset */}
          <g transform="translate(292 160)">
            <rect width="62" height="52" rx="10" fill="var(--bg)" stroke="var(--line-2)" />
            <text x="31" y="12" className="vis-lbl" textAnchor="middle">feet</text>
            {[-1, 1].map((sd) => (
              <ellipse key={sd} cx={31 + sd * (5 + 12 * p.feet[0])} cy="33" rx="5.5" ry="11" fill={SKIN} stroke={EDGE} />
            ))}
          </g>

          {/* hotspots */}
          {ITEMS.map((it, i) => {
            const [x, y] = spotAt[it.id];
            return (
              <g key={it.id} className={`vis-hot-zone ${focus === it.id ? "on" : ""} ${checked[it.id] ? "done" : ""}`} transform={`translate(${x} ${y})`}
                onClick={() => setFocus(focus === it.id ? null : it.id)}>
                <circle r="13" fill="transparent" />
                <circle className="hz" r="8" />
                <text y="3.5" textAnchor="middle" style={{ fontSize: 9 }}>{checked[it.id] ? "✓" : i + 1}</text>
              </g>
            );
          })}
          {focus && <Spot x={spotAt[focus][0]} y={spotAt[focus][1]} r={18} tone={showBad ? "bad" : "accent"} />}
          {showBad && focus && <text x="12" y="20" className="vis-lbl bad" style={{ fontSize: 12 }}>✗ the mistake</text>}
          {data.noHands && <text x="12" y="20" className="vis-lbl good" style={{ fontSize: 12 }}>no hands — still balanced ✓</text>}
        </svg>
      </div>
      {narration}
      <div className="card stack-sm vis-controls">
        {item ? (
          <div key={item.id + showBad} className={`vis-verdict ${showBad ? "bad" : "good"} pop`}>
            <span className="vv-emoji">{showBad ? "✗" : "✓"}</span>
            <span className="grow"><strong>{item.label}</strong><span className="small" style={{ color: "var(--ink-2)" }}>{showBad ? item.bad : item.text}</span></span>
          </div>
        ) : (
          <p className="small muted" style={{ margin: 0 }}>Tap a numbered point, then tick it off once you've checked it in a mirror.</p>
        )}
        <div className="row between wrap">
          <button className={`btn small ${showBad ? "danger" : ""}`} onClick={() => setShowBad(!showBad)} disabled={!focus}>{showBad ? "Show it right" : "Show the mistake"}</button>
          <span className="small muted">{allDone}/{ITEMS.length} checked{s.done["vis-posture-check"] ? " · done before ✓" : ""}</span>
        </div>
        <div className="vis-checklist">
          {ITEMS.map((it, i) => (
            <button key={it.id} className={`${focus === it.id ? "on" : ""} ${checked[it.id] ? "done" : ""}`} onClick={() => { setFocus(it.id); }}>
              <span className="box" onClick={(e) => { e.stopPropagation(); toggleCheck(it.id); }} role="checkbox" aria-checked={!!checked[it.id]} aria-label={`checked: ${it.label}`}>
                <Icon name="check" size={14} stroke={3} />
              </span>
              <span className="grow">{i + 1}. {it.label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
