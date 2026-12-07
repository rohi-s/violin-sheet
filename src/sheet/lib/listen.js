// Listening for the "hear it, play it" trainers and the tuner.
//
// Two sources of the same pitch frames ({ t ms, hz, c clarity, lv level }):
//   • this device's mic (needs a secure context: the phone app, https, localhost)
//   • a phone lending its mic — the phone detects pitch itself and POSTs
//     ~10 small batches a second to the hub (/api/hub/live/frames); a computer
//     listening gets them over a Server-Sent-Events stream (/api/hub/live/listen).
//     Pitch numbers travel, not audio: tiny, private, and a plain-http computer
//     (no mic access) can still be the screen you practise from.

import { detectPitch } from "../../audio/pitch.js";
import { getCtx } from "./audio.js";
import { hubTarget } from "./hub.js";
import { DEVICE_ID } from "./store.js";
import { DEVICE } from "./recordings.js";

export const canUseDeviceMic = () =>
  typeof window !== "undefined" && !!window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;

const HOP_MS = 40;
const deviceName = () => (DEVICE === "phone" ? "phone" : "computer");

/** Mic → pitch frames every 40 ms. Browser voice processing off (it mangles a violin). */
export async function startPitchTracker(onFrame) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const ctx = getCtx();
  // resume() can wait for a tap (or forever, with no audio device): don't block on it
  try { await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 600))]); } catch { /* resumes on the next gesture */ }
  const src = ctx.createMediaStreamSource(stream);
  const an = ctx.createAnalyser();
  an.fftSize = 2048;
  an.smoothingTimeConstant = 0;
  const sink = ctx.createGain(); // silent pull, so every engine keeps the analyser running
  sink.gain.value = 0;
  src.connect(an);
  an.connect(sink).connect(ctx.destination);
  const buf = new Float32Array(an.fftSize);
  const sr = ctx.sampleRate;
  const decimate = sr > 32000 ? 2 : 1;
  const timer = setInterval(() => {
    an.getFloatTimeDomainData(buf);
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    const lv = Math.sqrt(s / buf.length);
    const p = detectPitch(buf, sr, { fMin: 160, fMax: 2100, clarityThreshold: 0.8, rmsGate: 0.002, decimate });
    onFrame({ t: performance.now(), hz: p ? p.freq : 0, c: p ? p.clarity : 0, lv });
  }, HOP_MS);
  return {
    stop() {
      clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      try { src.disconnect(); an.disconnect(); sink.disconnect(); } catch { /* already gone */ }
    },
  };
}

function fetchT(url, opts = {}, ms = 4000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  return fetch(url, { ...opts, signal: ctl.signal }).finally(() => clearTimeout(t));
}

/**
 * Phone side: lend this device's mic to whoever is listening through the hub.
 * onState({ ok, listeners: [{name, dev}], error })
 * @returns {Promise<{ stop(): void }>}
 */
export async function lendMic({ onFrame, onState } = {}) {
  const mic = { sid: `${DEVICE_ID}-${Date.now().toString(36)}`, dev: DEVICE_ID, name: deviceName() };
  let queue = [];
  let inflight = false;
  let stopped = false;
  let target = null;
  let fails = 0;
  const tracker = await startPitchTracker((f) => {
    queue.push(f);
    if (queue.length > 60) queue.splice(0, queue.length - 60); // hub unreachable: keep only the last ~2 s
    onFrame?.(f);
  });
  const send = async () => {
    if (inflight || stopped || !queue.length) return;
    inflight = true;
    const batch = queue;
    queue = [];
    try {
      target ||= await hubTarget({ fresh: fails > 2 });
      const r = await fetchT(target.url("/live/frames"), {
        method: "POST",
        headers: target.headers({ "content-type": "application/json" }),
        body: JSON.stringify({ mic, f: batch.map((f) => [Math.round(f.t * 10) / 10, Math.round(f.hz * 100) / 100, Math.round(f.c * 1000) / 1000, Math.round(f.lv * 1e5) / 1e5]) }),
      }, 3000);
      if (!r.ok) throw new Error(r.status === 401 ? "this phone isn't paired with the hub" : `hub said ${r.status}`);
      const j = await r.json();
      fails = 0;
      onState?.({ ok: true, listeners: j.listeners || [] });
    } catch (e) {
      fails++;
      if (fails > 2) target = null;
      onState?.({ ok: false, listeners: [], error: e.name === "AbortError" ? "hub not answering" : e.message });
    } finally {
      inflight = false;
    }
  };
  const timer = setInterval(send, 100);
  return {
    stop() {
      if (stopped) return;
      stopped = true;
      clearInterval(timer);
      tracker.stop();
      hubTarget()
        .then((t) => fetchT(t.url("/live/mic"), { method: "POST", headers: t.headers({ "content-type": "application/json" }), body: JSON.stringify({ mic, on: false }) }))
        .catch(() => {});
    },
  };
}

/** Who's listening / lending right now: { listeners, mics } (for the phone's "lend your mic" bar). */
export async function liveState() {
  const t = await hubTarget();
  const r = await fetchT(t.url("/live/state"), { headers: t.headers(), cache: "no-store" }, 3000);
  if (!r.ok) throw new Error(`hub said ${r.status}`);
  return r.json();
}

/**
 * Computer side: receive frames from a phone lending its mic.
 * Frame times arrive on the phone's clock; they're mapped onto this one with
 * the smallest arrival delay seen (≈ capture time + the network's best case),
 * which is what lets a trainer ignore anything captured before its question
 * finished playing.
 * onEvent({ type: "state", state: "connecting"|"connected"|"offline", error }) | ({ type: "mics", mics })
 */
export function listenToPhone({ onFrames, onEvent }) {
  let closed = false;
  let ctl = null;
  let fails = 0;
  const offsets = new Map();
  const mics = new Map();
  const emitMics = () => onEvent({ type: "mics", mics: [...mics.values()] });

  const handle = (chunk) => {
    let ev = "message";
    let data = "";
    for (const line of chunk.split("\n")) {
      if (line.startsWith("event:")) ev = line.slice(6).trim();
      else if (line.startsWith("data:")) data += line.slice(5).trim();
    }
    if (!data) return;
    let j;
    try { j = JSON.parse(data); } catch { return; }
    if (ev === "hello") {
      mics.clear();
      for (const m of j.mics || []) if (m.dev !== DEVICE_ID) mics.set(m.sid, m);
      emitMics();
    } else if (ev === "mic") {
      if (j.dev === DEVICE_ID) return;
      if (j.on) mics.set(j.sid, j);
      else { mics.delete(j.sid); offsets.delete(j.sid); }
      emitMics();
    } else if (ev === "f") {
      if (j.dev === DEVICE_ID || !Array.isArray(j.f) || !j.f.length) return;
      if (!mics.has(j.sid)) { mics.set(j.sid, { sid: j.sid, dev: j.dev, name: "phone" }); emitMics(); }
      const now = performance.now();
      let off = offsets.get(j.sid);
      for (const x of j.f) { const o = now - x[0]; if (off == null || o < off) off = o; }
      offsets.set(j.sid, off);
      onFrames(j.f.map((x) => ({ t: x[0] + off, hz: x[1], c: x[2], lv: x[3] })), j.sid);
    }
  };

  (async () => {
    while (!closed) {
      try {
        onEvent({ type: "state", state: "connecting" });
        const tg = await hubTarget({ fresh: fails > 0 });
        ctl = new AbortController();
        const r = await fetch(tg.url(`/live/listen?dev=${encodeURIComponent(DEVICE_ID)}&name=${deviceName()}`), { headers: tg.headers(), cache: "no-store", signal: ctl.signal });
        if (!r.ok || !r.body) throw new Error(r.status === 401 ? "pair this browser with the hub first (Settings → Sync & devices)" : `hub said ${r.status}`);
        fails = 0;
        onEvent({ type: "state", state: "connected" });
        const reader = r.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true }).replace(/\r\n/g, "\n");
          let k;
          while ((k = buf.indexOf("\n\n")) >= 0) { handle(buf.slice(0, k)); buf = buf.slice(k + 2); }
        }
        throw new Error("connection to the hub dropped");
      } catch (e) {
        if (closed) return;
        fails++;
        mics.clear();
        emitMics();
        onEvent({ type: "state", state: "offline", error: e.message });
        await new Promise((res) => setTimeout(res, Math.min(5000, 800 * fails)));
      }
    }
  })();

  return { close() { closed = true; ctl?.abort(); } };
}
