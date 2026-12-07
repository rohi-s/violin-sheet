// Offline clip analysis: decode a recording (file upload) or take raw PCM from
// the in-app recorder, run the SAME onset gate and pitch detector the live mode
// uses, and build a combined taal + sur report. Offline is latency-free by
// nature, and the interval-based scoring means no click reference is needed —
// the BPM can even be detected from the playing itself.

import { FFT, hannWindow } from "../audio/fft.js";
import { OnsetGate, SpectralFlux, rmsOf, FLUX_MAX_HZ, ABS_FLOOR, MELODIC_FLOOR } from "../audio/onset.js";
import { detectPitch } from "../audio/pitch.js";
import { scoreOnsets } from "./rhythm.js";
import { analyzeSur } from "./sur.js";

// 2048 matches the live AnalyserNode fftSize — at 1024 the ~43 Hz bins are too
// coarse to register a whole-tone legato step at violin pitch, and flux misses it.
const ONSET_WIN = 2048;
const ONSET_HOP = 512; // ~11 ms, close to the live rAF cadence

const PITCH_SR = 16000; // pitch pass runs on a downsampled copy
const PITCH_WIN = 1024;
const PITCH_HOP = 512;

function toMono(audioBuffer) {
  const n = audioBuffer.length;
  const mono = new Float32Array(n);
  for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
    const d = audioBuffer.getChannelData(c);
    for (let i = 0; i < n; i++) mono[i] += d[i] / audioBuffer.numberOfChannels;
  }
  return mono;
}

// Box-filter decimation to ~PITCH_SR for the pitch pass.
function downsample(x, sr) {
  const factor = Math.max(1, Math.round(sr / PITCH_SR));
  const outSr = sr / factor;
  const out = new Float32Array(Math.floor(x.length / factor));
  for (let i = 0; i < out.length; i++) {
    let s = 0;
    for (let j = 0; j < factor; j++) s += x[i * factor + j];
    out[i] = s / factor;
  }
  return { data: out, sr: outSr };
}

const yieldToUI = () => new Promise((r) => setTimeout(r, 0));

function rmsRange(x, sr, a, b) {
  const i0 = Math.max(0, Math.floor(a * sr));
  const i1 = Math.min(x.length, Math.floor(b * sr));
  if (i1 <= i0) return 0;
  let s = 0;
  for (let i = i0; i < i1; i++) s += x[i] * x[i];
  return Math.sqrt(s / (i1 - i0));
}

// Offline-only cleanup with lookahead the live gate can't have: a real note
// attack is FOLLOWED by sound, a bow-release transient is followed by silence.
// Drop onsets where the signal dies right after firing.
export function filterDyingOnsets(mono, sr, onsets) {
  return onsets.filter((t) => {
    const after = rmsRange(mono, sr, t + 0.03, t + 0.1);
    const before = rmsRange(mono, sr, t - 0.12, t - 0.02);
    return after > 0.25 * before || after > 0.05;
  });
}

// Tempo from the playing itself: median inter-onset gap (robust against the
// occasional skipped beat and timing slips). Returns null when too few onsets.
export function detectBpm(onsets) {
  const gaps = [];
  for (let i = 1; i < onsets.length; i++) {
    const g = onsets[i] - onsets[i - 1];
    if (g > 0.15 && g < 3) gaps.push(g);
  }
  if (gaps.length < 4) return null;
  gaps.sort((a, b) => a - b);
  const median = gaps[gaps.length >> 1];
  // Refine: average the gaps within ±20% of the median (drops multi-beat gaps).
  const near = gaps.filter((g) => Math.abs(g - median) < median * 0.2);
  const pulse = near.reduce((a, b) => a + b, 0) / near.length;
  return Math.max(30, Math.min(300, 60 / pulse));
}

/**
 * Analyze raw mono PCM (the in-app recorder hands this directly; file uploads
 * go through analyzeClip below).
 * @param {Float32Array} mono  @param {number} sr
 * @param {object} opts { bpm (falsy = auto-detect), saHz, mode, multiplier, onProgress(0..1) }
 */
export async function analyzeBuffer(mono, sr, { bpm, saHz, mode = "melodic", multiplier = 3.5, onProgress = () => {} } = {}) {
  const durationSec = mono.length / sr;

  // ---- Onset pass (spectral flux for melodic, RMS for claps) ----
  const hopSec = ONSET_HOP / sr;
  const gate = new OnsetGate({
    multiplier,
    floorWindow: Math.round(0.8 / hopSec),
    localWindow: Math.round(0.2 / hopSec),
    absFloor: mode === "clap" ? ABS_FLOOR : MELODIC_FLOOR,
  });
  const frameCount = Math.floor((mono.length - ONSET_WIN) / ONSET_HOP);
  const onsets = [];

  if (mode === "clap") {
    const frame = new Float32Array(ONSET_WIN);
    for (let i = 0; i < frameCount; i++) {
      frame.set(mono.subarray(i * ONSET_HOP, i * ONSET_HOP + ONSET_WIN));
      const t = (i * ONSET_HOP + ONSET_WIN / 2) / sr;
      if (gate.feed(rmsOf(frame), t)) onsets.push(t);
      if (i % 2000 === 0) { onProgress((i / frameCount) * 0.5); await yieldToUI(); }
    }
  } else {
    const fft = new FFT(ONSET_WIN);
    const win = hannWindow(ONSET_WIN);
    const frame = new Float32Array(ONSET_WIN);
    const mags = new Float32Array(ONSET_WIN / 2);
    const db = new Float32Array(ONSET_WIN / 2);
    const bins = Math.min(ONSET_WIN / 2, Math.floor(FLUX_MAX_HZ / (sr / ONSET_WIN)));
    const flux = new SpectralFlux(bins);
    for (let i = 0; i < frameCount; i++) {
      const off = i * ONSET_HOP;
      for (let j = 0; j < ONSET_WIN; j++) frame[j] = mono[off + j] * win[j];
      fft.magnitudes(frame, mags);
      // Same dB scale the live AnalyserNode reports, so one tuning fits both.
      for (let j = 0; j < bins; j++) db[j] = 20 * Math.log10((2 * mags[j]) / ONSET_WIN + 1e-10);
      const t = (off + ONSET_WIN / 2) / sr;
      if (gate.feed(flux.compute(db), t)) onsets.push(t);
      if (i % 1000 === 0) { onProgress((i / frameCount) * 0.5); await yieldToUI(); }
    }
  }

  const cleanOnsets = filterDyingOnsets(mono, sr, onsets);

  let targetBpm = bpm;
  let detectedBpm = null;
  if (!targetBpm) {
    detectedBpm = detectBpm(cleanOnsets);
    targetBpm = detectedBpm || 60; // degenerate clip: report still renders
  }
  const rhythm = scoreOnsets(cleanOnsets, targetBpm);

  // ---- Pitch pass ----
  const { data: ds, sr: dsr } = downsample(mono, sr);
  const pitchFrames = [];
  const pFrameCount = Math.max(0, Math.floor((ds.length - PITCH_WIN) / PITCH_HOP));
  const pHopSec = PITCH_HOP / dsr;
  for (let i = 0; i < pFrameCount; i++) {
    const frame = ds.subarray(i * PITCH_HOP, i * PITCH_HOP + PITCH_WIN);
    const t = (i * PITCH_HOP + PITCH_WIN / 2) / dsr;
    const p = detectPitch(frame, dsr);
    pitchFrames.push(p ? { t, freq: p.freq } : null);
    if (i % 400 === 0) { onProgress(0.5 + (i / pFrameCount) * 0.5); await yieldToUI(); }
  }

  const sur = analyzeSur(pitchFrames, pHopSec, saHz);
  onProgress(1);

  return {
    durationSec,
    bpm: targetBpm,
    detectedBpm,
    saHz,
    mode,
    onsets: cleanOnsets,
    rhythm,
    sur,
    pitchFrames,
    pitchHopSec: pHopSec,
    audio: { data: mono, sr }, // kept for listen-back; stripped from JSON export
  };
}

/** Decode an uploaded file's bytes, then analyze. */
export async function analyzeClip(arrayBuffer, opts = {}) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  let audioBuffer;
  try {
    audioBuffer = await ctx.decodeAudioData(arrayBuffer);
  } finally {
    ctx.close();
  }
  return analyzeBuffer(toMono(audioBuffer), audioBuffer.sampleRate, opts);
}
