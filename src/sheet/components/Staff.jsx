import React, { useEffect, useMemo, useRef, useState } from "react";
import { playVoice, getBus, getCtx } from "../lib/audio.js";
import { useSound } from "../lib/useSound.js";
import { midiToHz, nameToMidi, SWARA_NAMES } from "../lib/notation.js";
import {
  BASE, ALTER, ACC_GLYPH, CLEF_W, keySigList, timeInfo, timeExtra, groupIndex, parseStaff, countSyllable, layoutX, staffLayout, headsOf, playPlan, packRows,
} from "../lib/staffText.js";
import { Icon } from "./ui.jsx";
import { useGlide, useReducedMotion } from "./Notation.jsx";

// SVG staff renderer for the compact text format documented in lib/staffText.js
// ("D4:q E4:e F#4:h r:q |", chords "D4+A4:h", marks "A4:q:dn,st", bars |: :| |.).
// Everything from staffText.js is re-exported, so callers can keep importing from here.
export * from "../lib/staffText.js";

const GAP = 10;
const LINE = "#2b2620";
const INK = "#1f1a14";
const HL = "#ea580c";
const PAPER = "#fffdf6";
const MUTED = "#6b6255";

const LABEL_ACC = { "#": "♯", b: "♭", x: "♯♯", bb: "♭♭" };

/** An accidental at (x, y = the note's line): ♯ ♭ ♮ from the font; 𝄪 and 𝄫 drawn (fallback fonts make them tiny). */
function Acc({ g, x, y, ink, small = false }) {
  const paren = g.startsWith("(");
  const core = paren ? g.slice(1, -1) : g;
  const fs = small ? 11 : 16;
  const k = small ? 0.7 : 1;
  let el;
  if (core === "𝄪") {
    const cx = x + 5 * k;
    const r = 3.4 * k;
    el = (
      <g stroke={ink} strokeWidth={1.5 * k} strokeLinecap="square">
        <line x1={cx - r} y1={y - r} x2={cx + r} y2={y + r} /><line x1={cx + r} y1={y - r} x2={cx - r} y2={y + r} />
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => <rect key={`${a}${b}`} x={cx + a * r - 1.6 * k} y={y + b * r - 1.6 * k} width={3.2 * k} height={3.2 * k} fill={ink} stroke="none" />)}
      </g>
    );
  } else if (core === "𝄫") el = <text x={x - 5 * k} y={y + 5 * k} fontSize={fs} letterSpacing="-3" fill={ink}>♭♭</text>;
  else el = <text x={x} y={y + 5 * k} fontSize={fs} fill={ink}>{core}</text>;
  if (!paren) return el;
  return (
    <g>
      <text x={x - 6 * k} y={y + 5 * k} fontSize={fs - 2} fill={ink}>(</text>
      {el}
      <text x={x + 10 * k} y={y + 5 * k} fontSize={fs - 2} fill={ink}>)</text>
    </g>
  );
}

// ---- small engraved symbols (paths, so they print the same everywhere) ----
function Sym({ kind, x, y, ink }) {
  switch (kind) {
    case "st": return <circle cx={x} cy={y} r="1.8" fill={ink} />;
    case "wd": return <path d={`M${x - 2.2},${y - 4} L${x + 2.2},${y - 4} L${x},${y + 2.5} Z`} fill={ink} />;
    case "ac": return <path d={`M${x - 5.5},${y - 3.2} L${x + 5},${y} L${x - 5.5},${y + 3.2}`} fill="none" stroke={ink} strokeWidth="1.3" />;
    case "ma": return <path d={`M${x - 4.5},${y + 3.5} L${x},${y - 4.5} L${x + 4.5},${y + 3.5}`} fill="none" stroke={ink} strokeWidth="1.6" />;
    case "te": return <line x1={x - 5.5} x2={x + 5.5} y1={y} y2={y} stroke={ink} strokeWidth="1.6" />;
    case "dn": return <g><rect x={x - 5.5} y={y - 8} width="11" height="2.6" fill={ink} /><line x1={x - 4.8} x2={x - 4.8} y1={y - 7} y2={y} stroke={ink} strokeWidth="1.3" /><line x1={x + 4.8} x2={x + 4.8} y1={y - 7} y2={y} stroke={ink} strokeWidth="1.3" /></g>;
    case "up": return <path d={`M${x - 4.5},${y - 10} L${x},${y} L${x + 4.5},${y - 10}`} fill="none" stroke={ink} strokeWidth="1.3" />;
    case "fe": return <g><path d={`M${x - 8},${y} A8,8 0 0 1 ${x + 8},${y}`} fill="none" stroke={ink} strokeWidth="1.8" /><circle cx={x} cy={y - 2} r="1.7" fill={ink} /></g>;
    case "o": return <circle cx={x} cy={y - 3.5} r="3.3" fill="none" stroke={ink} strokeWidth="1.2" />;
    case "tr": return <text x={x - 6} y={y} fontSize="14" fontStyle="italic" fontWeight="800" fontFamily="var(--serif), serif" fill={ink}>tr</text>;
    case "mo":
    case "ml": return (
      <g>
        <path d={`M${x - 9},${y - 2} l3,-4 l3,5 l3,-5 l3,5 l3,-4`} fill="none" stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
        {kind === "ml" && <line x1={x} x2={x} y1={y - 9} y2={y + 2} stroke={ink} strokeWidth="1.2" />}
      </g>
    );
    case "tu": return <path d={`M${x - 9},${y - 1} c0,-6 5,-7 7,-3 l4,5 c2,4 7,3 7,-3`} fill="none" stroke={ink} strokeWidth="1.7" />;
    case "seg": return (
      <g>
        <path d={`M${x + 4},${y - 13} c-2,-3 -9,-2 -8,2 c1,4 9,3 8,8 c-1,4 -8,4 -9,1`} fill="none" stroke={ink} strokeWidth="1.8" />
        <line x1={x - 7} x2={x + 7} y1={y - 1} y2={y - 17} stroke={ink} strokeWidth="1.2" />
        <circle cx={x - 5} cy={y - 11} r="1.4" fill={ink} /><circle cx={x + 5} cy={y - 6} r="1.4" fill={ink} />
      </g>
    );
    case "coda": return (
      <g>
        <ellipse cx={x} cy={y - 8} rx="5" ry="6.5" fill="none" stroke={ink} strokeWidth="1.8" />
        <line x1={x - 9} x2={x + 9} y1={y - 8} y2={y - 8} stroke={ink} strokeWidth="1.2" />
        <line x1={x} x2={x} y1={y - 18} y2={y + 2} stroke={ink} strokeWidth="1.2" />
      </g>
    );
    default: return null;
  }
}
const STACK_H = { o: 9, finger: 12, bow: 13, orn: 14, fe: 11, text: 15, bpm: 16, sign: 21, nav: 15, rehearsal: 22 };

/**
 * Staff renderer.
 *   notes | items   staff string, or pre-parsed items (lib/staffConvert.js)
 *   keySig, time    "D", "Bb", "Em"… · "4/4", "6/8", "C", "C|", "3+2+2/8"
 *   meter           time signature for beaming/counting when `time` isn't drawn (continuation systems)
 *   names / sargam  label row: letter names, and/or swaras relative to this Sa ("D4") — both = two rows
 *   highlight       index | Set of indices | (i, item) => bool
 *   noteStyle       (i, item) => { color, label, labelColor } for per-note feedback
 *   rhythm          single-line rhythm staff (pitches ignored)
 *   width           justify to this width (systems of a long piece)
 *   clef            false to hide the clef (continuation systems keep it by default)
 *   count           label every note/rest with its counting syllable (1 e & a, trip-let, 1–6 in 6/8)
 *   tight           denser spacing (song systems on a phone)
 *   zoom            draw at this size (1 = a 10 px staff space); `width` stays in staff units
 *   barNums         measure numbers above the staff: [{ at: index of the bar item before the measure (-1 = start), num }]
 *   nowBar          the measure number being played (its number is lit and pulses)
 */
export function Staff({ notes, items: givenItems, keySig = "C", time, meter, names = false, sargam, highlight = -1, onNoteTap, height, rhythm = false, width, noteStyle: givenStyle, clef = true, count = false, tight = false, zoom = 1, barNums, nowBar }) {
  const items = givenItems || parseStaff(notes);
  const T = timeInfo(time || meter);
  const noteStyle = count
    ? (i, it) => {
      const st = givenStyle?.(i, it) || {};
      if (st.label != null) return st;
      const c = countSyllable(starts[i], time || meter);
      return { ...st, label: it.type === "rest" ? `(${c})` : c };
    }
    : givenStyle;
  const sig = rhythm ? [] : keySigList(keySig);
  const keyAlt = new Map(sig.map((s) => [s.letter, ALTER[s.acc]]));
  const isHl = typeof highlight === "function" ? highlight : highlight instanceof Set ? (i) => highlight.has(i) : (i) => i === highlight;

  // ---- horizontal layout + measure-scoped accidentals ----
  const showClef = clef && !rhythm;
  const L = staffLayout(items, { keySig, time, rhythm, clef, tight, width });
  const { xs, accShown, chordAcc, starts, x0, W } = L;
  const lastIt = items[items.length - 1];
  const closing = lastIt?.type === "bar" ? lastIt : null;

  // ---- vertical layout ----
  const noteItems = items.filter((i) => i.type === "note");
  const posOf = (it) => (rhythm ? 4 : it.pos);
  const allPos = noteItems.flatMap((it) => (rhythm ? [4] : [...headsOf(it), ...(it.marks?.grace || [])].map((h) => h.pos)));
  const minPos = Math.min(0, ...allPos);
  const maxPos = Math.max(8, ...allPos);
  const hasTuplet = items.some((i) => i.tuplet);
  const top = 18 + Math.max(0, maxPos - 8) * (GAP / 2) + 14 + (hasTuplet ? 10 : 0);
  const bottomY = top + 4 * GAP;
  const lineY = top + 2 * GAP; // rhythm staff's single line
  const y = (p) => (rhythm ? lineY : bottomY - p * (GAP / 2));
  const span = (it) => {
    if (rhythm || !it.chord) return [posOf(it), posOf(it)];
    const ps = headsOf(it).map((h) => h.pos);
    return [Math.min(...ps), Math.max(...ps)];
  };
  const both = !!(names && sargam);
  const labels = names || sargam || noteStyle;

  // ---- beams ----
  const beamable = (it) => it.type === "note" && BASE[it.base] <= 0.5;
  const beams = [];
  let cur = [];
  items.forEach((it, i) => {
    const g = groupIndex(starts[i], T);
    const same = cur.length && cur[cur.length - 1] === i - 1 && groupIndex(starts[cur[0]], T) === g;
    if (beamable(it) && same) cur.push(i);
    else {
      if (cur.length > 1) beams.push(cur);
      cur = beamable(it) ? [i] : [];
    }
  });
  if (cur.length > 1) beams.push(cur);

  const stem = new Map(); // i → { up, tipY, beamed }
  for (const b of beams) {
    const ps = b.map((i) => { const [lo, hi] = span(items[i]); return (lo + hi) / 2; });
    const up = rhythm || ps.reduce((a, p) => a + p, 0) / ps.length < 4;
    const sx = (i) => xs[i] + (up ? 5.8 : -5.8);
    const x1 = sx(b[0]);
    const x2 = sx(b[b.length - 1]);
    const dy = y(ps[ps.length - 1]) - y(ps[0]);
    const slope = x2 > x1 ? Math.max(-0.12, Math.min(0.12, dy / (x2 - x1))) : 0;
    let base = up ? Infinity : -Infinity;
    for (const i of b) {
      const [lo, hi] = span(items[i]);
      const need = up ? y(hi) - 30 : y(lo) + 30;
      const at = need - slope * (sx(i) - x1);
      base = up ? Math.min(base, at) : Math.max(base, at);
    }
    const beamY = (xx) => base + slope * (xx - x1);
    for (const i of b) stem.set(i, { up, tipY: beamY(sx(i)), beamed: true });
    b.up = up;
    b.beamY = beamY;
    b.sx = sx;
  }
  items.forEach((it, i) => {
    if (it.type !== "note" || stem.has(i) || it.dur >= 4) return;
    const [lo, hi] = span(it);
    const up = rhythm || hi - 4 < 4 - lo;
    stem.set(i, { up, tipY: up ? y(hi) - 33 : y(lo) + 33, beamed: false });
  });

  // ---- tuplet brackets (a run closes when it fills whole beats) ----
  const tuplets = [];
  let run = null;
  items.forEach((it, i) => {
    if (it.type === "bar" || !it.tuplet) { run = null; return; }
    if (!run || run.n !== it.tuplet) { run = { n: it.tuplet, idx: [], sum: 0 }; }
    run.idx.push(i);
    run.sum += it.dur;
    const whole = Math.abs(run.sum - Math.round(run.sum)) < 1e-3 && run.sum > 0.5;
    const compoundBeat = (it.tuplet === 2 || it.tuplet === 4) && Math.abs(run.sum / 1.5 - Math.round(run.sum / 1.5)) < 1e-3;
    if (whole || compoundBeat) { tuplets.push(run); run = null; }
  });

  // ---- marks: per-note stacks above, articulations, the dynamics row ----
  const draw = !rhythm;
  const above = new Map(); // i → [{ kind, y, ... }]
  const nearArt = new Map(); // i → { y, kinds }
  let minAbove = Infinity;
  let maxBelow = -Infinity;
  const stackTop = new Map();
  if (draw) {
    items.forEach((it, i) => {
      const m = it.marks;
      if (it.type === "bar" || !m) return;
      const sm = stem.get(i);
      let base;
      if (it.type === "note") {
        const [lo, hi] = span(it);
        base = Math.min(top - 6, y(hi) - 9, sm?.up ? sm.tipY - 5 : Infinity);
        const arts = ["st", "wd", "ac", "ma", "te"].filter((k) => m[k]);
        if (arts.length) {
          const below = sm ? sm.up : false;
          const ay = below ? y(lo) + 10 : y(hi) - 10;
          nearArt.set(i, { y: ay, below, kinds: arts });
          if (below) maxBelow = Math.max(maxBelow, ay + 4 + (arts.length - 1) * 7);
          else base = Math.min(base, ay - 6 - (arts.length - 1) * 7);
        }
      } else base = top - 6;
      const list = [];
      let yy = base;
      const push = (kind, h, extra = {}) => { list.push({ kind, y: yy, ...extra }); yy -= h; };
      if (m.o) push("o", STACK_H.o);
      if (m.finger != null) push("finger", STACK_H.finger);
      if (m.dn) push("dn", STACK_H.bow);
      if (m.up) push("up", STACK_H.bow);
      for (const k of ["tr", "mo", "ml", "tu"]) if (m[k]) push(k, STACK_H.orn);
      if (m.fe) push("fe", STACK_H.fe);
      if (m.mm) push("mm", 18);
      if (m.text) push("text", STACK_H.text);
      if (m.bpm) push("bpm", STACK_H.bpm);
      if (m.seg) push("seg", STACK_H.sign);
      if (m.coda) push("coda", STACK_H.sign);
      if (m.tocoda) push("tocoda", STACK_H.nav);
      if (m.fine) push("fine", STACK_H.nav);
      if (m.dc || m.ds) push("dcds", STACK_H.nav);
      if (m.rehearsal) push("rehearsal", STACK_H.rehearsal);
      if (list.length) above.set(i, list);
      stackTop.set(i, yy);
      minAbove = Math.min(minAbove, yy);
    });
  }
  // spans: consecutive notes sharing a flag (bars in between don't break them)
  const spansOf = (flag) => {
    const out = [];
    let curS = null;
    items.forEach((it, i) => {
      if (it.type === "bar") return;
      if (it.marks?.[flag]) { if (curS) curS.push(i); else { curS = [i]; out.push(curS); } } else curS = null;
    });
    return out;
  };
  const topOf = (i) => {
    const it = items[i];
    if (stackTop.has(i)) return stackTop.get(i);
    if (it.type !== "note") return top - 6;
    const sm = stem.get(i);
    return Math.min(top - 6, y(span(it)[1]) - 9, sm?.up ? sm.tipY - 5 : Infinity);
  };
  const octSpans = draw ? spansOf("8va").map((s) => ({ s, y: Math.min(...s.map(topOf)) - 4 })) : [];
  const voltaY = Math.min(top - 18, ...items.map((it, i) => (it.type === "bar" ? Infinity : topOf(i) - 6)), ...octSpans.map((o) => o.y - 14));
  const voltas = draw ? ["v1", "v2"].flatMap((f) => spansOf(f).map((s) => ({ s, n: f === "v1" ? 1 : 2 }))) : [];
  for (const o of octSpans) minAbove = Math.min(minAbove, o.y - 12);
  if (voltas.length) minAbove = Math.min(minAbove, voltaY - 14);
  const shift = Math.max(0, Math.ceil(6 - minAbove));

  // dynamics row (below the staff)
  const hairpins = draw ? [...spansOf("cr").map((s) => ({ s, cr: true })), ...spansOf("dim").map((s) => ({ s, cr: false }))] : [];
  const hasDyn = draw && (hairpins.length > 0 || items.some((it) => it.marks?.dyn || it.marks?.below));
  let lowest = bottomY + 6;
  items.forEach((it, i) => {
    if (it.type !== "note") return;
    const sm = stem.get(i);
    lowest = Math.max(lowest, y(span(it)[0]) + 8, sm && !sm.up ? sm.tipY + 4 : -Infinity);
  });
  lowest = Math.max(lowest, maxBelow + 4);
  const dynY = hasDyn ? Math.max(bottomY + 22, lowest + 16) : null;
  let labelY = rhythm ? lineY + 34 : bottomY + Math.max(0, -minPos) * (GAP / 2) + 30;
  if (dynY != null) labelY = Math.max(labelY, dynY + 20);
  if (!labels && maxBelow > -Infinity) labelY = Math.max(labelY, maxBelow + 22);
  // (no labels: still room for the clef's tail, which reaches ~2.6 spaces below the staff)
  const H = (height || (labels ? labelY + 8 + (both ? 14 : 0) : Math.max(labelY - 12, dynY != null ? dynY + 10 : 0, showClef ? bottomY + 30 : 0))) + shift;

  const saMidi = sargam ? nameToMidi(sargam) : null;
  const swaraOf = (midi) => {
    const d = midi - saMidi;
    const oct = Math.floor(d / 12);
    // one mark per octave, like the sargam notation: S' taar, S'' ati-taar, S, mandra
    return SWARA_NAMES[((d % 12) + 12) % 12] + (oct > 0 ? "'".repeat(oct) : oct < 0 ? ",".repeat(-oct) : "");
  };
  const letterOf = (h) => `${h.letter}${LABEL_ACC[h.acc] || ""}`;
  const noteIdx = [];
  items.forEach((it, i) => { if (it.type === "note") noteIdx.push(i); });
  const nextNote = (i) => noteIdx.find((j) => j > i);

  // slurs: ( … ) pairs in order
  const slurs = [];
  if (draw) {
    const open = [];
    items.forEach((it, i) => {
      const m = it.marks;
      if (!m || it.type !== "note") return;
      for (let k = 0; k < (m.slurEnd || 0); k++) { const a = open.pop(); if (a != null) slurs.push([a, i]); }
      for (let k = 0; k < (m.slurStart || 0); k++) open.push(i);
    });
  }

  const barLine = (it, nx, key) => {
    const y1 = rhythm ? lineY - 12 : top;
    const y2 = rhythm ? lineY + 12 : bottomY;
    const thin = (xx) => <line x1={xx} x2={xx} y1={y1} y2={y2} stroke={LINE} strokeWidth="1.2" />;
    const thick = (xx) => <rect x={xx - 1.8} y={y1} width="3.6" height={y2 - y1} fill={LINE} />;
    const dots = (xx) => (
      <g fill={LINE}>
        <circle cx={xx} cy={rhythm ? lineY - 5 : top + GAP * 1.5} r="1.9" />
        <circle cx={xx} cy={rhythm ? lineY + 5 : top + GAP * 2.5} r="1.9" />
      </g>
    );
    const k = it.kind;
    // stroke positions: see the bar-line table in lib/staffText.js
    return (
      <g key={key}>
        {!k && thin(nx - 1)}
        {k === "double" && <>{thin(nx - 3)}{thin(nx + 1)}</>}
        {k === "final" && <>{thin(nx - 4)}{thick(nx + 2)}</>}
        {k === "start" && <>{thick(nx - 4)}{thin(nx + 1)}{dots(nx + 6)}</>}
        {k === "end" && <>{dots(nx - 8)}{thin(nx - 3)}{thick(nx + 3)}</>}
        {k === "both" && <>{dots(nx - 9)}{thin(nx - 4)}{thick(nx + 1)}{thin(nx + 6)}{dots(nx + 11)}</>}
      </g>
    );
  };

  const markLabel = (m) => (m.dc ? `D.C. al ${items.some((x) => x.marks?.tocoda) ? "Coda" : items.some((x) => x.marks?.fine) ? "Fine" : ""}`.replace(/ al $/, "")
    : `D.S. al ${items.some((x) => x.marks?.tocoda) ? "Coda" : items.some((x) => x.marks?.fine) ? "Fine" : ""}`.replace(/ al $/, ""));

  return (
    <svg width={zoom === 1 ? W : +(W * zoom).toFixed(2)} height={zoom === 1 ? H : +(H * zoom).toFixed(2)} viewBox={`0 0 ${W} ${H}`} style={width ? { display: "block" } : { minWidth: "100%" }} className="staff-svg">
      <g transform={shift ? `translate(0 ${shift})` : undefined}>
        {barNums && barNums.map((b) => {
          const bx = b.at < 0 ? x0 - 12 : xs[b.at] - 1;
          const now = b.num === nowBar;
          return (
            <text key={`m${b.num}${now ? "n" : ""}`} className={`bar-no ${now ? "now" : ""}`} x={bx} y={top - 7} textAnchor="middle"
              fontSize="10" fontStyle="italic" fontWeight={now ? 800 : 600} fontFamily="var(--serif), serif" fill={now ? HL : MUTED}>{b.num}</text>
          );
        })}
        {rhythm
          ? <line x1={6} x2={W - 6} y1={lineY} y2={lineY} stroke={LINE} strokeWidth="1.2" />
          : [0, 1, 2, 3, 4].map((i) => <line key={i} x1={6} x2={W - 6} y1={top + i * GAP} y2={top + i * GAP} stroke={LINE} strokeWidth="1" />)}
        {!closing && <line x1={W - 6} x2={W - 6} y1={rhythm ? lineY - 12 : top} y2={rhythm ? lineY + 12 : bottomY} stroke={LINE} strokeWidth="2" />}
        {/* engraved size: curl round the G line, ~1.8 spaces above the staff and ~2.5 below (Noto Music
            ink = 1.34 em up / 0.41 em down). It was 6.4 spaces and stuck out of the box — cut off in print. */}
        {showClef && <text x={8} y={bottomY + GAP * 0.6} fontSize={GAP * 4.8} fontFamily="var(--music)" fill={LINE}>𝄞</text>}
        {sig.map((s, i) => (
          <text key={i} x={(showClef ? CLEF_W - 6 : 10) + i * 11} y={y(s.pos) + 5} fontSize="17" fill={LINE}>{s.acc === "#" ? "♯" : "♭"}</text>
        ))}
        {time && (() => {
          const tx = (showClef ? CLEF_W - 6 : 8) + sig.length * 11 + 6;
          const mid = rhythm ? lineY : top + 2 * GAP;
          if (T.symbol) {
            return (
              <g fill={LINE}>
                <text x={tx + 6} y={mid + 9} textAnchor="middle" fontFamily="var(--serif), serif" fontWeight="800" fontSize="27">C</text>
                {T.symbol === "C|" && <line x1={tx + 7} x2={tx + 7} y1={mid - 15} y2={mid + 15} stroke={LINE} strokeWidth="1.6" />}
              </g>
            );
          }
          const cx = tx + 6 + timeExtra(time) / 2 + (timeExtra(time) ? 2 : 0); // two digits: centre them in the extra room
          return (
            <g fontFamily="var(--serif)" fontWeight="800" fontSize="21" fill={LINE} textAnchor="middle">
              <text x={cx} y={mid - 2}>{T.top}</text><text x={cx} y={mid + 18}>{T.den}</text>
            </g>
          );
        })()}

        {voltas.map((v, k) => {
          const a = v.s[0];
          const b = v.s[v.s.length - 1];
          const nb = items[b + 1]?.type === "bar" ? xs[b + 1] + 4 : xs[b] + 12;
          const xa = xs[a] - 14;
          return (
            <g key={`v${k}`}>
              <path d={`M${xa},${voltaY + 12} L${xa},${voltaY} L${nb - 2},${voltaY}${v.n === 1 ? ` L${nb - 2},${voltaY + 12}` : ""}`} fill="none" stroke={INK} strokeWidth="1.2" />
              <text x={xa + 4} y={voltaY + 11} fontSize="11" fontWeight="800" fill={INK} fontFamily="var(--serif), serif">{v.n}.</text>
            </g>
          );
        })}
        {octSpans.map((o, k) => {
          const xa = xs[o.s[0]] - 8;
          const xb = xs[o.s[o.s.length - 1]] + 9;
          return (
            <g key={`o${k}`}>
              <text x={xa} y={o.y} fontSize="12" fontStyle="italic" fontWeight="800" fill={INK} fontFamily="var(--serif), serif">8va</text>
              <path d={`M${xa + 22},${o.y - 4} L${xb},${o.y - 4} L${xb},${o.y + 3}`} fill="none" stroke={INK} strokeWidth="1" strokeDasharray="3 2.5" />
            </g>
          );
        })}

        {items.map((it, i) => {
          const nx = xs[i];
          const st = noteStyle?.(i, it) || {};
          if (it.type === "bar") return barLine(it, nx, i);
          const hl = isHl(i, it);
          const ink = st.color || (hl ? HL : INK);
          const m = draw ? it.marks : null;
          const stackEls = (above.get(i) || []).map((s, k) => {
            const sy = s.y;
            if (["o", "dn", "up", "tr", "mo", "ml", "tu", "fe", "seg", "coda"].includes(s.kind)) return <Sym key={k} kind={s.kind} x={nx} y={sy} ink={ink} />;
            if (s.kind === "finger") return <text key={k} x={nx} y={sy} textAnchor="middle" fontSize="11" fontWeight="800" fill={ink}>{m.finger}</text>;
            if (s.kind === "text") return <text key={k} x={nx - 6} y={sy} fontSize="12" fontWeight={/^[A-Z]/.test(m.text) ? 800 : 600} fontStyle={/^[A-Z]/.test(m.text) ? "normal" : "italic"} fontFamily="var(--serif), serif" fill={INK}>{m.text}</text>;
            if (s.kind === "bpm") {
              const b = m.bpm;
              return (
                <g key={k} fill={INK}>
                  <ellipse cx={nx - 2} cy={sy - 3} rx="3.6" ry="2.6" transform={`rotate(-20 ${nx - 2} ${sy - 3})`} fill={b.base === "h" ? PAPER : INK} stroke={INK} strokeWidth="1" />
                  <line x1={nx + 1.4} x2={nx + 1.4} y1={sy - 3} y2={sy - 14} stroke={INK} strokeWidth="1" />
                  {b.base === "e" && <path d={`M${nx + 1.4},${sy - 14} q5,4 4,9`} fill="none" stroke={INK} strokeWidth="1.1" />}
                  {b.dotted && <circle cx={nx + 5} cy={sy - 3} r="1.2" />}
                  <text x={nx + (b.dotted ? 9 : 6)} y={sy} fontSize="12" fontWeight="800" fontFamily="var(--serif), serif">= {b.n}</text>
                </g>
              );
            }
            if (s.kind === "mm") return <text key={k} x={nx} y={sy} textAnchor="middle" fontSize="15" fontWeight="800" fontFamily="var(--serif), serif" fill={INK}>{m.mm}</text>;
            if (s.kind === "tocoda") return <g key={k}><text x={nx + 8} y={sy} textAnchor="end" fontSize="11.5" fontWeight="700" fontStyle="italic" fontFamily="var(--serif), serif" fill={INK}>To Coda</text><Sym kind="coda" x={nx + 18} y={sy + 3} ink={INK} /></g>;
            if (s.kind === "fine") return <text key={k} x={nx + 10} y={sy} textAnchor="end" fontSize="12" fontWeight="800" fontStyle="italic" fontFamily="var(--serif), serif" fill={INK}>Fine</text>;
            if (s.kind === "dcds") return <text key={k} x={nx + 12} y={sy} textAnchor="end" fontSize="12" fontWeight="800" fontStyle="italic" fontFamily="var(--serif), serif" fill={INK}>{markLabel(m)}</text>;
            if (s.kind === "rehearsal") {
              const wv = 9 * String(m.rehearsal).length + 8;
              return <g key={k}><rect x={nx - 6 - wv / 2} y={sy - 15} width={wv} height="18" fill="none" stroke={INK} strokeWidth="1.4" /><text x={nx - 6} y={sy - 1} textAnchor="middle" fontSize="13" fontWeight="900" fontFamily="var(--serif), serif" fill={INK}>{m.rehearsal}</text></g>;
            }
            return null;
          });
          const below = [];
          if (m?.dyn) below.push(<text key="dyn" x={nx - 6} y={dynY} fontSize="14" fontWeight="800" fontStyle="italic" fontFamily="var(--serif), serif" fill={INK}>{m.dyn}</text>);
          if (m?.below) below.push(<text key="bt" x={nx - 6 + (m.dyn ? 20 : 0)} y={dynY} fontSize="12" fontStyle="italic" fontFamily="var(--serif), serif" fill={INK}>{m.below}</text>);
          if (it.type === "rest") {
            const ry = rhythm ? lineY : top + GAP * 2;
            return (
              <g key={i} fill={ink} className={`staff-note ${hl ? "hl" : ""}`}>
                {m?.mm ? (
                  <g>
                    <rect x={nx - 20} y={top + GAP * 2 - 3.5} width="40" height="7" />
                    <line x1={nx - 20} x2={nx - 20} y1={top + GAP * 1.5} y2={top + GAP * 2.5} stroke={ink} strokeWidth="1.3" />
                    <line x1={nx + 20} x2={nx + 20} y1={top + GAP * 1.5} y2={top + GAP * 2.5} stroke={ink} strokeWidth="1.3" />
                  </g>
                ) : it.base === "w" ? <rect x={nx - 6} y={rhythm ? lineY : top + GAP} width="12" height="5" />
                  : BASE[it.base] >= 2 ? <rect x={nx - 6} y={(rhythm ? lineY : top + GAP * 2) - 5} width="12" height="5" />
                  : BASE[it.base] >= 1 ? <text x={nx - 5} y={ry + 8} fontSize="26" fontFamily="var(--music)">𝄽</text>
                  : BASE[it.base] >= 0.5 ? <text x={nx - 4} y={ry + 6} fontSize="22" fontFamily="var(--music)">𝄾</text>
                  : <text x={nx - 4} y={ry + 8} fontSize="22" fontFamily="var(--music)">𝄿</text>}
                {it.dotted && <circle cx={nx + 10} cy={ry - 2} r="1.8" />}
                {stackEls}
                {below}
                {st.label && <text x={nx} y={labelY} textAnchor="middle" fontSize="11" fontWeight="800" fill={st.labelColor || MUTED}>{st.label}</text>}
              </g>
            );
          }
          const p = posOf(it);
          const ny = y(p);
          const filled = BASE[it.base] < 2;
          const sm = stem.get(i);
          const up = sm ? sm.up : true;
          const [lo, hi] = span(it);
          // heads, with seconds in a chord pushed to the other side of the stem
          const hs = rhythm ? [{ h: it, dx: 0 }] : headsOf(it).map((h) => ({ h, dx: 0 })).sort((a, b) => a.h.pos - b.h.pos);
          if (hs.length > 1) {
            const order = up ? hs : [...hs].reverse();
            let prev = null;
            for (const o of order) {
              if (prev && Math.abs(o.h.pos - prev.h.pos) === 1 && prev.dx === 0) o.dx = up ? 11.6 : -11.6;
              prev = o;
            }
          }
          const minDx = Math.min(0, ...hs.map((o) => o.dx));
          const maxDx = Math.max(0, ...hs.map((o) => o.dx));
          const ledgers = [];
          if (!rhythm) {
            for (let q = -2; q >= lo; q -= 2) ledgers.push(q);
            for (let q = 10; q <= hi; q += 2) ledgers.push(q);
          }
          // accidentals: main note + chord notes, in columns so they don't collide
          const accs = [];
          if (!rhythm) {
            const list = [];
            if (accShown[i]) list.push({ pos: it.pos, g: accShown[i] });
            (it.chord || []).forEach((h, k) => { const g = chordAcc[i]?.[k]; if (g) list.push({ pos: h.pos, g }); });
            list.sort((a, b) => b.pos - a.pos);
            const cols = [];
            for (const a of list) {
              let c = 0;
              while ((cols[c] || []).some((p2) => Math.abs(p2 - a.pos) < 6)) c++;
              (cols[c] = cols[c] || []).push(a.pos);
              accs.push({ ...a, x: nx - 20 + minDx - c * 8 - (a.g.startsWith("(") ? 8 : 0) });
            }
          }
          const nameLabel = (it.chord ? hs.map((o) => letterOf(o.h)).join("·") : letterOf(it));
          const swLabel = saMidi != null ? (it.chord ? hs.map((o) => swaraOf(o.h.midi)).join("·") : swaraOf(it.midi)) : null;
          const label = st.label ?? (both ? nameLabel : swLabel ?? (names ? nameLabel : null));
          const nn = it.tie ? nextNote(i) : null;
          const art = nearArt.get(i);
          const stemX = nx + (up ? 5.8 : -5.8);
          const diaTop = m?.dia;
          return (
            <g key={i} className={`staff-note ${hl ? "hl" : ""}`} onClick={() => onNoteTap?.(i, it)}>
              <rect x={nx - 12} y={Math.max(0, top - 30)} width="24" height={Math.max(10, H - shift - Math.max(0, top - 30))} fill="transparent" />
              {ledgers.map((q) => <line key={q} x1={nx - 10 + minDx} x2={nx + 10 + maxDx} y1={y(q)} y2={y(q)} stroke={LINE} strokeWidth="1" />)}
              {accs.map((a, k) => <Acc key={`a${k}`} g={a.g} x={a.x} y={y(a.pos)} ink={ink} />)}
              {m?.grace && (() => {
                const n = m.grace.length;
                const lead = (accs.length ? 20 - minDx : 4) + 6;
                const gx = (k) => nx - lead - (n - k) * 9;
                const gy = (g) => y(g.pos);
                const tipY = Math.min(...m.grace.map(gy)) - 20;
                return (
                  <g>
                    {m.grace.map((g, k) => {
                      const gl = [];
                      for (let q = -2; q >= g.pos; q -= 2) gl.push(q);
                      for (let q = 10; q <= g.pos; q += 2) gl.push(q);
                      const ga = (ALTER[g.acc] ?? 0) !== (keyAlt.get(g.letter) ?? 0) ? (g.acc === "" || g.acc === "n" ? "♮" : ACC_GLYPH[g.acc]) : "";
                      return (
                        <g key={`g${k}`}>
                          {gl.map((q) => <line key={q} x1={gx(k) - 6} x2={gx(k) + 6} y1={y(q)} y2={y(q)} stroke={LINE} strokeWidth="0.9" />)}
                          {ga && <Acc g={ga} x={gx(k) - 11} y={gy(g)} ink={ink} small />}
                          <ellipse cx={gx(k)} cy={gy(g)} rx="4.2" ry="3.1" transform={`rotate(-20 ${gx(k)} ${gy(g)})`} fill={ink} />
                          <line x1={gx(k) + 3.9} x2={gx(k) + 3.9} y1={gy(g)} y2={n > 1 ? tipY : gy(g) - 20} stroke={ink} strokeWidth="1" />
                        </g>
                      );
                    })}
                    {n === 1
                      ? <g><path d={`M${gx(0) + 3.9},${gy(m.grace[0]) - 20} q5,4 4,10`} fill="none" stroke={ink} strokeWidth="1.1" /><line x1={gx(0) - 2} x2={gx(0) + 10} y1={gy(m.grace[0]) - 6} y2={gy(m.grace[0]) - 16} stroke={ink} strokeWidth="1" /></g>
                      : <g><rect x={gx(0) + 3.9} y={tipY} width={(n - 1) * 9} height="2.4" fill={ink} /><rect x={gx(0) + 3.9} y={tipY + 4} width={(n - 1) * 9} height="2.4" fill={ink} /></g>}
                    <path d={`M${gx(0)},${Math.max(...m.grace.map(gy)) + 6} Q${(gx(0) + nx) / 2},${Math.max(...m.grace.map(gy), ny) + 13} ${nx - 4},${ny + 6}`} fill="none" stroke={ink} strokeWidth="0.9" />
                  </g>
                );
              })()}
              {m?.arp && (
                <path d={`M${nx - 12 + minDx},${y(lo) + 5} ${Array.from({ length: Math.max(1, Math.round((y(lo) - y(hi) + 10) / 6)) }, (_, k) => `l${k % 2 ? -3 : 3},-6`).join(" ")}`} fill="none" stroke={ink} strokeWidth="1.2" />
              )}
              {hs.map((o, k) => {
                const hx = nx + o.dx;
                const hy = y(rhythm ? 4 : o.h.pos);
                const isDia = !rhythm && diaTop && (it.chord ? o === hs[hs.length - 1] : true);
                return isDia
                  ? <path key={`h${k}`} className="head" d={`M${hx - 6},${hy} L${hx},${hy - 5} L${hx + 6},${hy} L${hx},${hy + 5} Z`} fill={PAPER} stroke={ink} strokeWidth="1.5" />
                  : <ellipse key={`h${k}`} className="head" cx={hx} cy={hy} rx="6.3" ry="4.5" transform={`rotate(-20 ${hx} ${hy})`} fill={filled ? ink : PAPER} stroke={ink} strokeWidth={filled ? 0 : 1.7} />;
              })}
              {sm && <line className="stem" x1={stemX} x2={stemX} y1={(up ? y(lo) : y(hi)) + (up ? -1 : 1)} y2={sm.tipY} stroke={ink} strokeWidth="1.4" />}
              {sm && !sm.beamed && BASE[it.base] <= 0.5 && [0, ...(BASE[it.base] <= 0.25 ? [7] : []), ...(BASE[it.base] <= 0.125 ? [14] : [])].map((o) => (sm.up
                ? <path key={o} d={`M${nx + 5.8},${sm.tipY + o} q8,7 7,15`} fill="none" stroke={ink} strokeWidth="1.6" />
                : <path key={o} d={`M${nx - 5.8},${sm.tipY - o} q8,-7 7,-15`} fill="none" stroke={ink} strokeWidth="1.6" />))}
              {m?.trem && [0, 1, 2].map((k) => {
                const cy = sm ? (up ? y(hi) - 14 - k * 5 : y(lo) + 10 + k * 5) : y(hi) - 12 - k * 5;
                const cx = sm ? stemX : nx;
                return <path key={`t${k}`} d={`M${cx - 4.5},${cy + 2} L${cx + 4.5},${cy - 2}`} stroke={ink} strokeWidth="2.4" />;
              })}
              {it.dotted && hs.map((o, k) => {
                const hp = rhythm ? 4 : o.h.pos;
                return <circle key={`d${k}`} cx={nx + 11 + maxDx} cy={!rhythm && hp % 2 === 0 ? y(hp) - GAP / 4 : y(hp) - (rhythm ? 3 : 0)} r="1.8" fill={ink} />;
              })}
              {it.tie && (() => {
                const x2 = nn != null ? xs[nn] - 7 : W - 8;
                const belowT = sm ? sm.up : true;
                return hs.map((o, k) => {
                  const hy = y(rhythm ? 4 : o.h.pos);
                  const ty = hy + (belowT ? 7 : -7);
                  const bend = belowT ? 7 : -7;
                  return <path key={`ti${k}`} d={`M${nx + 6},${ty} Q${(nx + 6 + x2) / 2},${ty + bend * 1.6} ${x2},${ty}`} fill="none" stroke={ink} strokeWidth="1.4" />;
                });
              })()}
              {m?.gl && nextNote(i) != null && (() => {
                const j = nextNote(i);
                return <line x1={nx + 8} y1={ny} x2={xs[j] - 9 - (accShown[j] ? 14 : 0)} y2={y(items[j].pos)} stroke={ink} strokeWidth="1.3" />;
              })()}
              {art && art.kinds.map((k, n) => <Sym key={`ar${k}`} kind={k} x={nx} y={art.below ? art.y + n * 7 : art.y - n * 7} ink={ink} />)}
              {stackEls}
              {below}
              {label != null && (
                <text x={nx} y={labelY} textAnchor="middle" fontSize="11" fontWeight="800" fill={st.labelColor || (hl ? HL : MUTED)}>{label}</text>
              )}
              {both && st.label == null && swLabel != null && (
                <text x={nx} y={labelY + 14} textAnchor="middle" fontSize="11" fontWeight="800" fill={hl ? HL : "#9a5b13"}>{swLabel}</text>
              )}
            </g>
          );
        })}

        {slurs.map(([a, b], k) => {
          const A = items[a];
          const B = items[b];
          const idx = [];
          for (let i = a; i <= b; i++) if (items[i].type === "note") idx.push(i);
          const allUp = idx.every((i) => stem.get(i)?.up);
          const aboveS = !allUp;
          const end = (i, it) => {
            const sm = stem.get(i);
            const [lo, hi] = span(it);
            if (aboveS) return Math.min(y(hi) - 8, sm?.up ? sm.tipY - 3 : Infinity);
            return y(lo) + 8;
          };
          const x1 = xs[a] + (aboveS && stem.get(a)?.up ? 6 : 1);
          const x2 = xs[b] - (aboveS || !stem.get(b)?.up ? 1 : 6);
          const y1 = end(a, A);
          const y2 = end(b, B);
          const inner = idx.slice(1, -1).map((i) => end(i, items[i]));
          const dx = Math.max(10, x2 - x1);
          const lift = Math.min(14, 5 + dx * 0.06);
          const target = aboveS
            ? Math.min(Math.min(y1, y2) - lift, ...inner.map((v) => v - 5))
            : Math.max(Math.max(y1, y2) + lift, ...inner.map((v) => v + 5));
          const h = (target - 0.125 * (y1 + y2)) / 0.75;
          const h2 = h + (aboveS ? -1.6 : 1.6);
          return (
            <path key={`s${k}`} d={`M${x1},${y1} C${x1 + dx * 0.25},${h} ${x2 - dx * 0.25},${h} ${x2},${y2} C${x2 - dx * 0.25},${h2} ${x1 + dx * 0.25},${h2} ${x1},${y1} Z`} fill={INK} stroke={INK} strokeWidth="0.6" />
          );
        })}

        {hairpins.map((hp, k) => {
          const xa = xs[hp.s[0]] - 4 + (items[hp.s[0]].marks?.dyn ? 18 : 0);
          const last = hp.s[hp.s.length - 1];
          const xb = Math.max(xa + 16, xs[last] + (hp.s.length === 1 ? 26 : 8));
          const cy = dynY - 4;
          return hp.cr
            ? <path key={`hp${k}`} d={`M${xb},${cy - 5} L${xa},${cy} L${xb},${cy + 5}`} fill="none" stroke={INK} strokeWidth="1.2" />
            : <path key={`hp${k}`} d={`M${xa},${cy - 5} L${xb},${cy} L${xa},${cy + 5}`} fill="none" stroke={INK} strokeWidth="1.2" />;
        })}

        {beams.map((b, k) => {
          const x1 = b.sx(b[0]);
          const x2 = b.sx(b[b.length - 1]);
          const dir = b.up ? 1 : -1;
          const color = b.every((i) => isHl(i, items[i])) ? HL : (noteStyle?.(b[0], items[b[0]])?.color && b.every((i) => noteStyle(i, items[i])?.color === noteStyle(b[0], items[b[0]])?.color) ? noteStyle(b[0], items[b[0]]).color : INK);
          const seg = (xa, xb, off) => (
            <path key={`${xa}-${off}`} d={`M${xa},${b.beamY(xa) + off} L${xb},${b.beamY(xb) + off} L${xb},${b.beamY(xb) + off + 4.5 * dir} L${xa},${b.beamY(xa) + off + 4.5 * dir} Z`} fill={color} />
          );
          const parts = [seg(x1 - 0.7, x2 + 0.7, 0)];
          // secondary (16th) and tertiary (32nd) beams
          [0.25, 0.125].forEach((lim, level) => {
            const off = (level + 1) * 7 * dir;
            b.forEach((i, j) => {
              if (BASE[items[i].base] > lim) return;
              const prev = j > 0 && BASE[items[b[j - 1]].base] <= lim;
              const next = j < b.length - 1 && BASE[items[b[j + 1]].base] <= lim;
              if (next) parts.push(seg(b.sx(i) - 0.7, b.sx(b[j + 1]) + 0.7, off));
              else if (!prev) {
                const stub = j === b.length - 1 ? -8 : 8;
                parts.push(seg(Math.min(b.sx(i), b.sx(i) + stub), Math.max(b.sx(i), b.sx(i) + stub), off));
              }
            });
          });
          return <g key={`b${k}`}>{parts}</g>;
        })}

        {tuplets.map((t, k) => {
          const first = t.idx[0];
          const last = t.idx[t.idx.length - 1];
          const xa = xs[first] - 4;
          const xb = xs[last] + 8;
          const beam = beams.find((b) => t.idx.every((i) => b.includes(i)));
          let ty;
          if (beam && beam.up) ty = Math.min(...t.idx.map((i) => beam.beamY(beam.sx(i)))) - 6;
          else {
            const ys = t.idx.map((i) => {
              const it = items[i];
              const sm = stem.get(i);
              const headY = it.type === "note" ? y(span(it)[1]) : top + GAP;
              return Math.min(headY - 8, sm?.up ? sm.tipY : headY - 8);
            });
            ty = Math.min(top - 4, ...ys) - 4;
          }
          const mid = (xa + xb) / 2;
          return (
            <g key={`t${k}`} fill={INK} stroke={INK}>
              {!beam && <path d={`M${xa},${ty + 4} L${xa},${ty} L${mid - 7},${ty} M${mid + 7},${ty} L${xb},${ty} L${xb},${ty + 4}`} fill="none" strokeWidth="1" />}
              <text x={mid} y={ty + 4} textAnchor="middle" fontSize="12" fontStyle="italic" fontWeight="800" stroke="none">{t.n}</text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** A container's width (phone width during SSR). */
function useBoxWidth(fallback = 360) {
  const ref = useRef(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setW(Math.max(260, Math.floor(el.clientWidth)));
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => setW(Math.max(260, Math.floor(el.clientWidth))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** Where a staff SVG draws: css px per unit and the left offset (viewBox letterboxing included). */
export function svgScale(svg) {
  const S = svg.getBoundingClientRect();
  const vb = svg.viewBox?.baseVal;
  if (!vb?.width) return { S, k: 1, dx: 0, dy: 0 };
  const k = Math.min(S.width / vb.width, S.height / vb.height);
  return { S, k, dx: (S.width - vb.width * k) / 2, dy: (S.height - vb.height * k) / 2 };
}

/**
 * Staff with a play button; while it plays one cursor glides from note to
 * note on the audio clock (the lit note jumps instead with reduced motion).
 * Long passages wrap into systems on one sheet; playback follows repeats,
 * D.C./D.S., ornaments and dynamics.
 */
export function StaffDemo({ notes, keySig, time, names, sargam, bpm = 84, count = false }) {
  const [hl, setHl] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [ph, setPh] = useState(null);
  const timers = useRef([]);
  const [ref, boxW] = useBoxWidth();
  const paperRef = useRef(null);
  const cursorRef = useRef(null);
  const reduced = useReducedMotion();
  const items = useMemo(() => parseStaff(notes), [notes]);
  // natural spacing if it fits, else denser spacing, else a little smaller, else systems (balanced)
  const { rows, tight, zoom } = useMemo(() => {
    const W = boxW - 4;
    const one = [{ from: 0, to: items.length }];
    const fits = (t, z) => layoutX(items, { keySig, time, tight: t }).end + 12 <= W / z;
    if (fits(false, 1)) return { rows: one, tight: false, zoom: 1 };
    for (const z of [1, 0.92, 0.84]) if (fits(true, z)) return { rows: one, tight: true, zoom: z };
    let best = null;
    for (const z of [1, 0.92, 0.84]) {
      const r = packRows(items, { keySig, time, width: W / z, tight: true, balance: true });
      if (!best || r.length < best.rows.length) best = { rows: r, tight: true, zoom: z };
    }
    return best;
  }, [items, keySig, time, boxW]);
  const multi = rows.length > 1;
  const rowW = multi ? (boxW - 4) / zoom : undefined;
  const glide = ph && !reduced ? ph : null;

  useGlide(glide, cursorRef, paperRef, () => {
    const P = paperRef.current.getBoundingClientRect();
    const svgs = [...paperRef.current.querySelectorAll(":scope > svg")];
    const at = new Map(); // item index → { x, y, w, h, row }
    rows.forEach((r, k) => {
      const svg = svgs[k];
      if (!svg) return;
      const its = multi ? items.slice(r.from, r.to) : items;
      const L = staffLayout(its, { keySig, time: k === 0 ? time : null, tight, width: rowW });
      const { S, k: sc, dx, dy } = svgScale(svg);
      const ls = [...svg.querySelectorAll(":scope > g > line")];
      if (ls.length < 5) return;
      const top = ls[0].getBoundingClientRect().top - P.top;
      const bottom = ls[4].getBoundingClientRect().bottom - P.top;
      const w = 26 * sc;
      const pad = 15 * sc;
      its.forEach((it, i) => {
        if (it.type === "note") at.set((multi ? r.from : 0) + i, { x: S.left - P.left + dx + L.xs[i] * sc - w / 2, y: top - pad, w, h: bottom - top + 2 * pad, row: k });
      });
      void dy;
    });
    const timeline = [];
    ph.plan.hl.forEach((h, j) => {
      const p = at.get(h.i);
      if (!p) return;
      const next = ph.plan.hl[j + 1];
      timeline.push({ t: h.t, end: next ? next.t : ph.plan.total, ...p });
    });
    return { timeline, baseW: 24, baseH: 60 };
  }, [rows, items, tight, zoom, boxW]);

  const snd = useSound();
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; snd.stop(); setPlaying(false); setHl(-1); setPh(null); };
  useEffect(() => stop, []);

  const play = () => {
    stop();
    setPlaying(true);
    const plan = playPlan(items, { bpm, keySig, time });
    const ctx = getCtx();
    const g = snd.fresh(); // Stop / leaving the page silences the rest of the example
    const t0 = ctx.currentTime + 0.15;
    for (const e of plan.events) g.voice(midiToHz(e.midi), t0 + e.t, e.dur, e.vel);
    for (const h of plan.hl) timers.current.push(setTimeout(() => setHl(items[h.i].type === "note" ? h.i : -1), (0.15 + h.t) * 1000));
    timers.current.push(setTimeout(stop, (0.15 + plan.total) * 1000 + 200));
    // seconds on the audio clock (output latency included) drive the glide
    setPh({ plan, spb: 1, now: () => ctx.currentTime - Math.min(0.3, Math.max(0, ctx.outputLatency || 0)) - t0 });
  };

  const tap = (i, it) => {
    setHl(i);
    const c = getCtx();
    headsOf(it).forEach((h) => playVoice(getBus(), midiToHz(h.midi), c.currentTime + 0.02, 0.7, it.chord ? 0.17 : 0.22));
  };

  return (
    <div className="stack-sm" ref={ref}>
      <div className="staff-wrap staff-sheet" ref={paperRef}>
        {rows.map((r, k) => (
          <Staff key={k} items={multi ? items.slice(r.from, r.to) : items} keySig={keySig} time={k === 0 ? time : null} meter={time} names={names} sargam={sargam} count={count}
            highlight={glide ? -1 : (i) => hl === r.from + i} onNoteTap={(i, it) => tap(r.from + i, it)} width={rowW} tight={tight} zoom={zoom} />
        ))}
        {glide && <div className="ss-cursor" ref={cursorRef} aria-hidden="true" />}
      </div>
      <div className="row">
        <button className="btn small" onClick={playing ? stop : play}>
          <Icon name={playing ? "stop" : "play"} size={15} /> {playing ? "Stop" : `Play at ${bpm} BPM`}
        </button>
        <span className="small muted">Tap a note to hear it</span>
      </div>
    </div>
  );
}
