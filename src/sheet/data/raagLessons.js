// Raags, one at a time (user, 2026-11-25: "raag one at a time… I don't wanna spend too much time on it
// at the start, maybe move them to later stages… I want actual practice and vibrato too"). Each raag
// is its own lesson of two or three weeks; they live in two later levels (advHindustani.js LEVELS):
// "Raags, one at a time" after Bowing & ornaments, "More raags" after Expression & mastery.
// The lesson text is one template filled from RAAG_SPECS + the raag card (reference.js); the Hinglish
// overlay uses the same template (data/hinglish/raags.js) and the "why" lives in data/why/raags.js.
// Fingerings are first position with Sa = D: D string S r R g G m M · A string P d D n N S' ·
// G string m, P, d, D, n, N, · E string R'.
// Import only from ./links.js and ./reference.js here (advHindustani.js imports this file).

import { yt } from "./links.js";
import { RAAGS } from "./reference.js";

/** One entry per raag lesson, in path order. `ex` + `bpm` = the aroh/avroh check (clean on 3 days). */
export const RAAG_SPECS = [
  // ---------- level "Raags, one at a time" ----------
  {
    raag: "bhoopali", ex: "ex-bhoopali", bpm: 72, song: "song-bhoopali-teentaal", songNote: "Five swaras in Teentaal — the gentlest first bandish.",
    when: "An evening raag; peaceful and devotional.",
    special: "Only five swaras — no Ma and no Ni. Ga is its heart.",
    fingers: "only fingers you already know. R is the 1st and G the high 2nd finger on the D string, P the open A, D the 1st finger on the A string, S' the 3rd. Leave out the 3rd finger on the D string (Ma) and the 2nd on the A string (Ni). Mandra D, is the 2nd finger on the G string (B).",
    pakad: "G R S D, · S R G · P G · D P G · R S",
    mistakes: ["Slipping in Ma or Ni out of habit from the saptak.", "Rushing past Ga — it's the swara to rest on."],
  },
  {
    raag: "yaman", ex: "ex-yaman", bpm: 60, song: "song-yaman-teentaal", songNote: "Tivra M, and phrases that start from mandra Ni.",
    when: "An evening raag; calm and expansive.",
    special: "All shuddha swaras except tivra Ma, and its phrases like to start from mandra Ni (N, R G) rather than from Sa.",
    fingers: "tivra M is a high 3rd finger on the D string (G♯) — it reaches up toward where the 4th finger would go. Mandra N, is the same high 3rd finger on the G string (C♯). Everything else is the saptak you know.",
    pakad: "N, R G R S · P M G R S",
    mistakes: ["Playing shuddha m (the 3rd finger in its usual place) — Yaman's Ma is always the high one.", "Starting every phrase on Sa: Yaman likes to start from mandra Ni."],
  },
  {
    raag: "kafi", ex: "ex-kafi", bpm: 72, song: "song-kafi-dadra", songNote: "Komal g and komal n in a folk tune.", read: ["rm-modes"],
    when: "A raag of spring and Holi; folk-like and joyful.",
    special: "Komal ga and komal ni. Pa is its strongest swara.",
    fingers: "low 2 on both strings — komal g is F on the D string, komal n is C on the A string (the 2nd finger touches the 1st). Everything else as in the saptak.",
    pakad: "S S R R g g m m P",
    mistakes: ["High 2 creeping back (F♯ or C♯) out of habit.", "Playing it like a plain scale — lean on Pa and let the phrases swing like a folk song."],
  },
  {
    raag: "khamaj", ex: "ex-hin-khamaj", bpm: 72, song: "song-khamaj-keherwa", songNote: "N going up, n coming down — both in one phrase.",
    when: "A night raag; romantic and playful.",
    special: "Shuddha Ni going up, komal ni coming down. Re is only a light touch going up, and it likes to rest on Ga. It's the flavour of thumri and light music.",
    fingers: "going up, N is the high 2nd finger on the A string (C♯); coming down, n is low 2 (C). The same finger changes place with the direction of the melody.",
    pakad: "n D m P D · m G",
    mistakes: ["Playing komal n going up, or shuddha N coming down.", "Leaning on Re in the aroh — it's only a light touch there."],
  },
  {
    raag: "desh", ex: "ex-hin-desh", bpm: 72, song: "song-desh-rupak", songNote: "Meend on R m P, and on the way down from S'.",
    when: "A night and monsoon raag; romantic, and often patriotic.",
    special: "Ga and Dha are skipped going up, komal ni comes down, and Re is its heart. R G N, S closes its phrases.",
    fingers: "like Khamaj — N (high 2, C♯) going up, n (low 2, C) coming down. Going up, skip the 2nd finger on the D string (Ga) and the 1st on the A string (Dha). The close R G N, S dips to mandra Ni: the high 3rd finger on the G string (C♯).",
    pakad: "R m P N S' · S' n D P · D m G R · G N, S",
    mistakes: ["Playing Ga or Dha on the way up.", "Making it sound like Khamaj: Desh leans on Re and Pa, Khamaj rests on Ga."],
  },
  {
    raag: "bhairav", ex: "ex-bhairav", bpm: 60, song: "song-bhairav-teentaal", songNote: "Andolan on komal r and d.",
    when: "The great dawn raag; grave and meditative.",
    special: "Komal re and komal dha, played with a slow sway (andolan) — the soul of the raag.",
    fingers: "komal r is low 1 on the D string (E♭, right by the nut) and komal d is low 1 on the A string (B♭). G and N stay high 2 (F♯, C♯), so there's a wide gap between the 1st and 2nd fingers.",
    pakad: "G m d d P · G m r r S",
    mistakes: ["The 1st finger creeping back up to shuddha R or D.", "Andolan that's too fast — it should sway slowly, like breathing, not shake like vibrato."],
  },
  // ---------- level "More raags" ----------
  {
    raag: "durga", ex: "ex-hin-durga", bpm: 90, song: "song-durga-keherwa", songNote: "Durga's five swaras in Keherwa.",
    when: "A night raag; gentle and joyful.",
    special: "Five swaras (S R m P D) — no Ga and no Ni. Ma is its heart, and S R D, S, dropping to mandra Dha before Sa, is its fingerprint.",
    fingers: "skip the 2nd finger on both the D and the A string (no Ga, no Ni). Phrases dip to mandra D, — the 2nd finger on the G string (B) — before Sa.",
    pakad: "R m P D · m P D · m R · S R D, S",
    mistakes: ["Resting on Pa on the way down.", "Slipping in Ga between Re and Ma."],
  },
  {
    raag: "bhairavi", ex: "ex-bhairavi", bpm: 60,
    when: "A morning raag, traditionally the last piece of a concert; tender and devotional.",
    special: "All four komal swaras: r g d n. Ma is its heart.",
    fingers: "every 1st and 2nd finger is low — r is low 1 and g low 2 on the D string, d is low 1 and n low 2 on the A string. The fingers sit close together near the nut. Mandra d, is the low 2nd finger on the G string (B♭), n, the 3rd (C).",
    pakad: "m g · r g · S r S · d, n, S",
    mistakes: ["Low 1 not low enough — komal r sits very close to the nut.", "Losing the hand frame: the fingers move, the hand stays."],
  },
  {
    raag: "bihag", ex: "ex-hin-bihag", bpm: 72, song: "song-bihag-teentaal", songNote: "Built on Bihag's pakad.",
    when: "A night raag; graceful and romantic.",
    special: "Re and Dha are skipped going up. Tivra Ma appears only as a light touch between two Pa's (P M P G); shuddha Ma does everything else.",
    fingers: "mostly the saptak you know. Tivra M is a high 3rd finger on the D string (G♯), touched lightly; mandra N, is the high 3rd finger on the G string (C♯).",
    pakad: "N, S G m P · M P G m G R S",
    mistakes: ["Holding the tivra Ma — it's only a touch.", "Playing Re or Dha on the way up."],
  },
  {
    raag: "bageshri", ex: "ex-hin-bageshri", bpm: 60, song: "song-bageshri-teentaal", songNote: "Ma as home, and almost no Pa.",
    when: "A late-evening raag; full of longing.",
    special: "Komal ga and komal ni, Ma as its home, and Pa used sparingly or not at all.",
    fingers: "komal g is low 2 on the D string (F), komal n low 2 on the A string (C). It rises from below Sa: n, is the 3rd finger on the G string (C), D, the 2nd (B).",
    pakad: "D, n, S m · g m D · n D m · g R S",
    mistakes: ["Using Pa freely — it hardly appears.", "Not coming home to Ma."],
  },
  {
    raag: "malkauns", ex: "ex-malkauns", bpm: 60, song: "song-malkauns-jhaptaal", songNote: "Malkauns in Jhaptaal — ten beats.",
    when: "A late-night raag; deep and meditative.",
    special: "Five swaras — S g m d n — with no Re and no Pa.",
    fingers: "komal g is low 2 and m the 3rd finger on the D string; komal d is low 1 and komal n low 2 on the A string; mandra n, is the 3rd finger on the G string (C). There's no Pa, so the open A string stays silent — tune the tanpura's first string to Ma.",
    pakad: "m g · m d n d m · g m g S",
    mistakes: ["Letting the open A string (Pa) ring — Malkauns has no Pa.", "Komal d (B♭) too high."],
  },
  {
    raag: "todi", ex: "ex-hin-todi", bpm: 50, song: "song-todi-teentaal", songNote: "Slow — time to place every komal swara.",
    when: "A late-morning raag; serious and tender.",
    special: "Komal re, ga and dha with tivra Ma, and Pa mostly only on the way down. The hardest raag here to play in tune.",
    fingers: "komal r and g are very low (low 1 and low 2 on the D string, close to the nut), tivra M is high (the high 3rd finger, G♯), komal d is low 1 on the A string and N is high 2 (C♯). The hand stretches both ways.",
    pakad: "d, N, S r g · r · S",
    mistakes: ["Komal r and g not low enough.", "Leaning on Pa — it's weak and only passing."],
  },
];

const CARD = new Map(RAAGS.map((r) => [r.id, r]));
export const raagName = (spec) => CARD.get(spec.raag)?.name || spec.raag;
export const raagLessonId = (spec) => `lr-${spec.raag}`;

/** The lesson for one spec. Steps/ready in the same order as the Hinglish template (data/hinglish/raags.js). */
function raagLesson(spec) {
  const card = CARD.get(spec.raag);
  const name = raagName(spec);
  return {
    id: raagLessonId(spec), title: `Raag ${name}`, mins: 25, tools: ["raags", "fingerboard"], trainers: ["swara"],
    ...(spec.read ? { read: spec.read } : {}),
    goal: `Get to know one raag properly: ${name}'s swaras in tune, its pakad from memory${spec.song ? ", and one composition played with the theka" : ""}.`,
    steps: [
      `Listen before you play: put on a recording of ${name} (the searches below) while you tune or rest, every day you're on this raag. You're learning how it moves, not just its notes.`,
      `${name} at a glance — aroh (going up): ${card.aroh} · avroh (coming down): ${card.avroh}. ${spec.special} ${spec.when}`,
      `On the violin, with Sa = D: ${spec.fingers} Check it on the Fingerboard tool first.`,
      `Sing the aroh and avroh with the tanpura, then play them slowly (the exercise below), 2 beats per swara. Stay a little longer on ${card.vadi}: the vadi, the raag's most important swara.`,
      `The pakad — ${spec.pakad} — is the short phrase people recognise ${name} by. Play it until it comes out by itself, then make 3–4 small phrases of your own from it.`,
      spec.song
        ? "Then the composition below: 4 bars at a time with the theka, then the whole piece."
        : `There's no composition for ${name} here yet: play the pakad and your own phrases slowly over the tanpura for five minutes — that's a first alaap.`,
      `Stay with ${name} for two or three weeks. Keep your daily sound warm-up and your pieces going — the raag is one part of the hour, not all of it.`,
    ],
    mistakes: spec.mistakes,
    tip: `In Swara ear, choose “In a raag” → ${name} and name the swaras you hear over the drone. Your ear learns a raag faster that way than by playing alone.`,
    exercises: [spec.ex],
    songs: spec.song ? [{ id: spec.song, note: spec.songNote }] : [],
    videos: [yt(`raag ${name.toLowerCase()} violin`), yt(`raag ${name.toLowerCase()} aroh avroh pakad`)],
    ready: [
      { ex: spec.ex, bpm: spec.bpm, days: 3 },
      `I can play ${name}'s pakad from memory, in tune with the drone.`,
      ...(spec.song ? [{ song: spec.song }] : []),
      { take: true, text: `A take of ${name}: aroh, avroh and pakad` },
    ],
  };
}

const FIRST = RAAG_SPECS.slice(0, 6);
const MORE = RAAG_SPECS.slice(6);
export const RAAG_LESSONS_FIRST = FIRST.map(raagLesson);
export const RAAG_LESSONS_MORE = MORE.map(raagLesson);
