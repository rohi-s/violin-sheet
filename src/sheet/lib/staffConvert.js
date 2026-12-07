// Sargam → staff notation. Takes parsed notation lines (lib/notation.js) and a
// Sa, and produces measures of staff items for components/Staff.jsx:
//   - one notation bar = one measure (bars longer than 7 beats are split)
//   - durations come from beat splits / holds / rests; notes crossing a beat
//     grid or a bar line are split into standard values and tied
//   - beats split in 3 (or 5, 6, 7) become tuplets
//   - pitches are spelled by scale degree from Sa (Sa = D → Ga = F♯, komal
//     Re = E♭) and the key signature is the one that agrees with most notes
// Times are in beats (one beat = one quarter note).

import { toEvents, nameToMidi } from "./notation.js";

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
const DEGREE = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
const ACC_BY_DIFF = { 0: "", 1: "#", "-1": "b", 2: "x", "-2": "bb" };
const ALTER = { "": 0, "#": 1, b: -1, x: 2, bb: -2 };
const EPS = 1e-6;

/** Spell a swara as a staff pitch: { letter, acc, oct, midi }. */
export function spellSwara(idx, oct, saName) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(saName);
  if (!m) throw new Error(`Bad Sa "${saName}"`);
  const saLetter = LETTERS.indexOf(m[1]);
  const midi = nameToMidi(saName) + idx + 12 * oct;
  const steps = saLetter + DEGREE[idx];
  const letterIdx = steps % 7;
  const octave = Number(m[3]) + oct + Math.floor(steps / 7);
  const natural = (octave + 1) * 12 + LETTER_PC[letterIdx];
  return { letter: LETTERS[letterIdx], acc: ACC_BY_DIFF[midi - natural] ?? "", oct: octave, midi };
}

// [beats, base, dotted] — largest first.
const VALUES = [[4, "w", false], [3, "h", true], [2, "h", false], [1.5, "q", true], [1, "q", false], [0.75, "e", true], [0.5, "e", false], [0.25, "s", false], [0.125, "t", false]];
const near = (a, b) => Math.abs(a - b) < EPS;
const fracOf = (x) => x - Math.floor(x + EPS);

/**
 * Split [a, b) (beats from the measure start, in a non-tuplet stretch) into
 * standard values: values of a beat or more start on a beat; shorter values
 * stay inside their beat and start on their own grid.
 */
export function decompose(a, b) {
  const out = [];
  let x = a;
  let guard = 0;
  while (b - x > EPS && guard++ < 64) {
    const r = b - x;
    const frac = fracOf(x);
    let pick = null;
    for (const v of VALUES) {
      const [d, , dotted] = v;
      if (d > r + EPS) continue;
      if (d >= 1) {
        if (frac > EPS && !near(frac, 1)) continue;
      } else {
        if (frac + d > 1 + EPS) continue;
        const grid = dotted ? 0.25 : d;
        if (!near(frac / grid, Math.round(frac / grid))) continue;
      }
      pick = v;
      break;
    }
    if (!pick) pick = [r, "t", false]; // finer than 32nds — shouldn't happen with sargam splits
    out.push({ dur: pick[0], base: pick[1], dotted: pick[2], tuplet: 0 });
    x += pick[0];
  }
  return out;
}

/** A k-tuplet beat: m units of 1/k as one value (or units tied if no single value fits). */
function tupletValues(m, k) {
  if (m === k) return [{ dur: 1, base: "q", dotted: false, tuplet: 0 }];
  let p = 1;
  while (p * 2 < k) p *= 2;
  const normal = m / p; // the written value before the tuplet squeeze
  const v = VALUES.find(([d]) => near(d, normal));
  if (v) return [{ dur: m / k, base: v[1], dotted: v[2], tuplet: k }];
  const unit = VALUES.find(([d]) => near(d, 1 / p));
  return Array.from({ length: m }, () => ({ dur: 1 / k, base: unit ? unit[1] : "s", dotted: false, tuplet: k }));
}

const isPow2 = (k) => (k & (k - 1)) === 0;

/** Choose the key signature (by name, e.g. "D", "Bb") that agrees with most of the spelled notes. */
const KEYS = [
  ["C", 0], ["G", 1], ["D", 2], ["A", 3], ["E", 4], ["B", 5], ["F#", 6], ["C#", 7],
  ["F", -1], ["Bb", -2], ["Eb", -3], ["Ab", -4], ["Db", -5], ["Gb", -6], ["Cb", -7],
];
const SHARPS = ["F", "C", "G", "D", "A", "E", "B"];
export function keyAlterations(count) {
  const map = Object.fromEntries(LETTERS.map((l) => [l, 0]));
  if (count > 0) SHARPS.slice(0, count).forEach((l) => { map[l] = 1; });
  if (count < 0) [...SHARPS].reverse().slice(0, -count).forEach((l) => { map[l] = -1; });
  return map;
}
export function chooseKey(spelled, saName) {
  const saPc = ((nameToMidi(saName) % 12) + 12) % 12;
  let best = null;
  for (const [name, count] of KEYS) {
    const alt = keyAlterations(count);
    let score = 0;
    for (const n of spelled) if (alt[n.letter] === (ALTER[n.acc] || 0)) score += n.weight || 1;
    const tonicPc = ((LETTER_PC[LETTERS.indexOf(name[0])] + (name[1] === "#" ? 1 : name[1] === "b" ? -1 : 0)) % 12 + 12) % 12;
    const rel = tonicPc === saPc ? 0 : (tonicPc + 9) % 12 === saPc ? 1 : 2;
    const cand = { name, count, score, rel };
    if (!best || score > best.score + EPS
      || (near(score, best.score) && (rel < best.rel || (rel === best.rel && Math.abs(count) < Math.abs(best.count))))) best = cand;
  }
  return best ? best.name : "C";
}

/**
 * @param {Array<{bars}>} lines   parsed lines (parseSections(...).flat)
 * @param {string} saName         e.g. "D4"
 * @param {object} [opts]         { sectionStarts: number[] } line indices that start a section
 * @returns {{ keySig, time, measures: Array<{ items, start, len, line, section }>, totalBeats }}
 */
export function sargamToStaff(lines, saName, opts = {}) {
  const { events, totalBeats } = toEvents(lines);
  const sectionStarts = new Set(opts.sectionStarts || [0]);

  // Measures from notation bars; beat split counts for tuplet detection.
  const measures = [];
  const beatK = [];
  let t = 0;
  let section = -1;
  lines.forEach((line, li) => {
    if (sectionStarts.has(li)) section++;
    line.bars.forEach((bar) => {
      bar.forEach((beat) => beatK.push(beat.parts.length));
      const n = bar.length;
      const chunk = n > 7 ? (n % 4 === 0 ? 4 : n % 3 === 0 ? 3 : n) : n;
      for (let s = 0; s < n; s += chunk) {
        measures.push({ start: t + s, len: Math.min(chunk, n - s), line: li, section: Math.max(0, section), items: [] });
      }
      t += n;
    });
  });

  // Spell every event once.
  const spelled = events.map((e) => ({ ...spellSwara(e.idx, e.oct, saName), weight: e.dur, ev: e }));
  const keySig = chooseKey(spelled, saName);

  for (const m of measures) {
    const ms = m.start;
    const me = m.start + m.len;
    // pieces: notes clipped to the measure, gaps become rests
    const pieces = [];
    let cursor = ms;
    for (const sp of spelled) {
      const e = sp.ev;
      const a = Math.max(e.t, ms);
      const b = Math.min(e.t + e.dur, me);
      if (b - a < EPS) continue;
      if (a - cursor > EPS) pieces.push({ rest: true, a: cursor, b: a });
      pieces.push({ rest: false, a, b, sp, endsHere: e.t + e.dur <= me + EPS });
      cursor = b;
    }
    if (me - cursor > EPS) pieces.push({ rest: true, a: cursor, b: me });

    const items = [];
    const allRest = pieces.length === 1 && pieces[0].rest;
    if (allRest) {
      items.push({ type: "rest", dur: m.len, base: "w", dotted: false, tuplet: 0, t: ms });
    } else {
      for (const pc of pieces) {
        // split at tuplet beats
        const segs = [];
        let x = pc.a;
        while (pc.b - x > EPS) {
          const beat = Math.floor(x + EPS);
          const k = beatK[beat] || 1;
          if (!isPow2(k)) {
            const end = Math.min(pc.b, beat + 1);
            const units = Math.round((end - x) * k);
            segs.push(...tupletValues(Math.max(1, units), k));
            x = end;
          } else {
            // run through consecutive binary beats
            let end = pc.b;
            for (let bb = beat + 1; bb < pc.b - EPS; bb++) {
              if (!isPow2(beatK[bb] || 1)) { end = bb; break; }
            }
            segs.push(...decompose(x - ms, end - ms));
            x = end;
          }
        }
        let tt = pc.a;
        segs.forEach((sg, si) => {
          const last = si === segs.length - 1;
          if (pc.rest) items.push({ type: "rest", ...sg, t: tt });
          else {
            const { letter, acc, oct, midi, ev } = pc.sp;
            items.push({
              type: "note", ...sg, letter, acc, oct, midi,
              pos: LETTERS.indexOf(letter) + 7 * oct - 30,
              tie: !last || !pc.endsHere,
              head: ev.cells[0], t: tt,
            });
          }
          tt += sg.dur;
        });
      }
    }
    m.items = items;
  }

  const lens = measures.map((m) => m.len);
  const counts = {};
  for (const l of lens) counts[l] = (counts[l] || 0) + 1;
  const [mode, freq] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || [4, 0];
  const time = lens.length && freq / lens.length >= 0.8 && +mode >= 2 && +mode <= 7 ? `${mode}/4` : null;

  return { keySig, time, measures, totalBeats };
}

/** Rough drawn width of a measure with Staff's `tight` spacing (staffText.layoutX has the exact one). */
export function measureWidth(m) {
  return m.items.reduce((w, it) => w + 17 + Math.min(it.dur, 4) * 8 + (it.acc ? 5 : 0), 0) + 12;
}

/**
 * Pack measures into systems that fit `width` px (greedy, by measureWidth); a
 * new section always starts a new system. headerFirst/headerRest: clef + key
 * (+ time) widths. The song staff view uses staffText.layoutSystems, which
 * measures real widths, keeps bar kinds and balances the lines.
 */
export function toSystems(measures, width, headerFirst, headerRest = headerFirst) {
  const systems = [];
  let cur = null;
  for (const m of measures) {
    const w = measureWidth(m);
    if (!cur || cur.section !== m.section || (cur.w + w > cur.avail && cur.measures.length)) {
      cur = { section: m.section, measures: [], w: 0, avail: width - (systems.length ? headerRest : headerFirst) - 14 };
      systems.push(cur);
    }
    cur.measures.push(m);
    cur.w += w;
  }
  return systems;
}
