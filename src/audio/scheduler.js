// Taal playback: the same lookahead pattern as before (schedule ahead on the
// Web Audio clock from a coarse JS timer), now playing a full theka instead of
// a bare click. The audible side is a tempo reference only — scoring never
// compares against these times (see CLAUDE.md: interval-based scoring).

import { TAALS, isVibhagStart } from "./taals.js";
import { playStroke, playClick, createTablaBus } from "./tabla.js";

const LOOKAHEAD = 0.12;
const TICK_MS = 25;

export class TaalScheduler {
  /**
   * @param {AudioContext} ctx
   * @param {object} opts { taalId, bpm, sound: "tabla"|"click", dayanHz, onMatra(idx, audioTime) }
   */
  constructor(ctx, { taalId = "teentaal", bpm = 90, sound = "tabla", dayanHz = 294, onMatra } = {}) {
    this.ctx = ctx;
    this.gain = ctx.createGain();
    this.gain.gain.value = 0.9;
    this.gain.connect(createTablaBus(ctx, ctx.destination));
    this.taalId = taalId;
    this.bpm = bpm;
    this.sound = sound;
    this.dayanHz = dayanHz;
    this.onMatra = onMatra;
    this.timer = null;
    this.uiTimers = new Set();
    this.nextTime = 0;
    this.matraIdx = 0;
  }

  get taal() { return TAALS[this.taalId]; }
  get period() { return 60 / this.bpm; }

  setBpm(bpm) { this.bpm = bpm; }
  setSound(sound) { this.sound = sound; }
  setDayanHz(hz) { this.dayanHz = hz; }
  setTaal(taalId) {
    this.taalId = taalId;
    this.matraIdx = 0; // restart cycle on sam
  }

  /**
   * @param {number} [startAt] audio-clock time of the first sam (default: 150ms from now)
   * @param {number} [endAt] audio-clock time to stop at: no matra at or after it is
   *   scheduled (a repeater round hands over to the next round's theka exactly here)
   */
  start(startAt, endAt) {
    if (this.timer) return;
    this.nextTime = startAt ?? this.ctx.currentTime + 0.15;
    this.matraIdx = 0;
    const loop = () => {
      while (this.nextTime < this.ctx.currentTime + LOOKAHEAD) {
        if (endAt != null && this.nextTime >= endAt - 1e-4) { this.timer = null; return; }
        this.scheduleMatra(this.matraIdx, this.nextTime);
        this.matraIdx = (this.matraIdx + 1) % this.taal.matras;
        this.nextTime += this.period;
      }
      this.timer = setTimeout(loop, TICK_MS);
    };
    loop();
  }

  scheduleMatra(idx, time) {
    const taal = this.taal;
    const bol = taal.bols[idx];
    if (this.sound === "off") {
      // silent: the cycle display still advances via onMatra below
    } else if (this.sound === "tabla") {
      const sub = this.period / bol.strokes.length;
      bol.strokes.forEach((stroke, i) => {
        const vel = idx === 0 ? 1 : isVibhagStart(taal, idx) ? 0.9 : 0.75;
        playStroke(this.ctx, this.gain, stroke, time + i * sub, this.dayanHz, vel);
      });
    } else {
      const kind = idx === 0 ? "sam" : isVibhagStart(taal, idx) ? "vibhag" : "beat";
      playClick(this.ctx, this.gain, time, kind);
    }
    // Fire the UI callback when the matra actually sounds, not when scheduled.
    if (this.onMatra) {
      const delay = Math.max(0, (time - this.ctx.currentTime) * 1000);
      const t = setTimeout(() => { this.uiTimers.delete(t); this.onMatra(idx, time); }, delay);
      this.uiTimers.add(t);
    }
  }

  stop() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    for (const t of this.uiTimers) clearTimeout(t);
    this.uiTimers.clear();
  }
}
