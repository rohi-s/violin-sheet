// Generators for the reading trainers (components/Trainers.jsx): sight-reading
// melodies and tapping rhythms, in the staff text format of lib/staffText.js.
// Plain JS so tests/reading.test.mjs can generate thousands and check them.

import { nameToMidi } from "./notation.js";
import { spellSwara } from "./staffConvert.js";
import { timeInfo, parseStaff, LETTERS, PC } from "./staffText.js";

const rnd = (n) => Math.floor(Math.random() * n);
export const pickOne = (a) => a[rnd(a.length)];
/** Weighted pick from items; `avoidId` skips one item (by .id) when there's a choice. */
export function pickWeighted(items, weight, avoidId) {
  const pool = items.length > 1 && avoidId != null ? items.filter((x) => x.id !== avoidId) : items;
  if (!pool.length) return null;
  const ws = pool.map(weight);
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) return pool[i]; }
  return pool[pool.length - 1];
}
const pickCell = (cells) => pickWeighted(cells.map((c, i) => ({ id: i, c })), (x) => x.c[2]).c;

export const MAJOR_DEG = [0, 2, 4, 5, 7, 9, 11];
export const MINOR_DEG = [0, 2, 3, 5, 7, 8, 10];

// =====================================================================
// Sight-reading
// =====================================================================

/** Keys with their difficulty level (minor keys: natural minor, raised 7th at cadences). */
export const SIGHT_KEYS = [
  ["C", 1], ["G", 1], ["D", 1], ["A", 1], ["F", 1], ["E", 2], ["Bb", 2], ["Eb", 3], ["Ab", 4],
  ["Am", 2], ["Em", 2], ["Dm", 2], ["Bm", 2], ["Gm", 3], ["F#m", 3], ["Cm", 4],
];
const KEY_LV = Object.fromEntries(SIGHT_KEYS);

export const SIGHT_RANGES = [
  { id: "da", name: "D & A strings", lo: "D4", hi: "E5", lv: 1 },
  { id: "low", name: "G & D strings", lo: "G3", hi: "A4", lv: 1 },
  { id: "high", name: "A & E strings", lo: "A4", hi: "B5", lv: 1 },
  { id: "first", name: "All 1st position", lo: "G3", hi: "B5", lv: 2 },
  { id: "third", name: "Up to 3rd position", lo: "G3", hi: "D6", lv: 3 },
  { id: "ehigh", name: "High E string (to E6)", lo: "E5", hi: "E6", lv: 4 },
  { id: "wide", name: "G3 → E6, all positions", lo: "G3", hi: "E6", lv: 4 },
];

// Cells: [values, beats, weight, allowed start positions?]. A value is a
// duration ("q", "e.", "e3"), "r…" for a rest, and "~" ties into the next note.
const Q = [["q"], 1, 3];
const H = [["h"], 2, 1.2];
const EE = [["e", "e"], 1, 2];
const QDE = [["q.", "e"], 2, 1.8];
const CQ = [["q."], 1.5, 2.5];
const CQE = [["q", "e"], 1.5, 2];
const CEEE = [["e", "e", "e"], 1.5, 2];
export const SIGHT_RHYTHMS = [
  { id: "q", name: "Quarters", lv: 1, simple: [Q, H], compound: [CQ, CQE] },
  { id: "e", name: "+ eighths", lv: 1, simple: [Q, H, EE], compound: [CQ, CQE, CEEE], feature: ["e"] },
  { id: "dot", name: "+ dotted", lv: 2, simple: [Q, H, EE, QDE], compound: [CQ, CQE, CEEE, [["e.", "s", "e"], 1.5, 1.4]], feature: ["q.", "e."] },
  {
    id: "rest", name: "+ rests", lv: 2,
    simple: [Q, H, EE, QDE, [["rq"], 1, 0.9], [["e", "re"], 1, 0.7], [["re", "e"], 1, 0.7]],
    compound: [CQ, CQE, CEEE, [["q", "re"], 1.5, 1], [["re", "e", "e"], 1.5, 0.8]], feature: ["r"],
  },
  {
    id: "16", name: "+ sixteenths", lv: 3,
    simple: [Q, [["h"], 2, 0.6], EE, QDE, [["s", "s", "s", "s"], 1, 1.4], [["e", "s", "s"], 1, 1.4], [["s", "s", "e"], 1, 1.3], [["e.", "s"], 1, 1.1], [["rq"], 1, 0.4]],
    compound: [CQ, CQE, CEEE, [["s", "s", "e", "e"], 1.5, 1.2], [["e", "s", "s", "e"], 1.5, 1.2], [["e", "e", "s", "s"], 1.5, 1], [["e.", "s", "e"], 1.5, 1]],
    feature: ["s"],
  },
  {
    id: "sync", name: "+ ties & syncopation", lv: 4, tieBars: true,
    simple: [Q, EE, QDE, [["e", "q", "e"], 2, 1.6, [0, 2]], [["s", "e", "s"], 1, 1.1], [["e", "e~", "e", "e"], 2, 1.2, [0, 2]], [["q", "h", "q"], 4, 0.7, [0]], [["s", "s", "e"], 1, 0.8], [["re", "e"], 1, 0.6]],
    compound: [CQ, CQE, CEEE, [["e", "q"], 1.5, 1.6], [["e.", "s", "e"], 1.5, 1], [["s", "s", "e", "e"], 1.5, 0.8], [["re", "e", "e"], 1.5, 0.6]],
    feature: ["~", "e q", "s e s"],
  },
  {
    id: "trip", name: "+ triplets", lv: 4,
    simple: [Q, EE, QDE, [["e3", "e3", "e3"], 1, 1.8], [["s", "s", "e"], 1, 0.8], [["e", "s", "s"], 1, 0.8], [["e", "q", "e"], 2, 0.6, [0, 2]]],
    compound: [CQ, CQE, CEEE, [["e2", "e2"], 1.5, 1.6], [["s", "s", "e", "e"], 1.5, 0.8]],
    feature: ["e3", "e2"],
  },
];

export const SIGHT_TIMES = [["4/4", 1], ["3/4", 1], ["2/4", 1], ["6/8", 3], ["9/8", 4]];
const TIME_LV = Object.fromEntries(SIGHT_TIMES);

/** Difficulty 1–4 of a sight-reading setting: the hardest of its parts. */
export function sightLevel({ key = "D", range = "da", rhythm = 0, time = "4/4", chroma = false } = {}) {
  return Math.max(
    KEY_LV[key] || 2,
    SIGHT_RANGES.find((r) => r.id === range)?.lv || 1,
    SIGHT_RHYTHMS[rhythm]?.lv || 1,
    TIME_LV[time] || 2,
    chroma ? 4 : 1,
  );
}

export const SIGHT_LEVEL_NAMES = ["", "Beginner", "Developing", "Intermediate", "Advanced"];

/** Level presets: each press picks a fresh key/rhythm/metre inside the level. */
export const SIGHT_PRESETS = [
  { lv: 1, desc: "D & A or G & D strings · quarters & eighths · easy keys", make: () => ({ key: pickOne(["D", "G", "A", "C"]), range: pickOne(["da", "low", "da"]), rhythm: pickOne([0, 1, 1]), time: pickOne(["4/4", "3/4"]), chroma: false, bars: 4 }) },
  { lv: 2, desc: "All of 1st position · dotted rhythms & rests · first minor keys", make: () => ({ key: pickOne(["Bb", "E", "Am", "Em", "Dm", "Bm", "F"]), range: "first", rhythm: pickOne([2, 3]), time: pickOne(["4/4", "3/4", "2/4"]), chroma: false, bars: 4 }) },
  { lv: 3, desc: "Up to 3rd position · sixteenths · 6/8 · three-flat keys", make: () => ({ key: pickOne(["Eb", "Gm", "F#m", "A", "D"]), range: "third", rhythm: 4, time: pickOne(["4/4", "6/8", "6/8", "3/4"]), chroma: false, bars: pickOne([4, 8]) }) },
  { lv: 4, desc: "High positions to E6 · ties, syncopation, triplets · chromatic notes", make: () => ({ key: pickOne(["Ab", "Cm", "E", "Bb", "Gm"]), range: pickOne(["wide", "ehigh", "third"]), rhythm: pickOne([5, 6]), time: pickOne(["4/4", "6/8", "9/8", "4/4"]), chroma: true, bars: 8 }) },
];

const allowedAt = (cell, pos, barLen) => {
  const [, len, , at] = cell;
  if (len > barLen - pos + 1e-6) return false;
  if (at) return at.some((p) => Math.abs(p - pos) < 1e-6);
  if (len === 2 && barLen !== 3) return Math.abs(pos % 2) < 1e-6;
  if (len === 3) return pos <= 1 + 1e-6;
  return true;
};

/** Rhythm values for `bars` bars, the last ending on a long note. → [[value…] per bar] */
function sightRhythm(R, time, bars) {
  const T = timeInfo(time);
  const compound = T.compound;
  const cells = compound ? R.compound : R.simple;
  const finals = { "4/4": [2, "h"], "3/4": [3, "h."], "2/4": [2, "h"], "6/8": [1.5, "q."], "9/8": [3, "h."] };
  const [finLen, finVal] = finals[time] || [T.barLen, "h"];
  const out = [];
  for (let b = 0; b < bars; b++) {
    const bar = [];
    let pos = 0;
    const last = b === bars - 1;
    const end = last ? T.barLen - finLen : T.barLen;
    let guard = 0;
    while (pos < end - 1e-6 && guard++ < 50) {
      const opts = cells.filter((c) => allowedAt(c, pos, end));
      const c = opts.length ? pickCell(opts) : (compound ? CQ : Q);
      bar.push(...c[0]);
      pos += c[1];
    }
    if (last) bar.push(finVal);
    out.push(bar);
  }
  // ties across bar lines (note → note, never into the final note)
  if (R.tieBars) {
    for (let b = 0; b < bars - 1; b++) {
      const a = out[b][out[b].length - 1];
      const n = out[b + 1][0];
      const intoFinal = b + 1 === bars - 1 && out[b + 1].length === 1;
      if (!a.startsWith("r") && !n.startsWith("r") && !/\d/.test(a) && !/\d/.test(n) && !a.endsWith("~") && !intoFinal && Math.random() < 0.4) out[b][out[b].length - 1] = `${a}~`;
    }
  }
  return out;
}

/**
 * A playable, singable random melody: mostly steps, the odd leap (recovered by
 * step), ending on the tonic. Minor keys raise the 7th (and 6th) leading up to
 * the tonic; `chroma` adds chromatic neighbour notes and a ♭7 passing note.
 * @returns {{ key, time, saName, minor, bars: string[] }}
 */
export function genMelody({ key = "D", range = "da", rhythm = 0, bars = 4, time = "4/4", chroma = false } = {}) {
  let best = null;
  for (let tries = 0; tries < 40; tries++) {
    const m = melodyOnce({ key, range, rhythm, bars, time, chroma });
    const R = SIGHT_RHYTHMS[rhythm] || SIGHT_RHYTHMS[0];
    const featureOk = !R.feature || R.feature.some((f) => hasFeature(m.vals, f));
    const chromaOk = !chroma || m.chromatic > 0;
    best = m;
    if (featureOk && chromaOk) break;
  }
  const { chromatic, vals, ...out } = best;
  void chromatic; void vals;
  return out;
}

/** Does a list of rhythm values contain a feature ("e", "q.", "r" any rest, "~" a tie, "e q" a sequence)? */
function hasFeature(vals, f) {
  const plain = vals.map((v) => v.replace("~", ""));
  if (f.includes(" ")) {
    const seq = f.split(" ");
    return plain.some((_, i) => seq.every((x, k) => plain[i + k] === x));
  }
  if (f === "r") return vals.some((v) => v.startsWith("r"));
  if (f === "~") return vals.some((v) => v.endsWith("~"));
  return plain.includes(f);
}

function melodyOnce({ key, range, rhythm, bars, time, chroma }) {
  const R = SIGHT_RANGES.find((r) => r.id === range) || SIGHT_RANGES[0];
  const lo = nameToMidi(R.lo);
  const hi = nameToMidi(R.hi);
  const minor = key.endsWith("m");
  const tonic = minor ? key.slice(0, -1) : key;
  const scale = minor ? MINOR_DEG : MAJOR_DEG;
  const saName = `${tonic}4`;
  const allowed = [];
  for (let d = -21; d <= 28; d++) {
    const idx = scale[((d % 7) + 7) % 7];
    const oct = Math.floor(d / 7);
    const sp = spellSwara(idx, oct, saName);
    if (sp.midi >= lo && sp.midi <= hi) allowed.push({ d, ...sp });
  }
  const at = (d) => allowed.find((a) => a.d === d);
  const has = (d) => !!at(d);
  const tonics = allowed.filter((a) => ((a.d % 7) + 7) % 7 === 0);
  const mid = (lo + hi) / 2;
  const startTonic = tonics.length ? tonics.reduce((b, t) => (Math.abs(t.midi - mid + 4) < Math.abs(b.midi - mid + 4) ? t : b)) : allowed[0];

  const durs = sightRhythm(SIGHT_RHYTHMS[rhythm] || SIGHT_RHYTHMS[0], time, bars);
  // attacks = notes that aren't the second half of a tie
  const flat = durs.flat();
  let attacks = 0;
  flat.forEach((v, i) => { if (!v.startsWith("r") && !(i > 0 && flat[i - 1].endsWith("~"))) attacks++; });

  let d = startTonic.d + pickOne([0, 0, 2, 4].filter((x) => has(startTonic.d + x)));
  let lastStep = 0;
  const degs = [];
  const nearestTonic = (x) => tonics.reduce((b, t) => (Math.abs(t.d - x) < Math.abs(b.d - x) ? t : b), tonics[0] || startTonic).d;
  for (let i = 0; i < attacks; i++) {
    if (i === attacks - 1) d = nearestTonic(d);
    else if (i === attacks - 2) {
      const target = nearestTonic(d);
      const opts = [target + 1, target - 1].filter(has);
      if (opts.length) d = opts.reduce((b, o) => (Math.abs(o - d) < Math.abs(b - d) ? o : b));
    } else if (i > 0) {
      let steps;
      if (Math.abs(lastStep) >= 3) steps = [[-Math.sign(lastStep), 5], [-2 * Math.sign(lastStep), 1]];
      else steps = [[1, 5], [-1, 5], [2, 2], [-2, 2], [0, 1], [3, 0.8], [-3, 0.8], [4, 0.6], [-4, 0.6]];
      // no tritone leaps (F→B in C): they're hard to hear and to pitch
      const ok = steps.filter(([st]) => has(d + st) && (Math.abs(st) < 2 || Math.abs(at(d + st).midi - at(d).midi) !== 6));
      const choice = ok.length ? pickWeighted(ok.map((o, k) => ({ id: k, o })), (x) => x.o[1]).o[0] : 0;
      lastStep = choice;
      d += choice;
    }
    degs.push(d);
  }

  // alterations: minor leading notes, chromatic neighbours, ♭7
  const alt = degs.map(() => 0);
  const deg7 = (x) => ((x % 7) + 7) % 7;
  const semis = (a, b) => (at(b)?.midi ?? 0) - (at(a)?.midi ?? 0);
  if (minor) {
    for (let k = degs.length - 2; k >= 0; k--) {
      if (deg7(degs[k]) === 6 && degs[k + 1] === degs[k] + 1) alt[k] = 1;
      else if (deg7(degs[k]) === 5 && degs[k + 1] === degs[k] + 1 && alt[k + 1] === 1) alt[k] = 1;
    }
  }
  let chromatic = 0;
  if (chroma) {
    for (let k = 1; k < degs.length - 1; k++) {
      if (alt[k] || alt[k - 1] || alt[k + 1]) continue;
      if (degs[k - 1] === degs[k + 1] && degs[k] === degs[k - 1] - 1 && semis(degs[k], degs[k - 1]) === 2 && Math.random() < 0.85) { alt[k] = 1; chromatic++; continue; }
      if (!minor && deg7(degs[k - 1]) === 0 && degs[k] === degs[k - 1] - 1 && degs[k + 1] === degs[k] - 1 && Math.random() < 0.85) { alt[k] = -1; chromatic++; }
    }
  }
  const spell = (dd, a) => {
    const base = at(dd) || startTonic;
    if (!a) return base;
    const midi = base.midi + a;
    if (midi < lo || midi > hi) return base;
    const natural = (base.oct + 1) * 12 + PC[LETTERS.indexOf(base.letter)];
    const acc = { 0: "n", 1: "#", "-1": "b", 2: "x", "-2": "bb" }[midi - natural];
    return { ...base, acc: acc === "n" ? "" : acc, midi };
  };

  let k = 0;
  let prev = null;
  const toks = durs.map((bar) => bar.map((v) => {
    if (v.startsWith("r")) { prev = null; return `r:${v.slice(1)}`; }
    const tie = v.endsWith("~");
    const val = tie ? v.slice(0, -1) : v;
    let p;
    if (prev && prev.tie) p = prev.p;
    else { p = spell(degs[k], alt[k]); k++; }
    prev = { p, tie };
    return `${p.letter}${p.acc}${p.oct}:${val}${tie ? "~" : ""}`;
  }).join(" "));
  return { key, time, saName, minor, bars: toks, chromatic, vals: flat };
}

// =====================================================================
// Rhythm tapper
// =====================================================================

// Cells: [staff tokens, beats, weight, allowed start positions | "end" (last beat, ties into the next bar)]
export const RHYTHM_LEVELS = [
  { name: "Quarters & halves", time: "4/4", cells: [["x:q", 1, 3], ["x:h", 2, 2], ["r:q", 1, 0.5]] },
  { name: "Eighths", time: "4/4", cells: [["x:q", 1, 2], ["x:e x:e", 1, 3], ["x:h", 2, 1]], feature: ["x:e x:e"] },
  { name: "Dotted notes", time: "4/4", cells: [["x:q. x:e", 2, 3], ["x:h.", 3, 1], ["x:q", 1, 2], ["x:e x:e", 1, 1.5]], feature: ["x:q. x:e", "x:h."] },
  { name: "Rests", time: "4/4", cells: [["r:q", 1, 1.2], ["x:e r:e", 1, 1.5], ["r:e x:e", 1, 1.5], ["x:q", 1, 2], ["x:e x:e", 1, 1.5]], feature: ["r:e x:e", "x:e r:e"] },
  { name: "Sixteenths", time: "4/4", cells: [["x:s x:s x:s x:s", 1, 2], ["x:e x:s x:s", 1, 2], ["x:s x:s x:e", 1, 2], ["x:e. x:s", 1, 1.5], ["x:q", 1, 1.5], ["x:e x:e", 1, 1]], feature: ["x:s"] },
  { name: "Syncopation", time: "4/4", cells: [["x:e x:q x:e", 2, 3], ["x:s x:e x:s", 1, 2], ["r:e x:q x:e", 2, 1.5], ["x:q", 1, 1.5], ["x:e x:e", 1, 1]], feature: ["x:e x:q x:e", "x:s x:e x:s", "r:e x:q x:e"] },
  { name: "Triplets", time: "4/4", cells: [["x:e3 x:e3 x:e3", 1, 3], ["x:q3 x:e3", 1, 1.5], ["x:q", 1, 1.5], ["x:e x:e", 1, 1.5]], feature: ["x:e3"] },
  { name: "6/8 time", time: "6/8", cells: [["x:e x:e x:e", 1.5, 3], ["x:q x:e", 1.5, 3], ["x:e x:q", 1.5, 1], ["x:q.", 1.5, 2], ["x:e. x:s x:e", 1.5, 1], ["r:e x:e x:e", 1.5, 1]] },
  {
    name: "Ties", time: "4/4",
    cells: [["x:q", 1, 1.5], ["x:e x:e", 1, 1.5], ["x:e x:e~ x:e x:e", 2, 2.2, [0, 2]], ["x:q~ x:e x:e", 2, 1.8, [0, 2]], ["x:h~ x:e x:e x:q", 4, 0.8, [0]], ["x:q~", 1, 2, "end"]],
    feature: ["~"],
  },
  {
    name: "Cut time ¢", time: "C|",
    cells: [["x:h", 2, 3, [0, 2]], ["x:q x:q", 2, 2.5, [0, 2]], ["x:q. x:e", 2, 1.5, [0, 2]], ["x:e x:e x:e x:e", 2, 1.2, [0, 2]], ["x:q x:h x:q", 4, 0.8, [0]], ["r:h", 2, 0.4, [2]]],
    feature: ["x:q x:q", "x:e"],
  },
  {
    name: "9/8 & 12/8",
    variants: [{ time: "9/8" }, { time: "12/8" }],
    cells: [["x:e x:e x:e", 1.5, 3], ["x:q x:e", 1.5, 3], ["x:q.", 1.5, 2], ["x:e. x:s x:e", 1.5, 1], ["x:s x:s x:e x:e", 1.5, 0.8], ["r:e x:e x:e", 1.5, 0.8]],
  },
  {
    name: "5/4 & 7/8 (Jhaptaal, Rupak)",
    variants: [
      { time: "5/4", cells: [["x:q", 1, 2.5], ["x:e x:e", 1, 2], ["x:h", 2, 1, [0, 2]], ["x:q. x:e", 2, 1, [0, 2]], ["x:s x:s x:e", 1, 0.8]] },
      { time: "7/8", groups: true, cells: [["x:q.", 1.5, 2], ["x:e x:e x:e", 1.5, 2.5], ["x:q x:e", 1.5, 2], ["x:q", 1, 2], ["x:e x:e", 1, 2.5]] },
    ],
  },
];

/** A random rhythm for a level: { str (staff string of unpitched notes), time }. */
export function genRhythmPattern(levelIdx, bars = 2) {
  const L = RHYTHM_LEVELS[levelIdx] || RHYTHM_LEVELS[0];
  const V = L.variants ? { ...L, ...pickOne(L.variants) } : L;
  const { time } = V;
  const cells = V.cells || L.cells;
  const T = timeInfo(time);
  const barLen = T.barLen;
  for (let tries = 0; tries < 100; tries++) {
    const toks = [];
    for (let b = 0; b < bars; b++) {
      const lastBar = b === bars - 1;
      const tiedIn = toks.length && toks[toks.length - 1].endsWith("~");
      const fits = (c, pos, end) => {
        const [str, len, , at] = c;
        if (len > end - pos + 1e-6) return false;
        if (tiedIn && pos === 0 && str.startsWith("r")) return false;
        if (at === "end") return !lastBar && Math.abs(pos - (barLen - len)) < 1e-6;
        if (at) return at.some((p) => Math.abs(p - pos) < 1e-6);
        if (len === 2 && barLen !== 3) return Math.abs(pos % 2) < 1e-6;
        if (len === 3) return pos <= 1 + 1e-6;
        return true;
      };
      if (V.groups) {
        for (const g of T.groups) {
          const exact = cells.filter((c) => Math.abs(c[1] - g) < 1e-6);
          const c = pickCell(exact.length ? exact : cells);
          toks.push(...c[0].split(" "));
        }
      } else {
        let pos = 0;
        let guard = 0;
        while (pos < barLen - 1e-6 && guard++ < 40) {
          const opts = cells.filter((c) => fits(c, pos, barLen));
          if (!opts.length) break;
          const c = pickCell(opts);
          toks.push(...c[0].split(" "));
          pos += c[1];
        }
        if (Math.abs(pos - barLen) > 1e-6) { toks.length = 0; break; }
      }
      if (!lastBar) toks.push("|");
    }
    if (!toks.length) continue;
    const str = toks.join(" ");
    const items = parseStaff(str);
    const notes = items.filter((i) => i.type === "note").length;
    if (items[0].type !== "note" || notes < 4) continue;
    if (L.feature && !L.feature.some((f) => str.includes(f))) continue;
    return { str, time };
  }
  return { str: T.compound ? "x:q x:e x:q x:e | x:q. x:q." : "x:q x:q x:q x:q | x:h x:h", time: T.compound ? "6/8" : "4/4" };
}

/** A random two-bar rhythm for a level (staff string of unpitched notes). */
export function genRhythm(levelIdx, bars = 2) {
  return genRhythmPattern(levelIdx, bars).str;
}

/** Click offsets (beats from the bar start) for a metre: the start of each beat group. */
export function clickPattern(time) {
  const T = timeInfo(time) || timeInfo("4/4");
  const out = [];
  let acc = 0;
  for (const g of T.groups) { out.push(acc); acc += g; }
  return { clicks: out, barLen: T.barLen };
}
