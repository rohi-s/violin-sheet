// Music reading: sargam → staff conversion (lib/staffConvert.js).
import { parseLine } from "../src/sheet/lib/notation.js";
import { spellSwara, decompose, chooseKey, sargamToStaff, toSystems } from "../src/sheet/lib/staffConvert.js";
import { SONGS } from "../src/sheet/data/songs.js";
import { EXERCISES } from "../src/sheet/data/exercises.js";

let failures = 0;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!cond) failures++;
};
const name = (p) => `${p.letter}${p.acc}${p.oct}`;
const EPS = 1e-6;

// ---------- spelling ----------
check("Ga in D is F#4", name(spellSwara(4, 0, "D4")) === "F#4");
check("komal Re in D is Eb4", name(spellSwara(1, 0, "D4")) === "Eb4");
check("tivra Ma in A is D#5", name(spellSwara(6, 0, "A4")) === "D#5");
check("mandra Pa in D is A3", name(spellSwara(7, -1, "D4")) === "A3");
check("taar Sa in Bb is Bb5", name(spellSwara(0, 1, "Bb4")) === "Bb5");
check("komal Ga in C is Eb4", name(spellSwara(3, 0, "C4")) === "Eb4");

// ---------- rhythm decomposition ----------
const shape = (list) => list.map((v) => `${v.base}${v.dotted ? "." : ""}`).join(" ");
check("2 beats on the beat → half", shape(decompose(0, 2)) === "h");
check("off-beat start splits at the beat", shape(decompose(0.5, 2)) === "e q", shape(decompose(0.5, 2)));
check("3 beats → dotted half", shape(decompose(0, 3)) === "h.");
check("whole bar of 4", shape(decompose(0, 4)) === "w");

// ---------- key choice ----------
const keyOf = (song) => sargamToStaff(song.sections.flatMap((s) => s.lines.map(parseLine)), song.sa).keySig;
const byId = (id) => SONGS.find((s) => s.id === id);
check("Twinkle in D → key D", keyOf(byId("song-twinkle")) === "D", keyOf(byId("song-twinkle")));
check("Ode to Joy in D → key D", keyOf(byId("song-ode-to-joy")) === "D", keyOf(byId("song-ode-to-joy")));
check("Minuet in G → key G", keyOf(byId("song-minuet-g")) === "G", keyOf(byId("song-minuet-g")));
check("chooseKey prefers the Sa's own key on a tie", chooseKey([{ letter: "D", acc: "", weight: 1 }], "D4") === "D");

// ---------- ties and tuplets ----------
{
  const r = sargamToStaff([parseLine("S - - - | - - R G")], "D4");
  const [m1, m2] = r.measures;
  check("held note fills bar 1 as a tied whole", shape(m1.items) === "w" && m1.items[0].tie === true, shape(m1.items));
  check("…and ends in bar 2 untied", shape(m2.items) === "h q q" && m2.items[0].tie === false, shape(m2.items));
  check("time signature detected", r.time === "4/4", String(r.time));
}
{
  const r = sargamToStaff([parseLine("[S R G] P - _")], "D4");
  const it = r.measures[0].items;
  check("3-way split → triplet eighths", it.slice(0, 3).every((x) => x.tuplet === 3 && x.base === "e"), shape(it));
  check("rest after a note", it[it.length - 1].type === "rest");
}

// ---------- every notated song & exercise converts cleanly ----------
let checked = 0;
const bad = [];
const pieces = [
  ...SONGS.filter((s) => s.sections?.length).map((s) => ({ id: s.id, sa: s.sa || "D4", lines: s.sections.flatMap((x) => x.lines) })),
  ...EXERCISES.filter((e) => e.lines?.length).map((e) => ({ id: e.id, sa: e.sa || "D4", lines: e.lines })),
];
for (const p of pieces) {
  let r;
  try { r = sargamToStaff(p.lines.map(parseLine), p.sa); } catch (e) { bad.push(`${p.id}: ${e.message}`); continue; }
  checked++;
  let total = 0;
  for (const m of r.measures) {
    const sum = m.items.reduce((a, it) => a + it.dur, 0);
    total += sum;
    if (Math.abs(sum - m.len) > EPS) bad.push(`${p.id}: measure at beat ${m.start} sums to ${sum}, expected ${m.len}`);
    for (const it of m.items) {
      if (it.type === "note" && !/^[A-G]$/.test(it.letter)) bad.push(`${p.id}: bad letter ${it.letter}`);
      if (it.type === "note" && it.midi !== undefined && (it.midi < 43 || it.midi > 100)) bad.push(`${p.id}: midi ${it.midi} out of violin range`);
    }
  }
  if (Math.abs(total - r.totalBeats) > EPS) bad.push(`${p.id}: staff beats ${total} ≠ notation beats ${r.totalBeats}`);
  const systems = toSystems(r.measures, 380, 90, 70);
  if (systems.reduce((a, s) => a + s.measures.length, 0) !== r.measures.length) bad.push(`${p.id}: systems lost measures`);
}
check(`all ${pieces.length} notated pieces convert with exact bar durations`, bad.length === 0 && checked === pieces.length, bad.slice(0, 6).join(" | "));

// ---------- sheets: text format, versions, sheet files ----------
{
  const { toText, fromText, resolveSong, songVersions, sheetFile, readSheetFile, sheetText } = await import("../src/sheet/lib/sheets.js");
  const text = "# Mukhda\nS R G m | P - - -\n> ja ne kya _ | dil _ _ _\nP D N S'\n\n# Antara\nS' - N D | P - - -";
  const secs = fromText(text);
  check("text → sections", secs.length === 2 && secs[0].lines.length === 2 && secs[1].lines.length === 1);
  check("lyrics attach to the line above", secs[0].lyrics?.[0] === "ja ne kya _ | dil _ _ _" && secs[0].lyrics[1] === "" && !secs[1].lyrics);
  check("text round trip", JSON.stringify(fromText(toText(secs))) === JSON.stringify(secs));

  const s = {
    customSongs: [{ id: "custom-x", title: "Mine", taal: "keherwa", bpm: 90, sa: "C4", category: "Bollywood", sections: [{ name: "A", lines: ["S R G m | P - - -"] }] }],
    songEdits: {}, songSa: {}, settings: { saName: "D4" },
    songVersions: {
      v2: { id: "v2", songId: "song-twinkle", name: "With ornaments", createdAt: 2, sections: [{ name: "A", lines: ["S S P P | D D P -"] }], bpm: 70 },
      v1: { id: "v1", songId: "song-twinkle", name: "Simple", createdAt: 1, sections: [{ name: "A", lines: ["S - P - | D - P -"] }] },
    },
  };
  const vs = songVersions("song-twinkle", s);
  check("versions: original first, then by creation", vs.map((v) => v.name).join(",") === "Original,Simple,With ornaments");
  const r = resolveSong("song-twinkle", s, "v2");
  check("resolve a version: its notation + its own BPM", r.version.id === "v2" && r.bpm === 70 && r.sections[0].lines[0].startsWith("S S P P"));
  check("resolve default = original", resolveSong("song-twinkle", s).versionId === "main");
  check("custom song main version", resolveSong("custom-x", s).version.name === "Main" && resolveSong("custom-x", s).sa === "C4");

  const file = sheetFile(r);
  const back = readSheetFile(JSON.stringify(file));
  check("sheet file round trip keeps all versions", back.versions.length === 3 && back.song.title === "Twinkle Twinkle Little Star");
  let threw = false; try { readSheetFile('{"app":"other"}'); } catch { threw = true; }
  check("rejects foreign files", threw);
  check("copy as text has title and notation", sheetText(r).startsWith("Twinkle Twinkle Little Star — With ornaments") && sheetText(r).includes("S S P P"));
}

// ---------- staff text format (lib/staffText.js) ----------
{
  const { parseStaff, timeInfo, countSyllable, unroll, playPlan, soundEvents, layoutX, keyCount } = await import("../src/sheet/lib/staffText.js");
  const T68 = timeInfo("6/8");
  check("6/8: two dotted-quarter beats", T68.barLen === 3 && T68.groups.join() === "1.5,1.5" && T68.compound);
  check("7/8 defaults to 3+2+2", timeInfo("7/8").groups.join() === "1.5,1,1");
  check("additive 2+3+2+3/8", timeInfo("2+3+2+3/8").groups.join() === "1,1.5,1,1.5" && timeInfo("2+3+2+3/8").barLen === 5);
  check("C = 4/4, C| = 2/2", timeInfo("C").barLen === 4 && timeInfo("C|").groups.join() === "2,2" && timeInfo("C|").symbol === "C|");
  check("counting: 6/8 eighths, cut-time halves", countSyllable(1.5, "6/8") === "4" && countSyllable(1, "C|") === "&" && countSyllable(0.75, "4/4") === "a");
  check("minor key signatures", keyCount("G#m") === 5 && keyCount("Dm") === -1 && keyCount("Cb") === -7);

  const ch = parseStaff("D4+A4+F#5:h:arp,dn B4:q:st,(,mf C#5:q:) |: r:w:mm=4 :|")
  check("chord parsed", ch[0].chord?.length === 2 && ch[0].marks.arp && ch[0].marks.dn);
  check("marks parsed", ch[1].marks.st && ch[1].marks.slurStart === 1 && ch[1].marks.dyn === "mf" && ch[2].marks.slurEnd === 1);
  check("repeat bars + multi-bar rest", ch[3].kind === "start" && ch[4].dur === 16 && ch[5].kind === "end");
  let threw = false; try { parseStaff("D4:q:zz"); } catch { threw = true; }
  check("unknown mark rejected", threw);
  check("duplets/quadruplets in compound time", Math.abs(parseStaff("A4:e2")[0].dur - 0.75) < EPS && Math.abs(parseStaff("A4:e4")[0].dur - 0.375) < EPS);

  const letters = (str) => { const it = parseStaff(str); return unroll(it).map((i) => it[i]).filter((x) => x.type === "note").map((x) => x.letter).join(""); };
  check("repeat with 1st/2nd endings", letters("|: D4:q E4:q | F4:q:v1 G4:q:v1 :| A4:q:v2 B4:q:v2 |.") === "DEFGDEAB", letters("|: D4:q E4:q | F4:q:v1 G4:q:v1 :| A4:q:v2 B4:q:v2 |."));
  check("D.C. al Fine", letters("C4:q D4:q | E4:q:fine F4:q | G4:q:dc A4:q") === "CDEFGACDEF");
  check("D.S. al Coda", letters("C4:q | D4:q:seg | E4:q:tocoda | F4:q:ds || G4:q:coda") === "CDEFDEG");
  check("plain passages play straight through", letters("C4:q D4:q | E4:q") === "CDE");

  const tie = playPlan(parseStaff("D4:q~ | D4:q E4:q"), { bpm: 60 });
  check("ties merge into one sound", tie.events.length === 2 && Math.abs(tie.events[0].dur - 2 * 0.95) < 1e-6, JSON.stringify(tie.events.map((e) => e.dur)));
  const mm = playPlan(parseStaff("D4:q. r:q. | r:w:mm=4 | D4:h."), { bpm: 60, time: "6/8" });
  check("multi-bar rest lasts N bars of the metre", Math.abs(mm.events[1].t - (3 + 12)) < 1e-6, String(mm.events[1].t));
  const orn = playPlan(parseStaff("A4:h:tr B4:q:8va A4+D5:q:dia D4+A4:q"), { bpm: 60, keySig: "D" });
  const midis = orn.events.map((e) => e.midi);
  check("trill alternates with the key's upper note", midis.slice(0, 4).join() === "69,71,69,71", midis.slice(0, 6).join());
  check("8va sounds an octave up; artificial harmonic two octaves above the stopped note", midis.includes(83) && midis.includes(93));
  check("chords sound every note", orn.events.filter((e) => Math.abs(e.t - 4) < 1e-6).map((e) => e.midi).sort().join() === "62,69");
  check("soundEvents keeps tied rhythm notes merged", soundEvents(parseStaff("x:q~ x:e x:e")).sounds.length === 2);
  const lx = layoutX(parseStaff("C4:q C#4:q C4:q"), {});
  check("measure accidentals: ♯ then ♮", lx.accShown.join(",") === ",♯,♮", lx.accShown.join(","));
  const { packRows } = await import("../src/sheet/lib/staffText.js");
  const long = parseStaff("|: D4:s E4:s F#4:s G4:s A4:s B4:s C#5:s D5:s D5:s C#5:s B4:s A4:s G4:s F#4:s E4:s D4:s | A4:s B4:s C#5:s D5:s E5:s F#5:s G5:s A5:s A5:s G5:s F#5:s E5:s D5:s C#5:s B4:s A4:s :| D5:w |.");
  const rows = packRows(long, { keySig: "D", time: "4/4", width: 360 });
  const flat = rows.flatMap((r) => long.slice(r.from, r.to)).filter((it) => it.type !== "bar").length;
  check("packRows wraps a long passage, keeping every note and the repeat signs with their rows",
    rows.length >= 2 && flat === long.filter((it) => it.type !== "bar").length && long[rows[0].from].kind === "start" && rows.some((r) => long[r.to - 1].kind === "end") && long[rows[rows.length - 1].to - 1].kind === "final",
    JSON.stringify(rows));
  check("packRows keeps a short passage on one row", packRows(parseStaff("D4:q E4:q | F#4:h"), { width: 360 }).length === 1);
  const cau = layoutX(parseStaff("Fn4:q:cau"), { keySig: "C" });
  check("courtesy accidental in brackets", cau.accShown[0] === "(♮)");
}

// ---------- sheet-music systems (song staff view, print) + the play-along cursor ----------
{
  const { layoutSystems, layoutX, staffLayout, packRows, parseStaff, cursorAt, headerX } = await import("../src/sheet/lib/staffText.js");
  const piece = (id) => {
    const s = SONGS.find((x) => x.id === id);
    let i = 0;
    const sectionStarts = s.sections.map((x) => { const v = i; i += x.lines.length; return v; });
    return sargamToStaff(s.sections.flatMap((x) => x.lines).map(parseLine), s.sa || "D4", { sectionStarts });
  };
  const notesOf = (items) => items.filter((it) => it.type !== "bar");
  const tw = piece("song-twinkle");
  const phone = layoutSystems(tw.measures, { keySig: tw.keySig, time: tw.time, width: 345, tight: true });
  check("Twinkle on a phone: two measures per line, not one", phone.length === tw.measures.length / 2 && phone.every((y) => y.to - y.from === 1), phone.map((y) => y.to - y.from + 1).join(""));
  const desk = layoutSystems(tw.measures, { keySig: tw.keySig, time: tw.time, width: 760 });
  check("…and a whole written line (4 measures) per line on a wide screen", desk.every((y) => y.to - y.from === 3), desk.map((y) => y.to - y.from + 1).join(""));
  check("time signature only on the first system", phone[0].time === tw.time && phone.slice(1).every((y) => y.time === null));
  check("measure numbers sit before each measure (system start = -1)", phone[1].nums[0].at === -1 && phone[1].nums[0].num === 3 && phone[1].items[phone[1].nums[1].at].type === "bar");
  check("the piece ends with a final bar", phone[phone.length - 1].items.at(-1).kind === "final" && phone[0].items.at(-1).type === "bar" && !phone[0].items.at(-1).kind);

  // every notated piece, phone and desktop: whole measures in order, sections start new systems, every line fits
  const bad = [];
  let nSys = 0;
  for (const p of [
    ...SONGS.filter((s) => s.sections?.length).map((s) => ({ id: s.id, sa: s.sa || "D4", sections: s.sections })),
    ...EXERCISES.filter((e) => e.lines?.length).map((e) => ({ id: e.id, sa: e.sa || "D4", sections: [{ lines: e.lines }] })),
  ]) {
    let i = 0;
    const sectionStarts = p.sections.map((x) => { const v = i; i += x.lines.length; return v; });
    const r = sargamToStaff(p.sections.flatMap((x) => x.lines).map(parseLine), p.sa, { sectionStarts });
    for (const [width, tight] of [[345, true], [380, true], [760, false]]) {
      const sys = layoutSystems(r.measures, { keySig: r.keySig, time: r.time, width, tight });
      nSys += sys.length;
      const flat = sys.flatMap((y) => notesOf(y.items));
      const want = r.measures.flatMap((m) => m.items);
      if (flat.length !== want.length || flat.some((it, k) => it !== want[k])) bad.push(`${p.id}@${width}: measures lost or reordered`);
      sys.forEach((y, k) => {
        if (k && y.from !== sys[k - 1].to + 1) bad.push(`${p.id}@${width}: gap before system ${k}`);
        for (let m = y.from + 1; m <= y.to; m++) if (r.measures[m].section !== r.measures[y.from].section) bad.push(`${p.id}@${width}: system ${k} spans sections`);
        if (y.width > width + 1e-6) bad.push(`${p.id}@${width}: system ${k} wider than the page`);
        const L = staffLayout(y.items, { keySig: r.keySig, time: y.time, tight, width: y.width });
        if (y.to > y.from && L.end > y.width - 14 + 0.5) bad.push(`${p.id}@${width}: system ${k} overflows (${Math.round(L.end)} > ${y.width - 14})`);
        if (y.fill <= 1 && (L.scale < 1 - 1e-9 || L.W !== y.width)) bad.push(`${p.id}@${width}: system ${k} not justified to its width`);
        if (y.fill > 1 && y.to > y.from) bad.push(`${p.id}@${width}: several measures on an overfull line`);
      });
    }
  }
  check(`systems for every song & exercise (${nSys}): whole measures, in order, one section each, every line fits`, bad.length === 0, bad.slice(0, 5).join(" | "));

  // repeat signs from Western measures are kept; a short last line keeps the spacing above it
  const mk = (str, extra = {}) => ({ items: parseStaff(str), section: 0, ...extra });
  const reps = layoutSystems([mk("D4:h E4:h", { before: "start" }), mk("F#4:h G4:h", { after: "end" }), mk("A4:w"), mk("B4:w")], { keySig: "D", time: "4/4", width: 360, tight: true });
  const kinds = reps.flatMap((y) => y.items.filter((it) => it.type === "bar").map((it) => it.kind || "|"));
  check("repeat signs kept: |: … :| and the final bar", kinds[0] === "start" && kinds.includes("end") && kinds.at(-1) === "final", kinds.join(" "));
  const ode = piece("song-ode-to-joy");
  const odeSys = layoutSystems(ode.measures, { keySig: ode.keySig, time: ode.time, width: 688 });
  const short = odeSys.find((y) => y.width < 688);
  const mates = odeSys.filter((y) => y.section === short?.section && y !== short);
  check("a short last line keeps its section's note spacing (not stretched, not centred)", !!short && Number.isFinite(short.width) && Math.abs(short.scale - mates[0].scale) < 1e-6, short && `${short.width} ${short.scale}`);

  // engraving: bar lines have room on both sides, the first note clears the key signature
  const lx = layoutX(parseStaff("D4:q | D4:q"), { tight: true, clef: false });
  check("a bar line leaves a staff space before the next note", lx.xs[2] - lx.xs[1] === 16, String(lx.xs[2] - lx.xs[1]));
  check("first note clear of the key signature on continuation lines", headerX({ keySig: "D" }) === 60 + 22 + 8 && headerX({ keySig: "D", time: "4/4" }) === 60 + 22 + 26);

  // packRows: balanced rows, a start-repeat opens the next row only once
  const four = parseStaff("D4:q D4:q D4:q D4:q | E4:q E4:q E4:q E4:q | F#4:q F#4:q F#4:q F#4:q | G4:q G4:q G4:q G4:q");
  const greedy = packRows(four, { keySig: "D", width: 470, tight: true });
  const even = packRows(four, { keySig: "D", width: 470, tight: true, balance: true });
  const per = (rows) => rows.map((r) => four.slice(r.from, r.to).filter((it) => it.type === "bar").length + 1).join("");
  check("packRows balance: 2 + 2 instead of 3 + 1", per(greedy) === "31" && per(even) === "22", `${per(greedy)} → ${per(even)}`);
  const rep = parseStaff("D4:w | E4:w |: F#4:w | G4:w :| A4:w | B4:w");
  const rr = packRows(rep, { width: 250, tight: true });
  const startCount = rr.reduce((a, r) => a + rep.slice(r.from, r.to).filter((it) => it.kind === "start").length, 0);
  check("a start-repeat at a row break appears once, opening the next row", startCount === 1 && rr.some((r) => rep[r.from].kind === "start"), JSON.stringify(rr));

  // the gliding cursor
  const tl = [
    { t: 0, end: 1, x: 0, y: 0, w: 20, h: 30, row: 0 },
    { t: 1, end: 2, x: 100, y: 0, w: 20, h: 30, row: 0 },
    { t: 3, end: 4, x: 200, y: 0, w: 20, h: 30, row: 0 },
    { t: 4, end: 5, x: 10, y: 80, w: 20, h: 30, row: 1 },
  ];
  const g = 0.2;
  check("cursor waits faintly on the first note during the count-in", cursorAt(tl, -2, g).x === 0 && cursorAt(tl, -2, g).o < 1);
  check("cursor rests on the sounding note", cursorAt(tl, 0.5, g).x === 0 && cursorAt(tl, 0.5, g).o === 1);
  const mid = cursorAt(tl, 0.9, g);
  check("…glides in the last moment before the next note", mid.x > 0 && mid.x < 100, String(mid.x));
  check("…and lands exactly on its onset", cursorAt(tl, 1, g).x === 100 && cursorAt(tl, 1, g).o === 1);
  check("dims over a rest", cursorAt(tl, 2.5, g).o < 1 && cursorAt(tl, 2.5, g).x === 100);
  const cross = cursorAt(tl, 3.95, g);
  check("crossing to another line fades instead of sliding diagonally", (cross.x === 200 || cross.x === 10) && cross.o < 1, JSON.stringify(cross));
  check("fast notes glide for under half their length", cursorAt([{ t: 0, end: 0.25, x: 0, y: 0, w: 1, h: 1, row: 0 }, { t: 0.25, end: 0.5, x: 50, y: 0, w: 1, h: 1, row: 0 }], 0.12, 1).x === 0);
}

// ---------- the reading course: every example is well-formed ----------
{
  const { COURSE, STAGES } = await import("../src/sheet/data/course.js");
  const { parseStaff, timeInfo } = await import("../src/sheet/lib/staffText.js");
  const bad = [];
  const ids = new Set();
  const stageIds = new Set(STAGES.map((x) => x.id));
  let examples = 0;
  for (const c of COURSE) {
    if (ids.has(c.id)) bad.push(`${c.id}: duplicate id`);
    ids.add(c.id);
    if (!stageIds.has(c.stage)) bad.push(`${c.id}: no stage`);
    if (c.blocks) {
      if (!Array.isArray(c.blocks) || !c.blocks.length) bad.push(`${c.id}: blocks`);
      const KNOWN = ["p", "key", "steps", "heading", "annotated", "chart", "symbols", "compare", "sargamTable", "staff"];
      for (const b of c.blocks) if (!KNOWN.some((k) => b[k] != null)) bad.push(`${c.id}: unknown block ${JSON.stringify(b).slice(0, 60)}`);
    } else if (!Array.isArray(c.body) || !c.body.every((p) => typeof p === "string" && p.length > 20)) bad.push(`${c.id}: body`);
    if (!c.quiz && (c.checks || []).length < 2) bad.push(`${c.id}: fewer than 2 checks`);
    for (const q of c.checks || []) {
      if (!q.q || !Array.isArray(q.options) || q.options.length < 2 || !(q.answer >= 0 && q.answer < q.options.length) || !q.why) bad.push(`${c.id}: check "${q.q}"`);
    }
    const blockStaffs = (c.blocks || []).flatMap((b) => [
      ...(b.staff ? [b.staff] : []),
      ...(b.annotated ? [{ ...b.annotated, marksOf: b.annotated.marks }] : []),
      ...(b.symbols || []).filter((x) => x.show).map((x) => ({ notes: x.show, time: x.time, loose: true })),
      ...(b.compare || []).map((x) => ({ notes: x.staff, loose: true })),
    ]);
    const staffs = [...(c.staffs || (c.staff ? [c.staff] : [])), ...(c.checks || []).filter((q) => q.staff).map((q) => q.staff), ...blockStaffs];
    for (const st of staffs) {
      examples++;
      let items;
      try { items = parseStaff(st.notes); } catch (e) { bad.push(`${c.id}: ${e.message}`); continue; }
      // annotation pointers must point at something: clef/key/time, an item index, or the n-th bar line
      for (const m of st.marksOf || []) {
        const ok = ["clef", "key", "time"].includes(m.at) || (typeof m.at === "number" && items[m.at]) ||
          (typeof m.at === "string" && m.at.startsWith("bar:") && items.filter((it) => it.type === "bar").length >= +m.at.slice(4));
        if (!ok || !m.label) bad.push(`${c.id}: annotation "${m.label}" points at ${m.at}`);
      }
      if (st.loose) continue;
      const T = timeInfo(st.time);
      if (!T) continue;
      const bars = [[]];
      items.forEach((it) => { if (it.type === "bar") bars.push([]); else bars[bars.length - 1].push(it); });
      const full = bars.filter((b) => b.length);
      full.forEach((b, k) => {
        if (st.pickup && (k === 0 || k === full.length - 1)) return;
        if (b.some((it) => it.marks?.mm)) return;
        const sum = b.reduce((a, it) => a + it.dur, 0);
        if (Math.abs(sum - T.barLen) > 1e-6) bad.push(`${c.id}: bar ${k + 1} of "${st.notes.slice(0, 40)}…" lasts ${sum}, not ${T.barLen}`);
      });
      for (const it of items) if (it.type === "note" && (it.midi < 55 || it.midi > 93) && !it.marks?.["8va"]) bad.push(`${c.id}: ${it.letter}${it.oct} outside the violin's range`);
    }
  }
  check(`course: ${COURSE.length} chapters in ${STAGES.length} stages, ${examples} staff examples well-formed`, bad.length === 0, bad.slice(0, 6).join(" | "));
  check("course reaches advanced reading", COURSE.filter((c) => c.stage === "advanced").length >= 5 && COURSE.length >= 30);
}

// ---------- generated sight-reading melodies & rhythms ----------
{
  const G = await import("../src/sheet/lib/readingGen.js");
  const { parseStaff, timeInfo } = await import("../src/sheet/lib/staffText.js");
  const { nameToMidi } = await import("../src/sheet/lib/notation.js");
  const bad = [];
  let n = 0;
  const seen = { minorLead: 0, chroma: 0, ties: 0, rests: 0, s: 0, trip: 0 };
  for (const [key] of G.SIGHT_KEYS) {
    for (const R of G.SIGHT_RANGES) {
      for (let rhythm = 0; rhythm < G.SIGHT_RHYTHMS.length; rhythm++) {
        for (const [time] of G.SIGHT_TIMES) {
          for (const chroma of [false, true]) {
            const bars = (n % 2) ? 8 : 4;
            const m = G.genMelody({ key, range: R.id, rhythm, time, chroma, bars });
            n++;
            const where = `${key}/${R.id}/${rhythm}/${time}${chroma ? "/chroma" : ""}`;
            if (m.bars.length !== bars) { bad.push(`${where}: ${m.bars.length} bars`); continue; }
            const T = timeInfo(time);
            let items;
            try { items = parseStaff(m.bars.join(" | ")); } catch (e) { bad.push(`${where}: ${e.message}`); continue; }
            m.bars.forEach((b, k) => {
              const sum = parseStaff(b).reduce((a, it) => a + it.dur, 0);
              if (Math.abs(sum - T.barLen) > 1e-6) bad.push(`${where}: bar ${k + 1} lasts ${sum}`);
            });
            const notes = items.filter((it) => it.type === "note");
            const lo = nameToMidi(R.lo);
            const hi = nameToMidi(R.hi);
            for (const it of notes) if (it.midi < lo || it.midi > hi || it.midi < 55) bad.push(`${where}: ${it.letter}${it.acc}${it.oct} out of range`);
            const tonicPc = ((nameToMidi(`${key.replace(/m$/, "")}4`) % 12) + 12) % 12;
            const last = notes[notes.length - 1];
            if (((last.midi % 12) + 12) % 12 !== tonicPc) bad.push(`${where}: ends on ${last.letter}${last.acc}`);
            if (last.tie) bad.push(`${where}: last note tied`);
            items.forEach((it, i) => {
              if (it.type !== "note" || !it.tie) return;
              const nx = items.slice(i + 1).find((x) => x.type !== "bar");
              if (!nx || nx.type !== "note" || nx.midi !== it.midi) bad.push(`${where}: tie to a different note`);
            });
            // leaps between attacked notes stay singable
            const attacks = notes.filter((it, i) => !(i > 0 && notes[i - 1].tie));
            for (let i = 1; i < attacks.length; i++) {
              const d = Math.abs(attacks[i].midi - attacks[i - 1].midi);
              if (d > 9) bad.push(`${where}: leap of ${d} semitones`);
            }
            if (key.endsWith("m") && notes.some((it) => it.acc && !["", "b"].includes(it.acc) && ((it.midi - tonicPc + 13) % 12 === 0))) seen.minorLead++;
            if (chroma) seen.chroma++;
            if (notes.some((it) => it.tie)) seen.ties++;
            if (items.some((it) => it.type === "rest")) seen.rests++;
            if (notes.some((it) => it.base === "s")) seen.s++;
            if (notes.some((it) => it.tuplet)) seen.trip++;
          }
        }
      }
    }
  }
  check(`${n} generated melodies parse, fill their bars, stay in range, end on Sa`, bad.length === 0, bad.slice(0, 6).join(" | "));
  check("melodies include ties, rests, sixteenths, tuplets and minor leading notes", seen.ties > 0 && seen.rests > 0 && seen.s > 0 && seen.trip > 0 && seen.minorLead > 0, JSON.stringify(seen));
  for (const p of G.SIGHT_PRESETS) {
    const lvls = new Set(Array.from({ length: 30 }, () => G.sightLevel(p.make())));
    check(`sight-reading preset ${p.lv} always lands on level ${p.lv}`, lvls.size === 1 && lvls.has(p.lv), [...lvls].join());
  }
  const rb = [];
  G.RHYTHM_LEVELS.forEach((L, li) => {
    for (let k = 0; k < 60; k++) {
      const { str, time } = G.genRhythmPattern(li);
      const T = timeInfo(time);
      const bars = str.split("|").map((b) => parseStaff(b));
      bars.forEach((b, bi) => { const sum = b.reduce((a, it) => a + it.dur, 0); if (Math.abs(sum - T.barLen) > 1e-6) rb.push(`${L.name} ${time}: bar ${bi + 1} = ${sum} (${str})`); });
      if (parseStaff(str)[0].type !== "note") rb.push(`${L.name}: starts with a rest`);
    }
  });
  check(`rhythm tapper: ${G.RHYTHM_LEVELS.length} levels generate whole bars`, rb.length === 0, rb.slice(0, 4).join(" | "));
}

// ---------- fingerboard chart: first-position fingers per key ----------
{
  const { fingerMap, majorSpelling } = await import("../src/sheet/lib/fingerMap.js");
  const show = (key) => Object.fromEntries(fingerMap(key).map((st) => [st.name, st.fingers.map((f) => `${f.extra ? "x" : f.f}${f.note.letter}${f.note.acc}@${f.semis}`).join(" ")]));
  const D = show("D");
  check("fingers: D major, G string = A B C♯ D (3–4 touch)", D.G === "0G@0 1A@2 2B@4 3C♯@6 4D@7", D.G);
  check("fingers: D major, D string = E F♯ G A (2–3 touch)", D.D === "0D@0 1E@2 2F♯@4 3G@5 4A@7", D.D);
  check("fingers: D major, E string = F♯ G A B (1–2 touch)", D.E === "0E@0 1F♯@2 2G@3 3A@5 4B@7", D.E);
  check("fingers: G major, A string low 2 (C natural)", show("G").A === "0A@0 1B@2 2C@3 3D@5 4E@7", show("G").A);
  check("fingers: A major, G string — G♯ reaches back, A B C♯ D on 1 2 3 4", show("A").G === "xG♯@1 1A@2 2B@4 3C♯@6 4D@7", show("A").G);
  check("fingers: F major, A string low 1 (B♭)", show("F").A === "0A@0 1B♭@1 2C@3 3D@5 4E@7", show("F").A);
  check("spelling: B♭ major uses flats", majorSpelling("Bb").map((n) => n.letter + n.acc).join(" ") === "B♭ C D E♭ F G A");
}

if (failures) { console.error(`\n${failures} READING FAILURE(S)`); process.exit(1); }
console.log("\nREADING ALL PASS");
