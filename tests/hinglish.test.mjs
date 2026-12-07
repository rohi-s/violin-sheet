// Core/Extra labels + "why" texts + Hinglish overlays for every lesson and Read-music chapter.
// Check part of it while writing: HINGLISH_ONLY=l3-two-octaves,rm-minor node tests/hinglish.test.mjs
// (comma-separated ids, or level ids like lv3 / stage ids like intermediate).
import { PATH, ALL_LESSONS, AWAY_LESSONS, lessonSongs } from "../src/sheet/data/lessons.js";
import { COURSE } from "../src/sheet/data/course.js";
import { WHY } from "../src/sheet/data/why.js";
import { HI } from "../src/sheet/data/hinglish/index.js";
import { EXTRA_CHAPTERS, lessonExtras, isExtraCheck } from "../src/sheet/data/extras.js";
import { mergeText, lessonOverlayErrors, chapterOverlayErrors, lessonInHinglish, chapterInHinglish } from "../src/sheet/lib/hinglish.js";
import { lessonReadiness, evalCheck } from "../src/sheet/lib/readiness.js";
import { moreForToday, todayPartDone, practiceLoop } from "../src/sheet/lib/moreToday.js";

let failures = 0;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!cond) failures++;
};

const ONLY = (process.env.HINGLISH_ONLY || "").split(",").map((x) => x.trim()).filter(Boolean);
const lessons = [...ALL_LESSONS, ...AWAY_LESSONS];
const pick = (id, group) => !ONLY.length || ONLY.includes(id) || ONLY.includes(group);

// ---------- pure helpers (always) ----------
if (!ONLY.length) {
  check("mergeText: strings replaced, arrays by index, unknown keys ignored",
    JSON.stringify(mergeText({ a: "x", b: ["1", "2"], n: 3, o: { t: "y" } }, { a: "X", b: [null, "Two"], z: "no", o: { t: "Y" } }))
      === JSON.stringify({ a: "X", b: ["1", "Two"], n: 3, o: { t: "Y" } }));
  check("mergeText: empty Hinglish keeps English", mergeText("x", " ") === "x" && mergeText(["a"], null)[0] === "a");

  const l = lessons.find((x) => x.id === "l3-two-octaves");
  const ex = lessonExtras(l);
  check("extras: theory chapter in a lesson is Extra", ex.has("rm-minor") && !ex.has("rm-keys"));
  check("extras: second piece is Extra when Ready names none", ex.has("song-nachtmusik") && !ex.has("song-minuet-g"));
  check("extras: exercises the Ready list asks for stay Core", !ex.has("ex-g-major-2oct") && !ex.has("ex-a-major-2oct"));
  const eb = lessons.find((x) => x.id === "ls-even-bow");
  const rx = lessonExtras(eb);
  check("extras: exercises the Ready list doesn't ask for are Extra", rx.has("ex-bow-distribution") && !rx.has("ex-even-bow") && !rx.has("ex-long-tones"));
  // `days`: clean on N different days — one long evening doesn't count, nor does "mastered"
  const DAY = 864e5, t0 = new Date(2026, 10, 20, 10).getTime();
  const ds = { done: { "ex-long-tones": 1 }, exLog: { "ex-long-tones": [[t0, 72], [t0 + 36e5, 72], [t0 + DAY, 50]] }, trainers: {} };
  const dc = { ex: "ex-long-tones", bpm: 60, days: 3 };
  const d1 = evalCheck(eb, dc, ds, []);
  check("days: two runs one evening + a slower day = 1 of 3 (mastered doesn't count)", !d1.met && d1.meta === "1 of 3 days", d1.meta);
  ds.exLog["ex-long-tones"].push([t0 + 2 * DAY, 60], [t0 + 3 * DAY, 84]);
  const d2 = evalCheck(eb, dc, ds, []);
  check("days: three different days at or above the target", d2.met && d2.progress === 1 && /3 different days/.test(d2.text));
  check("days: Hinglish template", /alag dinon/.test(evalCheck(eb, dc, ds, [], "hi").text));
  check("days: no 'done for today' when today has nothing", !d2.today && !d1.today);
  const ts = { done: {}, exLog: { "ex-even-bow": [[Date.now() - 2 * DAY, 60], [Date.now(), 72]] }, trainers: {} };
  const tc = evalCheck(eb, { ex: "ex-even-bow", bpm: 60, days: 3 }, ts, []);
  check("days: today's clean run → 'Done for today' (until the check is met)", tc.today === "Done for today" && !tc.met && /tomorrow/.test(tc.todayHint), tc.meta);
  check("days: Hinglish today tag", evalCheck(eb, { ex: "ex-even-bow", bpm: 60, days: 3 }, ts, [], "hi").today === "Aaj ka ho gaya");
  check("days: slower than the target today doesn't count", !evalCheck(eb, { ex: "ex-even-bow", bpm: 80, days: 3 }, ts, []).today);
  check("take days: a take today → 'Done for today'", evalCheck(eb, { take: true, days: 2 }, ts, [{ kind: "audio", linkedId: "ls-even-bow", createdAt: Date.now() }]).today === "Done for today");
  // "Done for today — what else?" (lib/moreToday.js)
  {
    const bc = lessons.find((x) => x.id === "l5-bow-changes");
    const now = Date.now();
    const before = Object.fromEntries(ALL_LESSONS.slice(0, ALL_LESSONS.indexOf(bc)).map((x) => [x.id, 1])); // earlier lessons complete
    const st = (log) => ({ done: { ...before }, exBpm: {}, trainers: {}, exLog: { "ex-bow-distribution": [[now - 5 * DAY, 84]], ...log } });
    const none = st({ "ex-adv-bow-changes": [[now - DAY, 72]] });
    check("more: nothing until today's day is in", moreForToday(bc, none, []) === null && !todayPartDone(bc, lessonReadiness(bc, none, [])));
    check("more: a slower run today doesn't count", moreForToday(bc, st({ "ex-adv-bow-changes": [[now, 60]] }), []) === null);
    const today = st({ "ex-adv-bow-changes": [[now - DAY, 72], [now, 76]] });
    const m = moreForToday(bc, today, [], { now }) || [];
    const kinds = m.map((x) => x.kind);
    check("more: today's part done → suggestions", todayPartDone(bc, lessonReadiness(bc, today, [])) && m.length >= 5, kinds.join(","));
    check("more: this lesson's open take + statement come first", kinds[0] === "open" && kinds[1] === "open" && !!m[0].action && m[1].scroll === "lesson-ready", m.slice(0, 2).map((x) => x.title).join(" | "));
    const day = m.filter((x) => x.kind === "day");
    check("more: a day to earn in the next lesson (nothing is locked)", day.length === 2 && day[0].to === "exercise/ex-string-crossing" && /Quiet string crossings/.test(day[0].meta), day.map((x) => x.to).join(","));
    check("more: no 'look ahead' when the next lesson is already on the list", !kinds.includes("ahead"));
    check("more: a piece and a rest-the-arm item", kinds.includes("piece") && kinds.includes("rest"));
    const rv = m.find((x) => x.kind === "review");
    check("more: keep an older exercise alive (played longest ago)", rv?.to === "exercise/ex-bow-distribution" && /5 days ago/.test(rv.meta), rv?.meta);
    check("more: Hinglish wording", (moreForToday(bc, today, [], { lang: "hi", now }) || [])[0]?.kicker === "Yahan abhi baaki");
    check("more: none once the lesson is complete", moreForToday(bc, { ...today, done: { ...before, "l5-bow-changes": 1 } }, []) === null);
    const open = moreForToday(bc, { ...today, done: {} }, [], { now }) || [];
    check("more: an open earlier lesson's day comes before the next lesson's", open.find((x) => x.kind === "day")?.meta.includes("An even bow"), open.find((x) => x.kind === "day")?.meta);
    // practice loop: the lesson's exercise every other round, a new focus each time; piece / review / next lesson between
    const loop = practiceLoop(bc, today, [], { now });
    const mainR = loop.filter((x) => x.to === "exercise/ex-adv-bow-changes");
    check("loop: a cycle of rounds, ~45 min", loop.length >= 10 && loop.reduce((a, x) => a + x.min, 0) >= 40, `${loop.length} rounds`);
    check("loop: this lesson's exercise every other round", loop.every((x, i) => (i % 2 === 0) === (x.to === "exercise/ex-adv-bow-changes")));
    check("loop: a new focus each time it comes round", new Set(mainR.map((x) => x.focus)).size === mainR.length, mainR.map((x) => x.focus.slice(0, 18)).join(" | "));
    check("loop: Extra exercises stay out", !loop.some((x) => x.to === "exercise/ex-long-tones"));
    check("loop: a recorded round opens the recorder", loop.some((x) => x.action === "record"));
    check("loop: a piece, an older drill and a day to earn in the next lesson",
      loop.some((x) => x.to?.startsWith("song/")) && loop.some((x) => x.to === "exercise/ex-bow-distribution") && loop.some((x) => x.to === "exercise/ex-string-crossing" && /Quiet string crossings/.test(x.role) && x.detail === "72 BPM"));
    check("loop: Hinglish focus", practiceLoop(bc, today, [], { lang: "hi", now })[0].focus.startsWith("Sirf neeche"));
    check("loop: ids are unique", new Set(loop.map((x) => x.id)).size === loop.length);
    check("loop: nothing to loop in a lesson with no exercises or pieces", practiceLoop({ id: "x", levelId: "lv0", ready: [] }, today, []).length === 0);
    // a take check in another lesson opens that lesson (a take recorded here would be filed under this one)
    const cr = lessons.find((x) => x.id === "ls-crossings");
    const ahead = { done: { "ex-string-crossing": 1 }, exBpm: {}, trainers: {}, exLog: { "ex-string-crossing": [[now - DAY, 72], [now, 72]], "ex-rocking": [[now, 60]] } };
    const mc = moreForToday(cr, ahead, [], { now }) || [];
    check("more: other lessons' take days open that lesson", mc.filter((x) => x.kind === "day").every((x) => x.to.startsWith("exercise/") || x.to.startsWith("lesson/")), mc.map((x) => `${x.kind}:${x.to || ""}`).join(","));
  }
  const recs = [{ kind: "audio", linkedId: "ls-even-bow", createdAt: t0 }, { kind: "audio", linkedId: "ex-even-bow", createdAt: t0 + 36e5 }, { kind: "photo", linkedId: "ls-even-bow", createdAt: t0 + DAY }];
  check("take days: same-day takes and photos don't add days", !evalCheck(eb, { take: true, days: 2 }, ds, recs).met);
  recs.push({ kind: "audio", linkedId: "song-ode-to-joy", createdAt: t0 + 5 * DAY });
  check("take days: a take on another day (linked to the lesson's piece) completes it", evalCheck(eb, { take: true, days: 2 }, ds, recs).met);
  const s = { done: { "rm-minor": 1 }, exLog: {}, trainers: {} };
  const r = lessonReadiness(l, s, []);
  check("readiness: Extra checks don't count", r.total === 5 && r.met === 0 && r.extraTotal === 1 && r.extraMet === 1, JSON.stringify({ t: r.total, m: r.met, et: r.extraTotal, em: r.extraMet }));
  check("readiness: items remember their index + Extra flag", r.items.some((it) => it.extra && it.i === 0));
  const hiR = lessonReadiness(l, s, [], { lang: "hi", ready: HI["l3-two-octaves"]?.ready });
  check("readiness: Hinglish text for statements, same tick key",
    hiR.items.find((it) => it.i === 5)?.text.startsWith("Dono scale") && hiR.items.find((it) => it.i === 5)?.key === r.items.find((it) => it.i === 5)?.key);
  check("readiness: Hinglish templates for tracked checks", /saaf/.test(hiR.items.find((it) => it.i === 3)?.text || ""), hiR.items.find((it) => it.i === 3)?.text);
  check("isExtraCheck: statements are Core", !isExtraCheck("I can…", ex) && isExtraCheck({ chapter: "rm-minor" }, ex));
  for (const id of EXTRA_CHAPTERS) check(`extra chapter exists: ${id}`, COURSE.some((c) => c.id === id));
  const ml = lessonInHinglish(l, HI["l3-two-octaves"]);
  check("lessonInHinglish: steps replaced, English untouched", ml.steps[0] !== l.steps[0] && ml.steps.length === l.steps.length && l.steps[0].startsWith("Learn the pattern"));
  const ch = COURSE.find((c) => c.id === "rm-minor");
  const mc = chapterInHinglish(ch, HI["rm-minor"]);
  check("chapterInHinglish: words replaced, staff + answers kept",
    mc.blocks[3].annotated.notes === ch.blocks[3].annotated.notes && mc.blocks[3].annotated.marks[1].at === 0 && /ghar/.test(mc.blocks[3].annotated.marks[1].text)
      && mc.checks[0].answer === 1 && mc.checks[0].options[1] === "E minor" && mc.blocks[14] === ch.blocks[14]);
}

// ---------- coverage ----------
const DEVANAGARI = /[ऀ-ॿ]/;
let checked = 0;
for (const lv of [...PATH, { id: "away", lessons: AWAY_LESSONS }]) {
  for (const l of lv.lessons) {
    if (!pick(l.id, lv.id)) continue;
    checked++;
    const why = WHY[l.id];
    check(`why (English): ${l.id}`, typeof why === "string" && why.length > 60 && !DEVANAGARI.test(why), why ? "" : "missing");
    const errs = lessonOverlayErrors(l, HI[l.id], lessonSongs(l));
    check(`Hinglish: ${l.id}`, !errs.length, errs.slice(0, 6).join("\n    "));
  }
}
for (const c of COURSE) {
  if (!pick(c.id, c.stage)) continue;
  checked++;
  const why = WHY[c.id];
  check(`why (English): ${c.id}`, typeof why === "string" && why.length > 60 && !DEVANAGARI.test(why), why ? "" : "missing");
  const errs = chapterOverlayErrors(c, HI[c.id]);
  check(`Hinglish: ${c.id}`, !errs.length, errs.slice(0, 6).join("\n    "));
}
const known = new Set([...lessons.map((l) => l.id), ...COURSE.map((c) => c.id)]);
if (!ONLY.length) {
  for (const id of Object.keys(WHY)) check(`why: ${id} is a lesson or chapter`, known.has(id));
  for (const id of Object.keys(HI)) check(`Hinglish: ${id} is a lesson or chapter`, known.has(id));
}
console.log(`${checked} lessons/chapters checked`);
if (failures) { console.log(`\n${failures} FAILED`); process.exit(1); }
console.log("\nALL PASS");
