// Replicates offline.js's melodic branch: FFT → dB → SpectralFlux → OnsetGate,
// on a synthesized legato line (notes change pitch with NO energy gap — the case
// RMS detection misses and spectral flux must catch).
import { FFT, hannWindow } from "../src/audio/fft.js";
import { OnsetGate, SpectralFlux, FLUX_MAX_HZ, MELODIC_FLOOR } from "../src/audio/onset.js";
import { scoreOnsets } from "../src/analysis/rhythm.js";

const sr = 44100, dur = 6.5, total = sr * dur;
const x = new Float32Array(total);

// Sargam at 120 BPM: new note every 0.5s, continuous bowing (no silence between).
const sa = 294;
const degrees = [0, 2, 4, 5, 7, 9, 11, 12, 11, 9, 7, 5]; // S R G m P D N S' ...
const noteDur = 0.5, t0 = 0.3;
let phase = 0;
for (let i = 0; i < total; i++) {
  const t = i / sr;
  const k = Math.floor((t - t0) / noteDur);
  if (t < t0 || k >= degrees.length) continue;
  const f = sa * Math.pow(2, degrees[k] / 12);
  phase += (2 * Math.PI * f) / sr;
  // harmonic-rich, constant amplitude = worst case for RMS onset detection
  x[i] = 0.25 * Math.sin(phase) + 0.1 * Math.sin(2 * phase) + 0.05 * Math.sin(3 * phase)
       + (Math.random() * 2 - 1) * 0.003;
}

const WIN = 2048, HOP = 512;
const fft = new FFT(WIN);
const win = hannWindow(WIN);
const frame = new Float32Array(WIN);
const mags = new Float32Array(WIN / 2);
const db = new Float32Array(WIN / 2);
const bins = Math.min(WIN / 2, Math.floor(FLUX_MAX_HZ / (sr / WIN)));
const flux = new SpectralFlux(bins);
const hopSec = HOP / sr;
const gate = new OnsetGate({ multiplier: 3.5, floorWindow: Math.round(0.8 / hopSec), localWindow: Math.round(0.2 / hopSec), absFloor: MELODIC_FLOOR });

const onsets = [];
const frames = Math.floor((total - WIN) / HOP);
for (let i = 0; i < frames; i++) {
  const off = i * HOP;
  for (let j = 0; j < WIN; j++) frame[j] = x[off + j] * win[j];
  fft.magnitudes(frame, mags);
  for (let j = 0; j < bins; j++) db[j] = 20 * Math.log10((2 * mags[j]) / WIN + 1e-10);
  const t = (off + WIN / 2) / sr;
  if (gate.feed(flux.compute(db), t)) onsets.push(t);
}

console.log(`detected ${onsets.length} onsets (expect ${degrees.length})`);
console.log("times:", onsets.map((t) => t.toFixed(2)).join(" "));
const { summary } = scoreOnsets(onsets, 120);
console.log(`steady% ${summary.steadyPct.toFixed(0)} estBpm ${summary.estBpm.toFixed(1)} meanAbsErr ${summary.meanAbsErrMs.toFixed(1)}ms`);

// 12 note starts; a 13th event at the final release is legitimate and allowed.
const expected = degrees.map((_, k) => 0.3 + k * noteDur);
const firstTwelveOk = expected.every((et, i) => onsets[i] !== undefined && Math.abs(onsets[i] - et) < 0.03);
const ok = onsets.length >= 12 && onsets.length <= 13 && firstTwelveOk
  && Math.abs(summary.estBpm - 120) < 3 && summary.steadyPct > 80;
console.log(ok ? "PASS melodic offline path" : "FAIL melodic offline path");
process.exit(ok ? 0 : 1);
