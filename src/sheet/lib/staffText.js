// The compact staff-notation text format: parsing, meters, key signatures,
// horizontal layout, and how a passage is performed (repeats unrolled, ties
// merged, ornaments expanded). Plain JS so node tests can import it; the SVG
// renderer is components/Staff.jsx (which re-exports everything here).
//
// Compact staff format, one token per note:
//   <pitch>:<value>[.][tuplet][~][:<marks>]
//   pitch  C4 F#4 Bb4 Fn4 (natural) Cx4 (double sharp) Bbb4 · r = rest · x = unpitched (rhythm)
//          D4+A4 = a chord / double stop (stems and beams follow the outer notes)
//   value  w h q e s t (whole … 32nd) · "." dotted · tuplet digit: 3 triplet, 5/6/7 quintuplet…,
//          2 duplet / 4 quadruplet (compound time: 2 or 4 in the time of 3) · "~" tie to next
//   marks  comma-separated, all optional (see MARKS below), e.g.  D4:q:st,dn  A4:e:(  B4:e:)
//   bars   |  ||  |. (final)  |: :|  :|: (repeats)
// Pitches are absolute: "F4" is F natural even in D major (the renderer adds the ♮).
// Time signatures: "4/4", "6/8", "C" (common), "C|" (cut), additive "3+2+2/8" (beamed 3+2+2).
//
// MARKS
//   st staccato · wd wedge (staccatissimo / martelé) · ac accent · ma marcato · te tenuto · fe fermata
//   dn down-bow · up up-bow · f0…f4 finger · o open string / natural harmonic · dia diamond head
//   (on a chord: the top note — an artificial harmonic) · arp rolled chord · trem tremolo
//   tr trill · mo mordent · ml lower mordent · tu turn · g=E5 grace note (g=E5.D5 several) · gl glissando to next
//   ( ) slur start / end · cau cautionary accidental, in brackets
//   pp p mp mf f ff fff sf sfz fp dynamics · cr / dim hairpin (consecutive marked notes)
//   8va octave higher (consecutive notes share the line) · v1 v2 1st / 2nd ending
//   t=Allegro text above · b=dolce text below ("_" = space) · R=A rehearsal letter · bpm=96 (or q.60, h72)
//   seg segno · coda coda sign · tocoda "To Coda" · fine Fine · dc D.C. · ds D.S. · mm=4 multi-bar rest (on r:w)

export const BASE = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25, t: 0.125 };
export const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
export const PC = [0, 2, 4, 5, 7, 9, 11];
export const ALTER = { "": 0, n: 0, "#": 1, b: -1, x: 2, bb: -2 };
export const ACC_GLYPH = { "#": "♯", b: "♭", x: "𝄪", bb: "𝄫" };

// ---------------- key signatures ----------------
const SHARP_ORDER = [["F", 8], ["C", 5], ["G", 9], ["D", 6], ["A", 3], ["E", 7], ["B", 4]];
const FLAT_ORDER = [["B", 4], ["E", 7], ["A", 3], ["D", 6], ["G", 2], ["C", 5], ["F", 1]];
export const MAJOR_KEYS = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, "F#": 6, "C#": 7, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7 };
export const RELATIVE_MINOR = { C: "A", G: "E", D: "B", A: "F#", E: "C#", B: "G#", "F#": "D#", "C#": "A#", F: "D", Bb: "G", Eb: "C", Ab: "F", Db: "Bb", Gb: "Eb", Cb: "Ab" };
const MINOR_TO_MAJOR = Object.fromEntries(Object.entries(RELATIVE_MINOR).map(([maj, min]) => [min, maj]));

/** Sharps (+n) or flats (−n) in a key: "D", "Bb", "Bm", "F#m". Unknown → 0. */
export function keyCount(key) {
  if (!key) return 0;
  if (key.endsWith("m")) return MAJOR_KEYS[MINOR_TO_MAJOR[key.slice(0, -1)]] ?? 0;
  return MAJOR_KEYS[key] ?? 0;
}

/** The key's accidentals in signature order: [{ letter, acc: "#"|"b", pos }]. */
export function keySigList(key) {
  const n = keyCount(key);
  return n >= 0
    ? SHARP_ORDER.slice(0, n).map(([letter, pos]) => ({ letter, acc: "#", pos }))
    : FLAT_ORDER.slice(0, -n).map(([letter, pos]) => ({ letter, acc: "b", pos }));
}

// ---------------- meter ----------------
const ODD_EIGHTHS = { 5: [3, 2], 7: [3, 2, 2], 8: [3, 3, 2], 10: [3, 3, 2, 2], 11: [3, 3, 3, 2] };

/**
 * What a time signature means for layout and counting.
 * "6/8" → { num: 6, den: 8, barLen: 3 (quarter beats), groups: [1.5, 1.5], beat: 1.5, compound: true }
 * Accepts "C" (= 4/4), "C|" (= 2/2) and additive tops ("3+2+2/8" → groups 1.5, 1, 1).
 */
export function timeInfo(time) {
  if (!time) return null;
  let t = String(time);
  let symbol = null;
  if (t === "C") { t = "4/4"; symbol = "C"; } else if (t === "C|") { t = "2/2"; symbol = "C|"; }
  const [topS, denS] = t.split("/");
  const den = Number(denS) || 4;
  const parts = topS.split("+").map(Number).filter((n) => n > 0);
  const num = parts.reduce((a, b) => a + b, 0) || 4;
  const unit = 4 / den;
  const barLen = num * unit;
  let groups;
  if (parts.length > 1) groups = parts.map((p) => p * unit);
  else if (den === 8 && num % 3 === 0) groups = Array(num / 3).fill(1.5);
  else if (den === 8 && ODD_EIGHTHS[num]) groups = ODD_EIGHTHS[num].map((p) => p * 0.5);
  else if (den === 2) groups = Array(num).fill(2);
  else groups = Array(Math.max(1, Math.round(barLen))).fill(barLen / Math.max(1, Math.round(barLen)));
  const compound = den === 8 && num % 3 === 0 && parts.length === 1;
  return { num, den, top: String(num), symbol, barLen, groups, compound, beat: compound ? 1.5 : den === 2 ? 2 : den === 8 ? 0.5 : 1 };
}

/** Index of the beam group a position (beats from the bar start) falls in. */
export function groupIndex(pos, T) {
  if (!T) return Math.floor(pos + 1e-6);
  let acc = 0;
  for (let k = 0; k < T.groups.length; k++) {
    acc += T.groups[k];
    if (pos < acc - 1e-6) return k;
  }
  return T.groups.length + Math.floor(pos - acc + 1e-6);
}

// ---------------- parsing ----------------
export function durOf(base, dotted = false, tuplet = 0) {
  let d = BASE[base] * (dotted ? 1.5 : 1);
  if (tuplet === 2) return d * 1.5; // duplet: 2 in the time of 3
  if (tuplet === 4) return d * 0.75; // quadruplet: 4 in the time of 3
  if (tuplet) {
    let p = 1;
    while (p * 2 < tuplet) p *= 2;
    d *= p / tuplet;
  }
  return d;
}

/** A pitched note item from letter / accidental / octave. */
export function noteItem(letter, acc, oct, extra = {}) {
  const li = LETTERS.indexOf(letter);
  return {
    type: "note", letter, acc, oct,
    midi: (oct + 1) * 12 + PC[li] + (ALTER[acc] || 0),
    pos: li + 7 * oct - 30, // 0 = bottom line (E4)
    ...extra,
  };
}

const PITCH_RE = /^([A-G])(#|bb|b|n|x)?(-?\d)$/;
function pitchOf(str, tok) {
  const n = PITCH_RE.exec(str);
  if (!n) throw new Error(`Bad staff note "${tok}"`);
  return noteItem(n[1], n[2] || "", Number(n[3]));
}

const DYN = new Set(["ppp", "pp", "p", "mp", "mf", "f", "ff", "fff", "sf", "sfz", "fp"]);
const FLAGS = new Set(["st", "wd", "ac", "ma", "te", "fe", "dn", "up", "o", "dia", "arp", "trem", "tr", "mo", "ml", "tu", "gl", "cau",
  "cr", "dim", "8va", "v1", "v2", "seg", "coda", "tocoda", "fine", "dc", "ds"]);

function parseMarks(str, tok) {
  if (!str) return null;
  const m = {};
  for (const raw of str.split(",")) {
    if (!raw) continue;
    const eq = raw.indexOf("=");
    if (eq > 0) {
      const k = raw.slice(0, eq);
      const v = raw.slice(eq + 1);
      if (k === "t") m.text = v.replace(/_/g, " ");
      else if (k === "b") m.below = v.replace(/_/g, " ");
      else if (k === "R") m.rehearsal = v;
      else if (k === "g") m.grace = v.split(".").map((p) => pitchOf(p, tok));
      else if (k === "mm") m.mm = Math.max(2, Number(v) || 2);
      else if (k === "bpm") {
        const b = /^([whqe]?)(\.?)(\d+)$/.exec(v);
        if (!b) throw new Error(`Bad metronome mark "${tok}"`);
        m.bpm = { base: b[1] || "q", dotted: !!b[2], n: Number(b[3]) };
      } else throw new Error(`Bad staff mark "${raw}" in "${tok}"`);
    } else if (DYN.has(raw)) m.dyn = raw;
    else if (/^f[0-4]$/.test(raw)) m.finger = raw.slice(1);
    else if (raw === "(") m.slurStart = (m.slurStart || 0) + 1;
    else if (raw === ")") m.slurEnd = (m.slurEnd || 0) + 1;
    else if (FLAGS.has(raw)) m[raw] = true;
    else throw new Error(`Bad staff mark "${raw}" in "${tok}"`);
  }
  return m;
}

const BAR_KINDS = { "|": null, "||": "double", "|.": "final", "|:": "start", ":|": "end", ":|:": "both" };
const DUR_RE = /^([whqest])(\.?)(\d?)(~?)$/;
export function parseStaff(str) {
  return str.trim().split(/\s+/).filter(Boolean).map((tok) => {
    if (tok in BAR_KINDS) {
      const kind = BAR_KINDS[tok];
      return kind ? { type: "bar", kind, ...(kind === "double" ? { final: true } : {}) } : { type: "bar" };
    }
    const [head, d = "q", markStr] = tok.split(":");
    const m = DUR_RE.exec(d);
    if (!m) throw new Error(`Bad staff duration "${tok}"`);
    const [, base, dot, tupS, tieS] = m;
    const tuplet = tupS ? Number(tupS) : 0;
    const marks = parseMarks(markStr, tok);
    const common = { base, dotted: !!dot, tuplet, dur: durOf(base, !!dot, tuplet), tie: !!tieS, ...(marks ? { marks } : {}) };
    if (head === "r") {
      const rest = { type: "rest", ...common, tie: false };
      if (marks?.mm) rest.dur *= marks.mm;
      return rest;
    }
    if (head === "x") return { ...noteItem("B", "", 4, common), unpitched: true };
    const [first, ...more] = head.split("+");
    const it = { ...pitchOf(first, tok), ...common };
    if (more.length) it.chord = more.map((p) => pitchOf(p, tok));
    return it;
  });
}

/** Counting syllable for a position (beats from the bar start). */
export function countSyllable(pos, time) {
  const T = timeInfo(time);
  if (T?.den === 8) {
    const e = pos / 0.5;
    const r = Math.round(e);
    return Math.abs(e - r) < 1e-3 ? String(r + 1) : "+";
  }
  const unit = T?.den === 2 ? 2 : 1;
  const b = Math.floor(pos / unit + 1e-6);
  const f = pos / unit - b;
  const at = (x) => Math.abs(f - x) < 1e-3;
  if (at(0)) return String(b + 1);
  if (at(0.5)) return "&";
  if (at(0.25)) return "e";
  if (at(0.75)) return "a";
  if (at(1 / 3)) return "trip";
  if (at(2 / 3)) return "let";
  return "·";
}

export const CLEF_W = 60; // the 𝄞 glyph is ~50 units wide; notes and signatures start after it
const HEAD_PAD = 8; // room between a key signature (or bare clef) and the first note

// Bar lines. Strokes are drawn around the bar item's x (Staff.jsx barLine):
//   plain  thin at x−1 · double  thin x−3, thin x+1 · final  thin x−4, thick x+2
//   start  thick x−4, thin x+1, dots x+6 · end  dots x−8, thin x−3, thick x+3
//   both   dots x−9, thin x−4, thick x+1, thin x+6, dots x+11
// BAR_AFTER: from the bar's x to the next note's head (≈ one staff space clear of the ink);
// BAR_BEFORE: extra room before kinds whose dots face the previous note;
// BAR_CLOSE: where the last stroke sits, so a closing bar ends exactly at the staff's end.
const barKind = (it) => it.kind || "plain";
const BAR_AFTER = { plain: 16, double: 16, final: 19, start: 23, end: 20, both: 28 };
const BAR_BEFORE = { end: 6, both: 6 };
export const BAR_CLOSE = { plain: -1, double: 1, final: 3.8, start: 7.9, end: 4.8, both: 12.9 };
const barSpace = (it, tight) => BAR_AFTER[barKind(it)] + (tight ? 0 : 1);
const spacing = (it, tight) => (tight
  ? (it.type === "bar" ? barSpace(it, tight) : 17 + Math.min(it.dur, 4) * 8)
  : (it.type === "bar" ? barSpace(it, tight) : 22 + Math.min(it.dur, 4) * 9));
export const headsOf = (it) => (it.chord ? [it, ...it.chord] : [it]);

/** Where the first note of a staff goes: after the clef, key signature and time signature. */
export function headerX({ keySig = "C", time, rhythm = false, clef = true } = {}) {
  const nSig = rhythm ? 0 : keySigList(keySig).length;
  const showClef = clef && !rhythm;
  return (showClef ? CLEF_W : 22) + nSig * 11 + (time ? 26 + timeExtra(time) : (showClef || nSig ? HEAD_PAD : 0));
}

/** Extra room for a two-digit time signature (10/8, 12/8): the digits are wider than one. */
export function timeExtra(time) {
  const T = timeInfo(time);
  if (!T || T.symbol) return 0;
  return Math.max(String(T.top).length, String(T.den).length) > 1 ? 9 : 0;
}

/**
 * Horizontal layout shared by Staff and anything that needs to know how wide
 * a passage draws (e.g. packing sight-reading bars into rows).
 * @returns {{ xs, accShown, chordAcc, starts, x0, end }}
 */
export function layoutX(items, { keySig = "C", time, rhythm = false, clef = true, tight = false } = {}) {
  const sig = rhythm ? [] : keySigList(keySig);
  const keyAlt = new Map(sig.map((s) => [s.letter, ALTER[s.acc]]));
  const x0 = headerX({ keySig, time, rhythm, clef });
  let x = x0;
  let state = new Map();
  let lastNote = null;
  const accShown = [];
  const chordAcc = [];
  const xs = [];
  const starts = [];
  let mpos = 0;
  items.forEach((it) => {
    if (it.type === "bar") {
      state = new Map();
      accShown.push("");
      chordAcc.push(null);
      if (xs.length) x += BAR_BEFORE[barKind(it)] || 0;
      xs.push(x);
      starts.push(mpos);
      mpos = 0;
      x += spacing(it, tight);
      return;
    }
    let show = "";
    let cAcc = null;
    if (it.type === "note" && !rhythm && !it.unpitched) {
      const continuation = lastNote && lastNote.tie && lastNote.midi === it.midi;
      const accFor = (n, force) => {
        const alt = ALTER[n.acc] ?? 0;
        const k = n.letter + n.oct;
        const cur = state.has(k) ? state.get(k) : (keyAlt.get(n.letter) ?? 0);
        state.set(k, alt);
        const glyph = alt === 0 ? "♮" : ACC_GLYPH[n.acc];
        if (force) return `(${glyph})`;
        return alt !== cur ? glyph : "";
      };
      if (!continuation) {
        show = accFor(it, it.marks?.cau);
        if (it.chord) cAcc = it.chord.map((n) => accFor(n, false));
      }
      lastNote = it;
    }
    let extra = 0;
    if (show) extra += show.startsWith("(") ? 18 : (tight ? 9 : 10);
    if (cAcc) {
      const n = cAcc.filter(Boolean).length;
      if (n && !show) extra += tight ? 9 : 10;
      if (n + (show ? 1 : 0) > 1) extra += (n + (show ? 1 : 0) - 1) * 8;
    }
    const mk = rhythm ? null : it.marks;
    if (mk?.grace) extra += mk.grace.length * 9 + 6 + mk.grace.filter((g) => (ALTER[g.acc] ?? 0) !== (keyAlt.get(g.letter) ?? 0)).length * 6;
    if (mk?.arp) extra += 8;
    x += extra;
    accShown.push(show);
    chordAcc.push(cAcc);
    xs.push(x);
    starts.push(mpos);
    mpos += it.dur;
    x += spacing(it, tight) + (mk?.mm ? 26 : 0);
  });
  return { xs, accShown, chordAcc, starts, x0, end: x };
}

/**
 * layoutX plus Staff's justification: with a `width` the notes spread to fill
 * it (spacing stays proportional to rhythm) and a closing bar line lands on
 * the staff's right end. Staff draws exactly these xs; callers that need to
 * know where a note is drawn (the play-along cursor) use this too.
 * @returns {{ xs, accShown, chordAcc, starts, x0, end, W, scale }}
 */
export function staffLayout(items, opts = {}) {
  const L = layoutX(items, opts);
  const { xs, x0 } = L;
  const x = L.end;
  let W = x + 12;
  let scale = 1;
  const { width } = opts;
  if (width && x <= width - 14 + 1e-6) {
    scale = Math.min(2.4, (width - 14 - x0) / Math.max(1, x - x0));
    for (let i = 0; i < xs.length; i++) xs[i] = x0 + (xs[i] - x0) * scale;
    W = width;
  }
  const last = items[items.length - 1];
  if (last?.type === "bar") xs[items.length - 1] = W - 6 - BAR_CLOSE[barKind(last)];
  return { ...L, xs, W, scale };
}

/** Item ranges of the measures in a passage (split at bar lines; bars themselves excluded). */
function measureRanges(items) {
  const out = [];
  let from = 0;
  items.forEach((it, i) => { if (it.type === "bar") { out.push({ from, to: i }); from = i + 1; } });
  if (from < items.length) out.push({ from, to: items.length });
  return out.filter((b) => b.to > b.from);
}

/**
 * Split a passage into rows (systems) that fit `width` px, breaking only at
 * bar lines. Repeat / final bar lines stay at the end of their row and a
 * start-repeat opens the next one. → [{ from, to }] item ranges.
 * balance: same number of rows, but the measures shared out evenly (no 3 + 1).
 */
export function packRows(items, { keySig = "C", time, width = 360, tight = false, maxBars = Infinity, balance = false } = {}) {
  const bars = measureRanges(items);
  if (!bars.length) return [{ from: 0, to: items.length }];
  const avail = (first) => width - 14 - headerX({ keySig, time: first ? time : null });
  // a measure's width includes the bar line after it (the same spacing Staff gives it);
  // a start-repeat counts with the measure it opens (it moves with it to a new row)
  const opens = (it) => it?.type === "bar" && (it.kind === "start" || it.kind === "both");
  const barW = bars.map((b) => {
    const before = opens(items[b.from - 1]) ? [items[b.from - 1]] : [];
    const after = items[b.to]?.kind === "start" ? [] : [items[b.to] || { type: "bar" }];
    const lx = layoutX([...before, ...items.slice(b.from, b.to), ...after], { keySig, tight, clef: false });
    return lx.end - lx.x0;
  });
  let rows = [];
  let cur = [];
  let w = 0;
  bars.forEach((b, k) => {
    if (cur.length && (w + barW[k] > avail(rows.length === 0) || cur.length >= maxBars)) { rows.push(cur); cur = []; w = 0; }
    cur.push(k);
    w += barW[k];
  });
  if (cur.length) rows.push(cur);
  if (balance && rows.length > 1) rows = balanceRows(barW, rows.length, (r) => avail(r === 0), maxBars) || rows;
  return rows.map((r, k) => {
    let lo = bars[r[0]].from;
    let hi = bars[r[r.length - 1]].to;
    const before = items[lo - 1];
    if (before?.type === "bar" && (before.kind === "start" || before.kind === "both")) lo -= 1;
    else if (k === 0) lo = 0;
    const after = items[hi];
    if (after?.type === "bar" && after.kind && after.kind !== "start") hi += 1;
    return { from: lo, to: hi };
  });
}

/**
 * Share measures of widths `w` out over exactly `n` rows as evenly as possible
 * (the fullest row as empty as it can be). cap(row) = room in that row; a
 * single measure may overflow. → arrays of measure indices, or null.
 */
function balanceRows(w, n, cap, maxBars = Infinity) {
  const m = w.length;
  const pre = [0];
  w.forEach((v) => pre.push(pre[pre.length - 1] + v));
  const best = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(Infinity));
  const from = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(-1));
  best[0][0] = 0;
  for (let r = 1; r <= n; r++) {
    for (let j = 1; j <= m; j++) {
      for (let i = j - 1; i >= 0 && j - i <= maxBars; i--) {
        const used = pre[j] - pre[i];
        if (used > cap(r - 1) && j - i > 1) break;
        if (best[r - 1][i] === Infinity) continue;
        const v = Math.max(best[r - 1][i], used / cap(r - 1));
        if (v < best[r][j] - 1e-9) { best[r][j] = v; from[r][j] = i; }
      }
    }
  }
  if (best[n][m] === Infinity) return null;
  const rows = [];
  for (let r = n, j = m; r > 0; r--) {
    const i = from[r][j];
    rows.unshift(Array.from({ length: j - i }, (_, k) => i + k));
    j = i;
  }
  return rows;
}

/**
 * A piece as sheet-music systems (song staff view, exercises, printing): clef
 * and key signature on every system, the time signature on the first, whole
 * measures flowing across each line by their drawn width. A new section
 * starts a new system (after a double bar) and the piece ends with a final
 * bar; repeat signs from the measures (before: "start", after: "end" | "both"
 * | "double" | "final") are kept. Line breaks are chosen over the whole
 * section: lines as full as possible, breaking where a written line
 * (phrase) ends rather than inside it, and no lonely last measure.
 * The last line of a section keeps the spacing of the lines above it.
 *
 * @param {Array<{ items, section?, line?, num? , before?, after? }>} measures
 * @param {{ keySig?, time?, width?, tight? }} opts   width in staff units
 * @returns {Array<{ items, section, from, to, time, width, scale, fill, nums: Array<{ at, num, m }>, mOf: number[] }>}
 *   from/to: measure range · width: what to pass to Staff (justify to it) · fill: natural width / room
 *   (> 1 only for a single measure too wide for the line) · nums: measure numbers,
 *   `at` = index of the bar item before the measure (-1 = the system's start) · mOf: measure index per item
 */
export function layoutSystems(measures, { keySig = "C", time = null, width = 360, tight = false } = {}) {
  const n = measures.length;
  if (!n) return [];
  const bar = (kind) => (kind ? { type: "bar", kind, ...(kind === "double" ? { final: true } : {}) } : { type: "bar" });
  const between = (a, b) => {
    if (a.after === "end" && b.before === "start") return "both";
    return a.after || b.before || ((a.section ?? 0) !== (b.section ?? 0) ? "double" : null);
  };
  const closing = (k) => {
    const m = measures[k];
    if (m.after) return m.after;
    if (k === n - 1) return "final";
    return (m.section ?? 0) !== (measures[k + 1].section ?? 0) ? "double" : null;
  };
  // drawn width of each measure with the bar line that follows it mid-line
  const w = measures.map((m, k) => {
    const after = k < n - 1 ? between(m, measures[k + 1]) : closing(k);
    const lx = layoutX([...m.items, bar(after === "start" ? null : after)], { keySig, tight, clef: false });
    return lx.end - lx.x0;
  });
  const lead = (i) => (measures[i].before === "start" ? BAR_AFTER.start + (tight ? 0 : 1) : 0);
  const cap = (i) => width - 14 - headerX({ keySig, time: i === 0 ? time : null });
  const pre = [0];
  w.forEach((v) => pre.push(pre[pre.length - 1] + v));
  const usedOf = (i, j) => pre[j + 1] - pre[i] + lead(i);

  // line breaking, one section at a time (min total badness)
  const breaks = [];
  let s = 0;
  while (s < n) {
    let e = s;
    while (e + 1 < n && (measures[e + 1].section ?? 0) === (measures[s].section ?? 0)) e++;
    const best = new Array(e - s + 2).fill(Infinity);
    const prev = new Array(e - s + 2).fill(-1);
    best[0] = 0;
    for (let j = s; j <= e; j++) {
      for (let i = j; i >= s; i--) {
        const used = usedOf(i, j);
        const c = cap(i);
        if (used > c && i < j) break;
        if (best[i - s] === Infinity) continue;
        const fill = Math.min(1, used / c);
        const last = j === e;
        let cost = 0.3 + (last ? (fill < 0.45 ? (0.45 - fill) ** 2 * 10 : 0) : (1 - fill) ** 2 * 10);
        if (!last && measures[j].line != null && measures[j].line === measures[j + 1].line) cost += 1.5;
        if (best[i - s] + cost < best[j + 1 - s] - 1e-9) { best[j + 1 - s] = best[i - s] + cost; prev[j + 1 - s] = i; }
      }
    }
    const segs = [];
    for (let j = e + 1; j > s;) { const i = prev[j - s]; segs.unshift([i, j - 1]); j = i; }
    breaks.push(...segs);
    s = e + 1;
  }

  const systems = breaks.map(([from, to]) => {
    const items = [];
    const mOf = [];
    const nums = [];
    const push = (it, m) => { items.push(it); mOf.push(m); };
    if (measures[from].before === "start") push(bar("start"), from);
    for (let k = from; k <= to; k++) {
      if (k > from) {
        const kind = between(measures[k - 1], measures[k]);
        push(bar(kind), k);
      }
      nums.push({ at: k > from || items.length ? items.length - 1 : -1, num: measures[k].num ?? k + 1, m: k });
      measures[k].items.forEach((it) => push(it, k));
    }
    const close = closing(to);
    push(bar(close === "start" ? null : close), -1);
    const used = usedOf(from, to);
    const c = cap(from);
    return { items, mOf, nums, from, to, section: measures[from].section ?? 0, time: from === 0 ? time : null, fill: used / c, used, x0: width - 14 - c };
  });

  // justify; a section's short last line keeps the spacing of the lines above it
  systems.forEach((y) => { y.width = width; y.scale = Math.min(2.4, Math.max(1, (width - 14 - y.x0) / Math.max(1, y.used))); });
  const full = systems.filter((y, k) => k + 1 < systems.length && systems[k + 1].section === y.section && y.fill <= 1);
  systems.forEach((y, k) => {
    const lastInSection = k + 1 === systems.length || systems[k + 1].section !== y.section;
    if (!lastInSection || y.fill >= 0.7) return;
    const mates = full.filter((z) => z.section === y.section);
    const pool = mates.length ? mates : full;
    const s1 = pool.length ? pool.reduce((a, z) => a + z.scale, 0) / pool.length : Math.min(1.3, y.scale);
    y.lastScale = Math.min(y.scale, s1);
  });
  systems.forEach((y) => {
    if (y.lastScale != null) {
      y.scale = y.lastScale;
      y.width = Math.min(width, Math.round(y.x0 + y.used * y.scale + 14));
    }
    delete y.lastScale; delete y.used; delete y.x0;
  });
  return systems;
}

// ---------------- play-along cursor ----------------

const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);

/**
 * Where the play-along highlight is at `beat`: it rests on the sounding note
 * and glides to the next one just before it starts, landing on its onset.
 * Over a rest it dims; to a note on another row it fades across instead of
 * sliding diagonally; before the first note (count-in) it waits there, faint.
 * @param {Array<{ t, end, x, y, w, h, row }>} timeline  notes by onset (beats)
 * @param {number} beat        playback position (beats)
 * @param {number} glideBeats  length of a glide (beats), shortened for fast notes
 * @returns {{ x, y, w, h, o, k } | null}  o = opacity, k = index of the note it is on (or leaving)
 */
export function cursorAt(timeline, beat, glideBeats) {
  const n = timeline.length;
  if (!n) return null;
  const at = (e, o, k) => ({ x: e.x, y: e.y, w: e.w, h: e.h, o, k });
  if (beat < timeline[0].t) return at(timeline[0], 0.45, -1);
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (timeline[mid].t <= beat + 1e-9) lo = mid; else hi = mid - 1;
  }
  const a = timeline[lo];
  const b = timeline[lo + 1];
  const resting = beat > a.end + 1e-9;
  if (!b) return at(a, resting ? Math.max(0, 1 - (beat - a.end) / 0.75) : 1, lo);
  const g = Math.max(1e-6, Math.min(glideBeats, (b.t - a.t) * 0.45));
  const start = b.t - g;
  const base = resting ? 0.4 : 1;
  if (beat < start) return at(a, base, lo);
  const p = ease(Math.min(1, (beat - start) / g));
  if (a.row === b.row) {
    const l = (u, v) => u + (v - u) * p;
    return { x: l(a.x, b.x), y: l(a.y, b.y), w: l(a.w, b.w), h: l(a.h, b.h), o: base + (1 - base) * p, k: lo };
  }
  return p < 0.5 ? at(a, base * (1 - 2 * p), lo) : at(b, 2 * p - 1, lo);
}

/**
 * What actually sounds: tied notes merge into one. Times in beats.
 * @returns {{ sounds: Array<{midi,start,dur,items:number[],chord?:number[]}>, starts: number[], total: number }}
 */
export function soundEvents(items) {
  const sounds = [];
  const starts = [];
  let t = 0;
  let open = null;
  items.forEach((it, i) => {
    starts.push(t);
    if (it.type === "bar") return;
    if (it.type === "note") {
      if (open && open.midi === it.midi) { open.dur += it.dur; open.items.push(i); }
      else {
        open = { midi: it.midi, start: t, dur: it.dur, items: [i] };
        if (it.chord) open.chord = it.chord.map((c) => c.midi);
        sounds.push(open);
      }
      if (!it.tie) open = null;
    } else open = null;
    t += it.dur;
  });
  return { sounds, starts, total: t };
}

/**
 * The order the measures are played in: repeats (|: :|), 1st/2nd endings
 * (v1 / v2), D.C. / D.S. al Fine / al Coda. Returns item indices (notes and
 * rests; bars dropped when anything is unrolled).
 */
export function unroll(items) {
  const ms = [];
  let cur = { idx: [], open: false };
  items.forEach((it, i) => {
    if (it.type === "bar") {
      cur.close = it.kind === "end" || it.kind === "both";
      ms.push(cur);
      cur = { idx: [], open: it.kind === "start" || it.kind === "both" };
      return;
    }
    cur.idx.push(i);
    const m = it.marks;
    if (m) {
      if (m.v1) cur.volta = 1;
      if (m.v2) cur.volta = 2;
      for (const k of ["seg", "coda", "tocoda", "fine", "dc", "ds"]) if (m[k]) cur[k] = true;
    }
  });
  if (cur.idx.length || cur.open) ms.push(cur);
  if (!ms.some((m) => m.close || m.dc || m.ds)) return items.map((_, i) => i);
  const segno = Math.max(0, ms.findIndex((m) => m.seg));
  const codaAt = ms.findIndex((m) => m.coda);
  const order = [];
  const used = new Set();
  let i = 0;
  let repStart = 0;
  let pass = 1;
  let lastClose = -1;
  let jumped = false;
  let guard = 0;
  while (i < ms.length && guard++ < 400) {
    const m = ms[i];
    if (m.open) repStart = i;
    if (i > lastClose && pass > 1 && !m.volta) pass = 1;
    if (m.volta && m.volta !== (jumped ? 2 : pass)) { i++; continue; }
    order.push(i);
    if (jumped && m.fine) break;
    if (jumped && m.tocoda && codaAt > i) { i = codaAt; continue; }
    if (m.close && !jumped && !used.has(i)) { used.add(i); lastClose = i; pass++; i = repStart; continue; }
    if ((m.dc || m.ds) && !jumped) { jumped = true; i = m.dc ? 0 : segno; continue; }
    i++;
  }
  return order.flatMap((k) => ms[k].idx);
}

const DYN_VEL = { ppp: 0.07, pp: 0.09, p: 0.13, mp: 0.17, mf: 0.22, f: 0.28, ff: 0.33, fff: 0.37, fp: 0.28 };

/** The diatonic step above/below a note in a key (for trills, mordents and turns). */
function neighbour(it, dir, keySig) {
  const li = LETTERS.indexOf(it.letter) + dir;
  const letter = LETTERS[(li + 7) % 7];
  const oct = it.oct + (li > 6 ? 1 : li < 0 ? -1 : 0);
  const acc = keySigList(keySig).find((s) => s.letter === letter)?.acc || "";
  return noteItem(letter, acc, oct).midi;
}

/**
 * How a passage is performed (seconds): repeats unrolled, ties merged, plus
 * articulation, dynamics, fermatas, 8va, ornaments, grace notes and chords.
 * @returns {{ events: Array<{midi,t,dur,vel}>, hl: Array<{i,t}>, total: number }}
 */
export function playPlan(items, { bpm = 84, keySig = "C", time } = {}) {
  const spb = 60 / bpm;
  const barLen = timeInfo(time)?.barLen;
  const order = unroll(items);
  const factor = new Map();
  for (const [flag, sign] of [["cr", 1], ["dim", -1]]) {
    let run = [];
    const flush = () => { run.forEach((i, k) => factor.set(i, 1 + sign * (sign > 0 ? 0.6 : 0.5) * (run.length > 1 ? k / (run.length - 1) : 1))); run = []; };
    items.forEach((it, i) => { if (it.type === "bar") return; if (it.marks?.[flag]) run.push(i); else flush(); });
    flush();
  }
  const events = [];
  const hl = [];
  let t = 0;
  let vel = 0.22;
  let open = null;
  const out = [];
  const note = (midi, at, dur, v) => out.push({ midi, t: Math.max(0, at), dur: Math.max(0.04, dur), vel: v });
  for (const i of order) {
    const it = items[i];
    if (it.type === "bar") continue;
    const m = it.marks || {};
    if (m.dyn && DYN_VEL[m.dyn]) vel = DYN_VEL[m.dyn];
    const len = (m.mm && barLen ? m.mm * barLen : it.dur) * spb * (m.fe ? 1.8 : 1);
    hl.push({ i, t });
    if (it.type !== "note" || it.unpitched) { open = null; t += len; continue; }
    const sh = m["8va"] ? 12 : 0;
    let midis = headsOf(it).map((h) => h.midi + sh);
    if (m.dia && it.chord) midis = [it.midi + 24 + sh];
    if (open && open.midi === midis[0] && open.tie) {
      open.dur += len;
      open.tie = it.tie;
      t += len;
      continue;
    }
    let v = vel * (factor.get(i) || 1) * (m.ac || m.ma || m.dyn === "sf" || m.dyn === "sfz" ? 1.6 : 1);
    v = Math.min(0.42, v);
    const ev = { midi: midis[0], midis, t, dur: len, vel: v, tie: it.tie, m, it };
    events.push(ev);
    open = ev;
    t += len;
  }
  // expand ornaments etc. into plain notes
  for (const ev of events) {
    const { m, it } = ev;
    const sh = m["8va"] ? 12 : 0;
    const keep = m.st || m.wd ? 0.42 : m.te ? 1 : 0.95;
    const fast = Math.min(0.085, spb / 6);
    (m.grace || []).forEach((g, k, arr) => note(g.midi + sh, ev.t - (arr.length - k) * 0.075, 0.07, ev.vel * 0.85));
    if (m.tr) {
      const up = neighbour(it, 1, keySig) + sh;
      for (let x = 0, k = 0; x < ev.dur * 0.92 - 0.01; x += fast, k++) note(k % 2 ? up : ev.midi, ev.t + x, fast * 0.95, ev.vel * (k % 2 ? 0.85 : 1));
      continue;
    }
    if (m.mo || m.ml) {
      const nb = neighbour(it, m.mo ? 1 : -1, keySig) + sh;
      note(ev.midi, ev.t, fast, ev.vel);
      note(nb, ev.t + fast, fast, ev.vel * 0.9);
      note(ev.midi, ev.t + 2 * fast, ev.dur * keep - 2 * fast, ev.vel);
      continue;
    }
    if (m.tu) {
      const u = neighbour(it, 1, keySig) + sh;
      const d = neighbour(it, -1, keySig) + sh;
      const part = ev.dur <= spb * 1.01 ? ev.dur / 4 : fast * 1.3;
      [u, ev.midi, d].forEach((mm, k) => note(mm, ev.t + k * part, part, ev.vel * 0.92));
      note(ev.midi, ev.t + 3 * part, ev.dur * keep - 3 * part, ev.vel);
      continue;
    }
    if (m.trem) {
      for (let x = 0; x < ev.dur - 0.01; x += fast) ev.midis.forEach((mm) => note(mm, ev.t + x, fast * 0.9, ev.vel * 0.9));
      continue;
    }
    ev.midis.forEach((mm, k) => note(mm, ev.t + (m.arp ? k * 0.05 : 0), ev.dur * keep - (m.arp ? k * 0.05 : 0), ev.vel * (ev.midis.length > 1 ? 0.8 : 1)));
  }
  return { events: out, hl, total: t };
}
