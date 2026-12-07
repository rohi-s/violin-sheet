// Advanced Western technique: positions, harmonics, chords, double-stop scales, bow strokes, repertoire.
// Content pack merged by data/lessons.js (PATH), data/exercises.js (EXERCISES)
// and data/songs.js (SONGS). Same schemas as those files. Import helpers only
// from ./links.js (yt, link, IMSLP) — never from lessons/exercises/songs.js
// (that would be an import cycle).
//
// Every notation here is an ORIGINAL pattern or composition written for this
// app (scales, arpeggios, chord progressions, études). Fingerings in `how`
// assume Western G D A E tuning — the exercises pin their own `sa`.

import { yt, link, IMSLP } from "./links.js";

// IMSLP work pages added for this pack — each fetched and checked to resolve to
// the right work (2026-11-19). The base set lives in links.js (IMSLP).
const SCORE = {
  paganini: link("Paganini — 24 Caprices Op.1 (IMSLP)", "https://imslp.org/wiki/24_Caprices_for_Solo_Violin,_Op.1_(Paganini,_Niccol%C3%B2)", "score"),
  dont35: link("Dont — 24 Études or Caprices Op.35 (IMSLP)", "https://imslp.org/wiki/24_Etudes_or_Caprices,_Op.35_(Dont,_Jakob)", "score"),
  fiorillo: link("Fiorillo — 36 Caprices Op.3 (IMSLP)", "https://imslp.org/wiki/36_Caprices_for_Violin,_Op.3_(Fiorillo,_Federigo)", "score"),
  sevcik2: link("Ševčík — School of Bowing Technique Op.2 (IMSLP)", "https://imslp.org/wiki/School_of_Bowing_Technique,_Op.2_(%C5%A0ev%C4%8D%C3%ADk,_Otakar)", "score"),
  flesch: link("Flesch — Das Skalensystem / Scale System, 1926 (IMSLP)", "https://imslp.org/wiki/Das_Skalensystem_(Flesch,_Carl)", "score"),
  hrimaly: link("Hřímalý — Scale-Studies for Violin (IMSLP)", "https://imslp.org/wiki/Scale-Studies_for_Violin_(H%C5%99%C3%ADmal%C3%BD,_Jan)", "score"),
  seitz2: link("Seitz — Student Concerto No.2 Op.13 (IMSLP)", "https://imslp.org/wiki/Student_Concerto_No.2,_Op.13_(Seitz,_Friedrich)", "score"),
  vivaldiAm: link("Vivaldi — Concerto in A minor RV 356 (IMSLP)", "https://imslp.org/wiki/Violin_Concerto_in_A_minor,_RV_356_(Vivaldi,_Antonio)", "score"),
  accolay: link("Accolay — Concerto No.1 in A minor (IMSLP)", "https://imslp.org/wiki/Violin_Concerto_No.1_in_A_minor_(Accolay,_Jean-Baptiste)", "score"),
  bachAm: link("Bach — Concerto in A minor BWV 1041 (IMSLP)", "https://imslp.org/wiki/Violin_Concerto_in_A_minor,_BWV_1041_(Bach,_Johann_Sebastian)", "score"),
  bachE: link("Bach — Concerto in E major BWV 1042 (IMSLP)", "https://imslp.org/wiki/Violin_Concerto_in_E_major,_BWV_1042_(Bach,_Johann_Sebastian)", "score"),
  viotti22: link("Viotti — Concerto No.22 in A minor (IMSLP)", "https://imslp.org/wiki/Violin_Concerto_No.22_(Viotti,_Giovanni_Battista)", "score"),
  viotti23: link("Viotti — Concerto No.23 in G major (IMSLP)", "https://imslp.org/wiki/Violin_Concerto_No.23_(Viotti,_Giovanni_Battista)", "score"),
  mozart3: link("Mozart — Concerto No.3 in G, K.216 (IMSLP)", "https://imslp.org/wiki/Violin_Concerto_No.3_in_G_major,_K.216_(Mozart,_Wolfgang_Amadeus)", "score"),
  mozart4: link("Mozart — Concerto No.4 in D, K.218 (IMSLP)", "https://imslp.org/wiki/Violin_Concerto_No.4_in_D_major,_K.218_(Mozart,_Wolfgang_Amadeus)", "score"),
  mozart5: link("Mozart — Concerto No.5 in A, K.219 (IMSLP)", "https://imslp.org/wiki/Violin_Concerto_No.5_in_A_major,_K.219_(Mozart,_Wolfgang_Amadeus)", "score"),
  bruch: link("Bruch — Concerto No.1 in G minor Op.26 (IMSLP)", "https://imslp.org/wiki/Violin_Concerto_No.1,_Op.26_(Bruch,_Max)", "score"),
  mendelssohn: link("Mendelssohn — Concerto in E minor Op.64 (IMSLP)", "https://imslp.org/wiki/Violin_Concerto,_Op.64_(Mendelssohn,_Felix)", "score"),
  lalo: link("Lalo — Symphonie espagnole Op.21 (IMSLP)", "https://imslp.org/wiki/Symphonie_espagnole,_Op.21_(Lalo,_%C3%89douard)", "score"),
  wieniawski2: link("Wieniawski — Concerto No.2 Op.22 (IMSLP)", "https://imslp.org/wiki/Violin_Concerto_No.2,_Op.22_(Wieniawski,_Henri)", "score"),
  beethoven: link("Beethoven — Concerto in D Op.61 (IMSLP)", "https://imslp.org/wiki/Violin_Concerto,_Op.61_(Beethoven,_Ludwig_van)", "score"),
  tchaikovsky: link("Tchaikovsky — Concerto in D Op.35 (IMSLP)", "https://imslp.org/wiki/Violin_Concerto,_Op.35_(Tchaikovsky,_Pyotr)", "score"),
  brahms: link("Brahms — Concerto in D Op.77 (IMSLP)", "https://imslp.org/wiki/Violin_Concerto,_Op.77_(Brahms,_Johannes)", "score"),
};

// ======================================================================
// Lessons placed inside existing levels
// ======================================================================

// ---------------- lv4: positions & shifting ----------------

const L4_SECOND = {
  id: "l4-second", title: "Second position", mins: 20, visual: "shifting",
  read: ["rm-positions"],
  goal: "Find second position by ear, and use it to play a whole scale with no open strings — and to avoid needless shifts.",
  steps: [
    "Second position puts the 1st finger where the 2nd finger was in first position (C or C♯ on the A string, F or F♯ on the D string). Move the whole hand up one step: thumb, wrist and elbow travel together.",
    "Landmark: in second position the 3rd finger plays the same note as the next open string up — D on the G string, A on the D string, E on the A string. Play it, then the open string: they must match exactly.",
    "Play the C major scale in the exercise: two octaves from C on the G string (2nd finger) to C on the E string, with no open strings at all. Every note is fingered, so every note is placed by ear.",
    "Feel the frames: on the D string all four fingers are a whole step apart (F G A B — the widest frame you'll meet); on the A and E strings the 3rd and 4th fingers touch.",
    "Reading trick: in 1st and 3rd position the 1st and 3rd fingers play notes on the staff's lines; in 2nd position they play notes in the spaces. Read one line of a familiar étude in 2nd position to make it automatic.",
    "Why bother? A phrase that would bounce between 1st and 3rd position often lies entirely in 2nd — fewer shifts, smoother legato. Baroque and Classical études use it constantly.",
  ],
  mistakes: [
    "Leaving the thumb in first position — the hand ends up stretched instead of moved.",
    "Shifting only a half step, so every note is a little flat. Check the 3rd finger against the next open string.",
    "Squeezing the neck because there are no open strings to rest on.",
  ],
  tip: "Play last week's first-position étude in second position: same notes, new fingers. It's the fastest way to make the position feel normal.",
  exercises: ["ex-adv-second-pos"],
  ready: [
    { ex: "ex-adv-second-pos", bpm: 72 },
    "I can move from first to second position and back without looking, and the 3rd finger matches the next open string every time.",
    "I can read a line of a first-position étude in second position.",
  ],
  videos: [yt("violin second position lesson"), yt("violin second position C major scale")],
};

const L4_HALF = {
  id: "l4-half", title: "Half position", mins: 15, visual: "finger-patterns",
  read: ["rm-accidental-rules"],
  goal: "Use half position — the whole hand a half step below first position — for flat keys and low-1 passages without reaching back.",
  steps: [
    "In half position the 1st finger sits a half step above the open string, close to the nut: A♭ on the G string, E♭ on D, B♭ on A, F on E. Move the whole hand back — don't just reach with the 1st finger.",
    "Quick test: play A major starting with the 1st-finger A on the G string, using 4th fingers instead of open strings. Now slide the whole hand back a half step: the same finger pattern plays A♭ major. That's half position.",
    "The 3rd finger hardly moves: G on the D string and D on the A string are 3rd-finger notes in both half and first position. Check them against the open G and D strings — they must ring.",
    "Play the exercise: A♭ major, two octaves, all in half position. G and D strings: 3 and 4 touch. A and E strings: 2 and 3 touch. No open strings — set the drone to A♭ and listen.",
    "Use it when a passage keeps returning to low-1 notes (B♭, E♭, A♭, F): one hand placement instead of the 1st finger stretching back again and again.",
    "Leave half position on purpose: after the passage, move the hand back up to first position before the next natural note.",
  ],
  mistakes: [
    "Reaching back with only the 1st finger — the 3rd and 4th fingers then end up too high.",
    "Forgetting to return to first position after the flat passage.",
  ],
  tip: "If a phrase has four or more low-1 notes close together, try it in half position and in first. Keep whichever sounds steadier.",
  exercises: ["ex-adv-half-pos"],
  ready: [
    { ex: "ex-adv-half-pos", bpm: 72 },
    "I can play A major from the 1st-finger A, slide the hand back a half step and play A♭ major with the same pattern.",
    "My 3rd-finger G on the D string rings with the open G string.",
  ],
  videos: [yt("violin half position lesson"), yt("violin half position flat keys")],
};

const L4_SHIFT_SYSTEMS = {
  id: "l4-shift-systems", title: "Shifting systems", mins: 25, visual: "shifting",
  goal: "Know which kind of shift you are making — same finger, guide finger or crossing shift — and practise each so it lands in tune every time.",
  steps: [
    "Same-finger shift (1→1, 2→2…): the finger that is down slides to the new note. Lighten it — don't lift it — let the arm carry the hand, and arrive with weight. Hear the target before you move.",
    "Guide-finger shift, new finger higher (e.g. 1→3 going up): slide the OLD finger to where it will sit in the new position (the 'intermediate note'), then drop the new finger. Practise with the intermediate note audible as a tiny grace note, then make it silent.",
    "Crossing shift, new finger lower going up (3→1 in one-string scales): treat it as a 1→1 shift — the 1st finger glides from its old note to its new one while the 3rd lifts. Practise as 'D (3) … B (1, silent) → slide → E (1)'.",
    "Coming down (1→3): the 1st finger slides back to its new place and the 3rd finger lands on the target. Let the thumb move first, slightly ahead of the hand.",
    "Timing: the shift takes its time from the END of the old note. The new note arrives on the beat; the slide happens just before it.",
    "Bow: slow and lighten the bow during the slide. If a bow change and a shift coincide, shift on the old bow, then change — a bow change in mid-slide sounds like a hiccup.",
    "Audible slides are a choice. Flesch named a slide on the old finger a B-portamento (beginning finger) and one on the new finger an L-portamento (last finger). Romantic music uses both; Baroque and Classical music mostly hides shifts.",
  ],
  mistakes: [
    "Lifting the finger and jumping — accuracy comes from staying in contact with the string.",
    "Pressing hard during the slide (squeaky and slow), or letting go so much the finger lands short.",
    "Shifting late, so the new note is late: the slide must steal from the old note.",
    "Thumb stuck in the old position, so the hand overstretches instead of moving.",
  ],
  tip: "Before every hard shift in a piece, label it: same finger, guide finger or crossing. Then practise just that pair of notes until it is right five times in a row.",
  exercises: ["ex-adv-shift-systems", "ex-adv-position-ladder", "ex-sevcik-op8"],
  ready: [
    { ex: "ex-adv-shift-systems", bpm: 60 },
    { ex: "ex-adv-position-ladder", bpm: 60 },
    "I can name the type of every shift in my current piece: same finger, guide finger or crossing.",
    { take: true, text: "A recording of the one-string scale (line 3) with clean, unhurried shifts." },
  ],
  videos: [yt("violin shifting guide finger intermediate note"), yt("violin shifting same finger exercise"), yt("Simon Fischer violin shifting")],
};

const L4_FOURTH_FIFTH = {
  id: "l4-fourth-fifth", title: "Fourth & fifth positions", mins: 25, visual: "shifting",
  read: ["rm-high"],
  goal: "Find 4th and 5th position by feel and by ear, so the upper half of each string becomes usable for fingerings and tone colour.",
  steps: [
    "Fourth position: the 1st finger is a fifth above the open string — the same note as the next open string up (D on the G string, A on the D string, E on the A string). Play it against that open string: a pure unison is your landmark.",
    "Somewhere around 3rd–4th position the base of your hand reaches the violin's shoulder (where the neck meets the body). Notice where yours touches — it's a landmark, not something to press against.",
    "Fifth position: the 1st finger is a sixth above the open string, and the 3rd finger plays the octave of the open string. Check it two ways: against the open string, and against the octave harmonic at the middle of the string (touch lightly, then press — same pitch).",
    "Bring the elbow further under the violin (further right) the higher you go, and further still on the G string; the thumb begins to slide into the curve of the neck. Fingers should stay curved, never flat.",
    "Notes are closer together up here: every half step is smaller than in first position. Let the hand frame narrow and listen more than you measure.",
    "Play the exercises: A major in 4th position (unison checks against open A and E) and G major in 5th (octave checks). Then try a first-position melody one string lower in 4th position — same notes, darker colour. That's why composers write 'sul D' or 'sul G'.",
    "Vibrato practice: with the hand resting lightly against the violin's shoulder, a relaxed vibrato is often easier to start in these positions than in first.",
  ],
  mistakes: [
    "Collapsing the wrist or pushing the palm against the neck to reach.",
    "Leaving the elbow where it was in first position — the fingers flatten and the 4th can't reach.",
    "Half steps as wide as in first position: up here they are smaller.",
  ],
  tip: "Give every position two landmarks: one note you can check against an open string (unison, octave or fifth) and one physical contact (thumb or hand on the violin). Use both.",
  exercises: ["ex-adv-fourth-pos", "ex-adv-fifth-pos", "ex-adv-position-ladder"],
  ready: [
    { ex: "ex-adv-fourth-pos", bpm: 72 },
    { ex: "ex-adv-fifth-pos", bpm: 72 },
    "My 1st finger in 4th position and the next open string make a unison with no beating.",
    "I know where my hand meets the violin's shoulder, and I use it as a landmark without pressing.",
  ],
  videos: [yt("violin fourth position lesson"), yt("violin fifth position lesson")],
};

const L4_HIGH = {
  id: "l4-high", title: "High positions & the E string's top", mins: 30, visual: "shifting", trainers: ["notes"],
  read: ["rm-high"],
  goal: "Play cleanly from 6th to 8th position and beyond — especially on the E string — with thumb, elbow and bow adjusted for a short string.",
  steps: [
    "Map the octave: in 7th position the 1st finger plays the octave of the open string, exactly at the octave harmonic in the middle of the string. Touch it lightly to hear the harmonic, then press it down — both must be the same pitch.",
    "Thumb: above 5th position it can't stay opposite the fingers. Leave it in the curve of the neck (or let it slide toward the edge of the fingerboard) and bring the hand up and over the violin's shoulder like a bridge.",
    "Elbow: it swings further right (under the violin) for each higher position, furthest on the G string. If the 4th finger can't reach, move the elbow — don't strain the finger.",
    "Bow: the vibrating string is short up here, so move the contact point closer to the bridge and slow the bow a little. Too near the fingerboard and high notes go thin and whistly.",
    "Spacing: in 7th position half steps are roughly half as wide as in first. For half steps the fingers nearly touch. Keep vibrato narrower and a little faster up here — a first-position-width vibrato sounds wobbly.",
    "Reading: notes above the staff sit on ledger lines — A5, C6 and E6 are on the first three. Practise them in Note reader → Ledger lines; higher passages are often printed '8va' (an octave higher than written).",
    "Build range in small steps: A major up the E string to A6 in the exercise, then one new note higher per week. Before a big shift up, play the target an octave lower first — your ear guides the hand.",
  ],
  mistakes: [
    "Thumb anchored in first position, so the hand strains to reach.",
    "Pressing harder to 'make it speak' — the cure is the bow (closer to the bridge, slower), not the finger.",
    "Shifting to a high note without hearing it first.",
  ],
  tip: "Play a three-octave scale every day with the top octave slow: the E string's upper register only becomes friendly through daily visits.",
  exercises: ["ex-adv-high-e", "ex-three-octaves", "ex-adv-3oct-a"],
  songs: [{ id: "song-adv-elegy-a", note: "A whole piece on the A string — every leap is a shift, up to about 8th position." }],
  ready: [
    { chapter: "rm-high" },
    { trainer: "notes", acc: 85, n: 40, text: "Note reader (Ledger lines set): 85% over 40+ answers" },
    { ex: "ex-adv-high-e", bpm: 50 },
    { ex: "ex-adv-3oct-a", bpm: 60 },
    { trainer: "notes", acc: 90, n: 60, set: "high", text: "Note reader (High notes to A6): 90% over 60+ answers" },
    "My 1st finger in 7th position matches the octave harmonic exactly.",
  ],
  videos: [yt("violin high positions E string thumb placement"), yt("violin seventh position lesson"), yt("violin high positions intonation tips")],
};

// ---------------- lv5: bowing ----------------

const L5_BOW_CHANGES = {
  id: "l5-bow-changes", title: "Détaché & legato bow changes", mins: 20, visual: "bow-distribution",
  read: ["rm-bowing"],
  goal: "Inaudible bow changes for legato, and a true détaché — separate bows with no gaps and no bumps.",
  steps: [
    "Détaché means 'separated' — one note per bow — but in a good détaché the notes TOUCH: no gap, no accent, just a change of direction. It is the basic stroke of most fast passages.",
    "Keep the bow speed and weight the same right up to the change. Slowing down before each change (a very common habit) makes every note fade and swell.",
    "Let the fingers absorb the change at the frog: they bend softly as the up-bow arrives and straighten as the down-bow leaves, like a paintbrush. At the tip, the fingers are lighter and the forearm turns the bow around.",
    "Line 1 of the exercise: one note per whole bow. Record it with your eyes closed — can you hear where the bow changed? Aim for 'no'.",
    "Lines 2–3: détaché in the middle of the bow, then in the upper half, then the lower half. Each note full-length and connected; listen for even notes, not 'wah-wah'.",
    "Line 4: four notes per bow with a string crossing inside the slur. Prepare the new arm level gradually so the crossing is as smooth as the bow change.",
    "Contrast it with détaché lancé: start each note with speed and let the bow lighten, so a tiny natural space appears between notes. Knowing both lets you choose.",
  ],
  mistakes: [
    "A bump at every bow change from squeezing the fingers.",
    "Slowing the bow before the change.",
    "Changing direction with a stiff arm — the change becomes a jerk.",
  ],
  tip: "Hold a pencil like the bow and practise 'finger strokes' — the fingers bend and straighten while the arm stays still — for one minute a day.",
  exercises: ["ex-adv-bow-changes", "ex-long-tones"],
  ready: [
    { ex: "ex-adv-bow-changes", bpm: 72, days: 3 },
    { take: true, text: "A recording of line 1 in which you can't hear where the bow changes." },
    "My détaché notes touch — no gaps, no bumps — in the middle, upper and lower half of the bow.",
  ],
  videos: [yt("violin smooth bow change fingers frog"), yt("violin detache bowing technique"), yt("detache lance violin")],
};

const L5_BOW_HEALTH = {
  id: "l5-bow-health", title: "Bow-arm health: power without tension", mins: 20,
  goal: "Make a big sound from arm weight and bow speed, not squeezing — and notice the warning signs of strain before they become an injury.",
  steps: [
    "Sound = weight × speed × contact point. Weight comes from the arm hanging into the string, transferred through a slight inward rotation of the forearm toward the index finger — not from a clenched thumb.",
    "Grip test: during a long forte note, wiggle the thumb tip slightly. If you can't, you're gripping. The bow hold should stay as soft at forte as at piano.",
    "Shoulder down: the upper arm moves for string crossings and toward the frog, but the shoulder itself never lifts. Check in a mirror on the G string at the frog, where it creeps up most often.",
    "Release between strokes: in martelé, chords and accents, put weight in, then let it go completely. Weight held through the whole stroke tires the arm and chokes the sound.",
    "Breathe out on long strokes and loud chords. Holding your breath stiffens the arm and neck.",
    "Warm up before demanding strokes: five minutes of long tones and slow scales before spiccato, sautillé or chords. Spread heavy material through the session instead of doing it all at once.",
    "Stop if you feel pain, numbness or tingling — especially if it lingers after playing. That isn't 'building strength'. Rest, and if it keeps coming back, see a doctor or physiotherapist who treats musicians.",
  ],
  mistakes: [
    "Pressing the index finger into the stick for volume — the sound chokes and the hand tires.",
    "Locked wrist and fingers in fast strokes, so the motion comes from the shoulder in big jerks.",
    "Practising through pain to reach a goal.",
  ],
  tip: "End every practice with a 30-second shake-out: arms hanging, shoulders loose, a few slow breaths. Notice where tension stayed — that's tomorrow's focus.",
  exercises: ["ex-long-tones", "ex-messa", "ex-adv-bow-changes"],
  ready: [
    "During a long forte note I can wiggle my thumb tip: no gripping.",
    "My shoulder stays down on the G string at the frog (checked in a mirror).",
    "I warm up before fast strokes and take a short break every 25–30 minutes.",
    "I know the warning signs — pain, numbness, tingling — and stop when they appear.",
  ],
  videos: [yt("violin bow arm tension release exercise"), yt("violin bow arm weight not pressure"), yt("musician injury prevention violin stretches")],
};

// ======================================================================
// lv7: Virtuoso technique
// ======================================================================

const LV7_LESSONS = [
  {
    id: "l7-sautille", title: "Sautillé", mins: 25, visual: "bow-distribution",
    read: ["rm-bowing"],
    goal: "A fast, even, bouncing stroke in which the stick does the bouncing — the sound of countless perpetual-motion finales.",
    steps: [
      "Sautillé ('jumped') is not a faster spiccato. In spiccato you drop and lift the bow for each note; in sautillé you play a very fast, small détaché and the stick's own spring makes the hair bounce. It only works fast — sixteenths from roughly ♩ = 100–120 upward.",
      "Find the spot: near the middle of the bow. Every bow has its own sweet spot — move a couple of centimetres either way until the bounce comes most easily.",
      "Hold the stick more upright over the hair than usual (less tilt): more stick above the hair means more spring.",
      "The hand makes a tiny horizontal motion, like shaking water off a brush, not an up-and-down one. The bounce is a side effect. The arm just carries the hand across strings.",
      "Start on the open D string with a fast, small détaché on the string, then loosen the grip until the bow begins to bounce by itself. Toward the frog the bounce gets heavier; toward the tip, lighter and closer to the string.",
      "Keep the hands together: play the scale lines with 4 strokes per note, then 2, then 1. The bow never changes its rhythm; only the left hand speeds up.",
      "Volume: more bow length (and a spot slightly lower on the bow) for forte, less for piano. Squeezing kills the bounce at any volume.",
    ],
    mistakes: [
      "Trying it too slowly — below its natural speed it turns into a choppy spiccato.",
      "Gripping the bow, so the stick can't spring.",
      "Moving the whole arm for each note instead of the hand and fingers.",
    ],
    tip: "Start from a fast détaché and LET it bounce rather than MAKING it bounce. If it won't, move the spot a few centimetres along the bow and try again.",
    exercises: ["ex-adv-sautille", "ex-spiccato", "ex-adv-sevcik-op2"],
    songs: [{ id: "song-adv-moto-d", note: "Unbroken sixteenths — a sautillé showpiece written for this lesson." }],
    ready: [
      { ex: "ex-adv-sautille", bpm: 120 },
      "At ♩ = 120 sixteenths the bow bounces by itself — I'm not lifting it.",
      { take: true, text: "A sautillé take of the scale line (line 4)." },
    ],
    videos: [yt("violin sautille bowing tutorial"), yt("sautille vs spiccato violin difference")],
  },
  {
    id: "l7-ricochet", title: "Ricochet & thrown strokes", mins: 25, visual: "string-levels",
    read: ["rm-bowing"],
    goal: "Throw the bow so it bounces an exact number of times in one stroke — 2, 3, 4 or more notes — evenly and in rhythm.",
    steps: [
      "Ricochet (jeté, 'thrown') is one throw: drop the bow from a small height in the upper half and it bounces several times on its own while the arm keeps moving in the same direction.",
      "Start on the open D string with down-bows. Throw, let it bounce freely and count the bounces. Nearer the tip the bounces get smaller and faster; nearer the middle, bigger and slower.",
      "Control the count: 3 bounces, then exactly 4, then exactly 2. Stop the bounce after the last note by firming the fingers to 'catch' the stick, then lift back in a small circle for the next throw.",
      "Control the speed with height and spot, not grip: match the bounces to the metronome — triplets at 60, then 72, 84…",
      "Up-bow ricochet is harder (the bow tends to slide). Add it once down-bow throws are reliable, then alternate down and up.",
      "Across strings: the arm draws one smooth arc (G D A E down-bow, E A D G up-bow) while the bow bounces once on each string — the arpeggio stroke heard in virtuoso concertos such as the cadenza of Mendelssohn's.",
      "Its cousins: flying spiccato and flying staccato — several separately lifted notes in one up-bow. Learn them after ricochet; it's the same feeling of a bow moving one way while bouncing.",
    ],
    mistakes: [
      "Throwing from too high — the bounces scatter and get noisy.",
      "Stopping the arm when the bow lands: it must keep travelling.",
      "Gripping for control. Control comes from height and the spot on the bow.",
    ],
    tip: "Count the bounces aloud against the metronome. When three are reliable, ask yourself for exactly four, then exactly two.",
    exercises: ["ex-adv-ricochet"],
    ready: [
      { ex: "ex-adv-ricochet", bpm: 72 },
      "I can throw exactly 2, 3 or 4 bounces on demand.",
      "The four-string arpeggio (line 3) sounds even: one bounce per string.",
    ],
    videos: [yt("violin ricochet bowing tutorial"), yt("violin ricochet arpeggio across four strings"), yt("flying staccato violin tutorial")],
  },
  {
    id: "l7-colours", title: "Colour effects: ponticello, tasto, col legno, tremolo", mins: 20, visual: "sounding-point",
    read: ["rm-bowing"],
    goal: "Read and play a composer's special colour markings as deliberate effects — and produce each one safely.",
    steps: [
      "Sul ponticello ('on the bridge', sul pont.): bow very close to the bridge with a light, fast stroke so the upper overtones take over — a glassy, eerie, whistling sound. It lasts until 'ord.' (ordinario).",
      "Sul tasto ('on the fingerboard') and flautando ('flute-like'): bow over the end of the fingerboard with fast, light strokes — a soft, veiled, hollow tone.",
      "Tremolo: very fast, tiny strokes at the tip from the hand and fingers. Three slashes through a note's stem mean unmeasured — as fast as possible. Measured tremolo is written out in exact notes (like line 2 of the exercise).",
      "Col legno ('with the wood'): turn the bow so the stick touches the string. Battuto taps the string — a dry click (the strings open Holst's 'Mars' this way). Tratto draws the stick across the string for a whispery tone.",
      "Protect the bow: tapping can chip varnish or crack a stick. Many players keep a cheap spare bow for col legno; tap gently with the part of the stick nearest the string.",
      "Practise the colour study: one phrase played ordinario, sul tasto, sul ponticello tremolo and col legno. Record it — each colour should be unmistakably different.",
      "The same tools in small doses are ordinary expression: drift toward the fingerboard to make a pp more distant, toward the bridge to make a crescendo grow.",
    ],
    mistakes: [
      "Sul pont. with too much weight — it just sounds crushed. Lighten and speed up.",
      "Sul tasto with a slow bow: the tone dies. It needs speed.",
      "Tremolo from the whole arm — tiring and slow. Use the hand and fingers at the tip.",
    ],
    tip: "Listen for col legno in the last movement of Berlioz's Symphonie fantastique (the Witches' Sabbath), then try it yourself — with the spare bow.",
    exercises: ["ex-adv-colours", "ex-messa"],
    ready: [
      { ex: "ex-adv-colours", bpm: 60 },
      { take: true, text: "The colour study recorded — four clearly different sounds." },
      "I know what sul pont., sul tasto, flautando, col legno, tremolo and ord. ask for in a score.",
    ],
    videos: [yt("sul ponticello sul tasto violin demonstration"), yt("col legno battuto tratto violin demonstration"), yt("violin bowed tremolo technique")],
  },
  {
    id: "l7-chords", title: "Chords: triple & quadruple stops", mins: 25, visual: "string-levels",
    read: ["rm-chords"],
    goal: "Play three- and four-note chords with a ringing sound — rolled, broken 2 + 2, and (for three notes) truly together.",
    steps: [
      "Left hand first: put every finger of the chord down before the bow arrives. Check each neighbouring pair as a double stop (G+D, D+B, B+G in the G chord) — each interval must be in tune on its own.",
      "Fifths in a chord: when two notes on neighbouring strings are a fifth apart, one finger covers both, lying flat across the two strings. Adjust its angle until both ring.",
      "Triple stops can sound all at once: start near the frog with the bow on the middle string, sink in with arm weight and speed close to the bridge so the hair bends around all three strings for a moment, then settle onto the top two.",
      "Quadruple stops are always broken — the bridge's arch lets the hair touch at most three strings. Play them 2 + 2 (lower pair, then the upper pair held) or rolled bottom-to-top.",
      "Short bottom, long top: the lower notes are the harmony, the top note is the melody. Leave the lower strings quickly and give the top note the rest of the bow.",
      "Start each chord with the bow ON the string, near the frog, close to the bridge — never slap it down from the air.",
      "Practise the exercise in three versions: rolled, broken 2 + 2, then the triple stops on the upper three strings.",
    ],
    mistakes: [
      "Crunching: too much pressure too far from the bridge.",
      "Placing fingers one by one while the bow is already moving.",
      "Holding the lower notes — the chord becomes a scratchy cluster instead of a melody note over harmony.",
    ],
    tip: "Silent preparation: put the left hand down for a chord, check it, lift it, five times without the bow. Then add the bow.",
    exercises: ["ex-adv-chords", "ex-adv-chord-arpeggios", "ex-sevcik-op9"],
    songs: [{ id: "song-adv-prelude-g", note: "Chords broken across four strings, bariolage, and a coda of rolled chords." }],
    ready: [
      { chapter: "rm-chords" },
      { ex: "ex-adv-chords", bpm: 60 },
      { ex: "ex-adv-chord-arpeggios", bpm: 72 },
      "Every neighbouring pair in each chord is in tune as a double stop before I add the bow.",
      "My triple stops ring together for a moment without crunching.",
    ],
    videos: [yt("violin chords triple stops quadruple stops technique"), yt("how to play chords on violin Bach"), yt("violin broken chords technique")],
  },
  {
    id: "l7-ds-scales", title: "Double-stop scales: thirds & sixths", mins: 30, trainers: ["intervals"],
    read: ["rm-chords"],
    goal: "Play scales in thirds and sixths with both notes in tune, knowing the finger patterns and shifts that make them work.",
    steps: [
      "Thirds alternate 3-over-1 and 4-over-2: the LOWER string has the HIGHER finger (3 or 4). After each 4/2 the hand shifts up so the next 3/1 lands — in D major: D/F♯ 3/1 and E/G 4/2 in 2nd position, then F♯/A 3/1 and G/B 4/2 in 4th.",
      "Sixths alternate 1/2 and 2/3: the lower string has the LOWER finger. On the D and A strings in D major: E/C♯ 1/2 and F♯/D 2/3 in 1st position, G/E and A/F♯ in 3rd, B/G and C♯/A in 5th.",
      "Tune from the bottom: get the lower note right (check it against open strings or the drone), then fit the upper note to it. Move one finger, never both at once.",
      "Listen for the lock: a pure major third is narrower than a piano's, a pure minor third wider. When it's right the beating stops and a low 'difference tone' (Tartini tone) seems to hum underneath.",
      "Broken first: play each interval as two notes (lines 1–2 of the exercises), then slurred pairs, then together (line 3). Separate notes train the ear; together trains the hand.",
      "Shifting in double stops: both fingers slide together, lightly, keeping their shape. Practise the shifts slowly with an audible slide first.",
      "Bow at the double-stop level, halfway between the two single-string levels, with equal weight on both strings. Unequal weight makes one note vanish.",
    ],
    mistakes: [
      "Fixing intonation by moving both fingers — adjust one note against the other.",
      "Pressing hard to hold the shape: the hand locks and the shifts squeak.",
      "Skipping the broken versions and grinding out double stops that are out of tune.",
    ],
    tip: "Use the Intervals trainer (Medium set) to recognise thirds and sixths away from the violin — the quicker you hear them, the quicker you tune them.",
    exercises: ["ex-adv-thirds", "ex-adv-sixths", "ex-sevcik-op9", "ex-adv-flesch"],
    ready: [
      { ex: "ex-adv-thirds", bpm: 50 },
      { ex: "ex-adv-sixths", bpm: 50 },
      { trainer: "intervals", acc: 85, n: 40 },
      "Held thirds and sixths lock without beating.",
    ],
    videos: [yt("violin scales in thirds double stops tutorial"), yt("violin double stop sixths scale"), yt("Flesch scale system thirds sixths violin")],
  },
  {
    id: "l7-octaves", title: "Octaves, fingered octaves & tenths", mins: 30,
    read: ["rm-chords"],
    goal: "Play octave scales with 1–4, and start fingered octaves (1–3 / 2–4) and tenths without strain.",
    steps: [
      "Regular octaves: 1st finger on the lower string, 4th finger on the upper string, one fixed hand shape. Every step of the scale is a shift — the whole frame slides as a unit.",
      "Tune the 1st finger (it carries the scale), then let the 4th find the octave. In tune, the two notes merge into one rich sound; out of tune, the octave beats.",
      "The frame shrinks as you climb: for an octave, the 1–4 distance gets a little smaller in each higher position. Let the hand narrow gradually instead of holding one stretch.",
      "Fingered octaves alternate 1/3 and 2/4, so fast passages need half the shifts. The upper finger sits a fourth above the lower one across the strings — wider than the normal hand frame. Start in 3rd–5th position, where the stretch is smaller.",
      "Tenths: 1st finger on the lower string, 4th on the upper, an octave plus a third apart. Build them from the octave: play the octave, keep the 1st finger down, and extend the 4th a third higher (the tenths exercise). Begin high on the string and work down only as far as is comfortable.",
      "Let the thumb sit under the middle of the stretch, and release the stretch whenever you're not playing it. Three to five minutes of tenths or fingered octaves is enough per session.",
      "Where you'll meet them: octave passages in Romantic concertos; fingered octaves and tenths in Paganini's caprices. Flesch's scale system practises all three in every key.",
    ],
    mistakes: [
      "Squeezing the thumb to hold the stretch — fatigue and pain come fast.",
      "Long sessions of tenths or fingered octaves. Short doses, then something relaxed.",
      "Listening only to the top note. Tune the bottom note, then fit the top to it.",
    ],
    tip: "Aim for the sound of one single, very rich note: when an octave locks, the whole violin rings noticeably louder.",
    exercises: ["ex-adv-octaves", "ex-adv-tenths", "ex-adv-flesch"],
    ready: [
      { ex: "ex-adv-octaves", bpm: 50 },
      { ex: "ex-adv-tenths", bpm: 40 },
      "My octaves ring like one note in every position from 1st to 7th.",
      "I stop stretch work after a few minutes, with no lingering ache.",
    ],
    videos: [yt("violin octaves scale technique"), yt("violin fingered octaves exercise"), yt("violin tenths stretch exercise")],
  },
  {
    id: "l7-harmonics", title: "Natural harmonics", mins: 20, trainers: ["intervals"],
    read: ["rm-chords"],
    goal: "Make the natural harmonics speak cleanly, know where each node is, and use them for tuning and shifting.",
    steps: [
      "A harmonic is made by touching — not pressing — the string at a node: a point that divides it into 2, 3, 4, 5 or 6 equal parts. The string vibrates in sections and only that overtone sounds.",
      "Octave harmonic: touch the exact middle of the string, a little past where the neck meets the body (where the 1st finger plays in 7th position). It sounds the octave of the open string.",
      "Touch where the 4th finger plays in first position (a fifth above the open string) and the string sounds an octave above that note — on the A string, E6. Touch the 3rd-finger spot (a fourth above) and it sounds two octaves above the open string.",
      "Higher partials: the high-2nd-finger spot gives two octaves plus a major third, the low-2nd-finger spot two octaves plus a fifth. These need a very light finger and the bow nearer the bridge.",
      "Bow a little faster and closer to the bridge than for a normal note, with steady speed. Let the harmonic ring on after the bow leaves the string.",
      "Use them as tools: the D string touched at its 4th-finger spot and the A string touched at its middle both sound A5 — if they beat, that fifth is out of tune. The octave harmonic is also the perfect landmark for shifts to 4th–7th position.",
      "Notation: a small circle (o) over a note means a natural harmonic. A diamond-shaped note head shows where to touch; the sounding pitch is sometimes printed above it.",
    ],
    mistakes: [
      "Pressing slightly, so the note goes dead (half-stopped).",
      "A slow, heavy bow — harmonics need speed and a lighter touch near the bridge.",
      "Touching a few millimetres off the node. Slide the finger slowly until the harmonic pops out.",
    ],
    tip: "Find the nodes by ear: with a slow steady bow, glide a feather-light finger from the nut to the middle of the A string — the harmonics flash out one after another.",
    exercises: ["ex-adv-harmonics"],
    ready: [
      { ex: "ex-adv-harmonics", bpm: 50 },
      "All five harmonics of the A string speak on the first try.",
      "I can check a fifth with harmonics: the D string's 4th-finger spot against the A string's middle.",
    ],
    videos: [yt("violin natural harmonics tutorial nodes"), yt("violin harmonics how to play")],
  },
  {
    id: "l7-art-harmonics", title: "Artificial harmonics", mins: 25,
    read: ["rm-chords"],
    goal: "Play stopped (artificial) harmonics — 1st finger down, 4th finger touching a fourth above — in tune, and string them into scales.",
    steps: [
      "An artificial harmonic is a natural harmonic on a shortened string: the 1st finger presses firmly (a new 'nut') and the 4th finger touches lightly a perfect fourth higher. It sounds two octaves above the stopped note.",
      "Set the frame in 3rd position first: 1st finger firmly on C on the G string, 4th finger lightly on F. It sounds C6.",
      "Check-and-add: play the stopped note as an ordinary note and tune it; then add the 4th finger's light touch. If the harmonic won't sound, move the 4th finger, not the 1st.",
      "Bow a little closer to the bridge, steady speed, moderate weight — too much weight cracks the harmonic.",
      "Scales in artificial harmonics: the 1–4 frame shifts as one unit for every note, and the fourth gets narrower as it climbs. Keep the 1st finger firm through the shift.",
      "Other touches: a fifth above the stopped note gives octave + fifth (easier stretch, quieter); a major third above gives two octaves + a major third (very sensitive). The fourth is the standard.",
      "Notation: a normal note head for the stopped note with a diamond above it for the touch; sometimes only the sounding pitch with 'o'. The exercises here show the SOUNDING pitch.",
    ],
    mistakes: [
      "Pressing the 4th finger — you hear the stopped fourth instead of the harmonic.",
      "Letting the 1st finger relax while you concentrate on the 4th.",
      "A bow that is too slow or too heavy.",
    ],
    tip: "The higher the position, the shorter the fourth stretch — artificial harmonics get easier as you go up, so begin in 3rd–5th position.",
    exercises: ["ex-adv-art-harmonics", "ex-adv-harmonics"],
    ready: [
      { ex: "ex-adv-art-harmonics", bpm: 50 },
      "Each artificial harmonic speaks as soon as I add the 4th finger — the stopped note stays in tune.",
    ],
    videos: [yt("violin artificial harmonics tutorial"), yt("artificial harmonics violin scale exercise")],
  },
  {
    id: "l7-lh-pizz", title: "Left-hand pizzicato", mins: 15,
    read: ["rm-bowing"],
    goal: "Pluck with the left hand — open strings, pull-offs, and passages mixing bowed and plucked notes — clearly and in rhythm.",
    steps: [
      "Open-string pluck: the 4th finger (or 3rd) hooks the string sideways with its fingertip and releases it quickly. The hand stays in position; only the finger moves.",
      "Pull-offs: with fingers 1, 2 and 3 already down, the top finger pulls off sideways so it plucks — the note under the next finger (or the open string) sounds. A pull-off is a pluck, not just a lift.",
      "The note you hear is the one underneath: keep the lower finger firmly down, or the plucked note buzzes and goes flat.",
      "Mixing bow and left hand: bow the stopped notes, pluck the open strings with the free 4th finger, and keep the bow resting lightly on its own string, ready for the next bowed note.",
      "Volume comes from the speed of the release; the fingertip will toughen with practice.",
      "In printed music a '+' above a note means left-hand pizzicato. Hear it in Paganini's Caprice No.24, variation 9 — then try your own patterns.",
    ],
    mistakes: [
      "Plucking too gently — the release needs speed.",
      "Plucking with a flat finger instead of the tip.",
      "Releasing the lower stopping finger too early in pull-offs.",
    ],
    tip: "Open-string plucks on all four strings, 4th then 3rd finger, against the metronome: four even plucks per beat is a good first goal.",
    exercises: ["ex-adv-lh-pizz"],
    ready: [
      { ex: "ex-adv-lh-pizz", bpm: 72 },
      "My pull-offs sound as clear as the open-string plucks.",
    ],
    videos: [yt("left hand pizzicato violin tutorial"), yt("Paganini caprice 24 variation 9 left hand pizzicato")],
  },
  {
    id: "l7-practice", title: "How to practise at an advanced level", mins: 30, tool: "metronome",
    read: ["rm-sightreading"],
    goal: "Turn practice hours into progress: slow deliberate work, rhythms, chunking, interleaving, recording, mental practice — and a body that lasts.",
    steps: [
      "Slow practice with full attention: choose a tempo where every note is right — pitch, rhythm, sound, bowing — then climb the BPM ladder. Slow is a magnifying glass, not 'slow and sloppy'.",
      "Rhythms: play fast passages long-short, short-long, and stopping after every group of four (the rhythm-method exercise). Each version makes different notes fast, and the stops teach the hand to land in groups.",
      "Chunking: work in small units — one beat plus the first note of the next — then join them. Fast passages are learned as a few big gestures, not many small notes.",
      "Interleaving: rotate 3–4 tasks every 10–15 minutes (scales, étude, concerto passage, sight-reading) instead of one task for an hour. It feels harder in the session but sticks better by next week.",
      "Record and review: record run-throughs (the record button), listen the next day at normal and ½ speed, and write down one concrete fix. You'll hear rushing, intonation and bow noise you can't hear while playing.",
      "Mental practice: hear the passage in your head with its fingerings, bowings and shifts, eyes closed, at tempo. It's practice without physical fatigue — use it away from the violin and just before you play.",
      "Healthy load: warm up first, practise in 25–30-minute blocks with short breaks, keep stretchy material (octaves, tenths, chords) to a few minutes, and increase total time gradually. Pain, numbness or tingling means stop.",
    ],
    mistakes: [
      "Always starting from the beginning — the first page gets polished, the hard bars don't.",
      "Repeating a mistake: if a passage fails twice, slow it down or shorten it rather than trying a third time at the same tempo.",
      "Long sessions on hard material without breaks.",
    ],
    tip: "Start each session by writing one goal ('bars 12–16 at ♩ = 84 with clean shifts') and end it by noting where you got to.",
    exercises: ["ex-adv-rhythm-method"],
    ready: [
      { trainer: "sight", clean: 10, level: 3, text: "Sight-reading (level 3: up to 3rd position, sixteenths, 6/8): 10 clean reads" },
      { ex: "ex-adv-rhythm-method", bpm: 72 },
      "I used the rhythms on a passage from my own repertoire and it got cleaner and faster.",
      { take: true, text: "A run-through recorded, reviewed the next day, with one written fix." },
      "I practised for a week in 25–30-minute blocks with breaks.",
    ],
    videos: [yt("deliberate practice for musicians"), yt("violin slow practice technique"), yt("practising fast passages in rhythms violin")],
  },
  {
    id: "l7-repertoire", noViolin: true, title: "Repertoire roadmap", mins: 20,
    read: ["rm-practice-3"],
    goal: "See the classic path of études and concertos from intermediate to professional — all public domain and free on IMSLP — and choose your next piece.",
    steps: [
      "Études, intermediate: Wohlfahrt Op.45 and Kayser Op.20 (first to third position, basic strokes) → Mazas Op.36 (melodic, more positions) → Dont Op.37 (written as preparation for Kreutzer).",
      "Études, advanced: Kreutzer's 42 studies — the core of every violinist's training: shifting, trills, double stops, bow strokes → Fiorillo's 36 caprices → Rode's 24 caprices, one in every key.",
      "Études, professional: Dont Op.35 (24 études or caprices, the traditional step before Paganini) → Paganini's 24 Caprices Op.1, the summit.",
      "Student concertos: Seitz (e.g. No.2 Op.13) → Vivaldi A minor (RV 356) → Accolay No.1 → Bach A minor (BWV 1041) and E major (BWV 1042).",
      "Classical concertos: Viotti No.22 (A minor) or No.23 (G major) → Mozart No.3 (G, K.216) → No.4 (D, K.218) → No.5 (A, K.219). Mozart is about purity: intonation, clean shifts, elegant bowing.",
      "Romantic concertos: Bruch No.1 (G minor) → Mendelssohn (E minor) → Lalo's Symphonie espagnole or Wieniawski No.2 → the great concertos of Beethoven, Tchaikovsky and Brahms.",
      "All the way along: Bach's Sonatas and Partitas (begin with a dance movement such as the Gavotte en Rondeau of Partita No.3) and a daily scale routine (Flesch or Hřímalý). A teacher picks the exact order — use this as a map, not a ladder.",
    ],
    mistakes: [
      "Jumping two levels ahead — bad habits are learned faster than the notes.",
      "Treating études as mere drills: play each one as a piece, with dynamics and phrasing.",
    ],
    tip: "Keep three things going at once: one étude, one concerto movement and one Bach movement — plus scales every day. Listen to two or three recordings before you start a new piece.",
    exercises: ["ex-mazas-op36", "ex-kreutzer-2", "ex-adv-fiorillo", "ex-rode-caprices", "ex-adv-dont-op35", "ex-adv-paganini"],
    ready: [
      "I've chosen my next étude, concerto movement and Bach movement from the roadmap.",
      "I've opened the free score of my next piece and listened to two recordings of it.",
    ],
    videos: [
      SCORE.seitz2, SCORE.vivaldiAm, SCORE.accolay, SCORE.bachAm, SCORE.bachE,
      SCORE.viotti22, SCORE.viotti23, SCORE.mozart3, SCORE.mozart4, SCORE.mozart5,
      SCORE.bruch, SCORE.mendelssohn, SCORE.lalo, SCORE.wieniawski2,
      SCORE.beethoven, SCORE.tchaikovsky, SCORE.brahms, IMSLP.bach,
    ],
  },
];

/** Whole new levels: [{ after: "<level id>", level: { id, title, subtitle, hue, lessons: [...] } }] */
export const LEVELS = [
  {
    after: "lv6",
    level: {
      id: "lv7", title: "Virtuoso technique", subtitle: "Advanced strokes, chords, harmonics — and the road to the concertos", hue: 300,
      lessons: LV7_LESSONS,
    },
  },
];

/** Lessons inside existing levels: [{ level: "<level id>", after: "<lesson id>", lesson: {...} }] */
export const INSERTS = [
  { level: "lv4", after: "l4-shifting", lesson: L4_SECOND },
  { level: "lv4", after: "l4-second", lesson: L4_HALF },
  { level: "lv4", after: "l4-half", lesson: L4_SHIFT_SYSTEMS },
  { level: "lv4", after: "l4-shift-systems", lesson: L4_FOURTH_FIFTH },
  { level: "lv4", after: "l4-fourth-fifth", lesson: L4_HIGH },
  // the bow-arm lessons belong to the early "Clean sound" level (user, 2026-11-25: shaky bow, noisy crossings)
  { level: "lv-sound", after: "ls-even-bow", lesson: L5_BOW_CHANGES },
  { level: "lv-sound", after: "ls-crossings", lesson: L5_BOW_HEALTH },
];

// ======================================================================
// Exercises — original patterns written for this app
// ======================================================================

export const EXERCISES = [
  // ---------------- positions ----------------
  {
    id: "ex-adv-second-pos", title: "Second position — C major, two octaves", level: "intermediate", focus: ["intonation", "shifting"],
    sa: "C4", taal: "keherwa", meter: 4, ladder: [50, 60, 72, 84, 96],
    desc: "C major from C on the G string to C on the E string without a single open string — every note in second position.",
    how: [
      "Fingering: G string 2 3 4 (C D E) · D string 1 2 3 4 (F G A B) · A string 1 2 3 4 (C D E F) · E string 1 2 3 4 (G A B C).",
      "On the D string all four fingers are a whole step apart; on the A and E strings the 3rd and 4th touch.",
      "Checks: the 3rd-finger A on the D string must match the open A; the 3rd-finger E on the A string must match the open E.",
      "Lines 5–6: broken thirds in the same position — no shifts, just clean crossings.",
    ],
    lines: [
      "S R G m | P D N S'",
      "R' G' m' P' | D' N' S'' -",
      "S'' N' D' P' | m' G' R' S'",
      "N D P m | G R S -",
      "[S G] [R m] [G P] [m D] | [P N] [D S'] [N R'] [S' G'] | [R' m'] [G' P'] [m' D'] [P' N'] | [D' S''] S'' - -",
      "[S'' D'] [N' P'] [D' m'] [P' G'] | [m' R'] [G' S'] [R' N] [S' D] | [N P] [D m] [P G] [m R] | [G S] S - -",
    ],
    refs: [yt("violin second position C major scale")],
  },
  {
    id: "ex-adv-half-pos", title: "Half position — A♭ major, two octaves", level: "intermediate", focus: ["intonation", "shifting"],
    sa: "Ab3", taal: "keherwa", meter: 4, ladder: [50, 60, 72, 84],
    desc: "Everything in half position, a half step below first. It's the finger pattern of A major from the 1st-finger A, slid back a half step.",
    how: [
      "Fingering: G string 1 2 3 4 (A♭ B♭ C D♭) · D string 1 2 3 4 (E♭ F G A♭) · A string 1 2 3 4 (B♭ C D♭ E♭) · E string 1 2 3 (F G A♭).",
      "G and D strings: 3 and 4 touch. A and E strings: 2 and 3 touch.",
      "Warm up by playing A major from the 1st-finger A on the G string (4th fingers, no open strings), then move the whole hand back a half step.",
      "No open strings: drone on A♭, and check the 3rd-finger G on the D string against the open G an octave below.",
    ],
    lines: [
      "S R G m | P D N S'",
      "R' G' m' P' | D' N' S'' -",
      "S'' N' D' P' | m' G' R' S'",
      "N D P m | G R S -",
    ],
    refs: [yt("violin half position A flat major scale")],
  },
  {
    id: "ex-adv-position-ladder", title: "Position ladder on the A string (1st → 7th)", level: "advanced", focus: ["shifting", "intonation"],
    sa: "A4", taal: "keherwa", meter: 4, ladder: [50, 60, 72, 84],
    desc: "The same 1-2-3-4 shape in every position from 1st to 7th on the A string, A major. Each bar is one position.",
    how: [
      "Going up, every bar starts with the 1st finger in the next position (1st, 2nd, 3rd … 7th). The shift is 4 → 1: the 1st finger glides from its old note to its new one as the 4th lifts.",
      "Coming down, every bar starts with the 4th finger: the hand moves back one position as a unit, the 1st finger sliding to its new place.",
      "Landmarks: the octave A5 is the 4th finger in 4th position and the 1st finger in 7th — check both against the open A and the octave harmonic.",
      "Watch the shape shrink a little with each position.",
    ],
    lines: [
      "R G m P | G m P D | m P D N | P D N S'",
      "D N S' R' | N S' R' G' | S' R' G' m' | S' - - -",
      "m' G' R' S' | G' R' S' N | R' S' N D | S' N D P",
      "N D P m | D P m G | P m G R | S - - -",
    ],
    refs: [IMSLP.sevcik8],
  },
  {
    id: "ex-adv-shift-systems", title: "Shifting systems on one string", level: "advanced", focus: ["shifting"],
    sa: "A4", taal: "keherwa", meter: 4, ladder: [40, 50, 60, 72],
    desc: "The shift types on the A string: same finger, guide finger with an audible intermediate note, the crossing shift of one-string scales, and a guide-finger shift down.",
    how: [
      "Line 1 — same finger: the 1st finger slides B → D, B → E, B → F♯. Lighten, slide with the arm, arrive with weight.",
      "Line 2 — guide finger up (1 → 3): B with the 1st finger, slide that finger to D (the short intermediate note), drop the 3rd finger on F♯. Second time: make the intermediate note silent.",
      "Line 3 — one-string scale: 0 1 2 3, shift, 1 2 3 4 in 4th position, and back. Up: the 1st finger glides B → E while the 3rd lifts. Down: the 1st slides E → B and the 3rd lands on D.",
      "Line 4 — guide finger down: E with the 1st finger in 4th position, slide it back to B (intermediate note), drop the 3rd on D. Then silently.",
      "Slow, light bow during every slide; the slide takes its time from the end of the old note.",
    ],
    lines: [
      "R - m - | R - P - | R - D - | R - - -",
      "R - - [m D] | - - - _ | R - - D | - - - _",
      "S R G m | P D N S' | S' N D P | m G R S",
      "P - - [R m] | - - - _ | P - - m | - - - _",
    ],
    refs: [IMSLP.sevcik8, yt("violin one string scale shifting exercise")],
  },
  {
    id: "ex-adv-fourth-pos", title: "Fourth position — A major with unison checks", level: "advanced", focus: ["shifting", "intonation"],
    sa: "A4", taal: "keherwa", meter: 4, ladder: [50, 60, 72, 84, 96],
    desc: "A major from the 1st-finger A on the D string up to E on the E string, all in 4th position. Every 1st finger has an open string to match.",
    how: [
      "Line 1: the 1st-finger A on the D string, then the open A; the 1st-finger E on the A string, then the open E. Then play each pair together — a true unison doesn't beat.",
      "Fingering: D string 1 2 3 4 (A B C♯ D) · A string 1 2 3 4 (E F♯ G♯ A) · E string 1 2 3 4 (B C♯ D E). 3–4 touch on the D and A strings, 2–3 on the E string.",
      "The base of the hand may touch the violin's shoulder here — let it, lightly.",
      "Lines 5–6: broken thirds in position.",
    ],
    lines: [
      "S - - - | S - - - | P - - - | P - - -",
      "S R G m | P D N S'",
      "R' G' m' P' | m' G' R' S'",
      "N D P m | G R S -",
      "S G R m | G P m D | P N D S' | N R' S' G'",
      "S' D N P | D m P G | m R G S",
    ],
    refs: [yt("violin fourth position scale exercise")],
  },
  {
    id: "ex-adv-fifth-pos", title: "Fifth position — G major, two octaves", level: "advanced", focus: ["shifting", "intonation"],
    sa: "G4", taal: "keherwa", meter: 4, ladder: [50, 60, 72, 84],
    desc: "G major from the 3rd-finger G on the G string to G on the E string, in 5th position. In this key every 3rd finger plays the octave of its open string.",
    how: [
      "Line 1 — the four octaves: G (G string), D (D string), A (A string), E (E string), all 3rd finger. Check each against its open string, and against the octave harmonic at the middle of the string.",
      "Fingering: G string 3 4 · D string 1 2 3 4 · A string 1 2 3 4 · E string 1 2 3 4, then stretch the 4th up a half step for the top G (or slide it).",
      "Elbow further under the violin than in 3rd position; thumb moving into the curve of the neck.",
    ],
    lines: [
      "S - - - | P - - - | R' - - - | D' - - -",
      "S R G m | P D N S'",
      "R' G' m' P' | D' N' S'' -",
      "S'' N' D' P' | m' G' R' S'",
      "N D P m | G R S -",
    ],
    refs: [yt("violin fifth position scale exercise")],
  },
  {
    id: "ex-adv-high-e", title: "High on the E string — A major to A6", level: "expert", focus: ["shifting", "intonation"],
    sa: "A4", taal: "keherwa", meter: 4, ladder: [40, 50, 60, 72],
    desc: "The top octave of A major, all on the E string — from 3rd position up past 6th — then an arpeggio and an optional climb beyond.",
    how: [
      "Fingering: A B C♯ = 1 2 3 in 3rd position; shift to 6th position for D E F♯ G♯ = 1 2 3 4; stretch the 4th a half step for the top A.",
      "Landmark: the octave harmonic in the middle of the E string is E6 — the 2nd finger's note in 6th position. Touch it, then press: same pitch.",
      "Bow nearer the bridge and a little slower as you climb; keep vibrato narrow.",
      "Line 4 (optional) goes beyond A6 to B6 and C♯7 — fingers nearly touch up there.",
    ],
    lines: [
      "S' R' G' m' | P' D' N' S''",
      "S'' N' D' P' | m' G' R' S'",
      "S' G' P' S'' | P' G' S' -",
      "S'' R'' G'' R'' | S'' N' S'' -",
    ],
    refs: [yt("violin E string high positions scale")],
  },
  {
    id: "ex-adv-3oct-a", title: "A major, three octaves — stroke rotation", level: "expert", focus: ["shifting", "bowing"],
    sa: "A3", taal: "keherwa", meter: 4, ladder: [50, 60, 72, 84, 96],
    desc: "The three-octave scale from the 1st-finger A on the G string to A6, played with a different bow stroke each day.",
    how: [
      "Use the fingering from your scale book (Flesch, Hřímalý or Galamian); most start in first position and do the big shifts on the A and E strings.",
      "Rotate one stroke per day: détaché (1 per bow) · slurred 4 · martelé · spiccato (2 per note) · sautillé (4 per note) · slurred 8, 12, then 24 for left-hand speed.",
      "Every A, D and E in the scale should ring with an open string. Check the top A6 against the A string's two-octave harmonic (touch the 3rd-finger D spot).",
    ],
    lines: [
      "S R G m | P D N S' | R' G' m' P' | D' N' S'' R''",
      "G'' m'' P'' D'' | N'' S''' - - | S''' N'' D'' P'' | m'' G'' R'' S''",
      "N' D' P' m' | G' R' S' N | D P m G | R S - -",
    ],
    refs: [SCORE.flesch, SCORE.hrimaly, yt("A major three octave scale violin")],
  },

  // ---------------- bowing ----------------
  {
    id: "ex-adv-bow-changes", title: "Seamless bow changes & true détaché", level: "intermediate", focus: ["bowing", "tone"],
    sa: "D4", taal: "teentaal", meter: 4, ladder: [50, 60, 72, 84],
    desc: "Whole bows with invisible changes, a connected détaché, and slurs with a string crossing inside — on the D and A strings.",
    how: [
      "Line 1: one note per whole bow. The changes should be inaudible — no gap, no accent. Record it with your eyes closed.",
      "Lines 2–3: détaché in the middle of the bow. Each note full-length and touching the next; the same speed and weight to the very end of the stroke.",
      "Line 4: four notes per bow. The crossing from the D to the A string happens inside the slur — prepare the arm level gradually.",
      "Then play line 3 as détaché lancé: start each note with speed and let the bow lighten, so a small natural gap appears.",
    ],
    lines: [
      "S - R - | G - m - | P - D - | N - S' -",
      "[S S] [R R] [G G] [m m] | [P P] [D D] [N N] [S' S']",
      "[S R] [G m] [P D] [N S'] | [S' N] [D P] [m G] [R S]",
      "[S R G m] [P D N S'] [S' N D P] [m G R S]",
    ],
    bowing: ["note", "note", "note", "beat"],
  },
  {
    id: "ex-adv-sautille", title: "Sautillé on scales", level: "advanced", focus: ["bowing", "speed"],
    sa: "D4", taal: "keherwa", meter: 4, ladder: [96, 104, 112, 120, 132, 144],
    desc: "Four strokes per beat: open strings, repeated scale notes, then a plain scale and crossings. The lower rungs are a fast détaché; let the bounce arrive as you climb.",
    how: [
      "Spot: around the middle of the bow (find your bow's sweet spot); stick upright over the hair. A small, fast hand motion — like shaking water off a brush.",
      "Below about ♩ = 110 keep it on the string as a small détaché. As the tempo rises, loosen the grip and let the stick bounce.",
      "Lines 2–4: the bow keeps the same rhythm while the left hand changes notes every 4, every 2, then every stroke — keep the hands together.",
      "Line 5: crossings between the D-string notes and the open A — the hand tilts the bow, the arm stays at the middle level.",
    ],
    lines: [
      "[S S S S] [S S S S] [P P P P] [P P P P]",
      "[S S S S] [R R R R] [G G G G] [m m m m] | [P P P P] [D D D D] [N N N N] [S' S' S' S']",
      "[S S R R] [G G m m] [P P D D] [N N S' S'] | [S' S' N N] [D D P P] [m m G G] [R R S S]",
      "[S R G m] [P D N S'] [S' N D P] [m G R S]",
      "[S P S P] [G P G P] [m P m P] [G P G P]",
    ],
    refs: [SCORE.sevcik2, yt("sautille exercise violin")],
  },
  {
    id: "ex-adv-ricochet", title: "Ricochet: threes, fours and arpeggios", level: "expert", focus: ["bowing"],
    sa: "D4", taal: "keherwa", meter: 4, ladder: [50, 60, 72, 84, 96],
    desc: "Each bracket is ONE throw of the bow: three bounces, then four, then one bounce per string across all four strings.",
    how: [
      "Drop the bow from a few centimetres in the upper half and let it bounce — the arm keeps moving in the same direction.",
      "Lower rungs: down-bow throws, lifting back to the start in a small circle. Higher rungs: alternate down-bow and up-bow throws.",
      "Stop the bounce after exactly 3 (or 4) notes by catching the stick with the fingers.",
      "Line 3: one bounce per open string, G D A E down-bow and E A D G up-bow — the arm draws a smooth arc.",
      "Line 4: the same with a G chord (open G, open D, 1st-finger B, 2nd-finger G) and a D chord (1st-finger A, open D, open A, 1st-finger F♯) under the fingers.",
    ],
    lines: [
      "[S S S] [S S S] [S S S] [S S S] | [P P P] [P P P] [P P P] [P P P]",
      "[S S S S] [S S S S] [P P P P] [P P P P]",
      "[m, S P R'] [R' P S m,] [m, S P R'] [R' P S m,]",
      "[m, S D m'] [m' D S m,] [P, S P G'] [G' P S P,]",
    ],
    refs: [yt("violin ricochet exercise open strings")],
  },
  {
    id: "ex-adv-colours", title: "Colour study: one phrase, four sounds", level: "advanced", focus: ["tone", "bowing"],
    sa: "D4", taal: "teentaal", meter: 4, ladder: [50, 60, 72],
    desc: "A short D-minor phrase played ordinario and sul tasto, as a sul ponticello tremolo, col legno, and finally flautando.",
    how: [
      "Line 1: ordinario first, then repeat it sul tasto — over the end of the fingerboard, fast and light: veiled and distant.",
      "Line 2: measured tremolo at the tip (four per beat), then sul ponticello — move to the bridge and lighten. When easy, make it unmeasured: as fast as possible.",
      "Line 3: col legno battuto — turn the stick to tap the string, gently, with the part of the stick nearest the string. Use a spare bow if you have one.",
      "Line 4: flautando (fast, light bow toward the fingerboard) to finish.",
    ],
    lines: [
      "S - R g | m - P - | d - P m | g R S -",
      "[S S S S] [S S S S] [g g g g] [g g g g] | [P P P P] [P P P P] [d d d d] [P P P P]",
      "[S _] [S S] [P _] [P P] | [S _] [S S] [g _] S",
      "S - R g | m - P - | g - R - | S - - -",
    ],
  },
  {
    id: "ex-adv-sevcik-op2", title: "Ševčík Op.2 — bowing variations", level: "advanced", focus: ["bowing"],
    taal: "keherwa", ladder: [60, 72, 84, 96, 108],
    desc: "Thousands of bowing variations on simple left-hand patterns. One variation a day drills a stroke: détaché, martelé, spiccato, sautillé, staccato.",
    how: ["Pick the variation that matches the stroke you're learning; play it until it's easy, then move on.", "Ladder = quarter-note BPM."],
    refs: [SCORE.sevcik2, yt("Sevcik op 2 bowing exercises violin")],
  },

  // ---------------- chords & double stops ----------------
  {
    id: "ex-adv-chords", title: "Chords: rolled, broken and triple-stopped", level: "advanced", focus: ["bowing", "intonation"],
    sa: "G3", taal: "keherwa", meter: 4, ladder: [40, 50, 60, 72],
    desc: "A G-major chord progression in first position — G, C, D, Em, Am, D7 — as rolled four-note chords, broken 2 + 2, and as triple stops on the upper strings.",
    how: [
      "Fingers (G D A E strings): G = 0 0 1 2 · C/G = 0 1 2 2 (2nd finger flat across A and E) · D/A = 1 0 0 1 · Em/G = 0 1 1 2 (1st finger flat across D and A) · Am/C = 3 1 0 0 · D7/C = 3 0 0 1.",
      "Lines 1–2, rolled: a quick arpeggio from the bottom; hold the top note for the rest of the half note.",
      "Lines 3–4, broken 2 + 2: lower pair, then roll to the upper pair and sustain it.",
      "Lines 5–6, triple stops on D-A-E: start near the frog on the middle string and sink in with arm weight so all three sound together for a moment, then settle onto the top two.",
      "Before each chord, put the fingers down and check every neighbouring pair as a double stop.",
    ],
    lines: [
      "[S P G' S''] - [S D m' S''] - | [S P G' S''] - [R P R' N'] -",
      "[S D G' S''] - [m D R' D'] - | [m P R' N'] - [S P G' S''] -",
      "[S P] [G' S''] [S D] [m' S''] | [S P] [G' S''] [R P] [R' N']",
      "[S D] [G' S''] [m D] [R' D'] | [m P] [R' N'] [S P] [G' S'']",
      "[P G' S''] - [D m' S''] - | [P G' S''] - [P R' N'] -",
      "[D G' S''] - [D R' D'] - | [P R' N'] - [P G' S''] -",
    ],
    refs: [IMSLP.bach, yt("violin chords exercise quadruple stops G major")],
  },
  {
    id: "ex-adv-chord-arpeggios", title: "Arpeggiated chords across three strings (A minor)", level: "advanced", focus: ["bowing"],
    sa: "A3", taal: "keherwa", meter: 4, ladder: [50, 60, 72, 84, 96],
    desc: "A circle-of-fifths progression (Am Dm G C F Dm E Am) as broken chords on the D, A and E strings — first in triplets, then in the four-note bariolage pattern.",
    how: [
      "Chords (D-A-E strings): Am 1 2 3 · Dm 2 3 3 · G 0 1 2 · C 1 2 2 · F 2 2 3 · E 1 1 2 (high 2nd finger on E). Put each chord down before it starts.",
      "Lines 1–2: up and back in triplets — separate bows, then 3 per bow, then 6. The arm draws a smooth arc; the wrist makes the small crossings.",
      "Lines 3–4: low–middle–high–middle in sixteenths, separate bows, then slurred 4.",
      "This harmonic sequence runs through countless Baroque pieces — once it's easy, improvise your own patterns on it.",
    ],
    lines: [
      "[P g' S''] [S'' g' P] [d m' S''] [S'' m' d] | [m R' n'] [n' R' m] [P g' n'] [n' g' P]",
      "[d g' S''] [S'' g' d] [d m' S''] [S'' m' d] | [P R' N'] [N' R' P] [P g' S''] -",
      "[P g' S'' g'] [P g' S'' g'] [d m' S'' m'] [d m' S'' m'] | [m R' n' R'] [m R' n' R'] [P g' n' g'] [P g' n' g']",
      "[d g' S'' g'] [d g' S'' g'] [d m' S'' m'] [d m' S'' m'] | [P R' N' R'] [P R' N' R'] [P g' S'' g'] P",
    ],
  },
  {
    id: "ex-adv-thirds", title: "Scale in thirds — D major", level: "advanced", focus: ["intonation", "shifting"],
    sa: "D4", taal: "keherwa", meter: 4, ladder: [40, 50, 60, 72],
    desc: "D major in thirds: first broken (one note after the other), then each pair as a held double stop.",
    how: [
      "Fingering (lower / upper string): on G + D — D/F♯ 3/1 and E/G 4/2 in 2nd position; shift — F♯/A 3/1 and G/B 4/2 in 4th position. Cross to D + A in 2nd position — A/C♯ 3/1, B/D 4/2; shift — C♯/E 3/1, D/F♯ 4/2 in 4th position.",
      "Lines 1–2 broken: tune the lower note, then the upper.",
      "Line 3: play each bracket as one double stop held for two beats; slide both fingers together on the shifts.",
      "A pure major third sounds calm and a little narrower than on a piano — listen for the beating to stop.",
    ],
    lines: [
      "[S G] [R m] [G P] [m D] | [P N] [D S'] [N R'] [S' G']",
      "[G' S'] [R' N] [S' D] [N P] | [D m] [P G] [m R] [G S]",
      "[S G] - [R m] - | [G P] - [m D] - | [P N] - [D S'] - | [N R'] - [S' G'] -",
    ],
    refs: [IMSLP.sevcik9, SCORE.flesch],
  },
  {
    id: "ex-adv-sixths", title: "Scale in sixths — D major on the D & A strings", level: "advanced", focus: ["intonation", "shifting"],
    sa: "D4", taal: "keherwa", meter: 4, ladder: [40, 50, 60, 72],
    desc: "D major in sixths from first to seventh position, broken first, then as held double stops.",
    how: [
      "Fingering (D string / A string): D/B 0/1 · E/C♯ 1/2 · F♯/D 2/3 (1st position) · G/E 1/2 · A/F♯ 2/3 (3rd) · B/G 1/2 · C♯/A 2/3 (5th) · D/B 1/2 (7th).",
      "In sixths the lower string has the LOWER finger — the opposite of thirds.",
      "Every second pair shifts up two positions: slide both fingers together, lightly.",
      "Line 3: each bracket as one held double stop.",
    ],
    lines: [
      "[S D] [R N] [G S'] [m R'] | [P G'] [D m'] [N P'] [S' D']",
      "[S' D'] [N P'] [D m'] [P G'] | [m R'] [G S'] [R N] [S D]",
      "[S D] - [R N] - | [G S'] - [m R'] - | [P G'] - [D m'] - | [N P'] - [S' D'] -",
    ],
    refs: [IMSLP.sevcik9, SCORE.flesch],
  },
  {
    id: "ex-adv-octaves", title: "Octaves and fingered octaves — D major", level: "expert", focus: ["intonation", "shifting"],
    sa: "D4", taal: "keherwa", meter: 4, ladder: [40, 50, 60, 72],
    desc: "D major in octaves on the D and A strings — a tour of every position from 1st to 7th.",
    how: [
      "Regular octaves: 1st finger on the D string, 4th on the A string, shifting every note — E (1st position), F♯ (2nd), G (3rd), A (4th), B (5th), C♯ (6th), D (7th). The first D is the open D with the 3rd-finger D on the A string.",
      "Tune the 1st finger, fit the 4th to it; the frame narrows a little each position.",
      "Line 3 holds each octave as a double stop. Coming down (line 2), lead with the 1st finger's shift and keep the 4th light.",
      "Fingered octaves, once regular octaves are secure: alternate 1/3 and 2/4 — E/E 1/3, F♯/F♯ 2/4, shift, G/G 1/3, A/A 2/4… The hand is extended, so only a few minutes at a time.",
    ],
    lines: [
      "[S S'] [R R'] [G G'] [m m'] | [P P'] [D D'] [N N'] [S' S'']",
      "[S'' S'] [N' N] [D' D] [P' P] | [m' m] [G' G] [R' R] [S' S]",
      "[S S'] - [R R'] - | [G G'] - [m m'] - | [P P'] - [D D'] - | [N N'] - [S' S''] -",
    ],
    refs: [SCORE.flesch],
  },
  {
    id: "ex-adv-tenths", title: "Tenths: from octave to tenth", level: "expert", focus: ["intonation"],
    sa: "G4", taal: "keherwa", meter: 4, ladder: [40, 50, 60],
    desc: "Each beat: an octave (1st finger on the D string, 4th on the A string), then the same 1st finger with the 4th stretched up a third to the tenth. G major.",
    how: [
      "Lower notes on the D string with the 1st finger: G (3rd position), A (4th), B (5th), C (6th), D (7th). Upper notes on the A string with the 4th finger.",
      "Line 1 starts at the top (7th position), where the stretch is smallest — go down only as far as is comfortable. Line 2 climbs from 3rd position; line 3 is tenths alone.",
      "Thumb under the middle of the stretch, the hand pivoting; release the stretch between notes.",
      "Stop at the first sign of strain; three to five minutes per session is plenty.",
    ],
    lines: [
      "[P P'] [P N'] [m m'] [m D'] | [G G'] [G P'] [R R'] [R m']",
      "[S S'] [S G'] [R R'] [R m'] | [G G'] [G P'] [m m'] [m D']",
      "[P N'] [m D'] [G P'] [R m'] | [S G'] - - -",
    ],
    refs: [SCORE.flesch],
  },

  // ---------------- harmonics & left-hand pizzicato ----------------
  {
    id: "ex-adv-harmonics", title: "Natural harmonics on the A string", level: "advanced", focus: ["tone"],
    sa: "A4", taal: "keherwa", meter: 4, ladder: [40, 50, 60],
    desc: "The open A, then its harmonic series — octave, octave + fifth, two octaves, and the two highest — and a 'bugle call' made only of harmonics. Notes show the SOUNDING pitch.",
    how: [
      "S' = octave harmonic: touch the exact middle of the string. P' = touch where the 4th finger plays E in first position (sounds E6). S'' = touch the 3rd-finger D spot (sounds A6).",
      "Line 2: G'' (C♯7) — touch the high-2nd-finger C♯ spot; P'' (E7) — the low-2nd-finger C spot. Bow nearer the bridge, finger very light.",
      "The same harmonics appear again above the middle of the string — e.g. E6 two-thirds of the way to the bridge. Find them by gliding a feather-light finger.",
      "Line 3 is a bugle call: a natural trumpet plays exactly this series. On the D string the same spots give D5, A5, D6, F♯6, A6.",
    ],
    lines: [
      "S - - - | S' - - - | P' - - - | S'' - - -",
      "G'' - - - | P'' - - - | S'' - - - | S' - - -",
      "S' P' S'' P' | S' - P' - | S'' G'' S'' P' | S'' - - -",
    ],
    refs: [yt("violin natural harmonics exercise")],
  },
  {
    id: "ex-adv-art-harmonics", title: "Artificial harmonics — G major on the G string", level: "expert", focus: ["tone", "shifting"],
    sa: "G3", taal: "keherwa", meter: 4, ladder: [40, 50, 60],
    desc: "1st finger firmly down, 4th finger touching a fourth above — every note sounds two octaves higher. A G-major scale on the G string from 1st to 7th position. Notes show the SOUNDING pitch.",
    how: [
      "Stopped notes on the G string: A (1st position) → sounds A5 · B (2nd) → B5 · C (3rd) → C6 · D (4th) → D6 · E (5th) → E6 · F♯ (6th) → F♯6 · G (7th) → G6.",
      "Check-and-add: play the stopped note normally first, then add the 4th finger's light touch.",
      "The 1–4 frame shrinks as you climb; keep the 1st finger firm through each shift.",
      "Bow a little nearer the bridge, steady speed, moderate weight.",
    ],
    lines: [
      "R'' - - - | G'' - - - | m'' - - - | P'' - - -",
      "D'' - - - | N'' - - - | S''' - - - | _ _ _ _",
      "S''' N'' D'' P'' | m'' G'' R'' -",
    ],
    refs: [yt("violin artificial harmonics scale exercise")],
  },
  {
    id: "ex-adv-lh-pizz", title: "Left-hand pizzicato", level: "advanced", focus: ["rhythm", "speed"],
    sa: "D4", taal: "keherwa", meter: 4, ladder: [50, 60, 72, 84],
    desc: "Open-string plucks, pull-offs, pull-off runs, and a melody with plucked open-A accompaniment.",
    how: [
      "Line 1: pluck each open string (E A D G) with the 4th finger — a quick sideways hook from the fingertip; the hand stays in first position.",
      "Line 2: bow the stopped note (B, C♯, D on the A string), then pull that finger off sideways to pluck — the open A sounds.",
      "Line 3: put fingers 1-2-3 down, bow the top note, then pluck with 3, 2 and 1 in turn (on the A string, then the D string).",
      "Line 4: every P (open A) is plucked by the 4th finger; the other notes are bowed on the D string, the bow resting there lightly between them.",
    ],
    lines: [
      "R' R' P P | S S m, m,",
      "[D P] [N P] [S' P] [N P] | [D P] [N P] [S' P] P",
      "[S' N D P] [S' N D P] [m G R S] [m G R S] | [S' N D P] [m G R S] [S' N D P] S",
      "G P m P | G P R P | S P G P | S - - -",
    ],
    refs: [yt("left hand pizzicato violin exercise")],
  },

  // ---------------- practice method ----------------
  {
    id: "ex-adv-rhythm-method", title: "The rhythm method for fast passages", level: "advanced", focus: ["speed", "rhythm"],
    sa: "D4", taal: "keherwa", meter: 4, ladder: [40, 50, 60, 72, 84],
    desc: "A two-bar run in sixteenths, then the same run long-short, short-long, and stopping after every group of four — the classic way to clean up fast notes.",
    how: [
      "Line 1 is the passage. Lines 2–4 practise it in rhythms; the long notes are where the left hand prepares the next finger.",
      "Lines 2 and 3 take twice as many beats: each beat is one long-short (or short-long) pair.",
      "Line 4 stops on the last note of each group — check that the hand is relaxed and the next group is ready before going on.",
      "Afterwards play line 1 again, two rungs higher than before.",
      "Use the same rhythms on any fast passage in your own pieces.",
    ],
    lines: [
      "[S R G m] [P D N S'] [R' S' N D] [P m G R] | [G m P D] [N S' R' G'] [R' S' N D] [P m G R]",
      "[S - - R] [G - - m] [P - - D] [N - - S'] | [R' - - S'] [N - - D] [P - - m] [G - - R] | [G - - m] [P - - D] [N - - S'] [R' - - G'] | [R' - - S'] [N - - D] [P - - m] [G - - R]",
      "[S R - -] [G m - -] [P D - -] [N S' - -] | [R' S' - -] [N D - -] [P m - -] [G R - -] | [G m - -] [P D - -] [N S' - -] [R' G' - -] | [R' S' - -] [N D - -] [P m - -] [G R - -]",
      "[S R G m] - [P D N S'] - | [R' S' N D] - [P m G R] - | [G m P D] - [N S' R' G'] - | [R' S' N D] - [P m G R] -",
    ],
  },

  // ---------------- études & scale systems (play from the free scores) ----------------
  {
    id: "ex-adv-flesch", title: "Daily scale routine (Flesch / Hřímalý)", level: "expert", focus: ["intonation", "shifting"],
    taal: "keherwa", ladder: [40, 50, 60, 72, 84],
    desc: "Three-octave scales and arpeggios, then thirds, sixths, octaves, fingered octaves and tenths — one key per week, about 20 minutes a day.",
    how: ["Flesch's system has the full sequence in every key; Hřímalý's is a lighter alternative.", "Ladder = quarter-note BPM; slur more notes per bow as the tempo rises."],
    refs: [SCORE.flesch, SCORE.hrimaly, yt("Carl Flesch scale system violin routine")],
  },
  {
    id: "ex-adv-fiorillo", title: "Fiorillo — 36 Caprices Op.3", level: "expert", focus: ["bowing", "intonation"],
    taal: "keherwa", ladder: [60, 72, 84, 96],
    desc: "Traditionally studied after Kreutzer: trills, double stops, string crossings and positions in short caprices.",
    how: ["Learn each caprice in 8-bar blocks; play it as music, with its dynamics.", "Ladder = quarter-note BPM."],
    refs: [SCORE.fiorillo, yt("Fiorillo caprice violin")],
  },
  {
    id: "ex-adv-dont-op35", title: "Dont — 24 Études or Caprices Op.35", level: "expert", focus: ["speed", "intonation", "bowing"],
    taal: "keherwa", ladder: [50, 60, 72, 84, 96],
    desc: "Demanding études in double stops, chords and fast passages — the traditional bridge between Rode and Paganini.",
    how: ["Practise in rhythms and small chunks (see the rhythm-method exercise).", "Ladder = quarter-note BPM."],
    refs: [SCORE.dont35, yt("Dont op 35 etude violin")],
  },
  {
    id: "ex-adv-paganini", title: "Paganini — 24 Caprices Op.1", level: "expert", focus: ["speed", "bowing", "shifting"],
    taal: "keherwa", ladder: [50, 60, 72, 84, 96, 108],
    desc: "The summit of the étude repertoire: ricochet arpeggios (No.1), octaves, tenths, left-hand pizzicato (No.24, variation 9) and much more.",
    how: ["One caprice at a time, over months; let your teacher choose the first.", "Slow practice in rhythms first; ladder = quarter-note BPM."],
    refs: [SCORE.paganini, yt("Paganini caprice slow practice violin")],
  },
];

// ======================================================================
// Original études written for this app
// ======================================================================

export const SONGS = [
  {
    id: "song-adv-prelude-g", title: "Prelude in G — bariolage & chords", composer: "Original étude (written for this app)",
    category: "Western classical", taal: "keherwa", meter: 4, bpm: 66, sa: "G3", difficulty: 4, status: "full",
    about: "A Baroque-style prelude: chords broken across all four strings, then bariolage (stopped notes alternating with an open string — E, then A), and a coda of rolled chords. Put each chord's fingers down before its bar begins; the arm draws smooth arcs while the wrist makes the small crossings. Chord shapes: see the 'Chords' exercise.",
    sections: [
      { name: "Arpeggios", lines: [
        "[S P G' S''] [G' P S P] [S P G' S''] [G' P S P] | [S D m' S''] [m' D S D] [S D m' S''] [m' D S D]",
        "[R P R' N'] [R' P R P] [R P R' N'] [R' P R P] | [S P G' S''] [G' P S P] [S P G' S''] [G' P S P]",
        "[S D G' S''] [G' D S D] [S D G' S''] [G' D S D] | [m D R' D'] [R' D m D] [m D R' D'] [R' D m D]",
        "[m P R' N'] [R' P m P] [m P R' N'] [R' P m P] | [S P G' S''] [G' P S P] [S P G' S''] [G' P S P]",
      ] },
      { name: "Bariolage", lines: [
        "[R' D' G' D'] [m' D' P' D'] [m' D' G' D'] [R' D' G' D'] | [m' D' P' D'] [m' D' G' D'] [R' D' G' D'] [m' D' G' D']",
        "[D R' N R'] [S' R' N R'] [D R' N R'] [S' R' N R'] | [S' R' N R'] [D R' N R'] [D R' P R'] [N R' P R']",
      ] },
      { name: "Coda", lines: [
        "[S P G' S''] [G' P S P] [S D m' S''] [m' D S D] | [m P R' N'] [R' P m P] [S P G' S''] [G' P S P]",
        "[S P G' S''] - [S D m' S''] - | [m P R' N'] - [S P G' S''] -",
      ] },
    ],
    refs: [yt("violin bariolage technique")],
  },
  {
    id: "song-adv-elegy-a", title: "Elegy on the A string (sul A)", composer: "Original étude (written for this app)",
    category: "Western classical", taal: "keherwa", meter: 4, bpm: 60, sa: "A4", difficulty: 4, status: "full",
    about: "A slow A-minor song for ONE string: everything stays on the A string, so every leap is a shift — up to C6 around 8th position. Let the big shifts sing with an audible slide (the E → A leap in the first bar), hide the small ones. The final A is the octave harmonic at the middle of the string.",
    sections: [
      { name: "A", lines: [
        "S - g P | S' - - N | d - P m | g - R -",
        "R - m d | N - S' R' | g' - R' S' | N - - -",
        "S' - n d | P - - g | m - g R | S - - -",
      ] },
      { name: "B (con moto)", lines: [
        "[S R] [g m] [P d] [N S'] | R' - S' - | [S' N] [d P] [m g] [R S] | R - - -",
        "[R g] [m P] [d N] [S' R'] | g' - R' - | [g' R'] [S' N] [d P] [m g] | R - S -",
      ] },
      { name: "A'", lines: [
        "S - g P | S' - - N | d - P m | g - R -",
        "R - m d | N - - - | S' - - - | - - - -",
      ] },
    ],
    refs: [yt("violin expressive shifting portamento")],
  },
  {
    id: "song-adv-moto-d", title: "Moto perpetuo in D", composer: "Original étude (written for this app)",
    category: "Western classical", taal: "keherwa", meter: 4, bpm: 112, sa: "D4", difficulty: 5, status: "full",
    about: "Unbroken sixteenths for sautillé: arpeggios in the outer sections, open-A bariolage in the middle. Learn it at ♩ = 60 as a small détaché in the middle of the bow, keep the left hand exactly with the bow, and climb toward 112+ — the bow starts to bounce by itself.",
    sections: [
      { name: "A", lines: [
        "[S G P G] [S' P G P] [S G P S'] [G' S' P G] | [S m D m] [S' D m D] [S m D S'] [m' S' D m]",
        "[P, N, R m] [P N R' m'] [R' N P m] [G R S N,] | [S G P S'] [G' P' G' S'] [N S' D P] [m G R S]",
        "[D, S G S] [D S' G' S'] [D' G' S' D] [G S D, S] | [R m D m] [R' D m D] [R' m' D' m'] [R' D m R]",
        "[R P N R'] [m' R' N P] [m P N R'] [m' P' m' R'] | [N R' S' N] [D P m G] [R S N, S] [G P S' P]",
      ] },
      { name: "B", lines: [
        "[m P D P] [m P D P] [G P S' P] [G P S' P] | [R P N P] [R P N P] [S P D P] [S P D P]",
        "[m P D P] [G P S' P] [N P R' P] [S' P G' P] | [R' P m' P] [G' P R' P] [N P D P] [S' P N P]",
      ] },
      { name: "A'", lines: [
        "[S G P G] [S' P G P] [S G P S'] [G' S' P G] | [S m D m] [S' D m D] [S m D S'] [m' S' D m]",
        "[P, N, R m] [P N R' m'] [R' N P m] [G R S N,] | [S G P S'] [G' P' S'' P'] [G' S' P G] S",
      ] },
    ],
    refs: [yt("sautille practice tips violin perpetual motion")],
  },
];
