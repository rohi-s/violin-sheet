// Pitch detection: normalized autocorrelation (NSDF, McLeod-style peak picking).
// One code path for live frames and offline clip frames.

/**
 * @param {Float32Array} buf time-domain frame
 * @param {number} sampleRate
 * @param {object} opts { fMin, fMax, clarityThreshold, rmsGate, decimate }
 * @returns {{freq:number, clarity:number}|null}
 */
export function detectPitch(buf, sampleRate, opts = {}) {
  const {
    fMin = 120,          // below violin G3 (196 Hz) with margin
    fMax = 1600,
    clarityThreshold = 0.85,
    rmsGate = 0.01,
    decimate = 1,        // stride; live uses 2 to halve the cost
  } = opts;

  let x = buf;
  let sr = sampleRate;
  if (decimate > 1) {
    const m = Math.floor(buf.length / decimate);
    x = new Float32Array(m);
    for (let i = 0; i < m; i++) x[i] = buf[i * decimate];
    sr = sampleRate / decimate;
  }

  const n = x.length;
  let rms = 0;
  for (let i = 0; i < n; i++) rms += x[i] * x[i];
  rms = Math.sqrt(rms / n);
  if (rms < rmsGate) return null;

  const tauMin = Math.max(2, Math.floor(sr / fMax));
  const tauMax = Math.min(Math.floor(sr / fMin), n - 32);
  if (tauMax <= tauMin) return null;
  const W = n - tauMax; // same comparison length for every lag

  const nsdf = new Float32Array(tauMax + 1);
  for (let tau = tauMin; tau <= tauMax; tau++) {
    let r = 0, m = 0;
    for (let i = 0; i < W; i++) {
      const a = x[i], b = x[i + tau];
      r += a * b;
      m += a * a + b * b;
    }
    nsdf[tau] = m > 0 ? (2 * r) / m : 0;
  }

  // Collect local maxima, find the global max, then take the FIRST peak that
  // reaches 90% of it — this rejects the octave-below error (peak at 2×period).
  let globalMax = 0;
  for (let tau = tauMin + 1; tau < tauMax; tau++) {
    if (nsdf[tau] > globalMax) globalMax = nsdf[tau];
  }
  if (globalMax < clarityThreshold) return null;

  const accept = globalMax * 0.9;
  let pick = -1;
  for (let tau = tauMin + 1; tau < tauMax; tau++) {
    if (nsdf[tau] >= accept && nsdf[tau] >= nsdf[tau - 1] && nsdf[tau] >= nsdf[tau + 1]) {
      pick = tau;
      break;
    }
  }
  if (pick < 0) return null;

  // Parabolic interpolation for a fractional lag.
  let T = pick;
  const x1 = nsdf[pick - 1], x2 = nsdf[pick], x3 = nsdf[pick + 1];
  const a = (x1 + x3 - 2 * x2) / 2;
  const b = (x3 - x1) / 2;
  if (a !== 0) T = pick - b / (2 * a);

  return { freq: sr / T, clarity: nsdf[pick] };
}
