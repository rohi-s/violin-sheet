// Generates demo/demo-sargam-120bpm.wav: Saral alankar at 120 BPM, Sa = D4,
// with PLANTED mistakes, then runs the real analysis pipeline over it and
// prints what the Clip Report should show. Lets the app be tested end to end
// with zero recording hardware.
//
//   node tests/make-demo.mjs
//
// Planted (notes every 0.5 s, pattern = S R G m P D N S' S' N D P m G R S ×2):
//   - note 11 (2nd D) starts +70 ms late  → "dragging" then "rushing" recovery
//   - note 19 (2nd rep G) played as komal g → wrong vs pattern AND varjit in Yaman
//   - note 21 (2nd rep m) played 35¢ flat  → worst-held-notes entry

import { writeFileSync, mkdirSync } from "node:fs";
import { FFT, hannWindow } from "../src/audio/fft.js";
import { OnsetGate, SpectralFlux, FLUX_MAX_HZ, MELODIC_FLOOR } from "../src/audio/onset.js";
import { detectPitch } from "../src/audio/pitch.js";
import { scoreOnsets } from "../src/analysis/rhythm.js";
import { filterDyingOnsets } from "../src/analysis/offline.js";
import { analyzeSur } from "../src/analysis/sur.js";
import { checkSequence } from "../src/analysis/sequence.js";
import { parsePattern } from "../src/analysis/exercises.js";
import { findVarjitNotes } from "../src/analysis/ragas.js";

const SR = 44100;
const SA = 293.66; // D4
const BPM = 120;
const BEAT = 60 / BPM;

const pattern = "S R G m P D N S'  S' N D P m G R S";
const degreesOnce = [0, 2, 4, 5, 7, 9, 11, 12, 12, 11, 9, 7, 5, 4, 2, 0];
const degrees = [...degreesOnce, ...degreesOnce];

// Planted mistakes (0-based note index)
const LATE_NOTE = 11;        // starts +70ms late
const WRONG_NOTE = 18;       // 2nd-rep G played as komal g (wrong vs pattern, varjit in Bilawal)
const FLAT_NOTE = 21;        // 2nd-rep D played 35¢ flat

const starts = degrees.map((_, i) => 0.6 + i * BEAT);
starts[LATE_NOTE] += 0.07;

const cents = degrees.map((d) => d * 100);
cents[WRONG_NOTE] -= 100; // G → g
cents[FLAT_NOTE] -= 35;   // intonation error, same swara

const dur = starts[starts.length - 1] + 1.2;
const total = Math.floor(dur * SR);
const x = new Float32Array(total);

for (let n = 0; n < degrees.length; n++) {
  const t0 = starts[n];
  // ~60ms articulation gap before the next note (a real bow change), so
  // repeated identical notes segment as separate notes.
  const noteLen = n === degrees.length - 1 ? 0.9 : Math.min(BEAT - 0.06, starts[n + 1] - t0 - 0.06);
  const f = SA * Math.pow(2, cents[n] / 1200);
  const i0 = Math.floor(t0 * SR), i1 = Math.min(total, Math.floor((t0 + noteLen) * SR));
  let phase = 0;
  for (let i = i0; i < i1; i++) {
    const tt = (i - i0) / SR;
    // continuous gentle vibrato (5.5 Hz, ±6¢) — no abrupt mid-note switch-on
    const vib = Math.pow(2, (6 / 1200) * Math.sin(2 * Math.PI * 5.5 * tt));
    phase += (2 * Math.PI * f * vib) / SR;
    const env = Math.min(1, tt / 0.015) * Math.min(1, (noteLen - tt) / 0.05);
    x[i] += env * (0.28 * Math.sin(phase) + 0.12 * Math.sin(2 * phase) + 0.05 * Math.sin(3 * phase) + 0.02 * Math.sin(4 * phase));
    // bow attack transient
    x[i] += (Math.random() * 2 - 1) * 0.05 * Math.exp(-tt / 0.008);
  }
}
// room noise
for (let i = 0; i < total; i++) x[i] += (Math.random() * 2 - 1) * 0.002;

// ---- write 16-bit PCM WAV ----
const pcm = new Int16Array(total);
for (let i = 0; i < total; i++) pcm[i] = Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767)));
const dataBytes = pcm.length * 2;
const buf = Buffer.alloc(44 + dataBytes);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + dataBytes, 4); buf.write("WAVE", 8);
buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
buf.write("data", 36); buf.writeUInt32LE(dataBytes, 40);
Buffer.from(pcm.buffer).copy(buf, 44);
mkdirSync(new URL("../demo/", import.meta.url), { recursive: true });
const out = new URL("../demo/demo-sargam-120bpm.wav", import.meta.url);
writeFileSync(out, buf);
console.log(`wrote ${out.pathname} (${(buf.length / 1024).toFixed(0)} KB, ${dur.toFixed(1)}s)`);

// ---- verify with the real pipeline (same code the app runs) ----
const WIN = 2048, HOP = 512;
const fft = new FFT(WIN), win = hannWindow(WIN);
const frame = new Float32Array(WIN), mags = new Float32Array(WIN / 2), db = new Float32Array(WIN / 2);
const bins = Math.min(WIN / 2, Math.floor(FLUX_MAX_HZ / (SR / WIN)));
const flux = new SpectralFlux(bins);
const gate = new OnsetGate({ multiplier: 3.5, floorWindow: Math.round(0.8 / (HOP / SR)), localWindow: Math.round(0.2 / (HOP / SR)), absFloor: MELODIC_FLOOR });
const onsets = [];
for (let i = 0; i < Math.floor((total - WIN) / HOP); i++) {
  const off = i * HOP;
  for (let j = 0; j < WIN; j++) frame[j] = x[off + j] * win[j];
  fft.magnitudes(frame, mags);
  for (let j = 0; j < bins; j++) db[j] = 20 * Math.log10((2 * mags[j]) / WIN + 1e-10);
  if (gate.feed(flux.compute(db), (off + WIN / 2) / SR)) onsets.push((off + WIN / 2) / SR);
}
const cleaned = filterDyingOnsets(x, SR, onsets);
console.log(`release-filtered: ${onsets.length} -> ${cleaned.length}`);
const rhythm = scoreOnsets(cleaned, BPM);
console.log(`onsets ${onsets.length} · steady ${rhythm.summary.steadyPct.toFixed(0)}% · est ${rhythm.summary.estBpm.toFixed(1)} BPM`);
console.log("off-beat:", rhythm.events.filter((e) => e.verdict !== "steady")
  .map((e) => `${e.t.toFixed(1)}s ${e.verdict} ${e.errorMs > 0 ? "+" : ""}${e.errorMs.toFixed(0)}ms`).join(" | "));

// pitch pass on 16k downsample (as offline.js does)
const factor = 3, dsr = SR / factor;
const ds = new Float32Array(Math.floor(total / factor));
for (let i = 0; i < ds.length; i++) ds[i] = (x[i * 3] + x[i * 3 + 1] + x[i * 3 + 2]) / 3;
const frames = [];
const PW = 1024, PH = 512;
for (let i = 0; i < Math.floor((ds.length - PW) / PH); i++) {
  const p = detectPitch(ds.subarray(i * PH, i * PH + PW), dsr);
  frames.push(p ? { t: (i * PH + PW / 2) / dsr, freq: p.freq } : null);
}
const sur = analyzeSur(frames, PH / dsr, SA);
console.log(`sur: ${sur.summary.noteCount} notes · in tune ${sur.summary.inTunePct.toFixed(0)}%`);
console.log("worst:", sur.worst.slice(0, 3).map((n) => `${n.t.toFixed(1)}s ${n.name} ${n.meanDev.toFixed(0)}¢`).join(" | "));

const seq = checkSequence(sur.notes, parsePattern(pattern));
console.log(`sequence: ${seq.accuracyPct.toFixed(0)}% ·`, seq.mistakes.map((m) => `${m.t.toFixed(1)}s ${m.text}`).join(" | "));

const varjit = findVarjitNotes(sur.notes, "bilawal");
console.log(`varjit in Bilawal: ${varjit.count} ·`, varjit.notes.map((n) => `${n.t.toFixed(1)}s ${n.name}`).join(" | "));
