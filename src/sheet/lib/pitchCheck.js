// "Hear it, play it": turn a stream of pitch frames (from this device's mic or
// a phone lending its mic through the hub) into held notes, and grade them
// against what the trainer asked for. Pure — node tests import it directly.
//
// Deliberately pitch-only. Rhythm/onset scoring from a mic was the unreliable
// part of the old riyaz detector; a steadily held violin note is the easy case
// for pitch detection, so that's all this asks of it.
//
// frame: { t: ms, hz: number (0 = unvoiced), c: clarity 0..1, lv: RMS level }

export const hzToMidi = (hz) => 69 + 12 * Math.log2(hz / 440);

export function median(a) {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  const n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}

/** Level gate from the room before listening: quiet room → 0.006, drone in the room → above it. */
export function floorFrom(levels, { min = 0.006, max = 0.03, factor = 2.5 } = {}) {
  const m = median(levels.filter((x) => Number.isFinite(x)));
  return Number.isFinite(m) ? Math.min(max, Math.max(min, m * factor)) : min;
}

/**
 * Follows the pitch track and cuts it into held notes. A note is a run of
 * voiced frames that stays within `tolCents` of its own recent median
 * (vibrato and slow drift stay inside one note; a real change of note needs
 * two agreeing frames, so a single octave blip doesn't split it). Short
 * dropouts (bow changes) up to `gapMs` don't end a note.
 */
export class NoteFollower {
  constructor(opts = {}) {
    this.o = { minMs: 120, gapMs: 110, tolCents: 60, minClarity: 0.8, floor: 0.008, frameMs: 40, ...opts };
    this.notes = [];
    this.cur = null;
    this.lastT = 0;
  }

  setFloor(f) { this.o.floor = f; }

  voiced(f) {
    return f.hz > 0 && (f.c ?? 1) >= this.o.minClarity && (f.lv ?? 1) >= this.o.floor;
  }

  /** Forget everything; a note still sounding is ignored until the player moves on. */
  reset({ ignoreCurrent = true } = {}) {
    this.notes = [];
    if (this.cur && ignoreCurrent) this.cur.stale = true;
    else this.cur = null;
  }

  push(f) {
    this.lastT = f.t;
    const cur = this.cur;
    if (!this.voiced(f)) {
      if (cur && f.t - cur.last > this.o.gapMs) this.close();
      return;
    }
    const m = hzToMidi(f.hz);
    if (!cur) { this.cur = { start: f.t, last: f.t, pts: [[f.t, m]], odd: [] }; return; }
    const ref = median(cur.pts.slice(-7).map((p) => p[1]));
    if (Math.abs(m - ref) * 100 <= this.o.tolCents) {
      cur.pts.push([f.t, m]);
      cur.last = f.t;
      cur.odd = [];
      return;
    }
    cur.odd.push([f.t, m]);
    if (cur.odd.length >= 2) {
      const [a, b] = cur.odd.slice(-2);
      if (Math.abs(a[1] - b[1]) * 100 <= this.o.tolCents) {
        this.close();
        this.cur = { start: a[0], last: b[0], pts: [a, b], odd: [] };
      } else cur.odd = [b];
    }
  }

  close() {
    const c = this.cur;
    this.cur = null;
    if (!c || c.stale) return;
    const ms = c.last - c.start + this.o.frameMs;
    if (ms >= this.o.minMs) this.notes.push({ start: c.start, end: c.last + this.o.frameMs, ms, midi: median(c.pts.map((p) => p[1])) });
  }

  /** The note sounding now: { midi, ms, stale } (midi = median of its last few frames). */
  current() {
    const c = this.cur;
    if (!c) return null;
    return { midi: median(c.pts.slice(-5).map((p) => p[1])), ms: c.last - c.start + this.o.frameMs, stale: !!c.stale };
  }

  /** 0..1 — how far the current note is towards a confirmed `holdMs` hold. */
  holdProgress(holdMs) {
    const c = this.cur;
    if (!c || c.stale) return 0;
    return Math.min(1, (c.last - c.start + this.o.frameMs) / holdMs);
  }

  /**
   * The current note once it has been held steadily for `holdMs`: at least
   * 80% of those frames within ±40¢ of their median. null otherwise.
   */
  steady(holdMs) {
    const c = this.cur;
    if (!c || c.stale || c.last - c.start + this.o.frameMs < holdMs) return null;
    const since = c.last - holdMs + this.o.frameMs;
    const vals = c.pts.filter((p) => p[0] >= since).map((p) => p[1]);
    if (vals.length < 3) return null;
    const med = median(vals);
    const inside = vals.filter((v) => Math.abs(v - med) * 100 <= 40).length;
    if (inside / vals.length < 0.8) return null;
    // intonation over the whole hold (more vibrato cycles → less bias), minus any slide into it
    const all = c.pts.map((p) => p[1]).filter((v) => Math.abs(v - med) * 100 <= 40);
    return { midi: median(all), ms: c.last - c.start + this.o.frameMs };
  }

  /** Close the note in progress and return every note heard. */
  finish() {
    this.close();
    return this.notes;
  }
}

/**
 * Compare a played pitch (fractional MIDI) with a target MIDI note.
 * octave: "exact" (staff reading) | "any" (swaras over a drone — any octave is fine).
 * → { ok, semis (to the target, folded when octave=any), cents (intonation vs
 *    the note actually played), octaveOff, heard (rounded MIDI played) }
 */
export function gradeNote(target, played, octave = "exact") {
  const heard = Math.round(played);
  const cents = Math.round((played - heard) * 100);
  let semis = heard - target;
  let octaveOff = false;
  if (octave === "any") {
    const folded = ((semis % 12) + 12) % 12;
    octaveOff = folded === 0 && semis !== 0;
    semis = folded > 6 ? folded - 12 : folded;
  } else {
    octaveOff = semis !== 0 && semis % 12 === 0;
  }
  return { ok: semis === 0, semis, cents, octaveOff, heard };
}

/** "in tune" / "a little sharp" / "flat"… for a cents deviation. */
export function tuneWord(cents) {
  const a = Math.abs(cents);
  if (a <= 12) return "in tune";
  const dir = cents > 0 ? "sharp" : "flat";
  return a <= 25 ? `a little ${dir}` : dir;
}

/** Collapse repeats (D D E → D E): a held-on repeat sounds like one note to the mic. */
export function collapse(list, same = (a, b) => a === b) {
  const out = [];
  list.forEach((x, i) => {
    if (out.length && same(out[out.length - 1].v, x)) out[out.length - 1].from.push(i);
    else out.push({ v: x, from: [i] });
  });
  return out;
}

/**
 * Grade a played note sequence against target MIDI notes (a phrase, a sight-
 * reading melody). Repeated notes are collapsed on both sides, then the two
 * are aligned (edit distance) so one missed or extra note doesn't shift
 * every later note into "wrong".
 * @param {number[]} targets MIDI notes in order
 * @param {{midi:number}[]} notes from NoteFollower.finish()
 * @returns {{ ok, right, total, extra, perTarget: {ok, played?, cents?}[] }}
 *          perTarget has one entry per ORIGINAL target note.
 */
export function gradeSequence(targets, notes, { octave = "exact", interval = false } = {}) {
  const T = collapse(targets);
  const P = collapse(notes.map((n) => n.midi), (a, b) => Math.round(a) === Math.round(b));
  // interval mode: compare the shape (each note relative to the first) instead of absolute pitch
  const t0 = T[0]?.v ?? 0;
  const p0 = P.length ? Math.round(P[0].v) : 0;
  const match = (t, p) => (interval ? Math.round(p) - p0 === t - t0 : gradeNote(t, p, octave).ok);
  const n = T.length, m = P.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) dp[i][0] = i;
  for (let j = 1; j <= m; j++) dp[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      dp[i][j] = Math.min(dp[i - 1][j - 1] + (match(T[i - 1].v, P[j - 1].v) ? 0 : 1), dp[i - 1][j] + 1, dp[i][j - 1] + 1);
    }
  }
  const perT = new Array(n).fill(null);
  let extra = 0;
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + (match(T[i - 1].v, P[j - 1].v) ? 0 : 1)) {
      const p = P[j - 1].v;
      perT[i - 1] = { ok: match(T[i - 1].v, p), played: p, cents: Math.round((p - Math.round(p)) * 100) };
      i--; j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      perT[i - 1] = { ok: false };
      i--;
    } else {
      extra++;
      j--;
    }
  }
  const perTarget = new Array(targets.length);
  T.forEach((t, k) => t.from.forEach((idx) => { perTarget[idx] = perT[k]; }));
  const right = perT.filter((x) => x.ok).length;
  return { ok: right === n && extra === 0, right, total: n, extra, perTarget };
}
