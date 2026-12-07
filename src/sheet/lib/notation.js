// Sargam notation engine (Bhatkhande-style, typed in plain ASCII).
//
//   S R G m P D N     shuddha swaras        r g d n   komal        M   tivra Ma
//   '                 taar (upper) octave   ,         mandra (lower) — repeatable: S'' / P,,
//   -                 hold the previous note for one more beat
//   _                 rest for one beat
//   [S R]             one beat split evenly (dugun); [S R G m] = chaugun; [- R] = dotted rhythm
//   |                 bar line (vibhag / measure)
//
// One top-level token = one beat (matra). Lines are parsed independently so a
// song is an array of sections, each an array of line strings.

const IDX = { S: 0, r: 1, R: 2, g: 3, G: 4, m: 5, M: 6, P: 7, d: 8, D: 9, n: 10, N: 11 };
// Letter degree used for Western spelling (komal/tivra share the letter of their shuddha).
const DEGREE = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
const NOTE_RE = /^([SRGPDNrgdnmM])('+|,+)?$/;

export const SWARA_NAMES = ["S", "r", "R", "g", "G", "m", "M", "P", "d", "D", "n", "N"];
export const SWARA_LONG = [
  "Sa", "Komal Re", "Re", "Komal Ga", "Ga", "Ma", "Tivra Ma",
  "Pa", "Komal Dha", "Dha", "Komal Ni", "Ni",
];

export function parseNote(tok) {
  const m = NOTE_RE.exec(tok);
  if (!m) return null;
  const marks = m[2] || "";
  const oct = marks.startsWith("'") ? marks.length : -marks.length;
  return { kind: "note", idx: IDX[m[1]], oct, name: m[1] };
}

function parsePart(tok) {
  if (tok === "-") return { kind: "hold" };
  if (tok === "_") return { kind: "rest" };
  const n = parseNote(tok);
  if (!n) throw new Error(`Unknown notation token "${tok}"`);
  return n;
}

/**
 * Parse one notation line.
 * @returns {{ bars: Array<Array<{parts: Array<object>}>> }}
 */
export function parseLine(str) {
  const toks = str.replace(/\[/g, " [ ").replace(/\]/g, " ] ").replace(/\|/g, " | ").trim().split(/\s+/).filter(Boolean);
  const bars = [[]];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t === "|") {
      if (bars[bars.length - 1].length) bars.push([]);
      continue;
    }
    if (t === "[") {
      const parts = [];
      i++;
      while (i < toks.length && toks[i] !== "]") {
        if (toks[i] === "|" || toks[i] === "[") throw new Error(`Unclosed "[" in "${str}"`);
        parts.push(parsePart(toks[i]));
        i++;
      }
      if (toks[i] !== "]") throw new Error(`Unclosed "[" in "${str}"`);
      if (!parts.length) throw new Error(`Empty "[]" in "${str}"`);
      bars[bars.length - 1].push({ parts });
      continue;
    }
    if (t === "]") throw new Error(`Stray "]" in "${str}"`);
    bars[bars.length - 1].push({ parts: [parsePart(t)] });
  }
  if (!bars[bars.length - 1].length) bars.pop();
  return { bars };
}

export const lineBeatCount = (line) => line.bars.reduce((a, b) => a + b.length, 0);

/**
 * Flatten parsed lines into timed note events (times in beats).
 * Each event lists every cell it occupies (start + held beats) for highlighting.
 * @param {Array<{bars}>} lines parsed lines, played in order
 */
export function toEvents(lines) {
  const events = [];
  let t = 0;
  let last = null; // the event a "-" extends (null after a rest)
  lines.forEach((line, li) => {
    line.bars.forEach((bar, bi) => {
      bar.forEach((beat, ki) => {
        const step = 1 / beat.parts.length;
        beat.parts.forEach((p, pi) => {
          const cell = `${li}:${bi}:${ki}:${pi}`;
          if (p.kind === "note") {
            last = { t, dur: step, idx: p.idx, oct: p.oct, name: p.name, cells: [cell], line: li };
            events.push(last);
          } else if (p.kind === "hold") {
            if (last) { last.dur += step; last.cells.push(cell); }
          } else {
            last = null;
          }
          t += step;
        });
      });
    });
  });
  return { events, totalBeats: t };
}

/** Start beat of each line, for "play from this line". */
export function lineStarts(lines) {
  const starts = [];
  let t = 0;
  for (const l of lines) { starts.push(t); t += lineBeatCount(l); }
  return starts;
}

// ---------------- Western pitch helpers ----------------

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

/** "D4" / "F#3" / "Bb4" → MIDI number. */
export function nameToMidi(name) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!m) throw new Error(`Bad note name "${name}"`);
  const pc = LETTER_PC[LETTERS.indexOf(m[1])] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  return (Number(m[3]) + 1) * 12 + pc;
}

export const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function midiToName(m) {
  return NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
}

/** MIDI of a swara given Sa's MIDI. */
export const swaraMidi = (idx, oct, saMidi) => saMidi + idx + 12 * oct;

/**
 * Proper Western spelling of a swara for a given Sa — letters follow the
 * scale degree, so Sa=D gives Ga=F# (not Gb) and komal Re=Eb (not D#).
 */
export function swaraToWestern(idx, oct, saName) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(saName);
  if (!m) return "?";
  const saLetter = LETTERS.indexOf(m[1]);
  const saMidi = nameToMidi(saName);
  const midi = swaraMidi(idx, oct, saMidi);
  const letterIdx = (saLetter + DEGREE[idx]) % 7;
  const letterOctShift = Math.floor((saLetter + DEGREE[idx]) / 7);
  const naturalMidi = (Number(m[3]) + oct + letterOctShift + 1) * 12 + LETTER_PC[letterIdx];
  const diff = midi - naturalMidi;
  const acc = diff === 0 ? "" : diff === 1 ? "♯" : diff === -1 ? "♭" : diff === 2 ? "𝄪" : diff === -2 ? "𝄫" : "?";
  return LETTERS[letterIdx] + acc;
}

/** Display label for a swara with ASCII octave marks (for search, tooltips, exports). */
export const swaraLabel = (idx, oct) => SWARA_NAMES[idx] + (oct > 0 ? "'".repeat(oct) : ",".repeat(-oct));

/** Validate a song/exercise's lines: returns a list of human-readable problems. */
export function validateLines(strings, { meter = null, cycle = null, allowPartialLast = false } = {}) {
  const problems = [];
  strings.forEach((s, i) => {
    let line;
    try { line = parseLine(s); } catch (e) { problems.push(`line ${i + 1}: ${e.message}`); return; }
    if (meter) {
      line.bars.forEach((bar, b) => {
        if (bar.length !== meter) problems.push(`line ${i + 1} bar ${b + 1}: ${bar.length} beats, expected ${meter}`);
      });
    }
    if (cycle) {
      const n = lineBeatCount(line);
      const last = i === strings.length - 1;
      if (n % cycle !== 0 && !(allowPartialLast && last)) problems.push(`line ${i + 1}: ${n} beats, not a multiple of ${cycle}`);
    }
  });
  return problems;
}
