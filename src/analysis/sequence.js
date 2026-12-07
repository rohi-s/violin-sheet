// Sequence checking for clip analysis: align the detected note sequence
// against a repeating exercise pattern (Needleman–Wunsch, free trailing gap on
// the expected side, since a clip can stop mid-pattern) and report mistakes:
// substitutions (wrong swara), deletions (missed note), insertions (extra note).

/**
 * @param {Array<{idx:number, octave:number, t:number, name:string, durSec:number}>} notes
 *        detected notes in time order (from analyzeSur)
 * @param {Array<{idx:number, oct:number, label:string}>} tokens exercise pattern
 */
export function checkSequence(notes, tokens) {
  if (!notes.length || !tokens.length) return null;

  // Expected sequence: the pattern repeated to roughly cover the clip.
  const reps = Math.max(1, Math.round(notes.length / tokens.length));
  const expected = [];
  for (let r = 0; r < reps; r++) expected.push(...tokens);

  const n = notes.length, m = expected.length;
  const SUB = 1, GAP = 1;
  const same = (a, b) => a.idx === b.idx && a.octave === b.oct;

  // dp[i][j]: cost aligning first i notes with first j expected.
  const dp = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = 1; i <= n; i++) dp[i][0] = i * GAP;
  for (let j = 1; j <= m; j++) dp[0][j] = j * GAP;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const sub = dp[i - 1][j - 1] + (same(notes[i - 1], expected[j - 1]) ? 0 : SUB);
      dp[i][j] = Math.min(sub, dp[i - 1][j] + GAP, dp[i][j - 1] + GAP);
    }
  }

  // Free trailing gap on expected: end at the cheapest column of the last row.
  let endJ = m;
  for (let j = 0; j <= m; j++) if (dp[n][j] < dp[n][endJ]) endJ = j;

  // Traceback.
  const ops = [];
  let i = n, j = endJ;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + (same(notes[i - 1], expected[j - 1]) ? 0 : SUB)) {
      ops.push(same(notes[i - 1], expected[j - 1])
        ? { op: "match", note: notes[i - 1], exp: expected[j - 1] }
        : { op: "sub", note: notes[i - 1], exp: expected[j - 1] });
      i--; j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + GAP) {
      ops.push({ op: "extra", note: notes[i - 1] });
      i--;
    } else {
      ops.push({ op: "miss", exp: expected[j - 1], after: i > 0 ? notes[i - 1] : null });
      j--;
    }
  }
  ops.reverse();

  const octMark = (o) => (o > 0 ? "'" : o < 0 ? "," : "");
  const mistakes = [];
  let matches = 0;
  for (const o of ops) {
    if (o.op === "match") { matches++; continue; }
    if (o.op === "sub") {
      mistakes.push({ kind: "wrong", t: o.note.t, text: `played ${o.note.name}${octMark(o.note.octave)}, expected ${o.exp.label}` });
    } else if (o.op === "extra") {
      mistakes.push({ kind: "extra", t: o.note.t, text: `extra ${o.note.name}${octMark(o.note.octave)}` });
    } else {
      mistakes.push({ kind: "missed", t: o.after ? o.after.t : 0, text: `missed ${o.exp.label}` });
    }
  }
  mistakes.sort((a, b) => a.t - b.t);

  const attempted = matches + mistakes.length;
  return {
    patternLen: tokens.length,
    reps,
    matches,
    mistakes,
    accuracyPct: attempted ? (matches / attempted) * 100 : 0,
  };
}
