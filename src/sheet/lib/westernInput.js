// Western note entry: write a song as letter names (D4:q F#4:e …) and convert
// it to the app's canonical sargam lines, so playback, every view, printing,
// versions, sync and sheet files keep working from the sargam. Pure — no React.
//
// Text format (one editor line = one line of the song, like the sargam editor):
//   # Section name            starts a section
//   D4:q E F#:e G | A:h A     notes, "|" bar line ("||" final bar)
//   > ja - ne kya             lyrics for the line above: one per beat, "_" skips a beat
//
// A note is  <letter>[accidental][octave][:length][~]
//   letter      A–G
//   accidental  # sharp · b flat · n natural · x double sharp · bb double flat (♯ ♭ ♮ 𝄪 𝄫 too)
//   octave      0–8, scientific pitch: C4 = middle C; violin open strings G3 D4 A4 E5
//   length      w h q e s t = whole, half, quarter, eighth, 16th, 32nd · "." dotted ·
//               a tuplet digit 3 (5 6 7): e3 = triplet eighth
//   ~           tie into the next note (same pitch); a lone "~" ties the note before it
// The octave and the length carry over to the next notes until changed, so
// "D4:e E F# G" is four eighths. r = rest (r, r:h, r:q.). This accepts the
// staff strings of lib/staffText.js / data/course.js as they are
// ("F#4:q. E4:e r:h |", marks "A4:q:st,dn", chords "D4+A4:h", bars "|: :| |."),
// and like them pitches are absolute: F4 is F natural even in D major — the
// key signature only decides what the staff draws. Marks don't change the
// sargam except 8va (sounds an octave up) and mm=4 on a rest (4 bars' rest);
// a chord plays its top note; repeat signs are drawn as plain bar lines.
//
// Conversion to sargam
//   - one sargam beat = the time signature's beat (its bottom number): ♩ in
//     2/4 3/4 4/4 5/4, ♪ in 3/8 6/8 9/8 12/8 7/8 (as Silent Night in data/songs.js), 𝅗𝅥 in 2/2
//   - each beat becomes the shortest even split that holds every note start:
//     [S R] eighths, [S - - R] dotted eighth + 16th, [S R G] triplet, "-" holds
//     (ties and long notes), "_" rests
//   - swaras, komal/tivra and octave marks (' / ,) come from the pitch relative to Sa
//   - one Western bar = one sargam bar; a short first bar (a pickup) is padded
//     with leading rests so the downbeat lands on sam
//   - meter = the top number; taal: Keherwa for 2/4 4/4 2/2, Dadra for 3/4 3/8
//     6/8 9/8 12/8, Jhaptaal for 5/4, Rupak for 7/8
// Limits: one key and one time signature per song (no changes midway); no
// chords, grace notes or 64ths. Sargam can't tell D♯ from E♭, so the original
// text is kept with the song (sections[0].western) and re-opens exactly.

import { parseLine, toEvents, nameToMidi, SWARA_NAMES } from "./notation.js";
// Shared with the staff renderer: pitch items, lengths, key tables and the marks grammar.
import { LETTERS, PC, ALTER, MAJOR_KEYS as MAJOR, RELATIVE_MINOR as REL_MINOR, keyCount as sigCount, durOf, noteItem, parseStaff } from "./staffText.js";
import { spellSwara, chooseKey as chooseMajorKey, keyAlterations as altersFor } from "./staffConvert.js";

export { spellSwara };
export const TPQ = 3360; // ticks per quarter: divisible by 32nds, triplets and 5-, 6-, 7-tuplets
const ACC_IN = { "#": "#", "♯": "#", "##": "x", x: "x", "𝄪": "x", b: "b", "♭": "b", bb: "bb", "𝄫": "bb", n: "n", "♮": "n" };
const ACC_OUT = { 0: "", 1: "#", "-1": "b", 2: "x", "-2": "bb" };
const ACC_GLYPH = { "": "", n: "♮", "#": "♯", b: "♭", x: "𝄪", bb: "𝄫" };
const TUPLETS = new Set([2, 3, 4, 5, 6, 7]); // 2 / 4 = duplet / quadruplet (2 or 4 in the time of 3)
const VIOLIN_LOW = 55; // G3
const mod = (a, n) => ((a % n) + n) % n;
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const isPow2 = (k) => k > 0 && (k & (k - 1)) === 0;

// ---------------- time signatures ----------------

export const TIME_SIGS = ["4/4", "3/4", "2/4", "6/8", "3/8", "9/8", "12/8", "2/2", "5/4", "7/8"];

export function beatInfo(time = "4/4") {
  const t = time === "C" ? "4/4" : time === "C|" ? "2/2" : String(time);
  const m = /^\s*(\d{1,2})\s*\/\s*(2|4|8)\s*$/.exec(t);
  const num = m ? Math.max(1, +m[1]) : 4;
  const den = m ? +m[2] : 4;
  const beat = (TPQ * 4) / den;
  return {
    time: `${num}/${den}`, num, den, beat, bar: num * beat,
    unit: den === 8 ? "eighth" : den === 2 ? "half note" : "beat",
    units: den === 8 ? "eighths" : den === 2 ? "half notes" : "beats",
    glyph: den === 8 ? "♪" : den === 2 ? "𝅗𝅥" : "♩",
  };
}

/** The taal that carries a time signature (meter = its top number). */
export function taalForTime(time) {
  const { num } = beatInfo(time);
  if (num % 3 === 0) return "dadra";
  if (num === 5) return "jhaptaal";
  if (num === 7) return "rupak";
  return "keherwa";
}

/** Best guess of a time signature for a sargam song's beats per bar. */
export function timeForMeter(meter) {
  return { 2: "2/4", 3: "3/4", 4: "4/4", 5: "5/4", 6: "6/8", 7: "7/8", 9: "9/8", 12: "12/8" }[meter] || "4/4";
}

// ---------------- keys ----------------

const MINOR_TO_MAJOR = Object.fromEntries(Object.entries(REL_MINOR).map(([maj, min]) => [min, maj]));
export const MAJOR_KEYS = Object.keys(MAJOR); // C G D A E B F# C# F Bb Eb Ab Db Gb Cb
export const MINOR_KEYS = MAJOR_KEYS.map((k) => `${REL_MINOR[k]}m`);

export const prettyName = (n) => String(n).replace(/#/g, "♯").replace(/^([A-G])bb/, "$1𝄫").replace(/^([A-G])b/, "$1♭");
/** "G" → G, "Em" → G (same signature), unknown → C. */
export const majorOf = (key) => (key && key.endsWith("m") ? MINOR_TO_MAJOR[key.slice(0, -1)] || "C" : MAJOR[key] !== undefined ? key : "C");
export const keyCount = (key) => sigCount(majorOf(key));
export const keyLabel = (key) => (key && key.endsWith("m") ? `${prettyName(key.slice(0, -1))} minor` : `${prettyName(majorOf(key))} major`);
/** Letter → alteration (+1/−1/0) the key signature gives it. */
export const keyAlterations = (key) => altersFor(keyCount(key));
const pcOf = (name) => mod(PC[LETTERS.indexOf(name[0])] + (ALTER[name.slice(1)] || 0), 12);
/** The key's tonic as a pitch-class name ("Em" → "E", "Bb" → "Bb"). */
export const keyTonic = (key) => (key && key.endsWith("m") ? key.slice(0, -1) : majorOf(key));

/** Parse a song's free-text key ("F minor", "A♭ major", "Em") into a key name, or null. */
export function keyFromText(text) {
  const m = /^\s*([A-G])\s*(#|♯|b|♭)?\s*(m(?:in(?:or)?)?|maj(?:or)?)?\s*$/i.exec(String(text || ""));
  if (!m) return null;
  const tonic = m[1].toUpperCase() + (m[2] ? (m[2] === "♯" || m[2] === "#" ? "#" : "b") : "");
  const minor = m[3] && /^m(in|$)/i.test(m[3]) && !/^maj/i.test(m[3]);
  const key = minor ? `${tonic}m` : tonic;
  return (minor ? MINOR_KEYS.includes(key) : MAJOR_KEYS.includes(key)) ? key : null;
}

// ---------------- pitches ----------------

const pitch = (letter, acc, oct) => noteItem(letter, acc, oct);
export const noteName = (it) => `${it.letter}${ACC_GLYPH[it.acc] || ""}${it.oct}`;

/** Swara token for a MIDI note relative to Sa: S r R … with ' / , octave marks. */
export function midiToSwara(midi, saMidi) {
  const d = midi - saMidi;
  const o = Math.floor(d / 12);
  return SWARA_NAMES[mod(d, 12)] + (o > 0 ? "'".repeat(o) : ",".repeat(-o));
}

/** Spell any MIDI note with the fewest accidentals (sharps or flats as preferred). */
function spellMidi(midi, preferFlat = false) {
  const pc = mod(midi, 12);
  const oct = Math.floor(midi / 12) - 1;
  let li = PC.indexOf(pc);
  let acc = "";
  if (li < 0) { li = preferFlat ? PC.indexOf(pc + 1) : PC.indexOf(pc - 1); acc = preferFlat ? "b" : "#"; }
  return pitch(LETTERS[li], acc, oct);
}

// ---------------- lengths ----------------

const lenTicks = (base, dotted, tuplet) => Math.round(durOf(base, dotted, tuplet) * TPQ);
export const lenCode = (l) => `${l.base}${l.dotted ? "." : ""}${l.tuplet || ""}`;

const VULGAR = { "1/2": "½", "1/3": "⅓", "2/3": "⅔", "1/4": "¼", "3/4": "¾", "1/8": "⅛", "3/8": "⅜", "5/8": "⅝", "7/8": "⅞", "1/6": "⅙", "5/6": "⅚", "1/5": "⅕", "2/5": "⅖", "3/5": "⅗", "4/5": "⅘" };
/** 3½, ¾, 2 ⅝… — a tick count in units of `beat`. */
export function fmtBeats(ticks, beat) {
  const whole = Math.floor(ticks / beat);
  const rem = ticks - whole * beat;
  if (!rem) return String(whole);
  const g = gcd(rem, beat);
  const f = `${rem / g}/${beat / g}`;
  return `${whole || ""}${VULGAR[f] || `${whole ? " " : ""}${f}`}`;
}

// ---------------- parsing ----------------

const PITCH = "[A-Ga-g](?:##|#|♯|x|𝄪|bb|b|♭|𝄫|n|♮)?[0-9]?";
const PITCH_RE = /^([A-Ga-g])(##|#|♯|x|𝄪|bb|b|♭|𝄫|n|♮)?([0-9])?$/u;
// pitch[+pitch…] [:]length [.] [tuplet] [~] [:marks]
const NOTE_RE = new RegExp(`^(${PITCH}(?:\\+${PITCH})*)(?::?([whqest])(\\.)?(\\d)?)?(~)?(?::([^\\s|]*))?$`, "u");
const REST_RE = /^[rR](?::?([whqest])(\.)?(\d)?)?(?::([^\s|]*))?$/;
const TOKEN_RE = /:?\|+[:.\]]?|[^\s|]+/g;
const REPEAT_BARS = new Set(["|:", ":|", ":|:"]);
const BAR_KIND = { "||": "double", "|.": "final", "|]": "final", "|:": "start", ":|": "end", ":|:": "both" };
/** A bar line item for the staff (the same shape lib/staffText.js parseStaff gives). */
export const barItem = (kind) => (kind ? { type: "bar", kind, ...(kind === "double" ? { final: true } : {}) } : { type: "bar" });

/** Marks ("st,dn", "(", "f1", "8va", "mm=4"…) read by the staff format's own parser. → { marks } | { error } */
function readMarks(raw, tok) {
  if (!raw) return { marks: null };
  if (/^\d+$/.test(raw)) return { error: `“${tok}”: lengths are letters — w h q e s t (whole, half, quarter, eighth, 16th, 32nd)` };
  try {
    return { marks: parseStaff(`C4:q:${raw}`)[0].marks || null };
  } catch (e) {
    const bad = /"([^"]*)"/.exec(e.message)?.[1] || raw;
    return { error: `“${tok}”: “${bad}” isn't a mark — e.g. st ac te fe (articulation), dn up (bowing), f0–f4 (finger), ( ) slur, p mf f cr dim, tr, 8va` };
  }
}

function tokenError(tok) {
  if (/^x(:|$)/.test(tok)) return `“${tok}”: x is an unpitched (rhythm) note — write a pitch, or r for a rest`;
  if (/^[\[\]]|^[SRGmPDNrgdn]['’,]*$|^\[/.test(tok) && !/^[A-Ga-g]$/.test(tok)) return `“${tok}” looks like sargam — here, write letter names A–G (or switch to Sargam)`;
  if (/^[A-Ga-g](##|#|♯|x|bb|b|♭|n|♮)?\d?:?\d/.test(tok)) return `“${tok}”: lengths are letters — w h q e s t (whole, half, quarter, eighth, 16th, 32nd)`;
  if (/^[A-Ga-g]/.test(tok)) return `“${tok}” isn't a note — write letter, octave, length, e.g. F#4:q`;
  if (/^[H-Zh-z]/.test(tok)) return `“${tok}”: note letters run A to G (r = rest)`;
  return `“${tok}” isn't a note or a rest — e.g. F#4:q, r:q, |`;
}

/**
 * Parse Western text.
 * @param {string} text
 * @param {{ time?: string, key?: string }} [opts]
 * @returns {{ sections, bars, items, errors, warnings, hints, pickup, time }}
 *   items: Staff-ready notes/rests ({ type, letter, acc, oct, midi, pos, base, dotted, tuplet, dur, tie })
 *   plus source positions (from, to, octAt, lenAt), explicitOct/explicitLen and the sticky state after them.
 *   errors/warnings: { msg, from, to, ln, bar? } — ln is the 1-based editor line.
 */
export function parseWestern(text, opts = {}) {
  const T = beatInfo(opts.time);
  const src = String(text || "");
  const sections = [];
  const bars = [];
  const items = [];
  const errors = [];
  const warnings = [];
  const hints = [];
  let oct = 4;
  let len = { base: "q", dotted: false, tuplet: 0 };
  let offset = 0;
  let repeats = false;
  let startRepeat = null;
  const chords = [];

  src.split("\n").forEach((raw, ln) => {
    const lineFrom = offset;
    offset += raw.length + 1;
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (trimmed.startsWith("#")) { sections.push({ name: trimmed.replace(/^#+\s*/, "") || "Melody", lines: [] }); return; }
    if (!sections.length) sections.push({ name: "Melody", lines: [] });
    const sec = sections[sections.length - 1];
    if (trimmed.startsWith(">")) {
      const last = sec.lines[sec.lines.length - 1];
      if (last) last.lyrics = trimmed.replace(/^>\s*/, "");
      return;
    }
    const line = { bars: [], ln: ln + 1, from: lineFrom, to: lineFrom + raw.length, lyrics: "" };
    let bar = null;
    const closeBar = () => {
      if (bar && bar.items.length) { line.bars.push(bar); bars.push(bar); }
      bar = null;
    };
    for (const m of raw.matchAll(TOKEN_RE)) {
      const tok = m[0];
      const from = lineFrom + m.index;
      const to = from + tok.length;
      if (/^:?\|/.test(tok)) {
        if (REPEAT_BARS.has(tok)) repeats = true;
        if (bar) { bar.after = BAR_KIND[tok]; closeBar(); } else if (tok === "|:" || tok === ":|:") startRepeat = "start";
        continue;
      }
      if (tok === "~") {
        const prev = items[items.length - 1];
        if (prev?.type === "note") prev.tie = true;
        else errors.push({ msg: "“~” ties the note before it — there's no note there", from, to, ln: ln + 1 });
        continue;
      }
      let item = null;
      const n = NOTE_RE.exec(tok);
      const r = n ? null : REST_RE.exec(tok);
      if (n || r) {
        const [lb, ld, lt] = n ? [n[2], n[3], n[4]] : [r[1], r[2], r[3]];
        const marksRaw = (n ? n[6] : r[4]) || "";
        const { marks, error } = readMarks(marksRaw, tok);
        if (error) { errors.push({ msg: error, from, to, ln: ln + 1 }); continue; }
        if (lt && !TUPLETS.has(+lt)) { errors.push({ msg: `“${tok}”: tuplets can be 3 (triplets), 5, 6, 7 — or 2 / 4 (duplet / quadruplet in 6/8)`, from, to, ln: ln + 1 }); continue; }
        if (lb) len = { base: lb, dotted: !!ld, tuplet: lt ? +lt : 0 };
        const ticks = lenTicks(len.base, len.dotted, len.tuplet);
        const common = { ...len, ticks, dur: ticks / TPQ, from, to, ln: ln + 1, explicitLen: !!lb };
        if (n) {
          const heads = n[1].split("+").map((h) => PITCH_RE.exec(h));
          if (heads.some((h) => h[3] === "9")) { errors.push({ msg: `“${tok}”: octaves run 0–8 (C4 = middle C)`, from, to, ln: ln + 1 }); continue; }
          const ps = heads.map((h) => {
            if (h[3]) oct = +h[3];
            const acc = ACC_IN[h[2] || ""] || "";
            return { ...pitch(h[1].toUpperCase(), acc === "n" ? "" : acc, oct), natural: acc === "n" };
          });
          const h0 = heads[0];
          const head = h0[1] + (h0[2] || "");
          const top = ps.reduce((a, b) => (b.midi > a.midi ? b : a));
          item = {
            type: "note", ...top, ...common,
            tie: !!n[5], explicitOct: !!h0[3],
            octAt: from + head.length, lenAt: from + n[1].length,
            sound: top.midi + (marks?.["8va"] ? 12 : 0),
          };
          if (ps.length > 1) { item.chord = ps.filter((x) => x !== top); chords.push(item); }
        } else {
          item = { type: "rest", ...common, tie: false, lenAt: from + 1 };
          if (marks?.mm) { item.mm = marks.mm; item.ticks = item.mm * T.bar; item.dur = item.ticks / TPQ; }
        }
        if (marks) item.marks = marks;
        item.octAfter = oct;
      } else {
        errors.push({ msg: tokenError(tok), from, to, ln: ln + 1 });
        continue;
      }
      if (!bar) {
        bar = { items: [], ticks: 0, from, to, ln: ln + 1, num: 0, line, before: startRepeat || undefined };
        startRepeat = null;
      }
      if (item.mm) bar.mm = item.mm;
      item.id = items.length;
      item.inBar = bar;
      bar.items.push(item);
      bar.ticks += item.ticks;
      bar.to = to;
      items.push(item);
    }
    closeBar();
    if (line.bars.length) sec.lines.push(line);
  });

  const secs = sections.filter((s) => s.lines.length);

  // ---- bar lengths: every bar is full, except a pickup first bar and a short last bar ----
  let pickup = 0;
  bars.forEach((b, i) => {
    b.num = i + 1;
    if (b.ticks === T.bar || (b.mm && b.items.length === 1 && b.ticks === b.mm * T.bar)) return;
    const first = i === 0;
    const last = i === bars.length - 1;
    if (b.ticks < T.bar && (first || last)) {
      if (first && !last) pickup = T.bar - b.ticks;
      return;
    }
    const qty = (t) => `${fmtBeats(t, T.beat)} ${t > T.beat ? T.units : T.unit}`;
    const diff = Math.abs(T.bar - b.ticks);
    errors.push({
      msg: `Bar ${b.num} (line ${b.ln}) has ${qty(b.ticks)} in ${T.time} — ${qty(diff)} too ${b.ticks > T.bar ? "many" : "few"}`,
      from: b.from, to: b.to, ln: b.ln, bar: b.num,
    });
  });

  // ---- ties join two notes of the same pitch ----
  items.forEach((it, i) => {
    if (it.type !== "note" || !it.tie) return;
    const nx = items[i + 1];
    if (!nx) { warnings.push({ msg: `The tie on the last note (bar ${it.inBar.num}) has nothing to join`, from: it.from, to: it.to, ln: it.ln, bar: it.inBar.num }); return; }
    if (nx.type !== "note") errors.push({ msg: `Bar ${it.inBar.num}: a tie can't go into a rest`, from: it.from, to: nx.to, ln: it.ln, bar: it.inBar.num });
    else if (nx.midi !== it.midi) {
      errors.push({
        msg: `Bar ${it.inBar.num}: a tie joins two notes of the same pitch — ${noteName(it)} → ${noteName(nx)}. For different notes leave the ~ out`,
        from: it.from, to: nx.to, ln: it.ln, bar: it.inBar.num,
      });
    }
  });

  // ---- things sargam can't hold ----
  if (chords.length) {
    const c = chords[0];
    warnings.push({ msg: `Bar ${c.inBar.num}${chords.length > 1 ? ` (and ${chords.length - 1} more)` : ""}: sargam is one note at a time — a chord plays its top note, ${noteName(c)}`, from: c.from, to: c.to, ln: c.ln, bar: c.inBar.num });
  }
  if (repeats) hints.push("Repeat signs (|: :|) are drawn as plain bar lines and the sargam plays the bars once — write the repeat out to hear it twice.");

  // ---- gentle hints: range, and naturals that fight the key signature ----
  const low = items.find((it) => it.type === "note" && (it.sound ?? it.midi) < VIOLIN_LOW);
  if (low) warnings.push({ msg: `${noteName(low)} (bar ${low.inBar.num}) is below G3, the violin's lowest note`, from: low.from, to: low.to, ln: low.ln, bar: low.inBar.num });
  if (opts.key) {
    const alt = keyAlterations(opts.key);
    const plain = {};
    const agree = {};
    for (const it of items) {
      if (it.type !== "note" || !alt[it.letter]) continue;
      const a = ALTER[it.acc] || 0;
      if (a === alt[it.letter]) agree[it.letter] = (agree[it.letter] || 0) + 1;
      else if (a === 0 && !it.natural) plain[it.letter] = (plain[it.letter] || 0) + 1;
    }
    for (const [l, n] of Object.entries(plain)) {
      if (n < 2 || agree[l]) continue;
      const sign = alt[l] > 0 ? "#" : "b";
      hints.push(`In ${keyLabel(opts.key)} every ${l} is ${alt[l] > 0 ? "sharp" : "flat"}, but you wrote a plain ${l} ${n}× — pitches sound exactly as typed, so write ${l}${sign} (or ${l}n if you really mean ♮), or pick another key.`);
    }
  }

  return { sections: secs, bars, items, errors, warnings, hints, pickup, time: T };
}

// ---------------- Western → sargam ----------------

/**
 * Convert parsed Western text to sargam sections relative to Sa.
 * Every note item gets `head` = the sargam cell key of its onset (lib/notation.js
 * toEvents cells), so the staff can highlight along with playback.
 * @returns {{ sections: Array<{name, lines, lyrics?}>, measures, meter }}
 */
export function westernToSargam(parsed, sa) {
  const saMidi = nameToMidi(sa);
  const T = parsed.time;
  const B = T.beat;

  // Sounding events (ties merged) on one absolute tick timeline; bars get their start and beat count.
  const events = [];
  let open = null;
  let t = 0;
  parsed.bars.forEach((bar, i) => {
    const lead = i === 0 ? parsed.pickup : 0;
    bar.at = t;
    bar.lead = lead;
    bar.beats = Math.max(1, Math.ceil((lead + bar.ticks) / B));
    let x = t + lead;
    for (const it of bar.items) {
      if (it.type === "note") {
        const midi = it.sound ?? it.midi;
        if (open && open.tieOpen && open.midi === midi) { open.end = x + it.ticks; open.items.push(it); }
        else { open = { start: x, end: x + it.ticks, midi, items: [it] }; events.push(open); }
        open.tieOpen = it.tie;
      } else open = null;
      x += it.ticks;
    }
    t += bar.beats * B;
  });

  let flatLine = 0;
  let ev0 = 0;
  const measures = [];
  const sections = parsed.sections.map((sec, si) => {
    const lyrics = [];
    const lines = sec.lines.map((line) => {
      const li = flatLine++;
      const barStrs = line.bars.map((bar, bi) => {
        const beats = [];
        for (let k = 0; k < bar.beats; k++) {
          const ws = bar.at + k * B;
          const we = ws + B;
          while (ev0 < events.length && events[ev0].end <= ws) ev0++;
          const evs = [];
          for (let j = ev0; j < events.length && events[j].start < we; j++) if (events[j].end > ws) evs.push(events[j]);
          let g = B;
          for (const e of evs) {
            if (e.start > ws) g = gcd(g, e.start - ws);
            if (e.end < we) g = gcd(g, e.end - ws);
          }
          const n = B / g;
          const slots = [];
          for (let s = 0; s < n; s++) {
            const at = ws + s * g;
            const e = evs.find((x) => x.start <= at && at < x.end);
            if (!e) slots.push("_");
            else if (e.start === at) {
              slots.push(midiToSwara(e.midi, saMidi));
              const head = `${li}:${bi}:${k}:${s}`;
              for (const it of e.items) it.head = head;
            } else slots.push("-");
          }
          beats.push(n === 1 ? slots[0] : `[${slots.join(" ")}]`);
        }
        measures.push({ items: bar.items, start: bar.at / B, len: bar.beats, line: li, section: si, num: bar.num, before: bar.before, after: bar.after });
        return beats.join(" ");
      });
      let ly = line.lyrics;
      if (ly && li === 0 && parsed.pickup >= B) ly = `${"_ ".repeat(Math.floor(parsed.pickup / B))}${ly}`;
      lyrics.push(ly || "");
      return barStrs.join(" | ");
    });
    return lyrics.some(Boolean) ? { name: sec.name, lines, lyrics } : { name: sec.name, lines };
  });
  return { sections, measures, meter: T.num };
}

/**
 * One-stop conversion of a Western source { text, key, time } for a Sa.
 * ok = no errors (safe to save).
 */
export function convertWestern(src, sa) {
  const parsed = parseWestern(src?.text, { time: src?.time, key: src?.key });
  let out = { sections: [], measures: [], meter: parsed.time.num };
  try { out = westernToSargam(parsed, sa); } catch (e) { parsed.errors.push({ msg: e.message, from: 0, to: 0, ln: 1 }); }
  return { ...parsed, ...out, ok: parsed.errors.length === 0 };
}

/** Sections carrying their Western source (kept on the first section so every store/sync/file path keeps it). */
export function attachWestern(sections, src, sa) {
  if (!sections.length) return sections;
  const [first, ...rest] = sections;
  return [{ ...first, western: { text: src.text, key: src.key, time: beatInfo(src.time).time, sa } }, ...rest];
}
export const westernOf = (sections) => sections?.[0]?.western || null;

/**
 * Staff measures straight from the Western source (exact spelling, real time
 * signature, true pickup), shaped like lib/staffConvert.js sargamToStaff's
 * result so a song view can use it in place of the sargam conversion.
 */
export function westernToStaff(src, sa) {
  const c = convertWestern(src, sa);
  return { keySig: majorOf(src.key), time: c.time.time, measures: c.measures, totalBeats: c.measures.reduce((a, m) => a + m.len, 0), errors: c.errors };
}

// ---------------- sargam → Western (best effort) ----------------

const LADDER = [[4, "w", false], [3, "h", true], [2, "h", false], [1.5, "q", true], [1, "q", false], [0.75, "e", true], [0.5, "e", false], [0.375, "s", true], [0.25, "s", false], [0.125, "t", false]]
  .map(([q, base, dotted]) => [q * TPQ, base, dotted]);

/** Split [a, b) ticks of a bar into standard lengths: long values start on a beat, short ones stay inside their beat. */
function decompose(a, b, B) {
  const out = [];
  let x = a;
  let guard = 0;
  while (b - x > 0 && guard++ < 128) {
    const r = b - x;
    const frac = x % B;
    let pick = LADDER.find(([d, , dotted]) => {
      if (d > r) return false;
      if (d >= B) return frac === 0;
      if (frac + d > B) return false;
      return frac % (dotted ? d / 3 : d) === 0;
    });
    if (!pick) pick = LADDER.find(([d]) => d <= r) || [r, "t", false];
    out.push({ ticks: pick[0], base: pick[1], dotted: pick[2], tuplet: 0 });
    x += pick[0];
  }
  return out;
}

/** m units of a beat split in k (k not a power of two) as tuplet values. */
function tupletValues(m, k, B) {
  const whole = LADDER.find(([d]) => d === B);
  if (m === k && whole) return [{ ticks: B, base: whole[1], dotted: whole[2], tuplet: 0 }];
  let p = 1;
  while (p * 2 < k) p *= 2;
  const v = LADDER.find(([d]) => d === (m * B) / p);
  if (v && TUPLETS.has(k)) return [{ ticks: Math.round((m * B) / k), base: v[1], dotted: v[2], tuplet: k }];
  const unit = LADDER.find(([d]) => d === B / p) || LADDER[LADDER.length - 1];
  return Array.from({ length: m }, () => ({ ticks: Math.round(B / k), base: unit[1], dotted: false, tuplet: TUPLETS.has(k) ? k : 0 }));
}

/** Key signature agreeing with most spelled notes (staffConvert), named as the minor key when Sa is its relative minor. */
export function chooseKey(spelled, saName) {
  const major = chooseMajorKey(spelled, saName);
  const saPc = mod(nameToMidi(saName), 12);
  const minor = REL_MINOR[major];
  return pcOf(major) !== saPc && minor && pcOf(minor) === saPc ? `${minor}m` : major;
}

/**
 * Best-effort Western text for sargam sections (for switching a sargam sheet to
 * Western mode). Spelling follows the scale degree from Sa; one sargam bar
 * becomes one bar (a bar that is a whole number of time-signature bars is split).
 * @returns {{ text, key, time }}
 */
export function sargamToWestern(sections, { sa, meter, key, time } = {}) {
  const lines = sections.flatMap((s) => s.lines.map((l) => parseLine(l)));
  const { events } = toEvents(lines);
  const lens = lines.flatMap((l) => l.bars.map((b) => b.length));
  const counts = {};
  for (const l of lens) counts[l] = (counts[l] || 0) + 1;
  const common = +(Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || 4);
  const T = beatInfo(time || timeForMeter(meter || common));
  const B = T.beat;
  const spelled = events.map((e) => ({ ...spellSwara(e.idx, e.oct, sa), weight: e.dur, ev: e }));
  const k = key || chooseKey(spelled, sa);
  const beatK = lines.flatMap((l) => l.bars.flatMap((b) => b.map((beat) => beat.parts.length)));
  const toTicks = (beats) => Math.round(beats * B);
  const hasLyrics = sections.some((s) => s.lyrics?.some(Boolean));

  let firstBar = true;
  const emitBar = (bs, n, st) => {
    const be = bs + n;
    const pieces = [];
    let cursor = bs;
    for (const sp of spelled) {
      const e = sp.ev;
      const a = Math.max(e.t, bs);
      const b = Math.min(e.t + e.dur, be);
      if (b - a < 1e-6) continue;
      if (a - cursor > 1e-6) pieces.push({ rest: true, a: cursor, b: a });
      pieces.push({ rest: false, a, b, sp, endsHere: e.t + e.dur <= be + 1e-6 });
      cursor = b;
    }
    if (be - cursor > 1e-6) pieces.push({ rest: true, a: cursor, b: be });
    // A first bar that opens with rests is really a pickup: drop the rests (the converter pads them back).
    if (firstBar && !hasLyrics && lens.length > 1 && pieces.length > 1 && pieces[0].rest) pieces.shift();
    firstBar = false;
    const toks = [];
    for (const pc of pieces) {
      const a = toTicks(pc.a - bs);
      const b = toTicks(pc.b - bs);
      const segs = [];
      let x = a;
      while (b - x > 0) {
        const j = Math.floor(x / B);
        const kk = beatK[bs + j] || 1;
        if (!isPow2(kk)) {
          const end = Math.min(b, (j + 1) * B);
          segs.push(...tupletValues(Math.max(1, Math.round(((end - x) * kk) / B)), kk, B));
          x = end;
        } else {
          let end = b;
          for (let bb = j + 1; bb * B < b; bb++) if (!isPow2(beatK[bs + bb] || 1)) { end = bb * B; break; }
          segs.push(...decompose(x, end, B));
          x = end;
        }
      }
      segs.forEach((sg, i) => {
        const code = lenCode(sg);
        const len = code !== st.code ? `:${code}` : "";
        st.code = code;
        if (pc.rest) { toks.push(`r${len}`); return; }
        const { letter, acc, oct } = pc.sp;
        const o = oct !== st.oct ? String(oct) : "";
        st.oct = oct;
        const tie = i < segs.length - 1 || !pc.endsHere ? "~" : "";
        toks.push(`${letter}${acc}${o}${len}${tie}`);
      });
    }
    return toks.join(" ");
  };

  const out = [];
  let beat = 0;
  let li = 0;
  sections.forEach((sec) => {
    if (out.length) out.push("");
    out.push(`# ${sec.name || "Melody"}`);
    sec.lines.forEach((_, i) => {
      const line = lines[li++];
      const st = { oct: null, code: null };
      const parts = [];
      for (const bar of line.bars) {
        const n = bar.length;
        const chunk = n > T.num && n % T.num === 0 ? T.num : n;
        for (let s = 0; s < n; s += chunk) parts.push(emitBar(beat + s, Math.min(chunk, n - s), st));
        beat += n;
      }
      out.push(parts.filter(Boolean).join(" | "));
      if (sec.lyrics?.[i]) out.push(`> ${sec.lyrics[i]}`);
    });
  });
  return { text: `${out.join("\n")}\n`, key: k, time: T.time };
}

// ---------------- transposition ----------------

function movePitch(p, steps, semis) {
  const li = LETTERS.indexOf(p.letter) + steps;
  const letter = LETTERS[mod(li, 7)];
  const oct = p.oct + Math.floor(li / 7);
  const midi = p.midi + semis;
  const alter = midi - ((oct + 1) * 12 + PC[LETTERS.indexOf(letter)]);
  if (Math.abs(alter) <= 2) return pitch(letter, ACC_OUT[alter], oct);
  return spellMidi(midi, semis < 0);
}

function moveKey(key, steps, semis) {
  const minor = key.endsWith("m");
  const tonic = keyTonic(key);
  const p = movePitch(pitch(tonic[0], tonic.slice(1), 4), steps, semis);
  const name = `${p.letter}${p.acc}`;
  const valid = minor ? MINOR_KEYS.map((x) => x.slice(0, -1)) : MAJOR_KEYS;
  if (valid.includes(name)) return minor ? `${name}m` : name;
  const pc = mod(p.midi, 12);
  const alt = valid.filter((v) => pcOf(v) === pc).sort((a, b) => a.length - b.length)[0];
  return alt ? (minor ? `${alt}m` : alt) : key;
}

/**
 * The same music moved from one Sa to another (the song's Sa changed since it
 * was written): letters move by the Sa interval, spelling kept; durations,
 * bars, lyrics and layout are left exactly as typed.
 */
export function transposeWestern(src, fromSa, toSa) {
  const a = /^([A-G])(#|b)?(-?\d)$/.exec(fromSa || "");
  const b = /^([A-G])(#|b)?(-?\d)$/.exec(toSa || "");
  if (!src || !a || !b) return src;
  const semis = nameToMidi(toSa) - nameToMidi(fromSa);
  const steps = LETTERS.indexOf(b[1]) + 7 * +b[3] - (LETTERS.indexOf(a[1]) + 7 * +a[3]);
  if (!semis && !steps) return { ...src, sa: toSa };
  const parsed = parseWestern(src.text, { time: src.time });
  const edits = [];
  let lastOct = 4;
  for (const it of parsed.items) {
    if (it.type !== "note") continue;
    const p = movePitch(it, steps, semis);
    edits.push({ from: it.from, to: it.lenAt, ins: `${p.letter}${p.acc}${it.explicitOct || p.oct !== lastOct ? p.oct : ""}` });
    lastOct = p.oct;
  }
  let text = src.text;
  for (const e of edits.reverse()) text = text.slice(0, e.from) + e.ins + text.slice(e.to);
  return { ...src, text, key: moveKey(src.key || "C", steps, semis), sa: toSa };
}

// Sa names as the Sa picker spells them.
const SA_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

/**
 * A Sa for a key: its tonic, in octave 4 unless the tune clearly sits an octave
 * lower/higher (more of its notes in that middle saptak by a good margin).
 */
export function saForKey(key, items = []) {
  const pc = pcOf(keyTonic(key));
  const notes = items.filter((it) => it.type === "note");
  const inside = (o) => notes.reduce((n, it) => n + (it.midi >= (o + 1) * 12 + pc && it.midi < (o + 2) * 12 + pc ? 1 : 0), 0);
  const base = inside(4);
  let oct = 4;
  let best = base;
  for (const o of [3, 5]) {
    const n = inside(o);
    if (n > best && n >= base + Math.max(2, notes.length / 4)) { oct = o; best = n; }
  }
  return `${SA_NAMES[pc]}${oct}`;
}

// ---------------- editing helpers (the tap palette) ----------------

/** Sticky octave/length at a caret and the items around it. */
export function caretInfo(text, pos, opts = {}) {
  const p = parseWestern(text, opts);
  let prev = null;
  let prevNote = null;
  let next = null;
  for (const it of p.items) {
    if (it.from < pos) { prev = it; if (it.type === "note") prevNote = it; } else { next = it; break; }
  }
  return {
    parsed: p, prev, prevNote, next,
    oct: prev ? prev.octAfter : 4,
    len: prev ? { base: prev.base, dotted: prev.dotted, tuplet: prev.tuplet } : { base: "q", dotted: false, tuplet: 0 },
    item: p.items.find((it) => it.from <= pos && pos <= it.to) || prev,
  };
}

/** After an edit, the first note/rest that followed it keeps its octave and length (sticky values made explicit). */
function keepFollowing(before, after, oldAt, newAt, opts) {
  const old = parseWestern(before, opts).items.filter((i) => i.from >= oldAt);
  if (!old.length) return after;
  const shift = newAt - oldAt;
  const now = parseWestern(after, opts).items;
  const same = (o) => now.find((i) => i.from === o.from + shift && i.type === o.type);
  const edits = [];
  const n0 = same(old[0]);
  if (n0 && !n0.explicitLen && lenCode(n0) !== lenCode(old[0])) edits.push({ at: n0.lenAt, ins: `:${lenCode(old[0])}` });
  const firstNote = old.find((i) => i.type === "note");
  const n1 = firstNote && same(firstNote);
  if (n1 && !n1.explicitOct && n1.oct !== firstNote.oct) edits.push({ at: n1.octAt, ins: String(firstNote.oct) });
  let text = after;
  for (const e of edits.sort((x, y) => y.at - x.at)) text = text.slice(0, e.at) + e.ins + text.slice(e.at);
  return text;
}

const spaced = (text, a, b, ins) => {
  const before = text.slice(0, a);
  const after = text.slice(b);
  const pre = !before || /\s$/.test(before) ? "" : " ";
  const post = !after || /^\s/.test(after) ? "" : " ";
  return { text: before + pre + ins + post + after, caret: a + pre.length + ins.length, end: a + pre.length + ins.length + post.length };
};

/**
 * Where a palette note/rest goes: a caret on a "# section" or "> lyrics" line
 * moves to the start of the note line below it, or to a fresh line after it.
 * @returns {{ text, at, end }} (text gains a newline when a fresh line is needed)
 */
function noteSpot(text, at, end) {
  const ls = text.lastIndexOf("\n", at - 1) + 1;
  let le = text.indexOf("\n", at);
  if (le < 0) le = text.length;
  if (!/^\s*[#>]/.test(text.slice(ls, le))) return { text, at, end };
  let ns = le + 1;
  while (ns <= text.length) {
    let ne = text.indexOf("\n", ns);
    if (ne < 0) ne = text.length;
    const ln = text.slice(ns, ne).trim();
    if (ln && !/^[#>]/.test(ln)) return { text, at: ns, end: ns, lineStart: true };
    if (ln.startsWith("#") || ne === text.length) break;
    ns = ne + 1;
  }
  return { text: `${text.slice(0, le)}\n${text.slice(le)}`, at: le + 1, end: le + 1 };
}

/** Move a caret that sits inside a token to the token's end. */
function tokenEnd(text, pos) {
  let p = pos;
  while (p < text.length && /[^\s|]/.test(text[p]) && p > 0 && /[^\s|]/.test(text[p - 1])) p++;
  return p;
}

/**
 * Insert a note at the caret: the octave nearest the note before it (or Sa when
 * there is none), written only when it changes; the length written only when it
 * differs from the one in force. Following notes keep their octave/length.
 * @param {{ letter, acc?, len: {base,dotted,tuplet}, sa?, time? }} n
 */
/** The note a palette letter is measured from: the note before the caret, else Sa. */
export function octaveRef(prevNote, sa) {
  if (prevNote) return { letter: prevNote.letter, oct: prevNote.oct };
  const m = /^([A-G])(#|b)?(\d)$/.exec(sa || "");
  return m ? { letter: m[1], oct: +m[3] } : { letter: "D", oct: 4 };
}

/** Octave that puts `letter` nearest (on the staff) to `ref` { letter, oct }. */
export function nearestOctave(letter, ref) {
  const li = LETTERS.indexOf(letter);
  const refStep = LETTERS.indexOf(ref.letter) + 7 * ref.oct;
  let oct = ref.oct;
  for (const o of [ref.oct - 1, ref.oct + 1]) if (Math.abs(li + 7 * o - refStep) < Math.abs(li + 7 * oct - refStep)) oct = o;
  return Math.max(0, Math.min(8, oct));
}

export function insertNote(text0, selStart, selEnd = selStart, n = {}) {
  const { text, at, end } = noteSpot(text0, selStart === selEnd ? tokenEnd(text0, selStart) : selStart, selStart === selEnd ? null : selEnd);
  const c = caretInfo(text, at, { time: n.time });
  const oct = nearestOctave(n.letter, octaveRef(c.prevNote, n.sa));
  const code = lenCode(n.len);
  const first = !c.prev; // the very first note spells out its octave and length
  const tok = `${n.letter}${n.acc || ""}${first || oct !== c.oct ? oct : ""}${first || code !== lenCode(c.len) ? `:${code}` : ""}`;
  const r = spaced(text, at, end ?? at, tok);
  return { text: keepFollowing(text, r.text, end ?? at, r.end, { time: n.time }), caret: r.caret };
}

/** Insert a rest (length written only when it changes). */
export function insertRest(text0, selStart, selEnd = selStart, { len, time } = {}) {
  const { text, at, end } = noteSpot(text0, selStart === selEnd ? tokenEnd(text0, selStart) : selStart, selStart === selEnd ? null : selEnd);
  const c = caretInfo(text, at, { time });
  const code = lenCode(len);
  const r = spaced(text, at, end ?? at, `r${!c.prev || code !== lenCode(c.len) ? `:${code}` : ""}`);
  return { text: keepFollowing(text, r.text, end ?? at, r.end, { time }), caret: r.caret };
}

/** Insert plain text (bar line, newline, "# ", "> ") at the caret, spaced from its neighbours. */
export function insertText(text, selStart, selEnd = selStart, ins = "") {
  if (ins === "# " || ins === "> ") {
    // a section / lyrics line goes on its own line, after the caret's line
    let at = text.indexOf("\n", selEnd);
    if (at < 0) at = text.length;
    const lineStart = text.lastIndexOf("\n", at - 1) + 1;
    const blank = !text.slice(lineStart, at).trim();
    const before = blank ? text.slice(0, lineStart) : `${text.slice(0, at)}\n`;
    return { text: before + ins + text.slice(at), caret: before.length + ins.length };
  }
  const at = selStart === selEnd ? tokenEnd(text, selStart) : selStart;
  const end = selStart === selEnd ? at : selEnd;
  if (ins === "\n") {
    const before = text.slice(0, at).replace(/[ \t]+$/, "");
    return { text: `${before}\n${text.slice(end).replace(/^[ \t]+/, "")}`, caret: before.length + 1 };
  }
  const r = spaced(text, at, end, ins);
  return { text: r.text, caret: r.end };
}

function rewriteNote(text, it, head, tail) {
  // head: letter+acc+oct part, tail: the rest of the token (length, tie)
  return text.slice(0, it.from) + head + tail + text.slice(it.to);
}
const tokenParts = (text, it) => {
  const tok = text.slice(it.from, it.to);
  const h = /^([A-Ga-g])(##|#|♯|x|𝄪|bb|b|♭|𝄫|n|♮)?([0-9])?/u.exec(tok);
  return { letter: h[1], acc: h[2] || "", oct: h[3] || "", rest: tok.slice(h[0].length) };
};

/** Set (or toggle off) the accidental of the note before the caret: "#", "b" or "n" (natural = no sign). */
export function setAccidental(text, caret, acc, opts = {}) {
  const c = caretInfo(text, caret, opts);
  const it = c.item?.type === "note" ? c.item : c.prevNote;
  if (!it) return { text, caret };
  const p = tokenParts(text, it);
  const cur = ACC_IN[p.acc] || "";
  const nextAcc = acc === "n" ? "" : cur === acc ? "" : acc;
  const head = `${p.letter}${nextAcc}${p.oct}`;
  const next = rewriteNote(text, it, head, p.rest);
  const delta = next.length - text.length;
  return { text: next, caret: caret >= it.to ? caret + delta : it.from + head.length + p.rest.length };
}

/** Toggle a tie on the note before the caret. */
export function toggleTie(text, caret, opts = {}) {
  const c = caretInfo(text, caret, opts);
  const it = c.item?.type === "note" ? c.item : c.prevNote;
  if (!it) return { text, caret };
  const tok = text.slice(it.from, it.to);
  const nextTok = tok.endsWith("~") ? tok.slice(0, -1) : `${tok}~`;
  const next = text.slice(0, it.from) + nextTok + text.slice(it.to);
  return { text: next, caret: caret >= it.to ? caret + nextTok.length - tok.length : it.from + nextTok.length };
}

/** Move the note before the caret an octave up (+1) or down (−1); later notes keep their octave. */
export function shiftOctave(text, caret, dir, opts = {}) {
  const c = caretInfo(text, caret, opts);
  const it = c.item?.type === "note" ? c.item : c.prevNote;
  if (!it) return { text, caret };
  const oct = Math.max(0, Math.min(8, it.oct + dir));
  if (oct === it.oct) return { text, caret };
  const p = tokenParts(text, it);
  const head = `${p.letter}${p.acc}${oct}`;
  const next = rewriteNote(text, it, head, p.rest);
  const delta = next.length - text.length;
  const fixed = keepFollowing(text, next, it.to, it.to + delta, opts);
  return { text: fixed, caret: caret >= it.to ? caret + delta : it.from + head.length + p.rest.length };
}

/** Delete the token before the caret (note, rest, bar line…); later notes keep their octave/length. */
export function deleteBack(text, selStart, selEnd = selStart, opts = {}) {
  if (selStart !== selEnd) {
    const next = text.slice(0, selStart) + text.slice(selEnd);
    return { text: keepFollowing(text, next, selEnd, selStart, opts), caret: selStart };
  }
  const at = tokenEnd(text, selStart);
  let a = at;
  while (a > 0 && /[ \t]/.test(text[a - 1])) a--;
  if (a > 0 && text[a - 1] === "\n") return { text: text.slice(0, a - 1) + text.slice(at), caret: a - 1 };
  let s = a;
  if (text[s - 1] === "|") while (s > 0 && text[s - 1] === "|") s--;
  else while (s > 0 && /[^\s|]/.test(text[s - 1])) s--;
  if (s === at) return { text, caret: selStart };
  let e = at;
  if (s > 0 && text[s - 1] === " ") s--; // take one separating space along
  else if (text[e] === " ") e++;
  const next = text.slice(0, s) + text.slice(e);
  return { text: keepFollowing(text, next, e, s, opts), caret: s };
}
