// "Done for today — what else?" (user, 2026-11-29: "in any current lesson, what if I am done with
// today's part? what else to practice?"). A lesson's day-count checks (`days: n`) take one day per
// calendar day, so once today is in, more of the same won't move them. This picks what to do with
// the rest of the practice time, from progress — pure, so the lesson page, Today and tests share it.
//
// Order: what's still open in this lesson (not per-day) → a day still to earn in a neighbouring
// lesson (an open one before it, or the next one — nothing is locked) → a piece to use the skill in →
// one older exercise to keep alive → the next lesson → ears & reading (rest the bow arm).

import { ALL_LESSONS, AWAY_LESSONS, lessonSongs } from "../data/lessons.js";
import { exerciseById } from "../data/exercises.js";
import { allBuiltInSongs } from "../data/songs.js";
import { COURSE } from "../data/course.js";
import { TRAINERS } from "../data/trainers.js";
import { lessonReadiness } from "./readiness.js";
import { lessonExtras } from "../data/extras.js";

const SONG_MAP = new Map(allBuiltInSongs().map((x) => [x.id, x]));
const DAY = 864e5;
const isDayCheck = (c) => !!(c && typeof c === "object" && c.days && (c.ex || c.take));

const T = {
  en: {
    open: "Still open here", openTake: "Record it now, then listen back once.", openTick: "Try it now — tick it when it's true.",
    day: "Earn today's day", dayIn: (t) => `in “${t}”`,
    piece: "Put it in a piece", pieceWhy: (t) => `Play it slowly and listen only for this lesson's skill — ${t}.`,
    learnIt: "learn it", known: "a piece you know",
    review: "Keep it alive", reviewWhy: "Once or twice, cleanly, at your best tempo — so it doesn't slip.",
    ago: (n) => (n <= 0 ? "played today" : n === 1 ? "last played yesterday" : `last played ${n} days ago`),
    ahead: "Look ahead", aheadWhy: "Nothing is locked: read its steps and try its first exercise slowly.",
    rest: "Rest the bow arm", restWhy: "Tired repetitions build tension — when the arm is tired, stop playing. Your ears and eyes can keep going.",
    chapter: (i) => `Read music · chapter ${i}`, trainer: "Trainer",
  },
  hi: {
    open: "Yahan abhi baaki", openTake: "Abhi record karo, phir ek baar sun lo.", openTick: "Abhi try karo — sach ho to tick karo.",
    day: "Aaj ka din kamao", dayIn: (t) => `“${t}” mein`,
    piece: "Ise ek piece mein bajao", pieceWhy: (t) => `Dheere bajao aur sirf is lesson ki cheez suno — ${t}.`,
    learnIt: "seekho", known: "jo piece tumhe aata hai",
    review: "Purana yaad rakho", reviewWhy: "Ek-do baar, saaf, apne best tempo pe — taaki haath se na nikle.",
    ago: (n) => (n <= 0 ? "aaj bajaya" : n === 1 ? "kal bajaya tha" : `${n} din pehle bajaya tha`),
    ahead: "Aage jhaanko", aheadWhy: "Kuch lock nahi hai: steps padho aur pehli exercise dheere try karo.",
    rest: "Bow wale haath ko aaram do", restWhy: "Thake haath se repeat karne se tension banti hai — haath thake to bajana band karo. Kaan aur aankhein kaam karti rahein.",
    chapter: (i) => `Read music · chapter ${i}`, trainer: "Trainer",
  },
};

/** Has today's part of this lesson been done? = it has open day-count checks and every one of them
 *  already got today's day (the "Done for today" tag). `r` = lessonReadiness(l, …). */
export function todayPartDone(l, r) {
  const day = r.items.filter((it) => !it.extra && !it.met && isDayCheck(l.ready?.[it.i]));
  return day.length > 0 && day.every((it) => it.today);
}

/**
 * What else to practise today in lesson `l` once its daily part is in.
 * @returns {null | Array<{ id, kind, kicker, title, meta?, why?, to?, action?, scroll?, icon }>}
 *   null when today's part isn't done yet (or the lesson is complete / has no day-count check).
 */
export function moreForToday(l, s, recs = [], { lang = "en", r = null, now = Date.now() } = {}) {
  const W = T[lang === "hi" ? "hi" : "en"];
  r = r || lessonReadiness(l, s, recs, { lang });
  if (s.done?.[l.id] || !todayPartDone(l, r)) return null;
  const out = [];
  const used = new Set();
  const list = l.levelId === "away" ? AWAY_LESSONS : ALL_LESSONS;
  const li = list.findIndex((x) => x.id === l.id);
  const upto = list.slice(0, li + 1);
  const next = list.slice(li + 1).find((x) => !s.done?.[x.id]) || null;
  const lastPlayed = (id) => (s.exLog?.[id] || []).reduce((m, [t]) => Math.max(m, t), 0);
  const midnight = (t) => new Date(t).setHours(0, 0, 0, 0);
  const daysAgo = (t) => Math.round((midnight(now) - midnight(t)) / DAY);

  // 1 · this lesson's checks that aren't per-day (a take, a statement to test, a trainer…)
  for (const it of r.items.filter((x) => !x.extra && !x.met && !x.today).slice(0, 2)) {
    const base = { id: `open:${it.i}`, kind: "open", kicker: W.open, title: it.text };
    if (it.kind === "manual") out.push({ ...base, why: W.openTick, scroll: "lesson-ready", icon: "check" });
    else if (it.kind === "take") out.push({ ...base, why: W.openTake, action: it.action, icon: "mic" });
    else out.push({ ...base, meta: it.meta, to: it.to, icon: it.kind === "ex" ? "target" : it.kind === "song" ? "music" : "sparkle" });
  }

  // 2 · a day still to earn in an open lesson before this one (nearest first), then in the next one
  const near = [...upto.slice(0, -1).reverse().filter((x) => !s.done?.[x.id]).slice(0, 4), next].filter(Boolean);
  let days = 0;
  for (const ol of near) {
    if (days >= 2) break;
    const or = lessonReadiness(ol, s, recs, { lang });
    for (const it of or.items) {
      if (days >= 2) break;
      if (it.extra || it.met || it.today || !isDayCheck(ol.ready?.[it.i])) continue;
      // a take from here would be filed under THIS lesson — open the other lesson instead
      out.push({ id: `day:${ol.id}:${it.i}`, kind: "day", kicker: W.day, title: it.text, meta: `${W.dayIn(ol.title)} · ${it.meta}`,
        to: it.kind === "take" ? `lesson/${ol.id}` : it.to, icon: it.kind === "take" ? "mic" : "target" });
      used.add(ol.id);
      days++;
    }
  }

  // 3 · a piece: this lesson's own (still to learn first), else the newest one you've learned, else one to learn
  const songsOf = (ls) => ls.flatMap((x) => lessonSongs(x).map((p) => SONG_MAP.get(p.id))).filter(Boolean);
  const own = songsOf([l]);
  const before = songsOf([...upto].reverse());
  const song = own.find((x) => !s.done?.[x.id]) || own[0] || before.find((x) => s.done?.[x.id]) || before[0] || null;
  if (song) {
    out.push({ id: `piece:${song.id}`, kind: "piece", kicker: W.piece, title: song.title,
      meta: s.done?.[song.id] ? W.known : W.learnIt, why: W.pieceWhy(l.title), to: `song/${song.id}`, icon: "music" });
  }

  // 4 · one older exercise to keep alive: the one played longest ago (only ones you've played before)
  const mine = new Set(l.exercises || []);
  const pool = [...new Set(upto.slice(0, -1).flatMap((x) => x.exercises || []))]
    .filter((id) => !mine.has(id) && lastPlayed(id) > 0 && !out.some((o) => o.to === `exercise/${id}`))
    .map(exerciseById).filter(Boolean)
    .sort((a, b) => lastPlayed(a.id) - lastPlayed(b.id));
  const old = pool[0];
  if (old && daysAgo(lastPlayed(old.id)) >= 1) {
    out.push({ id: `review:${old.id}`, kind: "review", kicker: W.review, title: old.title,
      meta: `${W.ago(daysAgo(lastPlayed(old.id)))}${s.exBpm?.[old.id] ? ` · ${s.exBpm[old.id]} BPM` : ""}`, why: W.reviewWhy, to: `exercise/${old.id}`, icon: "loop" });
  }

  // 5 · the next lesson, unless a day from it is already on the list
  if (next && !used.has(next.id)) {
    out.push({ id: `ahead:${next.id}`, kind: "ahead", kicker: W.ahead, title: next.title, meta: next.goal, why: W.aheadWhy, to: `lesson/${next.id}`, icon: "path" });
  }

  // 6 · ears & reading: a Read-music chapter these lessons point at (Core first), else a trainer
  const read = [...new Set([...upto, next].filter(Boolean).flatMap((x) => x.read || []))];
  const ci = COURSE.findIndex((c) => read.includes(c.id) && !s.done?.[c.id]);
  const trainer = [...new Set([l, ...[...upto].reverse()].flatMap((x) => x.trainers || []))].map((id) => TRAINERS.find((t) => t.id === id)).find(Boolean);
  if (ci >= 0) out.push({ id: `rest:${COURSE[ci].id}`, kind: "rest", kicker: W.rest, title: COURSE[ci].title, meta: W.chapter(ci + 1), why: W.restWhy, to: `read/${COURSE[ci].id}`, icon: "book" });
  else if (trainer) out.push({ id: `rest:${trainer.id}`, kind: "rest", kicker: W.rest, title: trainer.title, meta: W.trainer, why: W.restWhy, to: `train/${trainer.id}`, icon: "sparkle" });

  return out;
}

// ---------------------------------------------------------------------------------------------
// Practice loop (user, 2026-11-29: "I wanted more of something that I can continuously practise"):
// rounds of a few minutes that go round until you stop. This lesson's exercise comes back every
// other round with a new thing to listen for; in between, the piece, an older drill and a day to
// earn in the next lesson. Same material, a fresh focus each time — that keeps an hour useful.

const AREA = { bowing: "bow", tone: "bow", intonation: "hand", shifting: "hand", vibrato: "hand", raag: "hand", ornaments: "hand", rhythm: "time", speed: "time" };
const REC = { en: "Record this round, then listen back once.", hi: "Yeh round record karo, phir ek baar suno.", rec: true };
const FOCUS = {
  bow: [
    { en: "Lower half only, frog to middle — the same sound as a whole bow.", hi: "Sirf neeche ka aadha bow, frog se beech tak — awaaz poore bow jaisi." },
    { en: "Upper half only, middle to tip — keep weight in the tip with your first finger.", hi: "Sirf upar ka aadha, beech se tip tak — pehli ungli se tip mein weight rakho." },
    { en: "Eyes closed — listen only to the bow changes.", hi: "Aankhein band — sirf bow change suno." },
    { en: "Soft: a lighter bow, a little faster, nearer the fingerboard — still a clear tone.", hi: "Dheema: halka bow, thoda tez, fingerboard ke paas — awaaz phir bhi saaf." },
    REC,
    { en: "Strong: more weight and more bow, nearer the bridge — no crunch.", hi: "Zor se: zyada weight aur zyada bow, bridge ke paas — kharkharahat nahi." },
    { en: "One rung slower than usual — every note exactly the same.", hi: "Apne tempo se ek rung dheere — har note bilkul ek jaisa." },
    { en: "With the tanpura on — let every note sit in the drone.", hi: "Tanpura chala ke — har note drone mein baithe." },
  ],
  hand: [
    { en: "With the tanpura on — Sa and Pa should ring with it.", hi: "Tanpura chala ke — Sa aur Pa uske saath goonjein." },
    { en: "Sing each phrase first, then play it.", hi: "Har phrase pehle gaao, phir bajao." },
    { en: "One rung slower — place each finger before the bow moves.", hi: "Ek rung dheere — bow chalne se pehle ungli jagah pe rakho." },
    REC,
    { en: "Keep fingers down whenever you can — lift only what you must.", hi: "Jahan ho sake ungliyan neeche rakho — sirf zaroori ungli uthao." },
    { en: "Eyes closed — let your ear correct the finger.", hi: "Aankhein band — kaan ko ungli theek karne do." },
    { en: "Light fingers: press only as hard as the note needs.", hi: "Halki ungliyan: utna hi dabao jitna note ko chahiye." },
  ],
  time: [
    { en: "One rung slower with the theka — dead even.", hi: "Theka ke saath ek rung dheere — bilkul barabar." },
    { en: "Accent the first note of every beat, then play it with no accents.", hi: "Har beat ke pehle note pe zor, phir bina zor ke bajao." },
    { en: "Count the beats in your head the whole way through.", hi: "Poore samay mann mein beats gino." },
    REC,
    { en: "One pass a rung faster, then back to your tempo.", hi: "Ek baar ek rung tez, phir apne tempo pe wapas." },
    { en: "Soft and even — no rushing at the end of a line.", hi: "Dheema aur barabar — line ke end pe jaldi nahi." },
  ],
};
const L = {
  en: {
    lesson: "This lesson", review: "Keep it alive", piece: "Piece", earns: (t) => `Earns a day in “${t}”`,
    reviewFocus: "Once or twice, cleanly, at your best tempo.", aheadFocus: (b) => `Clean at ${b} BPM or faster — warm up a rung below.`,
    pieceFocus: [(t) => `Listen only for this lesson's skill — ${t}.`, () => "Record it, listen back, and play the worst bar five times slowly."],
  },
  hi: {
    lesson: "Yeh lesson", review: "Purana yaad rakho", piece: "Piece", earns: (t) => `“${t}” mein ek din`,
    reviewFocus: "Ek-do baar, saaf, apne best tempo pe.", aheadFocus: (b) => `${b} BPM ya tez, saaf — pehle ek rung dheere warm-up.`,
    pieceFocus: [(t) => `Sirf is lesson ki cheez suno — ${t}.`, () => "Record karo, suno, aur sabse kamzor bar paanch baar dheere bajao."],
  },
};

/**
 * The practice loop for lesson `l`: one cycle of rounds (the strip goes round it until you stop).
 * @returns {Array<{ id, text, label, role, detail?, focus, to, icon, min, action? }>} ([] = nothing to loop)
 */
export function practiceLoop(l, s, recs = [], { lang = "en", now = Date.now() } = {}) {
  const H = lang === "hi" ? "hi" : "en";
  const W = L[H];
  const extra = lessonExtras(l);
  const list = l.levelId === "away" ? AWAY_LESSONS : ALL_LESSONS;
  const li = list.findIndex((x) => x.id === l.id);
  const upto = list.slice(0, li + 1);
  const next = list.slice(li + 1).find((x) => !s.done?.[x.id]) || null;
  const lastPlayed = (id) => (s.exLog?.[id] || []).reduce((m, [t]) => Math.max(m, t), 0);
  const midnight = (t) => new Date(t).setHours(0, 0, 0, 0);
  const bpmOf = (ex) => s.exBpm?.[ex.id] || ex.ladder[0];

  // the lesson's own (Core) exercises — the ones its day checks ask for first
  const dayEx = new Set((l.ready || []).filter((c) => c?.ex && c.days).map((c) => c.ex));
  const mains = (l.exercises || []).filter((id) => !extra.has(id)).map(exerciseById).filter(Boolean)
    .sort((a, b) => dayEx.has(b.id) - dayEx.has(a.id));

  // a day to earn: open day-count exercise checks in open earlier lessons or the next one, not yet counted today
  const aheads = [];
  for (const ol of [...upto.slice(0, -1).reverse().filter((x) => !s.done?.[x.id]).slice(0, 4), next].filter(Boolean)) {
    const or = lessonReadiness(ol, s, recs);
    for (const it of or.items) {
      const c = ol.ready?.[it.i];
      const ex = c?.ex && c.days ? exerciseById(c.ex) : null;
      if (!ex || it.extra || it.met || it.today || aheads.length >= 2 || mains.some((m) => m.id === ex.id)) continue;
      const target = c.bpm || ex.ladder[ex.ladder.length - 1];
      aheads.push({ text: ex.title, label: ex.title, role: W.earns(ol.title), detail: `${target} BPM`, focus: W.aheadFocus(target), to: `exercise/${ex.id}`, icon: "target", min: 4 });
    }
  }

  // older exercises, played longest ago first
  const mine = new Set([...(l.exercises || []), ...aheads.map((a) => a.to.slice(9))]);
  const reviews = [...new Set(upto.slice(0, -1).flatMap((x) => x.exercises || []))]
    .filter((id) => !mine.has(id) && lastPlayed(id) > 0).map(exerciseById).filter(Boolean)
    .sort((a, b) => lastPlayed(a.id) - lastPlayed(b.id)).slice(0, 3)
    .map((ex) => {
      const d = Math.round((midnight(now) - midnight(lastPlayed(ex.id))) / DAY);
      return { text: ex.title, label: ex.title, role: W.review, detail: T[H].ago(d), focus: W.reviewFocus, to: `exercise/${ex.id}`, icon: "loop", min: 3 };
    });

  // the piece: this lesson's own, else the newest one you've learned, else one to learn
  const songsOf = (ls) => ls.flatMap((x) => lessonSongs(x).map((p) => SONG_MAP.get(p.id))).filter(Boolean);
  const own = songsOf([l]);
  const before = songsOf([...upto].reverse());
  const song = own.find((x) => !s.done?.[x.id]) || own[0] || before.find((x) => s.done?.[x.id]) || before[0] || null;
  const piece = (k) => song && { text: song.title, label: song.title, role: W.piece, focus: W.pieceFocus[k](l.title), to: `song/${song.id}`, icon: k ? "mic" : "music", min: 5, ...(k ? { action: "record" } : {}) };

  // this lesson's exercise, a new focus each time it comes round (each exercise walks its own list)
  const seen = new Map();
  const main = () => {
    if (!mains.length) return null;
    const n = [...seen.values()].reduce((a, b) => a + b, 0);
    const ex = mains[n % mains.length];
    const k = seen.get(ex.id) || 0;
    seen.set(ex.id, k + 1);
    const bank = FOCUS[AREA[(ex.focus || [])[0]] || "bow"];
    const f = bank[k % bank.length];
    return { text: ex.title, label: ex.title, role: W.lesson, detail: `${bpmOf(ex)} BPM`, focus: f[H], to: `exercise/${ex.id}`, icon: f.rec ? "mic" : "target", min: 4, ...(f.rec ? { action: "record" } : {}) };
  };

  const rv = [...reviews];
  const ah = [...aheads];
  const between = ["review", "piece0", "ahead", "review", "piece1", "ahead"].map((p) => {
    if (p === "review") return rv.shift() || ah.shift() || null;
    if (p === "ahead") return ah.shift() || rv.shift() || null;
    return piece(p === "piece0" ? 0 : 1) || rv.shift() || ah.shift() || null;
  });
  const out = [];
  for (const b of between) {
    const m = main();
    if (m) out.push(m);
    if (b) out.push(b);
  }
  return out.map((it, i) => ({ id: `loop:${i}`, ...it }));
}
