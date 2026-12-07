// Raga note-sets for varjit (out-of-raga) swara flagging. Indices are
// semitones from Sa: 0 S, 1 r, 2 R, 3 g, 4 G, 5 m, 6 M(tivra), 7 P,
// 8 d, 9 D, 10 n, 11 N. `swaras: null` disables checking.
//
// This is deliberately just the allowed-note set, not full raga grammar —
// aroha/avaroha asymmetry (e.g. Bihag's m, Desh's n) is future work, so
// ragas with strongly directional notes list the union of both directions.

export const RAGAS = {
  none: { name: "No raga (all 12)", swaras: null },
  yaman: { name: "Yaman (Kalyan)", swaras: [0, 2, 4, 6, 7, 9, 11] },
  bilawal: { name: "Bilawal", swaras: [0, 2, 4, 5, 7, 9, 11] },
  khamaj: { name: "Khamaj", swaras: [0, 2, 4, 5, 7, 9, 10, 11] }, // N aroha, n avaroha
  kafi: { name: "Kafi", swaras: [0, 2, 3, 5, 7, 9, 10] },
  asavari: { name: "Asavari", swaras: [0, 2, 3, 5, 7, 8, 10] },
  bhairavi: { name: "Bhairavi", swaras: [0, 1, 3, 5, 7, 8, 10] },
  bhairav: { name: "Bhairav", swaras: [0, 1, 4, 5, 7, 8, 11] },
  bhoopali: { name: "Bhoopali", swaras: [0, 2, 4, 7, 9] },
  durga: { name: "Durga", swaras: [0, 2, 5, 7, 9] },
  malkauns: { name: "Malkauns", swaras: [0, 3, 5, 8, 10] },
  bageshri: { name: "Bageshri", swaras: [0, 2, 3, 5, 7, 9, 10] },
  desh: { name: "Desh", swaras: [0, 2, 4, 5, 7, 9, 10, 11] }, // N aroha, n avaroha
  todi: { name: "Todi", swaras: [0, 1, 3, 6, 7, 8, 11] },
};

export const RAGA_IDS = Object.keys(RAGAS);

export function isVarjit(ragaId, swaraIdx) {
  const r = RAGAS[ragaId];
  if (!r || !r.swaras) return false;
  return !r.swaras.includes(swaraIdx);
}

/** Collect out-of-raga notes from an analyzeSur note list. */
export function findVarjitNotes(notes, ragaId) {
  const r = RAGAS[ragaId];
  if (!r || !r.swaras) return null;
  const varjit = notes.filter((n) => !r.swaras.includes(n.idx));
  const totalDur = notes.reduce((a, n) => a + n.durSec, 0);
  const varjitDur = varjit.reduce((a, n) => a + n.durSec, 0);
  return {
    ragaName: r.name,
    notes: varjit,
    count: varjit.length,
    pctTime: totalDur ? (varjitDur / totalDur) * 100 : 0,
  };
}
