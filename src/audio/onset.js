// Onset detection shared by live mode and offline clip analysis.
//
// Two detection signals:
//  - "clap":    RMS energy of the time-domain frame (percussive spikes)
//  - "melodic": spectral flux — sum of positive frame-to-frame spectral change,
//               which fires on soft/slurred note starts AND pitch changes.
//
// The gate is scale-invariant: trigger = median(recent signal) × multiplier,
// floored at ABS_FLOOR, with a rising-edge requirement and a refractory re-arm.

export const MODE_DEFAULTS = { melodic: 3.5, clap: 4.0 };
export const FLUX_GAIN = 12;
export const FLUX_MAX_HZ = 6000;
export const ABS_FLOOR = 0.005;
// Melodic (flux) mode gets a higher absolute floor, measured on synthesized
// signals: real note changes produce flux ≥ ~0.09 even at pianissimo, while
// vibrato wobble, bow releases and room noise all stay ≤ ~0.016. 0.03 splits
// them with >2.5× margin on both sides. (RMS/clap keeps ABS_FLOOR.)
export const MELODIC_FLOOR = 0.03;

export function rmsOf(frame) {
  let sum = 0;
  for (let i = 0; i < frame.length; i++) sum += frame[i] * frame[i];
  return Math.sqrt(sum / frame.length);
}

// Spectral flux over dB-scale spectra (live AnalyserNode gives dB; offline
// converts FFT magnitudes to the same scale so one tuning works for both).
// Bins below -70 dBFS are normalized to zero: on a log scale, noise-floor bins
// fluctuate wildly frame to frame and would otherwise drown real note changes.
export class SpectralFlux {
  constructor(bins) {
    this.bins = bins;
    this.prev = new Float32Array(bins);
  }
  reset() { this.prev.fill(0); }
  /** @param {Float32Array} db spectrum in dB, roughly -140..0 */
  compute(db) {
    const { bins, prev } = this;
    let flux = 0;
    for (let i = 0; i < bins; i++) {
      const mag = Math.max(0, (db[i] + 70) / 70);
      const diff = mag - prev[i];
      if (diff > 0) flux += diff;
      prev[i] = mag;
    }
    return (flux / bins) * FLUX_GAIN;
  }
}

export class OnsetGate {
  /**
   * @param {object} opts
   *   multiplier   trigger = floor × multiplier
   *   refractory   min seconds between onsets
   *   floorWindow  frames of history for the median noise floor (~0.8s)
   *   localWindow  frames for the short-term local mean (~0.2s). A real attack
   *     must beat BOTH the room-noise median and the recent local level —
   *     without the local term, sustained vibrato flux (which sits above a
   *     silence-trained median) fires false onsets mid-note.
   */
  constructor({ multiplier = 3.5, refractory = 0.12, floorWindow = 48, localWindow = 12, absFloor = ABS_FLOOR } = {}) {
    this.multiplier = multiplier;
    this.refractory = refractory;
    this.floorWindow = floorWindow;
    this.localWindow = localWindow;
    this.absFloor = absFloor;
    this.reset();
  }

  reset() {
    this.window = [];
    this.lastSignal = 0;
    this.armed = true;
    this.lastOnsetTime = -Infinity;
    this.trigger = this.absFloor;
  }

  /**
   * Feed one frame's signal; returns true when an onset fires at `time`.
   * @param {number} signal  @param {number} time seconds
   */
  feed(signal, time) {
    const win = this.window;
    // Local MAX over the frames BEFORE this one (~0.2s — about one vibrato
    // cycle). Vibrato flux is fully modulated (zero at the pitch extremes,
    // peaking twice per cycle), so a mean-based threshold still lets each peak
    // through; requiring a new onset to beat the recent *peak* blocks vibrato
    // (equal-height peaks) while real attacks exceed it severalfold.
    const lw = Math.min(this.localWindow, win.length);
    let localMax = 0;
    for (let i = win.length - lw; i < win.length; i++) {
      if (win[i] > localMax) localMax = win[i];
    }

    win.push(signal);
    if (win.length > this.floorWindow) win.shift();
    const sorted = win.slice().sort((a, b) => a - b);
    const floor = sorted[sorted.length >> 1] || 0;
    this.trigger = Math.max(this.absFloor, floor * this.multiplier, localMax * 1.3);

    const rising = signal > this.lastSignal;
    this.lastSignal = signal;

    if (this.armed && rising && signal > this.trigger) {
      this.armed = false;
      this.lastOnsetTime = time;
      return true;
    }
    if (!this.armed && time - this.lastOnsetTime > this.refractory && signal < this.trigger * 0.7) {
      this.armed = true;
    }
    return false;
  }
}
