import { FFT, hannWindow } from "../src/audio/fft.js";
import { detectPitch } from "../src/audio/pitch.js";
import { OnsetGate, rmsOf } from "../src/audio/onset.js";
import { scoreOnsets } from "../src/analysis/rhythm.js";
import { hzToSwara, analyzeSur } from "../src/analysis/sur.js";

let failures = 0;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!cond) failures++;
};

// --- FFT: 1kHz sine at 44100, frame 1024 → peak bin ≈ 1000/(44100/1024) ≈ 23.2
{
  const n = 1024, sr = 44100, f = 1000;
  const fft = new FFT(n);
  const win = hannWindow(n);
  const frame = new Float32Array(n);
  for (let i = 0; i < n; i++) frame[i] = Math.sin(2 * Math.PI * f * i / sr) * win[i];
  const mags = fft.magnitudes(frame, new Float32Array(n / 2));
  let peak = 0;
  for (let i = 1; i < n / 2; i++) if (mags[i] > mags[peak]) peak = i;
  check("fft peak bin", Math.abs(peak - f / (sr / n)) <= 1, `peak=${peak} expect≈${(f / (sr / n)).toFixed(1)}`);
}

// --- Pitch: 294 Hz (Sa=D4) sine, frame 2048 @44100, decimate 2 (live path)
{
  const sr = 44100, f = 294, n = 2048;
  const frame = new Float32Array(n);
  for (let i = 0; i < n; i++) frame[i] = 0.3 * Math.sin(2 * Math.PI * f * i / sr);
  const p = detectPitch(frame, sr, { decimate: 2 });
  check("pitch 294Hz live", p && Math.abs(p.freq - f) < 2, p ? `got ${p.freq.toFixed(2)}` : "null");
}
// offline path: 16kHz, 1024 frame, violin A5 880 with harmonics
{
  const sr = 16000, f = 880, n = 1024;
  const frame = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const ph = 2 * Math.PI * f * i / sr;
    frame[i] = 0.25 * Math.sin(ph) + 0.12 * Math.sin(2 * ph) + 0.06 * Math.sin(3 * ph);
  }
  const p = detectPitch(frame, sr);
  check("pitch 880Hz harmonics", p && Math.abs(p.freq - f) < 4, p ? `got ${p.freq.toFixed(2)}` : "null");
}
// low violin G3 196
{
  const sr = 16000, f = 196, n = 1024;
  const frame = new Float32Array(n);
  for (let i = 0; i < n; i++) frame[i] = 0.3 * Math.sin(2 * Math.PI * f * i / sr) + 0.1 * Math.sin(4 * Math.PI * f * i / sr);
  const p = detectPitch(frame, sr);
  check("pitch 196Hz", p && Math.abs(p.freq - f) < 2, p ? `got ${p.freq.toFixed(2)}` : "null");
}
// silence → null
{
  const p = detectPitch(new Float32Array(1024), 16000);
  check("pitch silence null", p === null);
}

// --- OnsetGate + rhythm: bursts every 500ms (120 BPM), one dragged by 30ms
{
  const sr = 44100, hop = 256, win = 1024;
  const dur = 6, total = sr * dur;
  const x = new Float32Array(total);
  const onsetTimes = [];
  let t = 0.5;
  const intervals = [0.5, 0.5, 0.5, 0.55, 0.5, 0.5, 0.5, 0.5, 0.5];
  for (const iv of intervals) {
    onsetTimes.push(t);
    const s = Math.floor(t * sr);
    for (let i = 0; i < 2000 && s + i < total; i++) {
      x[s + i] = (Math.random() * 2 - 1) * 0.5 * Math.exp(-i / 400);
    }
    t += iv;
  }
  // light noise floor
  for (let i = 0; i < total; i++) x[i] += (Math.random() * 2 - 1) * 0.002;

  const hopSec = hop / sr;
  const gate = new OnsetGate({ multiplier: 4.0, floorWindow: Math.round(0.8 / hopSec), localWindow: Math.round(0.2 / hopSec) });
  const detected = [];
  const frame = new Float32Array(win);
  const frames = Math.floor((total - win) / hop);
  for (let i = 0; i < frames; i++) {
    frame.set(x.subarray(i * hop, i * hop + win));
    const ft = (i * hop + win / 2) / sr;
    if (gate.feed(rmsOf(frame), ft)) detected.push(ft);
  }
  check("onset count", detected.length === intervals.length, `got ${detected.length} expect ${intervals.length}`);

  const { summary, events } = scoreOnsets(detected, 120);
  check("rhythm estBpm", Math.abs(summary.estBpm - 120) < 3, `est ${summary.estBpm.toFixed(1)}`);
  const offbeats = events.filter((e) => e.verdict !== "steady");
  // the 0.55 interval = +50ms on 500ms target = 10%, inside 6%..15% → dragging
  check("rhythm catches drag", offbeats.length >= 1 && offbeats.some((e) => e.verdict === "dragging"),
    `verdicts: ${events.map((e) => e.verdict).join(",")}`);
}

// --- Sur mapping: Sa=294 → 294 is S dev 0; 441 ≈ P (3/2·294=441, 12-TET P=440.5)
{
  const s1 = hzToSwara(294, 294);
  check("swara Sa", s1.idx === 0 && Math.abs(s1.devCents) < 1, `${s1.name} ${s1.devCents.toFixed(1)}¢`);
  const s2 = hzToSwara(441, 294);
  check("swara Pa", s2.name === "P" && Math.abs(s2.devCents) < 5, `${s2.name} ${s2.devCents.toFixed(1)}¢`);
  const s3 = hzToSwara(294 * 2 * Math.pow(2, 1 / 12) * Math.pow(2, 25 / 1200), 294); // taar komal re, +25¢ sharp
  check("swara komal re sharp", s3.name === "r" && s3.octave === 1 && Math.abs(s3.devCents - 25) < 2,
    `${s3.name} oct${s3.octave} ${s3.devCents.toFixed(1)}¢`);
}

// --- analyzeSur on synthetic frames: 1s of Sa in tune, 0.5s of Ga 30¢ flat
{
  const hop = 0.032;
  const frames = [];
  for (let tt = 0; tt < 1; tt += hop) frames.push({ t: tt, freq: 294 });
  frames.push(null);
  const gaFlat = 294 * Math.pow(2, (400 - 30) / 1200);
  for (let tt = 1.1; tt < 1.6; tt += hop) frames.push({ t: tt, freq: gaFlat });
  const r = analyzeSur(frames, hop, 294);
  const ga = r.perSwara.find((p) => p.name === "G");
  check("sur per-swara Ga flat", ga && Math.abs(ga.meanDev + 30) < 3, ga ? `${ga.meanDev.toFixed(1)}¢` : "missing");
  check("sur inTunePct ~66", r.summary.inTunePct > 55 && r.summary.inTunePct < 75, r.summary.inTunePct.toFixed(1));
  check("sur worst includes Ga", r.worst.some((n) => n.name === "G"));
}

// --- exercise pattern parsing
{
  const { parsePattern } = await import("../src/analysis/exercises.js");
  const toks = parsePattern("S r M' n, G");
  check("pattern parse count", toks.length === 5);
  check("pattern taar tivra", toks[2].idx === 6 && toks[2].oct === 1, JSON.stringify(toks[2]));
  check("pattern mandra komal ni", toks[3].idx === 10 && toks[3].oct === -1, JSON.stringify(toks[3]));
  let threw = false;
  try { parsePattern("S X G"); } catch { threw = true; }
  check("pattern rejects bad token", threw);
}

// --- sequence checking: S R G m with one wrong note, one extra, one missed
{
  const { checkSequence } = await import("../src/analysis/sequence.js");
  const { parsePattern } = await import("../src/analysis/exercises.js");
  const tokens = parsePattern("S R G m");
  const N = (idx, octave, t, name) => ({ idx, octave, t, name, durSec: 0.3 });
  // two reps: S R G m | S R(wrong: played g) G m, plus an extra P, and 3rd rep missing the final m
  const notes = [
    N(0, 0, 0, "S"), N(2, 0, 1, "R"), N(4, 0, 2, "G"), N(5, 0, 3, "m"),
    N(0, 0, 4, "S"), N(3, 0, 5, "g"), N(4, 0, 6, "G"), N(5, 0, 7, "m"),
    N(7, 0, 7.5, "P"), // extra
    N(0, 0, 8, "S"), N(2, 0, 9, "R"), N(4, 0, 10, "G"), // missed final m
  ];
  const r = checkSequence(notes, tokens);
  // 12 played notes − 1 substitution − 1 extra = 10 aligned matches
  check("seq matches", r.matches === 10, `got ${r.matches}`);
  const kinds = r.mistakes.map((x) => x.kind).sort().join(",");
  check("seq mistake kinds", kinds === "extra,wrong", `got ${kinds} (trailing miss is free)`);
  check("seq wrong text", r.mistakes.some((x) => x.text.includes("played g, expected R")),
    JSON.stringify(r.mistakes));
  check("seq accuracy", r.accuracyPct > 80 && r.accuracyPct < 90, r.accuracyPct.toFixed(1));
}

// --- raga varjit flagging
{
  const { isVarjit, findVarjitNotes } = await import("../src/analysis/ragas.js");
  check("yaman flags shuddha ma", isVarjit("yaman", 5) === true);
  check("yaman allows tivra Ma", isVarjit("yaman", 6) === false);
  check("no raga never flags", isVarjit("none", 1) === false);
  const notes = [
    { idx: 0, octave: 0, t: 0, name: "S", longName: "Sa", durSec: 1 },
    { idx: 5, octave: 0, t: 1, name: "m", longName: "Ma", durSec: 0.5 },  // varjit in yaman
    { idx: 7, octave: 0, t: 2, name: "P", longName: "Pa", durSec: 0.5 },
  ];
  const v = findVarjitNotes(notes, "yaman");
  check("varjit count", v.count === 1 && v.notes[0].name === "m");
  check("varjit pct", Math.abs(v.pctTime - 25) < 0.01, v.pctTime.toFixed(1));
  check("varjit null for none", findVarjitNotes(notes, "none") === null);
}

// --- auto BPM detection from onset gaps
{
  const { detectBpm } = await import("../src/analysis/offline.js");
  // 100 BPM pulse (0.6s) with jitter and one 2-beat gap
  const onsets = [];
  let t = 1;
  for (const g of [0.6, 0.61, 0.59, 0.6, 1.2, 0.6, 0.58, 0.62, 0.6, 0.6]) { onsets.push(t); t += g; }
  onsets.push(t);
  const bpm = detectBpm(onsets);
  check("detectBpm ~100", bpm && Math.abs(bpm - 100) < 3, bpm?.toFixed(1));
  check("detectBpm null when sparse", detectBpm([1, 2]) === null);
}

console.log(failures ? `\n${failures} FAILURES` : "\nALL PASS");
process.exit(failures ? 1 : 0);
