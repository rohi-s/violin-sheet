// Practice recorder. MediaRecorder (compressed Opus/AAC — small files) when the
// browser supports it; otherwise lossless PCM via the AudioWorklet capture
// from the riyaz app, encoded as WAV. Browser voice processing is OFF: noise
// suppression and AGC mangle a violin's tone and dynamics.

import { Recorder as PcmRecorder } from "../../audio/recorder.js";
import { getCtx } from "./audio.js";

const MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

function pickMime() {
  if (typeof MediaRecorder === "undefined") return null;
  return MIME_CANDIDATES.find((m) => MediaRecorder.isTypeSupported?.(m)) || null;
}

export const extFor = (mime) => (mime.includes("webm") ? "webm" : mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "wav");

function encodeWav(data, sr) {
  const buf = new ArrayBuffer(44 + data.length * 2);
  const v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + data.length * 2, true); w(8, "WAVE");
  w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, "data"); v.setUint32(40, data.length * 2, true);
  for (let i = 0; i < data.length; i++) {
    const s = Math.max(-1, Math.min(1, data[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}

/** Downsample a signal to `n` peak values in 0..1 for the waveform display. */
export function computePeaks(data, n = 160) {
  const peaks = new Array(n).fill(0);
  const step = Math.max(1, Math.floor(data.length / n));
  let max = 0;
  for (let i = 0; i < n; i++) {
    let p = 0;
    const end = Math.min(data.length, (i + 1) * step);
    for (let j = i * step; j < end; j++) {
      const a = Math.abs(data[j]);
      if (a > p) p = a;
    }
    peaks[i] = p;
    if (p > max) max = p;
  }
  return max > 0 ? peaks.map((p) => +(p / max).toFixed(3)) : peaks;
}

/**
 * Start recording.
 * @param {(level:number)=>void} onLevel live 0..1 input level (for the meter)
 * @returns {Promise<{stop: () => Promise<{blob, mime, durationSec, peaks}>, cancel: () => void}>}
 */
export async function startRecorder(onLevel) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const ctx = getCtx();
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser);
  const buf = new Float32Array(analyser.fftSize);
  let raf = 0;
  const meter = () => {
    analyser.getFloatTimeDomainData(buf);
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    onLevel?.(Math.min(1, Math.sqrt(s / buf.length) * 4));
    raf = requestAnimationFrame(meter);
  };
  raf = requestAnimationFrame(meter);
  const startedAt = performance.now();

  const cleanup = () => {
    cancelAnimationFrame(raf);
    try { source.disconnect(); } catch { /* already */ }
    stream.getTracks().forEach((t) => t.stop());
  };

  const mime = pickMime();
  if (mime) {
    const mr = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 128000 });
    const chunks = [];
    mr.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
    mr.start(1000);
    return {
      stop: () => new Promise((resolve, reject) => {
        mr.onstop = async () => {
          cleanup();
          const blob = new Blob(chunks, { type: mime });
          let durationSec = (performance.now() - startedAt) / 1000;
          let peaks = null;
          try {
            const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
            durationSec = decoded.duration;
            peaks = computePeaks(decoded.getChannelData(0));
          } catch { /* engine can't decode its own format (some WebKit builds) — keep wall-clock duration */ }
          resolve({ blob, mime, durationSec, peaks });
        };
        mr.onerror = (e) => { cleanup(); reject(e.error || new Error("recording failed")); };
        mr.stop();
      }),
      cancel: () => { try { mr.stop(); } catch { /* idle */ } cleanup(); },
    };
  }

  // Fallback: raw PCM → WAV.
  const pcm = await PcmRecorder.create(ctx, source);
  return {
    stop: async () => {
      const { data, sr } = pcm.stop();
      cleanup();
      return { blob: encodeWav(data, sr), mime: "audio/wav", durationSec: data.length / sr, peaks: computePeaks(data) };
    },
    cancel: () => { pcm.stop(); cleanup(); },
  };
}
