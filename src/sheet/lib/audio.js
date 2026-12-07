// One shared AudioContext for the whole app (mobile browsers cap how many can
// exist), a violin-ish synth voice with a small generated reverb, and a
// melody player that schedules sargam events — optionally over a theka.

import { TaalScheduler } from "../../audio/scheduler.js";
import { playClick } from "../../audio/tabla.js";
import { midiToHz, swaraMidi } from "./notation.js";
import { liveSound, stopAllSound } from "./soundStop.js";
import { outputGain, subscribeVolume } from "./volume.js";

let ctx = null;
let bus = null; // { input, dry, wet }
let master = null; // app volume (lib/volume.js) → limiter → speakers

export function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    installMaster(ctx);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

/**
 * App volume for EVERYTHING: every sound in the app connects to ctx.destination,
 * so that name is pointed at a master gain (the real output sits behind a limiter).
 * Above 100 % the gain boosts past what the system volume alone gives; the limiter
 * catches the loudest peaks so a boost squashes them instead of crackling.
 */
function installMaster(c) {
  const out = c.destination;
  const limiter = c.createDynamicsCompressor();
  limiter.threshold.value = -1;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.12;
  master = c.createGain();
  master.gain.value = outputGain();
  master.connect(limiter);
  limiter.connect(out);
  try {
    Object.defineProperty(c, "destination", { configurable: true, get: () => master });
  } catch {
    master = null; // can't redirect: play at the system volume, unboosted
    try { limiter.disconnect(); } catch { /* */ }
    return;
  }
  subscribeVolume(() => {
    try { master.gain.setTargetAtTime(outputGain(), c.currentTime, 0.015); } catch { /* closed */ }
  });
}

/**
 * Play an <audio>/<video> element through the app volume (so recordings can be
 * boosted too). Once per element; call getCtx() again from the play gesture so
 * the context is running.
 */
const routed = new WeakSet();
export function routeMedia(el) {
  if (!el) return;
  try {
    const c = getCtx(); // also wakes the context from the play gesture
    if (!master || routed.has(el)) return;
    c.createMediaElementSource(el).connect(c.destination);
    routed.add(el);
  } catch { /* plays on its own, at the system volume */ }
}

function makeImpulse(c, seconds = 1.6, decay = 3) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

/** Melody bus: voice → (dry + convolver reverb) → destination. */
export function getBus() {
  const c = getCtx();
  if (!bus) {
    const input = c.createGain();
    const dry = c.createGain();
    dry.gain.value = 0.85;
    const wet = c.createGain();
    wet.gain.value = 0.22;
    const verb = c.createConvolver();
    verb.buffer = makeImpulse(c);
    input.connect(dry).connect(c.destination);
    input.connect(verb).connect(wet).connect(c.destination);
    bus = { input };
  }
  return bus.input;
}

/**
 * Bowed-string voice: two detuned saws → body filter → envelope, with
 * vibrato fading in after the attack (like a player settling into a note).
 */
export function playVoice(dest, freq, time, dur, vel = 0.22) {
  const c = getCtx();
  const o1 = c.createOscillator();
  const o2 = c.createOscillator();
  o1.type = "sawtooth";
  o2.type = "sawtooth";
  o1.frequency.value = freq;
  o2.frequency.value = freq;
  o2.detune.value = 7;

  const lfo = c.createOscillator();
  lfo.frequency.value = 5.4;
  const depth = c.createGain();
  depth.gain.setValueAtTime(0, time);
  depth.gain.linearRampToValueAtTime(0, time + Math.min(0.25, dur * 0.4));
  depth.gain.linearRampToValueAtTime(freq * 0.0045, time + Math.min(0.6, dur * 0.8));
  lfo.connect(depth);
  depth.connect(o1.frequency);
  depth.connect(o2.frequency);

  const body = c.createBiquadFilter();
  body.type = "lowpass";
  body.frequency.value = Math.min(4200, freq * 7);
  body.Q.value = 0.8;
  const formant = c.createBiquadFilter();
  formant.type = "peaking";
  formant.frequency.value = 2800;
  formant.Q.value = 1.2;
  formant.gain.value = 4;

  const env = c.createGain();
  const attack = Math.min(0.05, dur * 0.3);
  const release = Math.min(0.09, dur * 0.3);
  env.gain.setValueAtTime(0.0001, time);
  env.gain.exponentialRampToValueAtTime(vel, time + attack);
  env.gain.setValueAtTime(vel * 0.85, time + Math.max(attack, dur - release));
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.02);

  const mix = c.createGain();
  mix.gain.value = 0.5;
  o1.connect(mix);
  o2.connect(mix);
  mix.connect(body).connect(formant).connect(env).connect(dest);
  const end = time + dur + 0.05;
  for (const o of [o1, o2, lfo]) { o.start(time); o.stop(end); }
}

/** One-shot note (tapping a swara, a fingerboard dot, a staff note). */
export function playMidi(midi, dur = 0.7) {
  const c = getCtx();
  playVoice(getBus(), midiToHz(midi), c.currentTime + 0.02, dur);
}

/**
 * A sustained, steerable bowed voice (visual lessons): pitch can glide or
 * follow a curve, vibrato and tone colour can change while it sounds.
 * Pitch is one ConstantSource in Hz feeding every oscillator, so a single
 * automation moves them together; vibrato is in cents on detune.
 *
 * set({ tone, noise, whistle, drive, rasp, cutoff, level, vibRate, vibWidth, vibBelow })
 *   tone/noise/whistle/drive/rasp 0..1 · cutoff Hz · level gain · vibWidth cents
 *   vibBelow: the wobble dips below the pitch and returns (never above it)
 * Returns { pitch (AudioParam, Hz), gain (AudioParam), set, glideTo, curve, stop }.
 */
export function createLiveVoice({ freq = 293.66, level = 0.18, dest } = {}) {
  const c = getCtx();
  const out = dest || getBus();
  const now = c.currentTime;

  const pitchSrc = c.createConstantSource();
  pitchSrc.offset.setValueAtTime(freq, now);
  const o1 = c.createOscillator();
  const o2 = c.createOscillator();
  const wh = c.createOscillator();
  o1.type = "sawtooth";
  o2.type = "sawtooth";
  wh.type = "sine";
  for (const o of [o1, o2, wh]) o.frequency.value = 0;
  o2.detune.value = 7;
  pitchSrc.connect(o1.frequency);
  pitchSrc.connect(o2.frequency);
  const triple = c.createGain();
  triple.gain.value = 3; // surface-sound whistle sits on the 3rd harmonic
  pitchSrc.connect(triple).connect(wh.frequency);

  const lfo = c.createOscillator();
  lfo.frequency.value = 5.5;
  const lfoAmt = c.createGain();
  lfoAmt.gain.value = 0;
  const centre = c.createConstantSource();
  centre.offset.value = 0;
  lfo.connect(lfoAmt);
  for (const o of [o1, o2, wh]) { lfoAmt.connect(o.detune); centre.connect(o.detune); }

  const noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const noise = c.createBufferSource();
  noise.buffer = noiseBuf;
  noise.loop = true;
  const nbp = c.createBiquadFilter();
  nbp.type = "bandpass";
  nbp.frequency.value = 3800;
  nbp.Q.value = 0.7;

  const toneG = c.createGain();
  toneG.gain.value = 0.5;
  const noiseG = c.createGain();
  noiseG.gain.value = 0.02;
  const whG = c.createGain();
  whG.gain.value = 0;
  o1.connect(toneG);
  o2.connect(toneG);
  noise.connect(nbp).connect(noiseG);
  wh.connect(whG);

  const pre = c.createGain();
  pre.gain.value = 1;
  const shaper = c.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh((i / 511.5 - 1) * 2.5) / Math.tanh(2.5);
  shaper.curve = curve;
  const post = c.createGain();
  post.gain.value = 1;
  toneG.connect(pre);
  noiseG.connect(pre);
  whG.connect(pre);
  pre.connect(shaper).connect(post);

  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = Math.min(4200, freq * 7);
  lp.Q.value = 0.8;
  const formant = c.createBiquadFilter();
  formant.type = "peaking";
  formant.frequency.value = 2800;
  formant.Q.value = 1.2;
  formant.gain.value = 4;

  // Rasp: a low, buzzy amplitude flutter — the "crushed" over-pressure sound.
  const am = c.createGain();
  am.gain.value = 1;
  const raspOsc = c.createOscillator();
  raspOsc.type = "square";
  raspOsc.frequency.value = 37;
  const raspAmt = c.createGain();
  raspAmt.gain.value = 0;
  raspOsc.connect(raspAmt).connect(am.gain);

  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.exponentialRampToValueAtTime(level, now + 0.08);
  post.connect(lp).connect(formant).connect(am).connect(env).connect(out);

  const srcs = [pitchSrc, o1, o2, wh, lfo, centre, noise, raspOsc];
  srcs.forEach((s) => s.start(now));
  let stopped = false;
  const vib = { w: 0, below: true };
  const smooth = (param, v, tc = 0.06) => param.setTargetAtTime(v, c.currentTime, tc);

  return {
    pitch: pitchSrc.offset,
    gain: env.gain,
    set(p = {}) {
      if (stopped) return;
      if (p.tone != null) smooth(toneG.gain, 0.5 * p.tone);
      if (p.noise != null) smooth(noiseG.gain, 0.6 * p.noise);
      if (p.whistle != null) smooth(whG.gain, 0.5 * p.whistle);
      if (p.drive != null) { smooth(pre.gain, 1 + 7 * p.drive); smooth(post.gain, 1 / (1 + 2.2 * p.drive)); }
      if (p.rasp != null) smooth(raspAmt.gain, 0.7 * p.rasp);
      if (p.cutoff != null) smooth(lp.frequency, Math.max(200, Math.min(12000, p.cutoff)));
      if (p.level != null) smooth(env.gain, Math.max(0.0001, p.level), 0.08);
      if (p.vibRate != null) smooth(lfo.frequency, p.vibRate, 0.03);
      if (p.vibWidth != null || p.vibBelow != null) {
        const w = p.vibWidth ?? vib.w;
        const below = p.vibBelow ?? vib.below;
        vib.w = w;
        vib.below = below;
        smooth(lfoAmt.gain, w / 2, 0.05);
        smooth(centre.offset, below ? -w / 2 : 0, 0.05);
      }
    },
    /** Glide to `f` Hz over `sec` (exponential = even in pitch). */
    glideTo(f, sec = 0.3, at = c.currentTime) {
      const p = pitchSrc.offset;
      p.cancelScheduledValues(at);
      p.setValueAtTime(Math.max(1, p.value), at);
      p.exponentialRampToValueAtTime(f, at + Math.max(0.01, sec));
    },
    /** Follow a sampled pitch curve (Hz values) over `sec`, starting at `at`. */
    curve(hz, sec, at = c.currentTime + 0.03) {
      const p = pitchSrc.offset;
      p.cancelScheduledValues(at);
      p.setValueAtTime(hz[0], at);
      p.setValueCurveAtTime(Float32Array.from(hz), at + 0.001, sec);
      return at;
    },
    stop(release = 0.12) {
      if (stopped) return;
      stopped = true;
      const t = c.currentTime;
      env.gain.cancelScheduledValues(t);
      env.gain.setValueAtTime(Math.max(0.0001, env.gain.value), t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + release);
      srcs.forEach((s) => { try { s.stop(t + release + 0.05); } catch { /* already stopped */ } });
      setTimeout(() => { try { env.disconnect(); } catch { /* gone */ } }, (release + 0.2) * 1000);
    },
  };
}

/** Plucked (pizzicato) string, Karplus–Strong, tuned exactly via playbackRate. */
export function playPluck(freq, { vel = 0.5, dest, at } = {}) {
  const c = getCtx();
  const sr = c.sampleRate;
  const period = Math.max(2, Math.round(sr / freq - 0.5));
  const len = Math.floor(sr * 1.8);
  const buf = c.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  for (let i = 0; i < period; i++) d[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin((Math.PI * i) / period));
  const decay = 0.994;
  for (let i = period; i < len; i++) d[i] = decay * 0.5 * (d[i - period] + d[i - period - 1 >= 0 ? i - period - 1 : 0]);
  const src = c.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = freq / (sr / (period + 0.5));
  const body = c.createBiquadFilter();
  body.type = "lowpass";
  body.frequency.value = Math.min(6000, freq * 9);
  const g = c.createGain();
  g.gain.value = vel;
  src.connect(body).connect(g).connect(dest || getBus());
  src.start(at ?? c.currentTime + 0.01);
}

/** Sustained reference tone for tuning; returns stop(). */
export function startDrone(freq) {
  const c = getCtx();
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.16, c.currentTime + 0.15);
  g.connect(c.destination);
  const oscs = [[1, 1], [2, 0.35], [3, 0.15], [4, 0.06]].map(([h, a]) => {
    const o = c.createOscillator();
    o.frequency.value = freq * h;
    const og = c.createGain();
    og.gain.value = a;
    o.connect(og).connect(g);
    o.start();
    return o;
  });
  return () => {
    const t = c.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    oscs.forEach((o) => o.stop(t + 0.15));
  };
}

// ---------- stoppable playback ----------
// Anything that schedules notes ahead (a melody, a scale, a rhythm, a question)
// does it through a sound group, so Stop — or leaving the page — silences what is
// still to come instead of letting it play out. Drones, the tanpura and the
// metronome are separate and keep going.
const live = liveSound; // groups + melody players still able to sound (lib/soundStop.js)

export function soundGroup() {
  const c = getCtx();
  const out = c.createGain();
  out.connect(getBus());
  const clicks = c.createGain();
  clicks.connect(c.destination);
  const g = {
    out,
    clicks,
    stopped: false,
    /** a bowed note into this group (same arguments as playVoice after the destination) */
    voice: (hz, t, dur, vel) => { if (!g.stopped) playVoice(out, hz, t, dur, vel); },
    /** a metronome click into this group */
    click: (t, kind) => { if (!g.stopped) playClick(c, clicks, t, kind); },
    stop() {
      if (g.stopped) return;
      g.stopped = true;
      live.delete(g);
      fadeOut(out);
      fadeOut(clicks);
    },
  };
  live.add(g);
  return g;
}

function fadeOut(node) {
  if (!node) return;
  try {
    const c = getCtx();
    const t = c.currentTime;
    node.gain.cancelScheduledValues(t);
    node.gain.setValueAtTime(node.gain.value, t);
    node.gain.linearRampToValueAtTime(0, t + 0.04);
    setTimeout(() => { try { node.disconnect(); } catch { /* gone */ } }, 120);
  } catch { /* context gone */ }
}

export { stopAllSound };

/**
 * Melody player. Schedules every event of the chosen range up front (songs are
 * a few hundred notes at most), tracks position with rAF for highlighting,
 * and can go round again. Accompaniment is the existing TaalScheduler, started
 * on the same audio-clock instant so the theka's sam lands on the first note.
 *
 * Rounds (repeater / loop) are chained on the AUDIO clock: shortly before a
 * round ends the next one is scheduled to begin exactly at that round's last
 * beat boundary, so the beat never stumbles between rounds (a JS timer firing
 * "about when it ended" and restarting from "now" put two beats together).
 */
const ROUND_LEAD = 0.5; // s before a round ends that the next one gets scheduled

export class MelodyPlayer {
  constructor() {
    this.raf = 0;
    this.pump = 0;
    this.scheds = [];
    this.out = null;
    this.clicks = null;
    this.playing = false;
  }

  /**
   * @param {object} o
   *   events, totalBeats       from toEvents()
   *   saMidi, bpm              tonic & beats per minute
   *   from, to                 beat range (defaults: whole piece)
   *   loop                     repeat the range forever at the same tempo, no count-in
   *   next(n)                  asked shortly before round n ends: { bpm, countIn } for
   *                            round n+1, or null to finish (overrides loop)
   *   melodyVol                0 = silent (play-along mode), 1 = full
   *   accompaniment            null | { taalId, sound: "tabla"|"click" }
   *   countIn                  beats of plain clicks before the first note (first round)
   *   onPos(event|null, beat), onBeat(beatIndex; negative during a count-in, round),
   *   onRound(n, bpm) when round n (≥ 2) begins, onEnd()
   */
  play(o) {
    this.stop();
    const c = getCtx();
    const { from = 0, to = o.totalBeats, melodyVol = 1 } = o;
    this.o = { ...o, from, to };
    const out = c.createGain();
    out.gain.value = melodyVol;
    out.connect(getBus());
    this.out = out;
    const clicks = c.createGain();
    clicks.connect(c.destination);
    this.clicks = clicks;
    this.slice = o.events.filter((e) => e.t >= from - 1e-6 && e.t < to - 1e-6);
    this.playing = true;
    live.add(this);
    this.ending = false;
    this.next = null;
    this.round = this.schedule({ bpm: o.bpm, countIn: o.countIn || 0 }, c.currentTime + 0.25, 1);

    let lastEv;
    let lastBeat = null;
    const tick = () => {
      if (!this.playing) return;
      const switched = this.advance();
      if (!this.playing) return;
      if (switched) lastEv = undefined; // re-report the position so followers re-anchor
      const r = this.round;
      const now = c.currentTime;
      const rel = (now - r.t0) / r.spb; // beats since this round's first note (negative in its count-in)
      const beat = from + rel;
      const whole = Math.floor(rel);
      const key = `${r.n}:${whole}`;
      if (key !== lastBeat && now >= r.at) { lastBeat = key; o.onBeat?.(whole, r.n); }
      let cur = null;
      if (rel >= 0) {
        for (const e of this.slice) {
          if (beat >= e.t && beat < e.t + e.dur) { cur = e; break; }
        }
      }
      if (cur !== lastEv) { lastEv = cur; o.onPos?.(cur, beat); }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
    // scheduling must not depend on rAF (paused in background tabs)
    this.pump = setInterval(() => this.advance(), 50);
  }

  /** Schedule one round whose count-in begins at audio time `at`. */
  schedule({ bpm, countIn = 0 }, at, n) {
    const c = getCtx();
    const { from, to, saMidi, accompaniment } = this.o;
    const spb = 60 / bpm;
    const t0 = at + countIn * spb; // first note
    for (let k = 0; k < countIn; k++) playClick(c, this.clicks, at + k * spb, k === 0 ? "sam" : "beat");
    for (const e of this.slice) {
      const start = t0 + (e.t - from) * spb;
      const dur = Math.min(e.dur, to - e.t) * spb * 0.96;
      playVoice(this.out, midiToHz(swaraMidi(e.idx, e.oct, saMidi)), start, Math.max(0.06, dur));
    }
    const tEnd = t0 + (to - from) * spb;
    if (accompaniment) {
      const s = new TaalScheduler(c, {
        taalId: accompaniment.taalId,
        bpm,
        sound: accompaniment.sound || "click",
        dayanHz: midiToHz(saMidi),
      });
      s.start(t0, tEnd);
      this.scheds.push(s);
    }
    return { n, bpm, spb, at, t0, tEnd, countIn };
  }

  /** Queue the next round in time, switch to it when it begins, finish after the last. Returns true on a switch. */
  advance() {
    if (!this.playing) return false;
    const c = getCtx();
    const now = c.currentTime;
    const r = this.round;
    const o = this.o;
    if (!this.next && !this.ending && now >= r.tEnd - ROUND_LEAD) {
      const cfg = o.next ? o.next(r.n) : o.loop ? { bpm: r.bpm, countIn: 0 } : null;
      if (!this.playing) return false; // next() may have stopped us
      if (cfg) this.next = this.schedule({ bpm: cfg.bpm || r.bpm, countIn: cfg.countIn || 0 }, r.tEnd, r.n + 1);
      else this.ending = true;
    }
    if (this.next && now >= this.next.at) {
      this.round = this.next;
      this.next = null;
      // the finished round's theka has scheduled its last stroke: let it ring, then unplug it
      this.scheds.filter((s) => !s.timer).forEach((s) => setTimeout(() => { try { s.gain.disconnect(); } catch { /* gone */ } }, 2000));
      this.scheds = this.scheds.filter((s) => s.timer);
      o.onRound?.(this.round.n, this.round.bpm);
      return true;
    }
    if (this.ending && now >= r.tEnd + 0.2) { // let the last note ring a moment
      this.stop();
      o.onEnd?.();
    }
    return false;
  }

  setMelodyVolume(v) {
    if (this.out) this.out.gain.value = v;
  }

  stop() {
    this.playing = false;
    live.delete(this);
    this.next = null;
    cancelAnimationFrame(this.raf);
    clearInterval(this.pump);
    this.scheds.forEach((s) => s.stop());
    this.scheds = [];
    // fade out the melody and silence clicks already scheduled for a next round
    fadeOut(this.out);
    fadeOut(this.clicks);
    this.out = null;
    this.clicks = null;
  }
}
