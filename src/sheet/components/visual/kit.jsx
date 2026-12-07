// Shared pieces for the animated visual lessons: rAF loop, tweening, reduced
// motion, a labelled slider, note labels in the user's notation, wood defs.

import React, { useEffect, useRef, useState } from "react";
import { useStore } from "../../lib/store.js";
import { nameToMidi, midiToName, SWARA_NAMES } from "../../lib/notation.js";
import { openStrings } from "../../lib/fingering.js";

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/** true when the user asked the OS for less motion (SSR-safe, live). */
export function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return undefined;
    const f = () => setReduce(mq.matches);
    f();
    mq.addEventListener?.("change", f);
    return () => mq.removeEventListener?.("change", f);
  }, []);
  return reduce;
}

/** Calls cb(t, dt) every animation frame while `running` (t in seconds since start). */
export function useFrame(cb, running = true) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    if (!running) return undefined;
    let id = 0;
    let last = performance.now();
    let t = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      ref.current(t, dt);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [running]);
}

/** Smoothly animates a number toward `target` (instant when reduced motion). */
export function useTween(target, ms = 500) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(target);
  const from = useRef(target);
  const cur = useRef(target);
  useEffect(() => {
    if (reduce || typeof requestAnimationFrame === "undefined") { cur.current = target; setV(target); return undefined; }
    from.current = cur.current;
    const start = performance.now();
    let id = 0;
    const step = (now) => {
      const k = Math.min(1, (now - start) / ms);
      const val = lerp(from.current, target, easeInOut(k));
      cur.current = val;
      setV(val);
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [target, ms, reduce]);
  return v;
}

/** Interpolate two poses: objects of [x, y] points (same keys). */
export function lerpPose(a, b, t) {
  const out = {};
  for (const k of Object.keys(a)) out[k] = [lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t)];
  return out;
}

/** The user's Sa, tuning and notation, ready for labels and sound. */
export function useMusic() {
  const s = useStore();
  let saMidi = 62;
  try { saMidi = nameToMidi(s.settings.saName); } catch { /* keep D4 */ }
  const tuning = s.settings.tuning;
  const strings = openStrings(tuning, saMidi);
  return { saMidi, saName: s.settings.saName, tuning, strings, notation: s.settings.notation };
}

/** Swara name for a MIDI note relative to Sa, with ' / , octave marks. */
export function swaraOf(midi, saMidi) {
  const rel = midi - saMidi;
  const oct = Math.floor(rel / 12);
  const idx = ((rel % 12) + 12) % 12;
  return SWARA_NAMES[idx] + (oct > 0 ? "'".repeat(oct) : ",".repeat(-oct));
}

export const westernOf = (midi) => midiToName(midi).replace("#", "♯");

/** Label for a note in the user's preferred notation. */
export function noteLabel(midi, saMidi, notation) {
  if (notation === "western") return westernOf(midi);
  if (notation === "sargam") return swaraOf(midi, saMidi);
  return `${swaraOf(midi, saMidi)} · ${westernOf(midi).replace(/-?\d+$/, "")}`;
}

/** Labelled range input with a live value read-out. */
export function Slider({ label, value, min, max, step = 0.01, onChange, format, left, right }) {
  return (
    <label className="vis-slider">
      <span className="row between">
        <span className="vs-label">{label}</span>
        <span className="vs-val">{format ? format(value) : value}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
      {(left || right) && <span className="row between vs-ends"><span>{left}</span><span>{right}</span></span>}
    </label>
  );
}

/** Wood / metal gradients shared by the scenes (ids are prefixed per scene). */
export function WoodDefs({ id }) {
  return (
    <defs>
      <linearGradient id={`${id}-wood`} x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor="#d97706" /><stop offset="0.55" stopColor="#b45309" /><stop offset="1" stopColor="#7c2d12" />
      </linearGradient>
      <linearGradient id={`${id}-ebony`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#2a2622" /><stop offset="1" stopColor="#0f0d0b" />
      </linearGradient>
      <linearGradient id={`${id}-stick`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#a0522d" /><stop offset="1" stopColor="#5b2a12" />
      </linearGradient>
      <linearGradient id={`${id}-skin`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#f2c7a5" /><stop offset="1" stopColor="#d9a17c" />
      </linearGradient>
      <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="3" result="b" />
        <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
  );
}

/** A pulsing ring that marks "look here". */
export function Spot({ x, y, r = 14, tone = "accent" }) {
  return (
    <g className={`vis-spot ${tone}`} transform={`translate(${x} ${y})`}>
      <circle r={r} className="vis-spot-ring" />
      <circle r={r} className="vis-spot-core" />
    </g>
  );
}

/** Small play/stop toggle used by the scenes. */
export function PlayBtn({ on, onClick, label = "Play", stopLabel = "Stop", primary = true }) {
  return (
    <button className={`btn small ${on ? "" : primary ? "primary" : ""}`} onClick={onClick}>
      <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
        {on ? <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /> : <polygon points="7 4 20 12 7 20" fill="currentColor" />}
      </svg>
      {on ? stopLabel : label}
    </button>
  );
}

/** Stop a live voice / timers when a scene unmounts or the page hides. */
export function useCleanup(fn) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") ref.current(); };
    document.addEventListener("visibilitychange", onHide);
    return () => { document.removeEventListener("visibilitychange", onHide); ref.current(); };
  }, []);
}
