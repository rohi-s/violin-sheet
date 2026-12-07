// Rhythm scoring. INTENTIONALLY interval-based: each onset-to-onset gap is
// compared against the target period (60/bpm). The constant round-trip latency
// cancels in the difference, so no calibration is needed, live or offline.
// Do NOT switch to beat-grid matching (see CLAUDE.md).

export const STEADY_FRAC = 0.06; // within 6% of the target interval = steady
export const SLOP_FRAC = 0.15;   // within 15% = slightly off; beyond = way off

export function verdictFor(errorMs, targetMs) {
  const abs = Math.abs(errorMs);
  if (abs <= targetMs * STEADY_FRAC) return "steady";
  if (abs <= targetMs * SLOP_FRAC) return errorMs > 0 ? "dragging" : "rushing";
  return errorMs > 0 ? "slow" : "fast";
}

/**
 * Score one new interval (live use).
 * @returns {{intervalMs, errorMs, verdict, beats}|null} null when prev is unset
 */
export function scoreInterval(prevT, t, bpm) {
  if (!prevT) return null;
  const targetMs = (60 / bpm) * 1000;
  const rawMs = (t - prevT) * 1000;
  // A long gap means skipped beats (a breath, a phrase end) — score against the
  // nearest whole number of beats instead of calling it "slow".
  const beats = Math.max(1, Math.round(rawMs / targetMs));
  const errorMs = rawMs - beats * targetMs;
  return { intervalMs: rawMs, errorMs, verdict: verdictFor(errorMs, targetMs), beats };
}

/**
 * Score a whole onset list (offline clip analysis).
 * @param {number[]} onsets seconds
 * @param {number} bpm target
 */
export function scoreOnsets(onsets, bpm) {
  const targetMs = (60 / bpm) * 1000;
  const events = [];
  for (let i = 1; i < onsets.length; i++) {
    const s = scoreInterval(onsets[i - 1], onsets[i], bpm);
    events.push({ t: onsets[i], ...s });
  }
  const scored = events.filter((e) => e.beats === 1); // multi-beat gaps don't vote
  const errs = scored.map((e) => e.errorMs).sort((a, b) => a - b);
  const absErrs = scored.map((e) => Math.abs(e.errorMs));
  const steady = scored.filter((e) => e.verdict === "steady").length;
  const median = errs.length ? errs[errs.length >> 1] : 0;
  const meanAbs = absErrs.length ? absErrs.reduce((a, b) => a + b, 0) / absErrs.length : 0;
  const medianInterval = scored.length
    ? scored.map((e) => e.intervalMs).sort((a, b) => a - b)[scored.length >> 1]
    : targetMs;
  return {
    events,
    summary: {
      onsetCount: onsets.length,
      scoredCount: scored.length,
      steadyPct: scored.length ? (steady / scored.length) * 100 : 0,
      meanAbsErrMs: meanAbs,
      medianErrMs: median, // + = dragging tendency, − = rushing tendency
      estBpm: 60000 / medianInterval,
      targetMs,
    },
  };
}
