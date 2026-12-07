// The bow hold: a side view of the right hand on the frog, with tappable
// hotspots, a frog↔tip flex animation and a "common mistakes" pose.

import React, { useEffect, useRef, useState } from "react";
import { Seg } from "../ui.jsx";
import { useFrame, useReducedMotion, useTween, lerpPose, PlayBtn, Spot, WoodDefs } from "./kit.jsx";

export const steps = [
  { title: "A hand that hangs", focus: null, text: "A good bow hold is a relaxed hand hanging on the stick, not a grip. Each finger has one job; together they let arm weight flow into the string. Tap the numbered dots to explore." },
  { title: "1 · Bent thumb", focus: "thumb", text: "The thumb tip sits on the stick at the corner of the frog, angled a little toward the hair. It stays bent outward like a soft spring — never locked straight." },
  { title: "2 · Middle fingers drape", focus: "middle", text: "The 2nd and 3rd fingers drape over the stick, the 2nd roughly opposite the thumb, tips resting on the frog. They hang; they don't squeeze." },
  { title: "3 · Index leans in", focus: "index", text: "The index finger touches the stick around its middle joint. Leaning into it puts arm weight into the string — the upper half of the bow needs it most." },
  { title: "4 · Pinky on top", focus: "pinky", text: "The curved pinky stands on top of the stick and balances the bow's weight near the frog. Rounded, never straight." },
  { title: "Fingers are springs", focus: null, flex: true, text: "Near the frog the fingers curve more; toward the tip they lengthen and the index leans in. This small, constant flex is what makes bow changes smooth." },
  { title: "Common mistakes", focus: null, mistakes: true, text: "Locked straight thumb, pointing index, clenched fist, stiff straight pinky: each one blocks the weight and makes the sound tight. Toggle back to compare." },
];

const INFO = {
  thumb: { n: 1, label: "Thumb", text: "Bent, tip at the frog's corner, opposite the middle fingers. Soft, never locked." },
  middle: { n: 2, label: "Middle fingers", text: "2nd and 3rd fingers drape over the stick; the 2nd sits roughly opposite the thumb." },
  index: { n: 3, label: "Index", text: "Contacts the stick near its middle joint; leans in to add weight, most of all near the tip." },
  pinky: { n: 4, label: "Pinky", text: "Curved, tip on top of the stick — the counterweight near the frog." },
  wrist: { n: 5, label: "Wrist", text: "Level and soft; the hand hangs from the arm's weight and leans slightly toward the index." },
};

const FROG = {
  iM: [212, 80], iP: [203, 109], iD: [200, 133], iT: [205, 148],
  mM: [234, 77], mP: [235, 106], mD: [239, 128], mT: [245, 142],
  rM: [256, 77], rP: [259, 104], rD: [263, 126], rT: [267, 140],
  pM: [277, 82], pP: [287, 91], pD: [293, 103], pT: [292, 116],
  tB: [292, 178], tI: [258, 157], tT: [250, 129],
};
const TIP = {
  iM: [210, 83], iP: [197, 108], iD: [189, 130], iT: [187, 146],
  mM: [234, 79], mP: [232, 107], mD: [233, 131], mT: [236, 147],
  rM: [256, 79], rP: [257, 106], rD: [259, 130], rT: [262, 145],
  pM: [277, 84], pP: [289, 93], pD: [297, 105], pT: [298, 117],
  tB: [292, 178], tI: [263, 159], tT: [250, 129],
};
const BAD = {
  iM: [212, 80], iP: [190, 92], iD: [171, 100], iT: [153, 106],
  mM: [234, 77], mP: [239, 110], mD: [231, 137], mT: [220, 145],
  rM: [256, 77], rP: [262, 110], rD: [255, 139], rT: [244, 149],
  pM: [277, 82], pP: [291, 95], pD: [303, 107], pT: [313, 118],
  tB: [292, 178], tI: [271, 153], tT: [250, 129],
};
const FINGERS = [
  { key: "index", pts: ["iM", "iP", "iD", "iT"], w: 13 },
  { key: "middle", pts: ["mM", "mP", "mD", "mT"], w: 13.5 },
  { key: "middle", pts: ["rM", "rP", "rD", "rT"], w: 12.5 },
];
const SKIN = "#ebb894";
const SKIN_EDGE = "#b98463";

function Finger({ pts, w, dim, glow, light }) {
  const d = `M${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" L")}`;
  const tip = pts[pts.length - 1];
  return (
    <g opacity={dim ? 0.5 : 1} filter={glow ? "url(#bh-glow)" : undefined} className="vis-fade">
      <path d={d} fill="none" stroke={SKIN_EDGE} strokeWidth={w + 3} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={light ? "#f4cfb0" : SKIN} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      {pts.slice(1, -1).map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={w * 0.16} fill={SKIN_EDGE} opacity="0.45" />)}
      <circle cx={tip[0]} cy={tip[1]} r={w * 0.22} fill="#f6d2b8" opacity="0.8" />
    </g>
  );
}

export function BowHoldScene({ data, narration }) {
  const reduce = useReducedMotion();
  const [focus, setFocus] = useState(data.focus);
  const [mistakes, setMistakes] = useState(!!data.mistakes);
  const [flex, setFlex] = useState(!!data.flex);
  const [flexK, setFlexK] = useState(0);
  const phase = useRef(0);
  useEffect(() => { setFocus(data.focus); setMistakes(!!data.mistakes); setFlex(!!data.flex && !reduce); }, [data, reduce]);

  useFrame((t, dt) => {
    phase.current += dt / 3.2;
    setFlexK(0.5 - 0.5 * Math.cos(2 * Math.PI * phase.current));
  }, flex && !mistakes);
  useEffect(() => { if (!flex) { phase.current = 0; setFlexK(0); } }, [flex]);

  const bad = useTween(mistakes ? 1 : 0, 650);
  const pose = lerpPose(lerpPose(FROG, TIP, flexK), BAD, bad);
  const P = (k) => pose[k];
  const dimOthers = (k) => focus != null && focus !== k && focus !== "wrist";
  const hot = (k) => focus === k && !mistakes;

  const spots = [
    ["thumb", 322, 184], ["middle", 226, 170], ["index", 176, 140], ["pinky", 320, 100], ["wrist", 318, 30],
  ];
  const bowAt = flexK; // 0 frog → 1 tip, for the mini map

  return (
    <>
      <div className="vis-stage">
        <svg viewBox="0 0 360 220" className="vis-svg" role="img" aria-label="bow hold diagram">
          <WoodDefs id="bh" />
          <defs>
            <linearGradient id="bh-back" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f3c9a6" /><stop offset="1" stopColor="#e2a982" /></linearGradient>
          </defs>
          <g transform="translate(-50 0) scale(1.1)">
          {/* forearm + back of hand + thumb web (behind the bow) */}
          <path d="M296,44 L372,-12 L372,58 L330,88 Z" fill={SKIN} stroke={SKIN_EDGE} strokeWidth="1.5" opacity={dimOthers("wrist") ? 0.5 : 1} />
          <path d="M202,90 C192,60 218,40 254,38 C290,36 318,44 334,66 C342,80 336,96 320,104 C306,110 292,96 282,92 C262,86 236,88 202,90 Z"
            fill="url(#bh-back)" stroke={SKIN_EDGE} strokeWidth="1.5" opacity={dimOthers("wrist") ? 0.5 : 1} />
          <path d="M308,96 C322,120 320,158 302,182 L288,180 C298,154 296,124 286,100 Z" fill="#d39a74" stroke={SKIN_EDGE} strokeWidth="1.2" opacity={dimOthers("thumb") ? 0.5 : 1} />

          {[[212, 80], [234, 77], [256, 77], [277, 82]].map(([x, y]) => <path key={x} d={`M${x - 7},${y - 6} q7,-6 14,0`} fill="none" stroke={SKIN_EDGE} strokeWidth="1.2" opacity="0.6" />)}
          {/* bow: hair, stick, frog, screw */}
          <line x1="-10" y1="150" x2="254" y2="150" stroke="#f5f0e1" strokeWidth="4" />
          <rect x="-10" y="118.5" width="312" height="7" rx="3.5" fill="url(#bh-stick)" />
          <path d="M252,126 L300,126 L300,141 C296,153 270,155 258,151 L252,141 Z" fill="#1c1917" />
          <rect x="250" y="126" width="5" height="26" rx="1.5" fill="#cbd5e1" />
          <circle cx="281" cy="137" r="4.2" fill="#e0e7ff" stroke="#94a3b8" />
          <rect x="300" y="118" width="22" height="8" rx="2" fill="#cbd5e1" />
          <rect x="306" y="118" width="3" height="8" fill="#1c1917" />
          <rect x="314" y="118" width="3" height="8" fill="#1c1917" />

          {/* fingers over the stick, then pinky and thumb */}
          {FINGERS.map((f, i) => <Finger key={i} pts={f.pts.map(P)} w={f.w} dim={dimOthers(f.key)} glow={hot(f.key)} />)}
          <Finger pts={["pM", "pP", "pD", "pT"].map(P)} w={11} dim={dimOthers("pinky")} glow={hot("pinky")} />
          <Finger pts={["tB", "tI", "tT"].map(P)} w={14} dim={dimOthers("thumb")} glow={hot("thumb")} light />

          {!mistakes && focus && focus !== "wrist" && (
            <Spot x={focus === "thumb" ? 252 : focus === "pinky" ? 292 : focus === "index" ? 202 : 250} y={focus === "thumb" ? 140 : focus === "pinky" ? 112 : focus === "index" ? 122 : 128} r={focus === "middle" ? 26 : 18} />
          )}

          {/* numbered hotspots */}
          {!mistakes && spots.map(([k, x, y]) => (
            <g key={k} className={`vis-hot-zone ${focus === k ? "on" : ""}`} onClick={() => setFocus(focus === k ? null : k)} transform={`translate(${x} ${y})`}>
              <circle r="16" fill="transparent" />
              <circle className="hz" r="10" />
              <text y="3.5" textAnchor="middle">{INFO[k].n}</text>
            </g>
          ))}

          {/* mistake markers */}
          {bad > 0.6 && (
            <g opacity={(bad - 0.6) / 0.4}>
              {[[272, 160, "locked thumb", 300, 192], [150, 104, "pointing index", 112, 88], [232, 150, "clenched fist", 186, 184], [306, 106, "stiff pinky", 322, 140]].map(([x, y, label, lx, ly]) => (
                <g key={label}>
                  <Spot x={x} y={y} r={11} tone="bad" />
                  <text x={lx} y={ly} className="vis-lbl bad" textAnchor="middle">✗ {label}</text>
                </g>
              ))}
            </g>
          )}

          </g>
          {/* where on the bow we are (flex demo) */}
          {flex && !mistakes && (
            <g transform="translate(16 18)">
              <rect width="120" height="6" rx="3" fill="var(--line-2)" />
              <circle cx={6 + (1 - bowAt) * 108} cy="3" r="6" fill="var(--accent)" />
              <text x="0" y="22" className="vis-lbl">tip</text>
              <text x="120" y="22" className="vis-lbl" textAnchor="end">frog</text>
              <text x="0" y="38" className="vis-lbl hot">{bowAt < 0.5 ? "near the frog: curved" : "toward the tip: longer fingers"}</text>
            </g>
          )}
          {!flex && !mistakes && <text x="14" y="24" className="vis-lbl">tip ←</text>}
        </svg>
      </div>
      {narration}
      <div className="card stack-sm vis-controls">
        <div className="row between wrap">
          <Seg value={mistakes} onChange={setMistakes} options={[[false, "✓ Correct"], [true, "✗ Mistakes"]]} />
          <PlayBtn on={flex} onClick={() => { setFlex(!flex); setMistakes(false); }} label="Flex demo" stopLabel="Stop flex" primary={false} />
        </div>
        {focus && INFO[focus] && !mistakes ? (
          <div key={focus} className="callout tip pop"><strong>{INFO[focus].n} · {INFO[focus].label}. </strong>{INFO[focus].text}</div>
        ) : (
          <p className="small muted" style={{ margin: 0 }}>{mistakes ? "Each red ring marks tension. Fix one at a time — the thumb first." : "Tap a numbered dot on the hand."}</p>
        )}
        <div className="callout" style={{ borderColor: "var(--line-2)", background: "var(--bg-2)" }}>
          <strong>Try it:</strong> hold a pencil like this first. Then do 10 “pinky push-ups”: bow upright, pinky lifts and lowers the stick while the thumb stays bent.
        </div>
      </div>
    </>
  );
}
