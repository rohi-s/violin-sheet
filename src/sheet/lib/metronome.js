// Western-style metronome: N beats per bar with a per-beat accent pattern
// (2 = accent, 1 = normal, 0 = silent), optional subdivisions, several sounds.
// Same lookahead pattern as the taal scheduler: a coarse JS timer schedules
// clicks a little ahead on the audio clock, so timing never depends on JS.

import { getCtx } from "./audio.js";
import { playStroke, createTablaBus } from "../../audio/tabla.js";

const LOOKAHEAD = 0.25;
const TICK_MS = 25;

/**
 * Steady ticks from a worker: worker timers aren't held up by main-thread work
 * or by webviews that slow timers down, which can starve a lookahead scheduler
 * (heard as one click, then silence). Falls back to setInterval.
 */
function makeTicker(fn, ms) {
  try {
    const url = URL.createObjectURL(new Blob(["let id;onmessage=(e)=>{clearInterval(id);if(e.data)id=setInterval(()=>postMessage(0),e.data);};"], { type: "text/javascript" }));
    const w = new Worker(url);
    w.onmessage = fn;
    w.postMessage(ms);
    return { stop() { try { w.postMessage(0); w.terminate(); } catch { /* gone */ } URL.revokeObjectURL(url); } };
  } catch {
    const id = setInterval(fn, ms);
    return { stop() { clearInterval(id); } };
  }
}

export const METRO_SOUNDS = [["click", "Click"], ["wood", "Wood"], ["beep", "Beep"], ["tabla", "Tabla"]];

/** Common meters: [beats, accent pattern, label]. Compound meters accent each dotted beat. */
export const METERS = [
  [2, [2, 1], "2/4"], [3, [2, 1, 1], "3/4"], [4, [2, 1, 1, 1], "4/4"], [5, [2, 1, 1, 1, 1], "5/4"],
  [6, [2, 1, 1, 1, 1, 1], "6/8"], [7, [2, 1, 1, 1, 1, 1, 1], "7/8"], [8, [2, 1, 1, 1, 1, 1, 1, 1], "8/8"],
  [9, [2, 1, 1, 1, 1, 1, 1, 1, 1], "9/8"], [12, [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], "12/8"],
];
export function defaultAccents(beats) {
  const a = new Array(beats).fill(1);
  a[0] = 2;
  // 6/8, 9/8, 12/8: secondary accent on every group of three
  if (beats >= 6 && beats % 3 === 0) for (let i = 3; i < beats; i += 3) a[i] = 1.5;
  return a;
}

/** Tempo names, for the label under the BPM. */
export function tempoName(bpm) {
  const western = bpm < 50 ? "Largo" : bpm < 66 ? "Adagio" : bpm < 80 ? "Andante" : bpm < 108 ? "Moderato" : bpm < 156 ? "Allegro" : bpm < 200 ? "Vivace" : "Presto";
  const laya = bpm < 70 ? "vilambit" : bpm < 140 ? "madhya" : "drut";
  return `${western} · ${laya} laya`;
}

function noiseBuffer(ctx) {
  const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function env(ctx, dest, t, peak, decay) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  g.connect(dest);
  return g;
}

/** level: 2 accent · 1.5 secondary · 1 beat · 0.5 subdivision */
export function playTick(ctx, dest, t, level, sound, noise, tablaBus) {
  const vol = level >= 2 ? 1 : level >= 1.5 ? 0.8 : level >= 1 ? 0.62 : 0.3;
  if (sound === "tabla") {
    const stroke = level >= 2 ? "dha" : level >= 1.5 ? "dhin" : level >= 1 ? "tin" : "na";
    playStroke(ctx, tablaBus, stroke, t, 294, vol);
    return;
  }
  if (sound === "beep") {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = level >= 2 ? 1568 : level >= 1.5 ? 1319 : level >= 1 ? 1047 : 784;
    o.connect(env(ctx, dest, t, 0.5 * vol, 0.07));
    o.start(t);
    o.stop(t + 0.09);
    return;
  }
  if (sound === "wood") {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = level >= 2 ? 2100 : level >= 1 ? 1500 : 1200;
    bp.Q.value = 9;
    src.connect(bp);
    bp.connect(env(ctx, dest, t, 2.6 * vol, 0.05));
    src.start(t);
    src.stop(t + 0.07);
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(level >= 2 ? 1250 : 900, t);
    o.frequency.exponentialRampToValueAtTime(level >= 2 ? 900 : 650, t + 0.04);
    o.connect(env(ctx, dest, t, 0.35 * vol, 0.05));
    o.start(t);
    o.stop(t + 0.06);
    return;
  }
  // click: a bright tick (noise through a highpass) plus a short pitched ping
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 2500;
  src.connect(hp);
  hp.connect(env(ctx, dest, t, 0.65 * vol, 0.018));
  src.start(t);
  src.stop(t + 0.03);
  const o = ctx.createOscillator();
  o.type = "sine";
  o.frequency.value = level >= 2 ? 1800 : level >= 1.5 ? 1500 : level >= 1 ? 1200 : 950;
  o.connect(env(ctx, dest, t, 0.45 * vol, 0.035));
  o.start(t);
  o.stop(t + 0.05);
}

export class Metronome {
  /**
   * opts: { bpm, beats, accents, subdiv (1–4), sound, volume (0–1),
   *         onBeat(beatIdx, audioTime, barCount) — fired when the beat sounds }
   */
  constructor(opts = {}) {
    this.ctx = getCtx();
    this.out = this.ctx.createGain();
    this.out.connect(this.ctx.destination);
    this.noise = noiseBuffer(this.ctx);
    this.tablaBus = null;
    this.timer = null;
    this.ui = new Set();
    this.bpm = 80;
    this.beats = 4;
    this.accents = defaultAccents(4);
    this.subdiv = 1;
    this.sound = "click";
    this.onBeat = null;
    this.hist = []; // recently scheduled beats { t, n, beat, spb } — drives the pendulum
    this.count = 0;
    this.startedAt = 0;
    this.set({ volume: 0.8, ...opts });
  }

  set(o) {
    if (o.bpm != null) this.bpm = Math.max(20, Math.min(400, o.bpm));
    if (o.beats != null && o.beats !== this.beats) {
      this.beats = o.beats;
      if (!o.accents) this.accents = defaultAccents(o.beats);
      if (this.beat >= this.beats) this.beat = 0;
    }
    if (o.accents) this.accents = o.accents.slice(0, this.beats);
    if (o.subdiv != null) this.subdiv = o.subdiv;
    if (o.sound) this.sound = o.sound;
    if (o.volume != null) this.out.gain.setTargetAtTime(o.volume, this.ctx.currentTime, 0.02);
    if ("onBeat" in o) this.onBeat = o.onBeat;
  }

  get running() { return !!this.timer; }

  start(at) {
    if (this.timer) return;
    const ctx = this.ctx;
    if (ctx.state !== "running") ctx.resume?.().catch(() => {});
    if (this.sound === "tabla" && !this.tablaBus) this.tablaBus = createTablaBus(ctx, this.out);
    // An inaudible signal keeps the audio clock running between clicks; some
    // engines pause a silent context, and the scheduler then never wakes up.
    try {
      const ka = ctx.createConstantSource();
      ka.offset.value = 1e-4;
      ka.connect(ctx.destination);
      ka.start();
      this.keepAlive = ka;
    } catch { this.keepAlive = null; }
    this.next = at ?? ctx.currentTime + 0.12;
    this.startedAt = this.next;
    this.beat = 0;
    this.bar = 0;
    this.hist = [];
    this.count = 0;
    const loop = () => {
      if (ctx.state === "suspended" || ctx.state === "interrupted") ctx.resume?.().catch(() => {});
      const now = ctx.currentTime;
      const spb = 60 / this.bpm;
      // Fell far behind (timers were paused)? Skip the missed beats, keep the phase.
      if (this.next < now - 0.1) {
        const missed = Math.ceil((now - this.next) / spb);
        this.next += missed * spb;
        const total = this.beat + missed;
        this.bar += Math.floor(total / this.beats);
        this.beat = total % this.beats;
      }
      while (this.next < now + LOOKAHEAD) {
        this.schedule(this.beat, this.next);
        this.next += 60 / this.bpm;
        this.beat++;
        if (this.beat >= this.beats) { this.beat = 0; this.bar++; }
      }
    };
    this.timer = makeTicker(loop, TICK_MS);
    loop();
  }

  schedule(beat, t) {
    if (this.sound === "tabla" && !this.tablaBus) this.tablaBus = createTablaBus(this.ctx, this.out);
    const level = this.accents[beat] ?? 1;
    if (level > 0) playTick(this.ctx, this.out, t, level, this.sound, this.noise, this.tablaBus);
    const spb = 60 / this.bpm;
    for (let k = 1; k < this.subdiv; k++) playTick(this.ctx, this.out, t + (k * spb) / this.subdiv, 0.5, this.sound, this.noise, this.tablaBus);
    this.hist.push({ t, n: this.count++, beat, spb });
    if (this.hist.length > 12) this.hist.shift();
    if (this.onBeat) {
      const bar = this.bar;
      const id = setTimeout(() => { this.ui.delete(id); this.onBeat?.(beat, t, bar); }, Math.max(0, (t - this.ctx.currentTime) * 1000));
      this.ui.add(id);
    }
  }

  /** The beat that most recently sounded (or the first upcoming one) at audio time `now`. */
  anchorAt(now) {
    let a = null;
    for (const h of this.hist) { if (h.t <= now) a = h; else break; }
    return a || this.hist[0] || null;
  }

  stop() {
    this.timer?.stop();
    this.timer = null;
    try { this.keepAlive?.stop(); this.keepAlive?.disconnect(); } catch { /* already */ }
    this.keepAlive = null;
    for (const id of this.ui) clearTimeout(id);
    this.ui.clear();
  }

  dispose() {
    this.stop();
    try { this.out.disconnect(); } catch { /* already */ }
  }
}
