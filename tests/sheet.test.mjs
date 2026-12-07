// Violin Sheet: notation engine, spelling, fingering, and data integrity.
import { VISUAL_META } from "../src/sheet/data/visuals.js";
import { parseLine, toEvents, lineBeatCount, swaraToWestern, nameToMidi, validateLines, lineStarts } from "../src/sheet/lib/notation.js";
import { fingerFor, openStrings } from "../src/sheet/lib/fingering.js";
import { SONGS, FILM_SONGS } from "../src/sheet/data/songs.js";
import { EXERCISES } from "../src/sheet/data/exercises.js";
import { PATH, ALL_LESSONS, AWAY_LESSONS, lessonSongs, lessonTools, readyKey } from "../src/sheet/data/lessons.js";
import { RAAGS } from "../src/sheet/data/reference.js";
import { RESOURCE_GROUPS, SCORE_LINKS } from "../src/sheet/data/resources.js";
import { COURSE } from "../src/sheet/data/course.js";
import { TAALS } from "../src/audio/taals.js";
import { bowPlan, bowCaption, staffBowMarks } from "../src/sheet/lib/bowing.js";

let failures = 0;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!cond) failures++;
};

// ---------- parser ----------
{
  const l = parseLine("S R G m | P - D [N S'] | _ P, [- R] S''");
  check("bars split", l.bars.length === 3);
  check("beat count", lineBeatCount(l) === 12, String(lineBeatCount(l)));
  const g = l.bars[1][3];
  check("group parts", g.parts.length === 2 && g.parts[1].oct === 1 && g.parts[1].idx === 0);
  check("double taar", l.bars[2][3].parts[0].oct === 2);
  check("mandra", l.bars[2][1].parts[0].oct === -1 && l.bars[2][1].parts[0].idx === 7);
  let threw = false; try { parseLine("S X G"); } catch { threw = true; }
  check("rejects bad token", threw);
  threw = false; try { parseLine("S [R G"); } catch { threw = true; }
  check("rejects unclosed group", threw);
}

// ---------- events ----------
{
  const { events, totalBeats } = toEvents([parseLine("S - R [G m] | _ P - -")]);
  check("total beats", totalBeats === 8, String(totalBeats));
  check("hold extends", events[0].dur === 2 && events[0].cells.length === 2);
  check("half-beat notes", events[2].t === 3 && events[2].dur === 0.5 && events[3].t === 3.5);
  check("rest gap + long hold", events[4].t === 5 && events[4].dur === 3, JSON.stringify(events[4]));
  const dotted = toEvents([parseLine("G [- R] R -")]).events;
  check("dotted rhythm", dotted[0].dur === 1.5 && dotted[1].t === 1.5 && dotted[1].dur === 0.5 && dotted[2].dur === 2);
  check("line starts", JSON.stringify(lineStarts([parseLine("S R"), parseLine("G m P")])) === "[0,2]");
}

// ---------- western spelling ----------
{
  const sp = (sa) => [0, 2, 4, 5, 7, 9, 11].map((i) => swaraToWestern(i, 0, sa)).join(" ");
  check("D major spelling", sp("D4") === "D E F♯ G A B C♯", sp("D4"));
  check("Ab major spelling", sp("Ab4") === "A♭ B♭ C D♭ E♭ F G", sp("Ab4"));
  check("komal re on D", swaraToWestern(1, 0, "D4") === "E♭");
  check("tivra ma on C", swaraToWestern(6, 0, "C4") === "F♯");
  check("A minor komal ga", swaraToWestern(3, 0, "A4") === "C");
  check("nameToMidi", nameToMidi("A4") === 69 && nameToMidi("Bb3") === 58 && nameToMidi("F#4") === 66);
}

// ---------- fingering ----------
{
  const w = (n) => fingerFor(nameToMidi(n), "western", 62);
  check("open D", w("D4").string === 1 && w("D4").finger === 0);
  check("F# high 2 on D", w("F#4").string === 1 && w("F#4").finger === 2 && w("F#4").semis === 4);
  check("C natural low 2 on A", w("C5").string === 2 && w("C5").semis === 3);
  check("B5 4th on E", w("B5").string === 3 && w("B5").finger === 4);
  check("below G = null", fingerFor(54, "western", 62) === null);
  check("indian tuning strings", JSON.stringify(openStrings("indian", 62)) === "[57,62,69,74]");
}

// ---------- data integrity ----------
const taalIds = new Set(Object.keys(TAALS));
const raagIds = new Set(RAAGS.map((r) => r.id));
const exIds = new Set(EXERCISES.map((e) => e.id));

{
  const ids = [...SONGS, ...FILM_SONGS].map((s) => s.id);
  check("song ids unique", new Set(ids).size === ids.length);
  check("exercise ids unique", exIds.size === EXERCISES.length);
  check("lesson ids unique", new Set(ALL_LESSONS.map((l) => l.id)).size === ALL_LESSONS.length);
}

for (const s of SONGS) {
  const lines = s.sections.flatMap((x) => x.lines);
  const problems = validateLines(lines, s.meter ? { meter: s.meter } : { cycle: TAALS[s.taal].matras });
  check(`song ${s.id} notation`, problems.length === 0, problems.slice(0, 2).join("; "));
  if (s.accompaniment === "tabla") {
    const cyc = validateLines(lines, { cycle: TAALS[s.taal].matras });
    check(`song ${s.id} fits ${s.taal} cycles`, cyc.length === 0, cyc.slice(0, 2).join("; "));
  }
  check(`song ${s.id} taal known`, taalIds.has(s.taal));
  if (s.raag) check(`song ${s.id} raag known`, raagIds.has(s.raag));
  if (s.sa) check(`song ${s.id} sa valid`, !Number.isNaN(nameToMidi(s.sa)));
}

for (const f of FILM_SONGS) {
  if (f.raag) check(`film ${f.id} raag known`, raagIds.has(f.raag), f.raag);
  if (f.sa) check(`film ${f.id} sa valid`, (() => { try { nameToMidi(f.sa); return true; } catch { return false; } })(), f.sa);
  check(`film ${f.id} has a source`, (f.refs || []).length >= 1);
}

for (const e of EXERCISES) {
  check(`exercise ${e.id} ladder ascending`, e.ladder.every((v, i) => i === 0 || v > e.ladder[i - 1]));
  check(`exercise ${e.id} taal known`, taalIds.has(e.taal));
  if (e.lines) {
    const problems = validateLines(e.lines, e.meter ? { meter: e.meter } : {});
    check(`exercise ${e.id} notation`, problems.length === 0, problems.slice(0, 2).join("; "));
    // Uneven-vibhag taals (jhaptaal, rupak, ektaal) have no simple meter, so every line must be whole cycles.
    if (!e.meter) {
      const cyc = validateLines(e.lines, { cycle: TAALS[e.taal].matras });
      check(`exercise ${e.id} fits ${e.taal} cycles`, cyc.length === 0, cyc.slice(0, 2).join("; "));
    }
  } else {
    check(`exercise ${e.id} has score link`, (e.refs || []).length > 0);
  }
}

for (const l of ALL_LESSONS) {
  for (const id of l.exercises || []) check(`lesson ${l.id} → ${id}`, exIds.has(id));
  check(`lesson ${l.id} has steps`, l.steps.length >= 2);
}

for (const r of RAAGS) {
  let ok = true;
  try { parseLine(r.aroh); parseLine(r.avroh); } catch { ok = false; }
  check(`raag ${r.id} aroh/avroh parse`, ok);
}

// ---------- playable range ----------
// Every built-in song must sit on the violin (open G = G3 = MIDI 55) and stay
// within reach of first/third position (≤ E6) at its own Sa (default D4).
{
  const songRange = (s) => {
    const sa = nameToMidi(s.sa || "D4");
    const { events } = toEvents(s.sections.flatMap((x) => x.lines).map(parseLine));
    const midis = events.map((ev) => sa + ev.idx + 12 * ev.oct);
    return [Math.min(...midis), Math.max(...midis)];
  };
  for (const s of SONGS) {
    const [lo, hi] = songRange(s);
    check(`song ${s.id} playable range`, lo >= 55 && hi <= 88, `${lo}–${hi}`);
  }
  for (const e of EXERCISES.filter((x) => x.lines)) {
    const sa = nameToMidi(e.sa || "D4");
    const lo = Math.min(...toEvents(e.lines.map(parseLine)).events.map((ev) => sa + ev.idx + 12 * ev.oct));
    check(`exercise ${e.id} not below open G`, lo >= 55, String(lo));
  }
}

// ---------- links ----------
{
  const all = [
    ...[...SONGS, ...FILM_SONGS, ...EXERCISES].flatMap((x) => (x.refs || []).map((r) => [x.id, r])),
    ...RESOURCE_GROUPS.flatMap((g) => g.items.map((r) => [g.id, r])),
    ...Object.entries(SCORE_LINKS),
  ];
  for (const [owner, r] of all) {
    check(`link ${owner} → ${r.title}`, typeof r.url === "string" && r.url.startsWith("https://") && !/\s/.test(r.url) && !!r.title, r.url);
  }
  const songIds = new Set(SONGS.map((s) => s.id));
  for (const id of Object.keys(SCORE_LINKS)) check(`score link ${id} → known song`, songIds.has(id));
  const groupIds = RESOURCE_GROUPS.map((g) => g.id);
  check("resource group ids unique", new Set(groupIds).size === groupIds.length);
}

// ---------- raag reference completeness ----------
for (const r of RAAGS) {
  check(`raag ${r.id} has the essentials`, !!(r.name && r.thaat && r.time && r.mood && r.notes));
}
check("raag ids unique", new Set(RAAGS.map((r) => r.id)).size === RAAGS.length);

check("course has quiz", COURSE.some((c) => c.quiz));
check("path has at least 7 levels, unique lesson ids", PATH.length >= 7 && new Set(PATH.flatMap((l) => l.lessons.map((x) => x.id))).size === PATH.flatMap((l) => l.lessons).length);

// ---------- every lesson link points at something real; every exercise is placed in a lesson ----------
{
  const songIds = new Set([...SONGS, ...FILM_SONGS].map((x) => x.id));
  const exById = new Map(EXERCISES.map((e) => [e.id, e]));
  const TRAINER_IDS = new Set(["notes", "rhythm", "sight", "swara", "intervals", "keys", "taal"]); // components/Trainers.jsx
  const VISUAL_IDS = new Set(VISUAL_META.map((v) => v.id)); // data/visuals.js (the scenes register against it)
  const TOOL_IDS = new Set(["metronome", "tanpura", "tuning", "fingerboard", "taals", "raags", "glossary"]);
  const linked = new Set();
  const chapterIds = new Set(COURSE.map((c) => c.id));
  const readLinked = new Set();
  const bad = [];
  for (const l of [...ALL_LESSONS, ...AWAY_LESSONS]) {
    for (const e of l.exercises || []) { linked.add(e); if (!exById.has(e)) bad.push(`${l.id}: exercise ${e}`); }
    for (const x of lessonSongs(l)) if (!songIds.has(x.id)) bad.push(`${l.id}: song ${x.id}`);
    for (const t of l.trainers || []) if (!TRAINER_IDS.has(t)) bad.push(`${l.id}: trainer ${t}`);
    for (const t of lessonTools(l)) if (!TOOL_IDS.has(t)) bad.push(`${l.id}: tool ${t}`);
    for (const v of [].concat(l.visual || [])) if (!VISUAL_IDS.has(v)) bad.push(`${l.id}: visual ${v}`);
    for (const c of l.read || []) { readLinked.add(c); if (!chapterIds.has(c)) bad.push(`${l.id}: read ${c}`); }
    const keys = new Set();
    for (const c of l.ready || []) {
      if (typeof c === "string") { const k = readyKey(l.id, c); if (keys.has(k)) bad.push(`${l.id}: duplicate ready text`); keys.add(k); continue; }
      if (c.ex) { const e = exById.get(c.ex); if (!e) bad.push(`${l.id}: ready ex ${c.ex}`); else if (c.bpm && !e.ladder.includes(c.bpm)) bad.push(`${l.id}: ready bpm ${c.bpm} not a rung of ${c.ex}`); }
      else if (c.trainer) { if (!TRAINER_IDS.has(c.trainer)) bad.push(`${l.id}: ready trainer ${c.trainer}`); }
      else if (c.visual) { if (!VISUAL_IDS.has(c.visual)) bad.push(`${l.id}: ready visual ${c.visual}`); }
      else if (c.song) { if (!songIds.has(c.song)) bad.push(`${l.id}: ready song ${c.song}`); }
      else if (c.chapter) { if (!chapterIds.has(c.chapter)) bad.push(`${l.id}: ready chapter ${c.chapter}`); }
      else if (!c.take) bad.push(`${l.id}: unknown ready check ${JSON.stringify(c)}`);
    }
  }
  check("lesson links resolve (exercises, songs, trainers, tools, visuals, ready checks)", bad.length === 0, bad.slice(0, 4).join("; "));
  const orphans = EXERCISES.filter((e) => !linked.has(e.id)).map((e) => e.id);
  check("every exercise is linked from a lesson", orphans.length === 0, orphans.join(" "));
  const unread = COURSE.filter((c) => !readLinked.has(c.id)).map((c) => c.id);
  check("every read-music chapter is part of the path", unread.length === 0, unread.join(" "));
}

// ---------- bowing (lib/bowing.js) ----------
{
  const lines = [parseLine("[S P] [S P] | [R P] [S -]"), parseLine("S - R G | _ P - -")];
  const beat = bowPlan(lines, "beat");
  check("bowing beat: one bow per beat", beat.lines[0].bows.length === 4 && beat.lines[0].bows.every((b, i) => b.dir === (i % 2 ? "up" : "dn")));
  check("bowing beat: [S -] is one bow of one note", beat.lines[0].bows[3].notes.length === 1 && beat.lines[0].bows[3].beats === 1);
  check("bowing beat: slurs over the pairs", beat.slurs.length === 3 && beat.slurs[0].join() === "0:0:0:0,0:0:0:1");
  check("bowing: every line starts down-bow", beat.lines[1].bows[0].dir === "dn" && beat.dir.get("1:0:0:0") === "dn");
  const note = bowPlan(lines, "note");
  check("bowing note: hold keeps the bow, rest ends it", note.lines[1].bows.length === 4 && note.lines[1].bows[0].beats === 2 && note.lines[1].bows[3].beats === 3);
  check("bowing note: no slurs", note.slurs.length === 0);
  const two = bowPlan([parseLine("m, S P R' | R' P S -")], 2);
  check("bowing n: two notes per bow", two.lines[0].bows.map((b) => b.notes.length).join() === "2,2,2,1");
  check("bowing caption", /^4 bows — two notes in each bow \(bow 4: S alone\)\.$/.test(bowCaption(two.lines[0])), bowCaption(two.lines[0]));
  check("bowing caption (note)", bowCaption(note.lines[0]) === "7 bows — one note per bow. Change bow on every note.", bowCaption(note.lines[0]));
  const mk = staffBowMarks(beat);
  check("staff bow marks", mk.get("0:0:0:0").dn && mk.get("0:0:0:0").slurStart === 1 && mk.get("0:0:0:1").slurEnd === 1 && mk.get("0:0:1:0").up);
  check("per-line bowing array", bowPlan(lines, ["beat", "note"]).lines.map((l) => l.spec).join() === "beat,note");
  const badBow = EXERCISES.flatMap((e) => {
    const specs = [...(e.bowings || []).map((b) => b.bowing), ...(e.bowing != null ? [e.bowing] : [])].flatMap((b) => (Array.isArray(b) ? b : [b]));
    const out = specs.filter((b) => !(b === "note" || b === "beat" || (Number.isInteger(b) && b > 0))).map((b) => `${e.id}: ${b}`);
    if ((e.bowing != null || e.bowings) && !e.lines) out.push(`${e.id}: bowing without lines`);
    if (e.bowings && e.bowings.some((b) => !b.label)) out.push(`${e.id}: bowing choice without a label`);
    return out;
  });
  check("exercise bowing specs valid", badBow.length === 0, badBow.join("; "));
  const rock = EXERCISES.find((e) => e.id === "ex-rocking");
  check("rocking: 8 bows a line", bowPlan(rock.lines.map(parseLine), rock.bowing).lines.every((l) => l.bows.length === 8));
}

console.log(failures ? `\n${failures} FAILURES` : "\nALL PASS");
process.exit(failures ? 1 : 0);
