// Melody player timing: repeater rounds must follow each other ON THE BEAT.
// Runs the real MelodyPlayer + TaalScheduler against a fake Web Audio context
// driven by a virtual clock, records every scheduled click, and checks the
// beat grid never stumbles between rounds (the bug: a JS timer noticed the end
// "about when" it happened and restarted from "now", so two beats landed
// almost together).

let now = 0;
let failures = 0;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!cond) failures++;
};

// ---------- virtual clock: timers, rAF and the audio clock share one "now" ----------
const timers = new Map();
let tid = 0;
globalThis.setTimeout = (fn, ms = 0) => { const id = ++tid; timers.set(id, { fn, at: now + Math.max(0, ms) / 1000 }); return id; };
globalThis.clearTimeout = (id) => { timers.delete(id); };
globalThis.setInterval = (fn, ms) => { const id = ++tid; timers.set(id, { fn, at: now + ms / 1000, every: ms / 1000 }); return id; };
globalThis.clearInterval = globalThis.clearTimeout;
globalThis.requestAnimationFrame = (fn) => globalThis.setTimeout(fn, 16);
globalThis.cancelAnimationFrame = globalThis.clearTimeout;
function runUntil(t) {
  for (;;) {
    let next = null;
    for (const [id, tm] of timers) if (tm.at <= t && (!next || tm.at < next[1].at)) next = [id, tm];
    if (!next) break;
    const [id, tm] = next;
    now = tm.at;
    if (tm.every) tm.at += tm.every; else timers.delete(id);
    tm.fn();
  }
  now = t;
}

// ---------- fake Web Audio: records what starts when ----------
const starts = []; // { kind, t, hz }
const param = () => ({
  value: 0,
  ramps: [],
  setValueAtTime() { return this; }, linearRampToValueAtTime(v, t) { this.ramps.push([v, t]); return this; }, exponentialRampToValueAtTime() { return this; },
  setTargetAtTime(v) { this.target = v; return this; }, setValueCurveAtTime() { return this; }, cancelScheduledValues() { return this; },
});
function node(kind) {
  const n = {
    kind,
    connect(to) { return to; },
    disconnect() {},
    start(t = now) { starts.push({ kind, t, hz: n.frequency?.value }); },
    stop() {},
  };
  return new Proxy(n, {
    get(o, k) { if (!(k in o) && typeof k === "string") o[k] = param(); return o[k]; },
    set(o, k, v) { o[k] = v; return true; },
  });
}
class FakeCtx {
  constructor() { this.sampleRate = 8000; this.state = "running"; this.destination = node("destination"); }
  get currentTime() { return now; }
  resume() { return Promise.resolve(); }
  createBuffer(ch, len, sr) { const data = Array.from({ length: ch }, () => new Float32Array(len)); return { length: len, sampleRate: sr, numberOfChannels: ch, duration: len / sr, getChannelData: (i) => data[i] }; }
}
for (const m of ["Gain", "BiquadFilter", "BufferSource", "ConstantSource", "Convolver", "DynamicsCompressor", "Oscillator", "WaveShaper"]) {
  FakeCtx.prototype[`create${m}`] = function () { return node(m); };
}
globalThis.window = globalThis;
globalThis.AudioContext = FakeCtx;

const { MelodyPlayer, soundGroup } = await import("../src/sheet/lib/audio.js");
const { liveSound, stopAllSound } = await import("../src/sheet/lib/soundStop.js");

// a click (theka "click" sound and count-in) is an oscillator at 1000/1250/1600 Hz
const CLICK_HZ = new Set([1000, 1250, 1600]);
const clicksBetween = (a, b) => starts.filter((s) => s.kind === "Oscillator" && CLICK_HZ.has(s.hz) && s.t >= a - 1e-9 && s.t < b - 1e-9).map((s) => s.t).sort((x, y) => x - y);
const gaps = (ts) => ts.slice(1).map((t, i) => t - ts[i]);
const ms = (x) => `${(x * 1000).toFixed(1)}ms`;

// 8 one-beat notes (one line of keherwa-ish length), Sa = D4
const events = Array.from({ length: 8 }, (_, i) => ({ t: i, dur: 1, idx: i % 7, oct: 0, cells: [`0:${i}`], line: 0 }));
const base = { events, totalBeats: 8, saMidi: 62, from: 0, to: 8, accompaniment: { taalId: "keherwa", sound: "click" } };

function session({ rounds, bpm, step = 0, countIn = 0, between = 0, wait }) {
  starts.length = 0;
  timers.clear();
  now = 100; // arbitrary non-zero start
  const log = { asked: [], rounds: [], ended: 0 };
  const p = new MelodyPlayer();
  const t0 = now + 0.25;
  p.play({
    ...base, bpm, countIn,
    next: (n) => { log.asked.push(n); return n >= rounds ? null : { bpm: bpm + n * step, countIn: between }; },
    onRound: (n, b) => log.rounds.push({ n, b, at: now }),
    onEnd: () => { log.ended++; log.endAt = now; },
  });
  runUntil(now + (wait ?? 60));
  return { p, log, t0 };
}

// ---------- 1. same speed, no count-in between rounds: one unbroken beat grid ----------
{
  const bpm = 120, spb = 0.5;
  const { log, t0 } = session({ rounds: 3, bpm });
  const clicks = clicksBetween(t0, t0 + 3 * 8 * spb + 0.01);
  const g = gaps(clicks);
  check("3 rounds × 8 beats → 24 theka beats", clicks.length === 24, `got ${clicks.length}`);
  check("every beat exactly one beat apart (no two beats together)", g.every((x) => Math.abs(x - spb) < 1e-6), `min ${ms(Math.min(...g))} max ${ms(Math.max(...g))}`);
  check("first beat on the first note", Math.abs(clicks[0] - t0) < 1e-6);
  check("no extra beat after the last round", clicksBetween(t0 + 24 * spb - 1e-6, t0 + 60).length === 0);
  check("asked for rounds 2, 3 and then the end", JSON.stringify(log.asked) === "[1,2,3]", JSON.stringify(log.asked));
  check("onRound for rounds 2 and 3, each on its downbeat",
    log.rounds.length === 2 && log.rounds.every((r, i) => r.n === i + 2 && r.at >= t0 + (i + 1) * 8 * spb - 1e-9 && r.at < t0 + (i + 1) * 8 * spb + 0.06),
    JSON.stringify(log.rounds.map((r) => ({ n: r.n, late: ms(r.at - (t0 + (r.n - 1) * 8 * spb)) }))));
  check("onEnd once, just after the last beat", log.ended === 1 && log.endAt >= t0 + 24 * spb && log.endAt < t0 + 24 * spb + 0.35, ms(log.endAt - (t0 + 24 * spb)));
  // melody: round 2's first note starts exactly where round 1 ended
  const voices = [...new Set(starts.filter((s) => s.kind === "Oscillator" && !CLICK_HZ.has(s.hz)).map((s) => +s.t.toFixed(6)))].sort((a, b) => a - b);
  check("melody notes every beat across rounds too", voices.length >= 24 && gaps(voices.slice(0, 24)).every((x) => Math.abs(x - spb) < 1e-6), `${voices.length} note starts`);
}

// ---------- 2. a count-in bar between rounds keeps the pulse ----------
{
  const bpm = 90, spb = 60 / 90;
  const { t0: at } = session({ rounds: 2, bpm, countIn: 4, between: 4 }); // count-in starts at `at`
  const t0 = at + 4 * spb; // first note
  const all = clicksBetween(t0, t0 + 60);
  const first = clicksBetween(at, t0); // count-in before round 1
  check("count-in of 4 before round 1", first.length === 4, `got ${first.length}`);
  check("round 1 (8) + count-in bar (4) + round 2 (8) = 20 clicks after the first note", all.length === 20, `got ${all.length}`);
  const g = gaps([...first, ...all]);
  check("one steady pulse through count-in, rounds and the bar between", g.every((x) => Math.abs(x - spb) < 1e-6), `min ${ms(Math.min(...g))} max ${ms(Math.max(...g))}`);
}

// ---------- 3. faster each round: round 2 starts exactly on round 1's next downbeat ----------
{
  const bpm = 100, step = 4;
  const { log, t0 } = session({ rounds: 2, bpm, step });
  const spb1 = 60 / bpm, spb2 = 60 / (bpm + step);
  const end1 = t0 + 8 * spb1;
  const r1 = clicksBetween(t0, end1), r2 = clicksBetween(end1, end1 + 8 * spb2 + 0.01);
  check("round 1 at 100 BPM", r1.length === 8 && gaps(r1).every((x) => Math.abs(x - spb1) < 1e-6));
  check("round 2 starts on the next downbeat", r2.length === 8 && Math.abs(r2[0] - end1) < 1e-6, r2.length ? ms(r2[0] - end1) : "none");
  check("round 2 at 104 BPM", gaps(r2).every((x) => Math.abs(x - spb2) < 1e-6));
  check("onRound reports the new tempo", log.rounds[0]?.b === 104, JSON.stringify(log.rounds));
}

// ---------- 4. stopping mid-round schedules nothing more ----------
{
  starts.length = 0;
  timers.clear();
  now = 500;
  const p = new MelodyPlayer();
  let ended = 0;
  p.play({ ...base, bpm: 120, next: () => ({ bpm: 120 }), onEnd: () => ended++ });
  runUntil(now + 2.0);
  p.stop();
  const n = starts.length;
  runUntil(now + 10);
  check("stop(): nothing new scheduled afterwards", starts.length === n, `${starts.length - n} extra`);
  check("stop(): no onEnd from a stopped player", ended === 0);
}

// ---------- 5. plain playback (no repeater) still ends once ----------
{
  starts.length = 0;
  timers.clear();
  now = 900;
  const p = new MelodyPlayer();
  let ended = 0;
  const t0 = now + 0.25;
  p.play({ ...base, bpm: 120, onEnd: () => ended++ });
  runUntil(now + 20);
  check("single pass: 8 beats, then onEnd once", clicksBetween(t0, t0 + 20).length === 8 && ended === 1);
}

// ---------- 6. Stop / leaving the page silences sound scheduled ahead ----------
{
  starts.length = 0;
  timers.clear();
  now = 1200;
  const g = soundGroup();
  for (let k = 0; k < 8; k++) g.voice(440, now + 0.1 + k * 0.5, 0.4, 0.2);
  g.click(now + 0.1, "sam");
  check("a sound group is registered while it can sound", liveSound.has(g));
  runUntil(now + 1);
  g.stop();
  const muted = (n) => n.gain.ramps.some(([v, t]) => v === 0 && t <= now + 0.05);
  check("group stop(): notes and clicks still to come are faded to silence at once", muted(g.out) && muted(g.clicks));
  check("group stop(): unregistered", !liveSound.has(g));
  const n = starts.length;
  g.voice(440, now + 0.1, 0.4, 0.2);
  check("a stopped group plays nothing new", starts.length === n);

  // a playing melody (with more rounds queued) + a group, then the page changes
  const p = new MelodyPlayer();
  let ended = 0;
  p.play({ ...base, bpm: 120, next: () => ({ bpm: 120 }), onEnd: () => ended++ });
  const g2 = soundGroup();
  g2.voice(440, now + 2, 1, 0.2);
  runUntil(now + 3.9); // round 2 already queued
  const out = p.out;
  stopAllSound();
  check("page change: melody player stopped", !p.playing && muted(out));
  check("page change: other groups silenced too", g2.stopped && liveSound.size === 0);
  const m = starts.length;
  runUntil(now + 20);
  check("page change: no more rounds, no onEnd", starts.length === m && ended === 0, `${starts.length - m} extra starts`);
}

// ---------- 7. app volume: one master gain for everything, with a perceptual taper ----------
{
  const vol = await import("../src/sheet/lib/volume.js");
  const { getCtx } = await import("../src/sheet/lib/audio.js");
  const c = getCtx();
  const master = c.destination; // every sound connects here: the master gain, not the speakers
  check("ctx.destination is the app's master gain", master.kind === "Gain" && master.gain.value === 1, master.kind);
  vol.setVolume(2);
  check("200 % = ×4 (+12 dB)", master.gain.target === 4, String(master.gain.target));
  vol.setVolume(0.5);
  check("50 % = ×0.25 (−12 dB)", master.gain.target === 0.25, String(master.gain.target));
  vol.setVolume(3);
  check("capped at 200 %", vol.getVolume().v === 2);
  vol.setVolume(-1);
  check("never below 0", vol.getVolume().v === 0);
  vol.setVolume(1);
  vol.stepVolume(1); vol.stepVolume(1);
  check("+ steps 10 %", vol.getVolume().v === 1.2, String(vol.getVolume().v));
  vol.toggleMute();
  check("mute: gain 0, level kept", master.gain.target === 0 && vol.getVolume().v === 1.2 && vol.volumeLabel() === "Muted");
  vol.stepVolume(-1);
  check("a step unmutes", !vol.getVolume().muted && vol.getVolume().v === 1.1 && Math.abs(master.gain.target - 1.21) < 1e-9);
  vol.setVolume(1);
}

console.log(failures ? `\n${failures} FAILED` : "\nall player timing checks passed");
process.exit(failures ? 1 : 0);
