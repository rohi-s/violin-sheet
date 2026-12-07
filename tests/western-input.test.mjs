// Western note entry (lib/westernInput.js): parsing, bar checks, conversion to
// sargam, the reverse conversion, transposition and the tap-palette edits.
import {
  parseWestern, convertWestern, westernToStaff, sargamToWestern, transposeWestern, attachWestern, westernOf,
  beatInfo, taalForTime, timeForMeter, saForKey, keyFromText, keyLabel, majorOf, fmtBeats, chooseKey, spellSwara,
  insertNote, insertRest, insertText, setAccidental, toggleTie, shiftOctave, deleteBack, caretInfo,
} from "../src/sheet/lib/westernInput.js";
import { parseLine, toEvents } from "../src/sheet/lib/notation.js";
import { sargamToStaff } from "../src/sheet/lib/staffConvert.js";
import { SONGS } from "../src/sheet/data/songs.js";
import { EXERCISES } from "../src/sheet/data/exercises.js";
import { COURSE } from "../src/sheet/data/course.js";

let failures = 0;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name} ${cond ? "" : detail}`);
  if (!cond) failures++;
};
const lines = (text, sa = "D4", time = "4/4", key = "D") => convertWestern({ text, time, key }, sa).sections.flatMap((s) => s.lines);
const line = (...a) => lines(...a)[0];
const msgs = (r) => r.errors.map((e) => e.msg);

// ---------- parsing ----------
{
  const p = parseWestern("D4:q E4:e F#4:e r:q |", { time: "4/4" });
  check("staff-string format parses", p.items.length === 4 && p.errors.length === 0, msgs(p).join());
  check("…pitches and lengths", p.items.map((i) => (i.type === "rest" ? `r${i.base}` : `${i.letter}${i.acc}${i.oct}${i.base}`)).join(" ") === "D4q E4e F#4e rq");
  const q = parseWestern("D4:e E F# G | A:h B", { time: "4/4" });
  check("octave and length carry over", q.items.map((i) => `${i.letter}${i.acc}${i.oct}:${i.base}`).join(" ") === "D4:e E4:e F#4:e G4:e A4:h B4:h");
  const acc = parseWestern("C#4 Db Eb En F♯ G♭ A𝄪 Bbb Cx5 bb4 eb", {}).items;
  check("accidentals: # b n ♯ ♭ 𝄪 x bb, lowercase letters",
    acc.map((i) => i.midi).join(" ") === "61 61 63 64 66 66 71 69 74 70 63", acc.map((i) => i.midi).join(" "));
  check("n is a natural, F4 is F natural even in D major", parseWestern("F4 Fn4", { key: "D" }).items.every((i) => i.midi === 65 && i.acc === ""));
  check("shorthand without the colon", parseWestern("D4q E4e. F#s3", {}).items.map((i) => `${i.base}${i.dotted ? "." : ""}${i.tuplet || ""}`).join(" ") === "q e. s3");
  const t = parseWestern("A4:h~ A:q B~ ~ | B:q", {});
  check("tie as suffix and as a lone ~", t.items[0].tie && !t.items[1].tie && t.items[2].tie && t.errors.length === 0, msgs(t).join());
  check("rest r / R with length", parseWestern("r:h. R:q", { time: "4/4" }).items.every((i) => i.type === "rest"));
  check("bar line glued to notes", parseWestern("D4 E F G|A B C#5 D", {}).bars.length === 2);
  const sec = parseWestern("# A\nD4 E F# G\n> ja ne kya re\n\n# B\nA4:w", {});
  check("sections and lyrics", sec.sections.length === 2 && sec.sections[0].lines[0].lyrics === "ja ne kya re" && sec.sections[1].name === "B");
  check("every course staff string parses cleanly", COURSE.flatMap((c) => JSON.stringify(c).match(/"notes":"[^"]*"/g) || [])
    .map((m) => m.slice(9, -1)).every((s) => parseWestern(s, { time: "4/4" }).errors.filter((e) => !/^Bar/.test(e.msg)).length === 0));
}

// ---------- the extended staff format (lib/staffText.js): marks, chords, repeats, duplets ----------
{
  const p = parseWestern("|: D4:q:(,dn E4:q:) F#4:q:st,up G4:q:f3 :| A4:h:fe r:h |.", { time: "4/4" });
  check("marks, repeat and final bar lines parse", p.errors.length === 0 && p.bars.length === 2, msgs(p).join());
  check("…marks come from the staff parser", p.items[0].marks?.slurStart === 1 && p.items[0].marks?.dn && p.items[3].marks?.finger === "3");
  check("…bar line kinds are kept", p.bars[0].before === "start" && p.bars[0].after === "end" && p.bars[1].after === "final");
  check("…repeats get a hint", p.hints.some((h) => /Repeat signs/.test(h)));
  const ch = convertWestern({ text: "D4+A4:h F#4+D5:h", time: "4/4", key: "D" }, "D4");
  check("a chord plays its top note in sargam (with a warning)", ch.sections[0].lines[0] === "P - S' -" && /one note at a time/.test(ch.warnings[0]?.msg || ""), ch.sections[0].lines[0]);
  check("8va (per marked note) sounds an octave up", line("G5:q:8va A5:q:8va B5 C#6") === "m'' P'' D' N'", line("G5:q:8va A5:q:8va B5 C#6"));
  check("multi-bar rest mm=2 fills two bars", lines("D4:w | r:w:mm=2 | D4:w")[0] === "S - - - | _ _ _ _ _ _ _ _ | S - - -" && parseWestern("D4:w | r:w:mm=2 | D4:w").errors.length === 0, lines("D4:w | r:w:mm=2 | D4:w")[0]);
  check("duplets in 6/8 (2 in the time of 3)", line("A4:e2 B C#5:q. | D5:h.", "D4", "6/8") === "P [- D] - N - - | S' - - - - -", line("A4:e2 B C#5:q. | D5:h.", "D4", "6/8"));
}

// ---------- errors, located ----------
{
  const text = "D4:q E F# G | A:q B C#5 D E:e | D";
  const p = parseWestern(text, { time: "4/4" });
  check("bar 2 has 4½ beats in 4/4", msgs(p)[0] === "Bar 2 (line 1) has 4½ beats in 4/4 — ½ beat too many", msgs(p).join());
  check("…error points at the bar's text", text.slice(p.errors[0].from, p.errors[0].to) === "A:q B C#5 D E:e");
  const p2 = parseWestern("D4:q E | F# G A B | A:h", { time: "4/4" });
  check("pickup first bar and short last bar are fine", p2.errors.length === 0 && p2.pickup === beatInfo("4/4").beat * 2, msgs(p2).join());
  const p3 = parseWestern("D4:q E F# G | A:q B | A:w | D", { time: "4/4" });
  check("short bar in the middle", msgs(p3)[0] === "Bar 2 (line 1) has 2 beats in 4/4 — 2 beats too few");
  const p4 = parseWestern("A4:e B C D:q. | E:q. F#:q. G:e | A:q.", { time: "6/8" });
  check("6/8 counts eighths", msgs(p4)[0] === "Bar 2 (line 1) has 7 eighths in 6/8 — 1 eighth too many", msgs(p4).join());
  const p5 = parseWestern("D4:q. E:e F#:q. G:e | A:q. A:q. A:q", { time: "3/4" });
  check("3/4 overfull with dots", msgs(p5)[0] === "Bar 1 (line 1) has 4 beats in 3/4 — 1 beat too many", msgs(p5).join());
  const bad = parseWestern("D4:q X5 S R G4:4 C#9 E:e9 F:q~ G A4:q:zz", {});
  const m = msgs(bad).join(" / ");
  check("unknown letter", /“X5”: note letters run A to G/.test(m), m);
  check("sargam is recognised", /“S” looks like sargam/.test(m), m);
  check("numeric lengths explained", /“G4:4”: lengths are letters/.test(m), m);
  check("octave range", /“C#9”: octaves run 0–8/.test(m), m);
  check("tuplet digits", /“E:e9”: tuplets can be 3/.test(m), m);
  check("unknown marks are named (via the staff format's own parser)", /“A4:q:zz”: “zz” isn't a mark/.test(m), m);
  check("tie between different pitches", /a tie joins two notes of the same pitch — F4 → G4/.test(m), m);
  check("errors carry the editor line", parseWestern("# A\nD4 E\nQ", {}).errors[0].ln === 3);
  const low = parseWestern("D3:q E3 F#3 G3", {});
  check("below the violin's range warns", /D3 \(bar 1\) is below G3/.test(low.warnings[0]?.msg || ""));
  const hint = parseWestern("D4 E F G | A B C D5 | C B A G | F E D4:h", { key: "D" });
  check("plain F/C in D major gets a hint", hint.hints.length === 2 && /every F is sharp/.test(hint.hints.join()), hint.hints.join());
  check("…but not when written as F#", parseWestern("D4 E F# G | A B C#5 D", { key: "D" }).hints.length === 0);
  check("fmtBeats", fmtBeats(4.5 * 3360, 3360) === "4½" && fmtBeats(3360 / 3, 3360) === "⅓" && fmtBeats(3360 * 2, 3360) === "2");
}

// ---------- conversion to sargam ----------
check("quarters", line("D4:q E F# G | A B C#5 D") === "S R G m | P D N S'");
check("eighths", line("D4:e E F# G A:q B") === "[S R] [G m] P D");
check("sixteenths", line("D4:s E F# G A:e B:e C#5:q D:q") === "[S R G m] [P D] N S'");
check("dotted quarter + eighth", line("D4:q. E:e F#:h") === "S [- R] G -");
check("dotted eighth + sixteenth", line("D4:e. E:s F#:q G:h") === "[S - - R] G m -");
check("triplet eighths", line("D4:e3 E F# G:q A:h") === "[S R G] m P -");
check("quarter-note triplets", line("D4:q3 E F# G:h") === "[S - R] [- G -] m -");
check("tie across the beat", line("D4:q~ D:e E:e F#:h") === "S [- R] G -");
check("tie across the bar line", lines("D4:h. E:q~ | E:q F# G A")[0] === "S - - R | - G m P");
check("half and whole notes", line("D4:h E | F#:w") === "S - R - | G - - -");
check("rests", line("r:q D4:e r:e E:h") === "_ [S _] R -");
check("accidentals → komal / tivra", line("D4 Eb F G# | A Bb C5 C#") === "S r g M | P d n N", line("D4 Eb F G# | A Bb C5 C#"));
check("octaves → ' and ,", line("A3 B3 D4 D5 | E5 D6 C#4 A2") === "P, D, S S' | R' S'' N, P,,");
check("3/4 in G (Sa = G)", line("D4:q | G:h B:q | A:h.", "G4", "3/4", "G") === "_ _ P, | S - G | R - -");
check("6/8: one beat = one eighth", line("A4:e. B:s A:e F#:q. | A:e. B:s A:e F#:q.", "D4", "6/8") === "P [- D] P G - - | P [- D] P G - -");
check("2/2: one beat = one half note", line("D4:q E F#:h | G:w", "D4", "2/2") === "[S R] G | m -");
check("pickup of an eighth in 4/4", line("A4:e | D5:q C#:q B4:q A:q") === "_ _ _ [_ P] | S' N D P");
{
  const c = convertWestern({ text: "D4:q | G:h B:q\n> a | ma zing", time: "3/4", key: "G" }, "G4");
  check("pickup padding shifts the lyrics too", c.sections[0].lyrics[0] === "_ _ a | ma zing", c.sections[0].lyrics[0]);
  check("meter from the time signature", c.meter === 3 && taalForTime("3/4") === "dadra" && taalForTime("6/8") === "dadra" && taalForTime("4/4") === "keherwa"
    && taalForTime("2/2") === "keherwa" && taalForTime("5/4") === "jhaptaal" && taalForTime("7/8") === "rupak" && taalForTime("12/8") === "dadra");
  check("time for a sargam meter", timeForMeter(3) === "3/4" && timeForMeter(6) === "6/8" && timeForMeter(4) === "4/4");
}
{
  const c = convertWestern({ text: "# A\nD4 E F# G\n# B\nA4:h~ A:q B:q", time: "4/4", key: "D" }, "D4");
  const parsed = c.sections.map((s) => ({ name: s.name, lines: s.lines.map(parseLine) }));
  const { events } = toEvents(parsed.flatMap((s) => s.lines));
  const tied = c.items.filter((it) => it.midi === 69);
  check("staff items know their sargam cell (for highlighting)", tied.length === 2 && tied[0].head === tied[1].head && events.some((e) => e.cells[0] === tied[0].head));
  const st = westernToStaff({ text: "D4:q | G:h B:q | A:h.", time: "3/4", key: "Em" }, "G4");
  check("westernToStaff: true pickup, real time and key", st.measures[0].items.length === 1 && st.time === "3/4" && st.keySig === "G" && st.measures[0].len === 3);
}

// ---------- round trip: Western → sargam → staffConvert keeps pitches and durations ----------
function sounds(items) {
  const out = [];
  let open = null;
  for (const it of items) {
    if (it.type !== "note") { open = null; continue; }
    if (open && open.tie && open.midi === it.midi) { open.dur += it.dur; open.tie = it.tie; continue; }
    open = { midi: it.midi, dur: it.dur, tie: it.tie };
    out.push(open);
  }
  return out.map((s) => `${s.midi}/${Math.round(s.dur * 1000) / 1000}`);
}
const ROUND = [
  ["4/4 mixed", "D4:q. E:e F#:q G:e3 A B | C#5:e. B4:s A:e G F#:q~ F#:e r:e | E4:s F# G A B:q E5:h", "D4", "4/4", "D"],
  ["3/4 dotted + accidental", "D4:q | G:q. A:e B:q | C5:h B4:q | A:q. G:e F#:q | G:h.", "G4", "3/4", "G"],
  ["6/8 lilt", "D4:e | G:q A:e B:q. | D5:q. C:e B4 A | G:q. r:q.", "G4", "6/8", "G"],
  ["sixteenth runs + ties", "A4:s B C#5 D E:e~ E:s F# G:e A:q | A:h~ A:e G F#:q", "A4", "4/4", "A"],
  ["minor with low notes", "E4:q G B3 E4 | F#:e G A B C5:q B4 | A:h G#:h | E:w", "E4", "4/4", "Em"],
];
for (const [name, text, sa, time, key] of ROUND) {
  const c = convertWestern({ text, time, key }, sa);
  const lns = c.sections.flatMap((s) => s.lines.map(parseLine));
  const staff = sargamToStaff(lns, sa);
  const scale = beatInfo(time).den === 8 ? 0.5 : beatInfo(time).den === 2 ? 2 : 1;
  const viaStaff = sounds(staff.measures.flatMap((m) => m.items).map((it) => ({ ...it, dur: it.dur * scale })));
  // the pickup's padding rests are silence — compare the sounding notes
  const typed = sounds(c.items);
  check(`round trip ${name}: same pitches and durations`, c.ok && viaStaff.join(" ") === typed.join(" "), `${msgs(c).join()} | ${typed.join(" ")} ≠ ${viaStaff.join(" ")}`);
}

// ---------- sargam → Western (best effort) and back ----------
const evKey = (sections) => toEvents(sections.flatMap((s) => s.lines.map(parseLine))).events.map((e) => `${e.t.toFixed(4)}:${e.dur.toFixed(4)}:${e.idx}:${e.oct}`).join(" ");
{
  const pieces = [
    ...SONGS.filter((s) => s.sections?.length).map((s) => ({ id: s.id, sa: s.sa || "D4", meter: s.meter, sections: s.sections })),
    ...EXERCISES.filter((e) => e.lines?.length).map((e) => ({ id: e.id, sa: e.sa || "D4", meter: e.meter, sections: [{ name: "Ex", lines: e.lines }] })),
  ];
  const bad = [];
  for (const p of pieces) {
    try {
      const w = sargamToWestern(p.sections, { sa: p.sa, meter: p.meter });
      const back = convertWestern(w, p.sa);
      if (evKey(back.sections) !== evKey(p.sections)) bad.push(p.id);
    } catch (e) { bad.push(`${p.id}: ${e.message}`); }
  }
  check(`all ${pieces.length} notated songs & exercises: sargam → Western → sargam plays the same`, bad.length === 0, bad.slice(0, 6).join(" | "));
  const minuet = SONGS.find((s) => s.id === "song-minuet-g");
  const w = sargamToWestern(minuet.sections, { sa: "G4", meter: 3 });
  check("Minuet in G → G major 3/4, starts D5:q G4:e A B C5", w.key === "G" && w.time === "3/4" && w.text.includes("D5:q G4:e A B C5 |"), w.text.slice(0, 80));
  check("…its second half writes C# (tivra Ma)", /C#5/.test(w.text));
  const sn = SONGS.find((s) => s.id === "song-silent-night");
  check("Silent Night → 6/8 in D", sargamToWestern(sn.sections, { sa: sn.sa, meter: sn.meter }).time === "6/8");
  const ag = SONGS.find((s) => s.id === "song-amazing-grace");
  check("Amazing Grace's leading rests become a pickup", sargamToWestern(ag.sections, { sa: ag.sa, meter: 3 }).text.split("\n")[1].startsWith("D4:q |"));
  const fe = SONGS.find((s) => s.id === "song-fur-elise");
  check("Für Elise → A minor", sargamToWestern(fe.sections, { sa: fe.sa, meter: 3 }).key === "Am");
  const ly = sargamToWestern([{ name: "A", lines: ["S R G m"], lyrics: ["ja ne kya re"] }], { sa: "D4" });
  check("lyrics carried over", ly.text === "# A\nD4:q E F# G\n> ja ne kya re\n", JSON.stringify(ly.text));
  check("chooseKey/spellSwara", chooseKey([{ ...spellSwara(4, 0, "D4"), weight: 1 }], "D4") === "D" && spellSwara(1, 0, "D4").acc === "b");
}

// ---------- keys, Sa, transposition ----------
check("keyFromText", keyFromText("F minor") === "Fm" && keyFromText("A♭ major") === "Ab" && keyFromText("Em") === "Em" && keyFromText("C major") === "C" && keyFromText("") === null);
check("keyLabel / majorOf", keyLabel("F#m") === "F♯ minor" && keyLabel("Bb") === "B♭ major" && majorOf("Em") === "G");
check("Sa from the key, octave by the tune's range", saForKey("G", parseWestern("G4 A B C5 D E F# G").items) === "G4"
  && saForKey("G", parseWestern("G3 A B C4 D E").items) === "G3" && saForKey("Db") === "C#4" && saForKey("Em") === "E4");
{
  const src = { text: "# A\nD4:q E F#:e G A:q~ | A:h B C#5:e D\n> la la", key: "D", time: "4/4", sa: "D4" };
  const up = transposeWestern(src, "D4", "G4");
  check("transpose D → G: letters move, lengths stay", up.text === "# A\nG4:q A B:e C5 D:q~ | D:h E F#5:e G\n> la la" && up.key === "G", JSON.stringify(up.text));
  const a = lines(src.text, "D4");
  const b = lines(up.text, "G4", "4/4", "G");
  check("…and the sargam is unchanged", a.join() === b.join());
  check("transpose to Sa = Bb spells flats", transposeWestern({ text: "D4 F#", key: "D" }, "D4", "Bb3").text === "Bb3 D4" && transposeWestern({ text: "D4", key: "D" }, "D4", "Bb3").key === "Bb");
}
{
  const secs = attachWestern([{ name: "A", lines: ["S R G m"] }, { name: "B", lines: ["P"] }], { text: "D4 E F# G", key: "D", time: "4/4" }, "D4");
  check("attachWestern keeps the source on the first section", westernOf(secs)?.text === "D4 E F# G" && westernOf(secs).sa === "D4" && !secs[1].western);
}

// ---------- sheets: the source rides along ----------
{
  const { toText, fromText, resolveSong, sheetFile, readSheetFile } = await import("../src/sheet/lib/sheets.js");
  const sections = attachWestern([{ name: "A", lines: ["_ _ P, | S - G | R - -"] }], { text: "D4:q | G:h B:q | A:h.", key: "G", time: "3/4" }, "G4");
  const s = {
    customSongs: [{ id: "custom-w", title: "Waltz", taal: "dadra", bpm: 100, sa: "G4", category: "Traditional", sections }],
    songEdits: { "song-twinkle": attachWestern([{ name: "M", lines: ["S S P P"] }], { text: "D4 D A A", key: "D", time: "6/8" }, "D4") },
    songSa: {}, settings: { saName: "D4" },
    songVersions: { v1: { id: "v1", songId: "song-twinkle", name: "W", createdAt: 1, sections: attachWestern([{ name: "A", lines: ["S"] }], { text: "D4", key: "D", time: "2/4" }, "D4") } },
  };
  const r = resolveSong("custom-w", s);
  check("resolveSong exposes the Western source and meter", r.western?.time === "3/4" && r.meter === 3);
  check("…for a built-in song's own notation", resolveSong("song-twinkle", s, "main").meter === 6 && resolveSong("song-twinkle", s, "v1").meter === 2);
  check("…sargam-only versions keep the song's meter", resolveSong("song-ode-to-joy", s).meter === 4 && !resolveSong("song-ode-to-joy", s).western);
  check("text format ignores it; editing in sargam drops it", toText(sections).startsWith("# A\n_ _ P,") && !fromText(toText(sections))[0].western);
  const back = readSheetFile(JSON.stringify(sheetFile(r)));
  check("sheet file keeps it", back.versions[0].sections[0].western?.text === "D4:q | G:h B:q | A:h.");
}

// ---------- tap palette edits ----------
{
  const L = (base, dotted = false, tuplet = 0) => ({ base, dotted, tuplet });
  let r = insertNote("", 0, 0, { letter: "G", len: L("q"), sa: "G4" });
  check("first note: octave from Sa, spelled out", r.text === "G4:q" && r.caret === 4, JSON.stringify(r));
  r = insertNote(r.text, r.caret, r.caret, { letter: "A", len: L("q") });
  check("next note: nearest octave, nothing repeated", r.text === "G4:q A", r.text);
  r = insertNote(r.text, r.caret, r.caret, { letter: "D", len: L("e") });
  check("…D after A goes up (nearest), length written when it changes", r.text === "G4:q A D5:e", r.text);
  r = insertNote(r.text, r.caret, r.caret, { letter: "B", acc: "b", len: L("e") });
  check("…B♭ below D5 keeps octave 4 explicit", r.text === "G4:q A D5:e Bb4", r.text);
  const mid = insertNote("D4:q E F# G", 4, 4, { letter: "C", acc: "#", len: L("e") });
  check("inserting before a note keeps that note's octave and length", mid.text === "D4:q C#:e E:q F# G", mid.text);
  check("…and the notes still sound the same", parseWestern(mid.text).items.map((i) => i.midi).join() === "62,61,64,66,67");
  const rest = insertRest("D4:q E", 6, 6, { len: L("h") });
  check("rest with its length", rest.text === "D4:q E r:h", rest.text);
  check("accidental on the note before the caret", setAccidental("D4 F G", 4, "#").text === "D4 F# G" && setAccidental("D4 F# G", 5, "#").text === "D4 F G"
    && setAccidental("D4 F# G", 5, "n").text === "D4 F G" && setAccidental("D4:q F:e G", 8, "b").text === "D4:q Fb:e G");
  check("tie toggle", toggleTie("D4:h D:q", 4).text === "D4:h~ D:q" && toggleTie("D4:h~ D:q", 5).text === "D4:h D:q");
  const oc = shiftOctave("D4 E F# G", 4, 1);
  check("octave up keeps the next notes where they were", oc.text === "D4 E5 F#4 G", oc.text);
  const del = deleteBack("D4:e E F# G", 4);
  check("delete the first note; the next keeps its octave/length", del.text === "E:e F# G" && del.caret === 0 && parseWestern(del.text).items[0].midi === 64, JSON.stringify(del));
  check("delete a later note", deleteBack("D4:e E F# G", 6).text === "D4:e F# G");
  check("delete a bar line", deleteBack("D4 E | F", 6).text === "D4 E F", JSON.stringify(deleteBack("D4 E | F", 6).text));
  check("bar line is spaced", insertText("D4 E F G", 8, 8, "|").text === "D4 E F G |" && insertText("D4 E F G", 4, 4, "|").text === "D4 E | F G");
  check("section header goes on its own line", insertText("D4 E\nF G", 2, 2, "# ").text === "D4 E\n# \nF G" && insertText("", 0, 0, "# ").text === "# ");
  const L4 = { base: "q", dotted: false, tuplet: 0 };
  check("a note tapped on a section line goes to a fresh line", insertNote("# Melody", 8, 8, { letter: "D", len: L4, sa: "D4" }).text === "# Melody\nD4:q");
  check("…or to the start of the note line below", insertNote("# A\nE4:q F#", 3, 3, { letter: "D", len: L4, sa: "D4" }).text === "# A\nD4:q E4:q F#"
    || insertNote("# A\nE4:q F#", 3, 3, { letter: "D", len: L4, sa: "D4" }).text === "# A\nD4:q E:q F#", JSON.stringify(insertNote("# A\nE4:q F#", 3, 3, { letter: "D", len: L4, sa: "D4" }).text));
  check("…and never into lyrics", insertRest("D4 E\n> ja ne", 13, 13, { len: L4 }).text === "D4 E\n> ja ne\nr", JSON.stringify(insertRest("D4 E\n> ja ne", 13, 13, { len: L4 }).text));
  check("caret state", caretInfo("D5:e F# G", 9).oct === 5 && caretInfo("D5:e F# G", 9).len.base === "e" && caretInfo("", 0).len.base === "q");
}

if (failures) { console.error(`\n${failures} WESTERN INPUT FAILURE(S)`); process.exit(1); }
console.log("\nWESTERN INPUT ALL PASS");
