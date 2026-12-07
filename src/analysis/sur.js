// Sur analysis: map detected frequency onto the swara grid relative to the
// player's Sa. Komal swaras are lowercase (r g d n), tivra Ma is M'.

// Shuddha swaras capitalized, komal lowercase, M = tivra Ma.
// (M must not carry an apostrophe — ' is the taar-octave mark in pattern notation.)
export const SWARA_SHORT = ["S", "r", "R", "g", "G", "m", "M", "P", "d", "D", "n", "N"];
export const SWARA_LONG = [
  "Sa", "Komal Re", "Re", "Komal Ga", "Ga", "Ma", "Tivra Ma",
  "Pa", "Komal Dha", "Dha", "Komal Ni", "Ni",
];

export const IN_TUNE_CENTS = 20; // within ±20¢ of the swara counts as in tune

/** @returns {{idx, name, longName, devCents, octave, centsFromSa}} */
export function hzToSwara(freq, saHz) {
  const cents = 1200 * Math.log2(freq / saHz);
  const folded = ((cents % 1200) + 1200) % 1200;
  const k = Math.round(folded / 100);
  const devCents = folded - k * 100; // [-50, +50]
  const idx = k % 12;
  const octave = Math.floor((cents + 50) / 1200); // 0 = madhya, -1 mandra, +1 taar
  return {
    idx,
    name: SWARA_SHORT[idx],
    longName: SWARA_LONG[idx],
    devCents,
    octave,
    centsFromSa: cents,
  };
}

/**
 * Segment offline pitch frames into held notes and aggregate per-swara stats.
 * @param {Array<{t:number, freq:number}|null>} frames hop-spaced; null = unvoiced
 * @param {number} hopSec
 * @param {number} saHz
 */
export function analyzeSur(frames, hopSec, saHz) {
  const MIN_NOTE_SEC = 0.08;
  const notes = [];
  let cur = null;

  const flush = () => {
    if (cur && cur.durSec >= MIN_NOTE_SEC) {
      cur.meanDev = cur.devSum / cur.count;
      notes.push(cur);
    }
    cur = null;
  };

  for (const f of frames) {
    if (!f) { flush(); continue; }
    const s = hzToSwara(f.freq, saHz);
    if (cur && cur.idx === s.idx && cur.octave === s.octave) {
      cur.durSec += hopSec;
      cur.devSum += s.devCents;
      cur.count += 1;
    } else {
      flush();
      cur = { t: f.t, idx: s.idx, name: s.name, longName: s.longName, octave: s.octave, durSec: hopSec, devSum: s.devCents, count: 1 };
    }
  }
  flush();

  // Per-swara aggregation, duration-weighted.
  const perSwara = SWARA_SHORT.map((name, idx) => ({ idx, name, longName: SWARA_LONG[idx], durSec: 0, devWeighted: 0, absDevWeighted: 0, count: 0 }));
  let voicedSec = 0, inTuneSec = 0;
  for (const n of notes) {
    const p = perSwara[n.idx];
    p.durSec += n.durSec;
    p.devWeighted += n.meanDev * n.durSec;
    p.absDevWeighted += Math.abs(n.meanDev) * n.durSec;
    p.count += 1;
    voicedSec += n.durSec;
    if (Math.abs(n.meanDev) <= IN_TUNE_CENTS) inTuneSec += n.durSec;
  }
  for (const p of perSwara) {
    p.meanDev = p.durSec ? p.devWeighted / p.durSec : 0;
    p.meanAbsDev = p.durSec ? p.absDevWeighted / p.durSec : 0;
  }

  const worst = notes
    .filter((n) => Math.abs(n.meanDev) > IN_TUNE_CENTS && n.durSec >= 0.15)
    .sort((a, b) => Math.abs(b.meanDev) - Math.abs(a.meanDev))
    .slice(0, 8);

  const overallDev = voicedSec ? notes.reduce((a, n) => a + n.meanDev * n.durSec, 0) / voicedSec : 0;

  return {
    notes,
    perSwara: perSwara.filter((p) => p.count > 0),
    summary: {
      voicedSec,
      inTunePct: voicedSec ? (inTuneSec / voicedSec) * 100 : 0,
      overallDevCents: overallDev, // + = tending sharp, − = tending flat
      noteCount: notes.length,
    },
    worst,
  };
}
