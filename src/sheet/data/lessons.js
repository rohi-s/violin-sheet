// The learning path: levels → lessons. Each lesson links practice by id so the
// lesson page can put it right where it's taught:
//   exercises: [id]                 data/exercises.js (BPM ladders)
//   songs:     [id | { id, note }]   data/songs.js — "Play it", with an optional
//                                    line on why this piece fits the lesson
//   trainers:  [id]                 components/Trainers.jsx
//   visual:    id | [id]            animated lessons (components/Visual.jsx)
//   tools:     [id] (or `tool`)     Tools page tabs: tuning, tanpura, metronome,
//                                    fingerboard, taals, raags, glossary
//   videos:    precise YouTube searches (never rot)
//   ready:     "Ready to move on when…" checks. A string is a statement the
//              learner ticks (synced under `done` as ready:<lesson>:<hash>, see
//              readyKey); objects are read from progress automatically:
//                { ex, bpm? }          best clean rung ≥ bpm (default: top rung) or mastered
//                { ex, bpm, days }     …clean at ≥ bpm on `days` different days (mastered doesn't count)
//                { trainer, acc, n }   ≥ acc % correct over ≥ n answers
//                { trainer: "rhythm", best }  a rhythm-tapper score ≥ best %
//                { trainer: "sight", clean }  clean sight-reading takes
//                { visual }            the animated lesson was marked understood
//                { song }              the song was marked learned
//                { take: true, text? } a recording linked to this lesson, its exercises or songs (`days`: on n different days)
//                { chapter }           the Read-music chapter was ticked as read
//   read:      [chapter id]          data/course.js — "Read it": the Western staff-reading
//                                    thread through the path (every chapter is used somewhere)
//              Checks never lock anything — they show when a lesson is really done.

import { yt } from "./links.js";
import * as W from "./advWestern.js";
import * as H from "./advHindustani.js";

const BASE_PATH = [
  {
    id: "lv0", title: "Foundations", subtitle: "Before the first note", hue: 38,
    lessons: [
      {
        id: "l0-parts", noViolin: true, title: "Know your violin", mins: 10, visual: "sound", diagram: true,
        goal: "Name every part of the violin and bow, and know what each one does.",
        steps: [
          "Tap through the diagram above from top to bottom: scroll, pegs, nut, fingerboard, f-holes, bridge, fine tuners, chinrest. Say each name aloud — on your own violin if it's nearby.",
          "Inside: the sound post (never touch it) stands under the E-string side of the bridge and carries vibration from top to back. Moving it is a job for a luthier.",
          "Bow: tip, stick, hair, frog, screw. Turning the screw tightens the hair — about a pencil's width between hair and stick at the middle is plenty.",
          "Strings, low to high: G D A E — the thickest, G, is on the left as you look down the fingerboard. (With Indian tuning they become your P, S P S'.)",
          "Watch 'How the violin sings': the string drags the bridge, the bridge rocks the top, the body breathes the sound out through the f-holes.",
        ],
        mistakes: ["Over-tightening the bow until the stick is straight — it should keep its inward curve.", "Pushing the bridge: it must stand upright, feet flat."],
        tip: "Tap any part in the diagram above to see what it does.",
        videos: [yt("parts of the violin and bow explained")],
        ready: [
          "I can name all eight parts in the diagram without reading the labels.",
          "I know why the bridge must stay upright and why the sound post is left to a luthier.",
          { visual: "sound" },
        ],
      },
      {
        id: "l0-posture", title: "Holding the violin", mins: 15, visual: "posture",
        goal: "A balanced, tension-free hold where the violin rests on the collarbone and the head simply rests on it.",
        steps: [
          "Stand tall, feet shoulder-width apart, knees soft, weight even on both feet. (Sitting: front half of the chair, both feet flat.)",
          "Lift the violin by its body, not the neck, and lay it on the left collarbone, pointing out to the left — roughly halfway between straight ahead and your left side — and roughly parallel to the floor, the scroll level or a little higher.",
          "Let the jaw rest on the chinrest; the head's weight holds the violin — don't clamp. The shoulder rest fills the gap so the shoulder never has to rise.",
          "Left wrist straight, palm off the neck, thumb soft opposite the 1st–2nd finger. The elbow sits under the violin and swings left/right to reach different strings.",
          "No-hands test: take the left hand away for 5 seconds while the head keeps the violin level, then bring the hand back. Five times — if the violin drops, adjust the shoulder rest, not your neck.",
          "Take a posture photo (record button → photo, tag 'posture') so you can compare it next month.",
        ],
        mistakes: ["Squeezing with the chin or raising the shoulder.", "Collapsing the left wrist so the palm holds the neck."],
        tip: "Check posture in a mirror for 30 seconds at the start of every practice.",
        videos: [yt("how to hold the violin correctly beginner")],
        ready: [
          { visual: "posture" },
          "The no-hands test: 10 seconds, violin level, no clamping and no raised shoulder.",
          "Two minutes in playing position without neck or shoulder ache.",
          "A posture photo is saved in the Library to compare later.",
        ],
      },
      {
        id: "l0-bowhold", noViolin: true, title: "The bow hold", mins: 15, visual: "bow-hold",
        goal: "A flexible bow hold: bent thumb, curved pinky, fingers draped over the stick.",
        steps: [
          "Start with a pencil. Let the right hand hang loose by your side, then lift it without changing its shape — that soft, rounded hand is the hold.",
          "Bent thumb tip touches the stick where frog meets hair, opposite the middle finger.",
          "Index finger rests on the stick at its middle joint; middle & ring fingers drape over, their tips near the frog.",
          "Pinky stands curved on top of the stick — it balances the bow's weight.",
          "Spider crawls: walk the fingers up the pencil and back down 5 times without straightening the thumb. Then 'windscreen wipers': tilt the pencil left and right, the shape stays.",
          "On the real bow, in the air: hold it level for 30 seconds, then 10 slow 'rockets' (tip points up, then back to level) — the pinky does the work.",
        ],
        mistakes: ["Straight, locked thumb.", "Flat pinky — the bow becomes heavy at the frog."],
        tip: "Hold it for one minute a day while watching TV — muscle memory builds fast.",
        videos: [yt("violin bow hold step by step"), yt("violin bow hold pencil exercise")],
        ready: [
          { visual: "bow-hold" },
          "One minute with a bent thumb and curved pinky without looking.",
          "Ten 'rockets' with the bow in the air without the hold collapsing.",
        ],
      },
      {
        id: "l0-tuning", title: "Tuning", mins: 10,
        read: ["rm-staff", "rm-violin-notes"],
        goal: "Tune all four strings with fine tuners and pegs, by ear and with a reference.",
        steps: [
          "Western: A string first against the reference (A4 = 440 Hz), then D, G and E — each a perfect fifth from its neighbour.",
          "Indian: choose your Sa in Settings; the strings become P, S P S' (e.g. A3 D4 A4 D5 for Sa = D). Tools → Tuning plays the tones for both tunings.",
          "Small changes: fine tuners. Large changes: pegs, pushed gently in while turning, a few millimetres at a time.",
          "Listen while the reference sounds: near the pitch you hear a slow 'wah-wah' beating. It slows as you get closer and stops when you're there.",
          "Then bow two neighbouring strings together — a pure fifth sounds still and wide, not wobbly.",
          "Train the ear away from the violin: the Intervals trainer's perfect fifth is exactly the sound of two strings in tune.",
        ],
        mistakes: ["Tuning pegs without pushing them in — they slip.", "Tuning up past the note and back down — always approach from below."],
        tip: "Tune at the start of every practice. Once your ear knows the sound it takes under two minutes.",
        tools: ["tuning", "tanpura"],
        trainers: ["intervals"],
        videos: [yt("how to tune a violin beginner fine tuners pegs")],
        ready: [
          { chapter: "rm-violin-notes" },
          { trainer: "notes", acc: 80, n: 20, text: "Note reader (Open strings set): name G D A E on the staff — 80% over 20+ answers" },
          "I can tune all four strings in under three minutes.",
          "Neighbouring open strings sound together without any beating.",
          "I know when to use a fine tuner and when to use a peg.",
        ],
      },
      {
        id: "l0-care", title: "Rosin & care", mins: 5,
        goal: "Keep the instrument healthy and the bow gripping the strings.",
        steps: [
          "Tighten the bow hair only before playing — a pencil's width between hair and stick at the middle — and loosen it after every practice.",
          "Rosin the hair with 4–5 slow strokes along its whole length when the sound gets slippery (every few practices, not every day). A brand-new bow needs much more the first time.",
          "After playing, wipe rosin dust off the strings, fingerboard and top with a soft dry cloth.",
          "Glance at the bridge before you tune: seen from the side it stands straight up. Tuning slowly pulls it toward the fingerboard — if it leans, have a teacher or luthier show you how to straighten it.",
          "Keep the case away from heaters, direct sun and car boots, and avoid big humidity swings. Replace strings every 6–12 months, one at a time so the bridge stays put.",
        ],
        mistakes: ["Too much rosin: a scratchy, dusty sound.", "Leaving the bow tight in the case — the stick warps."],
        tools: ["tuning"],
        videos: [yt("how to rosin a violin bow"), yt("violin care and maintenance basics")],
        ready: [
          "A full week of loosening the bow and wiping the strings after every practice.",
          "I can hear when the bow needs rosin.",
          "I check the bridge is upright before I tune.",
        ],
      },
    ],
  },
  {
    id: "lv1", title: "Bowing basics", subtitle: "Beautiful sound on open strings", hue: 20,
    lessons: [
      {
        id: "l1-open-strings", title: "First sounds", mins: 15, visual: ["bow-distribution", "sound"],
        read: ["rm-rhythm"],
        goal: "A clean, steady sound on each open string with whole bows.",
        steps: [
          "Tune first. Set the bow on the D string at the frog, halfway between bridge and fingerboard — the 'contact point'.",
          "Find the four arm levels with the bow resting silently on each string: G has the highest elbow, E the lowest. The move between them is small.",
          "Down-bow (frog → tip) for 4 slow counts, up-bow (tip → frog) for 4. Let the arm's weight sink into the string; the fingers stay soft.",
          "Open-string long tones at 50 BPM: 4 beats per bow, D then A. Aim for the same volume at frog, middle and tip.",
          "Listen closely: a good tone is steady with a slight 'grain'. A whistle means too little weight for the speed; a crunch means too much.",
          "Then all four strings, two whole bows each, G → E and back.",
          "Record one long tone per string (record button) — in a month you'll hear the difference.",
        ],
        mistakes: ["Touching two strings by accident — adjust the arm level.", "Pressing from the fingers instead of letting arm weight do it."],
        tip: "Close your eyes and just listen to one long note.",
        exercises: ["ex-long-tones"],
        videos: [yt("violin open strings first lesson bowing")],
        ready: [
          { chapter: "rm-rhythm" },
          "Four slow whole bows on each open string with no scratch, whistle or second string.",
          { ex: "ex-long-tones", bpm: 50 },
          { take: true, text: "A recorded take of your open-string long tones" },
        ],
      },
      {
        id: "l1-straight-bow", title: "Straight bow & tone", mins: 20, visual: "sounding-point",
        read: ["rm-marks"],
        goal: "Keep the bow parallel to the bridge across its full length.",
        steps: [
          "Stand side-on to a mirror. Slow whole bows on the A string: the bow stays at a right angle to the string and in the same lane from frog to tip.",
          "At the tip, the arm opens forward from the elbow; at the frog, the wrist rises slightly and the fingers bend.",
          "Tube drill: slide the bow through a cardboard tube (or a ring made by the left hand) held where the string would be — the arm learns the straight path without any sound to distract it.",
          "Tone = weight × speed × contact point. Change one at a time and listen: slower bow nearer the bridge, faster bow nearer the fingerboard.",
          "Bow distribution at 60: whole bows for 4 beats, half bows for 2, quarter bows for 1 — the same sound in each.",
          "Finish with two minutes of long tones, eyes closed, only listening.",
        ],
        mistakes: ["Bow drifting toward the fingerboard at the tip.", "Rushing the bow at the start of each stroke."],
        exercises: ["ex-long-tones", "ex-bow-distribution"],
        videos: [yt("violin straight bow exercise mirror"), yt("violin tone production contact point weight speed")],
        ready: [
          { visual: "sounding-point" },
          "In the mirror, four whole bows in a row stay parallel to the bridge.",
          { ex: "ex-long-tones", bpm: 60 },
          { ex: "ex-bow-distribution", bpm: 60 },
        ],
      },
      {
        id: "l1-rhythms", title: "Rhythm on open strings", mins: 15, visual: "bow-distribution",
        read: ["rm-time", "rm-counting"],
        goal: "Play quarters and eighths in time with the metronome, using détaché bowing.",
        steps: [
          "Metronome at 60. Clap four quarters counting '1 2 3 4', then eight eighths counting '1 & 2 & 3 & 4 &'.",
          "Détaché in the middle of the bow: one note per bow, separate strokes, about a third of the bow for each quarter.",
          "Eighths use half the bow of quarters — same speed, half the length — so they don't get louder or rush.",
          "Open-string rhythms at 60: a line of quarters, then a line of eighths, on D and then A. Let the theka count for you.",
          "Mix them: quarter, quarter, two eighths, quarter. Say it ('ta, ta, ti-ti, ta') before you bow it.",
          "Climb the ladder only after three even run-throughs in a row: 60 → 72 → 84.",
        ],
        mistakes: ["Speeding up on eighth notes.", "Uneven bow lengths making notes uneven."],
        exercises: ["ex-open-rhythms"],
        trainers: ["rhythm"],
        tools: ["metronome"],
        videos: [yt("violin detache bowing rhythm exercise beginner")],
        ready: [
          { chapter: "rm-counting" },
          { ex: "ex-open-rhythms", bpm: 72 },
          { trainer: "rhythm", best: 80 },
          "On a recording, the eighths are as even and as loud as the quarters.",
        ],
      },
      {
        id: "l1-crossings", title: "String crossings", mins: 15, visual: "string-levels",
        goal: "Move between strings smoothly, without extra noise.",
        steps: [
          "Silent rehearsal: rest the bow on G, then D, A, E and back. Only the elbow moves; the bow stays in its lane.",
          "The elbow leads; the hand follows. Move only as far as the next string — no big arm swings.",
          "Prepare the new arm level just before the note: at the end of a stroke the bow is already leaning toward the next string.",
          "Separate bows at 60: G D A E / E A D G, one note per beat.",
          "Then slur two strings in one bow (D–A down, D–A up): the crossing happens in the middle of the stroke without a bump.",
          "Finish by rocking between two strings in quarters, then eighths, with the smallest arm movement you can.",
        ],
        mistakes: ["Lifting the bow off the string between notes.", "Big arm swings — stay near the strings."],
        exercises: ["ex-string-crossing"],
        videos: [yt("violin string crossing exercise")],
        ready: [
          { visual: "string-levels" },
          { ex: "ex-string-crossing", bpm: 72 },
          "Four slow cycles G–D–A–E–A–D–G with no accidental double strings.",
        ],
      },
    ],
  },
  {
    id: "lv2", title: "The left hand", subtitle: "First position & sargam", hue: 350,
    lessons: [
      {
        id: "l2-frame", title: "Left-hand frame", mins: 15, visual: "finger-patterns",
        goal: "A relaxed hand shape with curved fingers landing on their tips.",
        steps: [
          "Without the bow: violin up, left elbow a little under the violin, fingers curved over the D string as if holding a small ball.",
          "Thumb soft, opposite the 1st/2nd finger; the neck rests between the thumb and the base of the 1st finger — room for a pencil under the neck, no squeezing.",
          "Tap each finger 5 times on the D string from above, like little hammers — land on the tips, knuckles round.",
          "Finger tapes are fine at first: with Sa = D they mark 1st (E), high 2nd (F♯) and 3rd (G) on the D string. The Fingerboard tool shows the same spots for your Sa.",
          "Pluck S R G m on the D string while the hand keeps its shape, then bow it slowly at 50.",
          "Check the 3rd finger (G) against the open G string: when it's in tune, the G string rings by itself.",
        ],
        mistakes: ["Collapsed (flat) knuckles.", "Thumb pressing up into the neck."],
        tools: ["fingerboard"],
        exercises: ["ex-first-finger-D"],
        videos: [yt("violin left hand position fingers beginner")],
        ready: [
          { visual: "finger-patterns" },
          "Ten taps in a row landing on the fingertips, knuckles round, thumb soft.",
          "My 3rd finger G makes the open G string ring.",
          { ex: "ex-first-finger-D", bpm: 50 },
        ],
      },
      {
        id: "l2-first-notes", title: "First notes: S R G m", mins: 20, visual: "finger-patterns",
        read: ["rm-violin-notes", "rm-sargam"],
        goal: "Play S R G m on the D string in tune (D E F♯ G with Sa = D).",
        steps: [
          "Tanpura on at Sa = D. Play the open D (S) for 4 beats and hum along.",
          "Pattern 0-1-2-3 with the 2nd and 3rd fingers touching (whole-whole-half): S R G m = D E F♯ G.",
          "Leave each finger down as you climb; lift them one at a time on the way back down.",
          "Checks: 3rd-finger m (G) makes the open G string ring; 1st-finger R (E) matches the open E string an octave higher.",
          "Add the open A string for P. Play S R G m P and back at 60 — 4 beats per note, then 2, then 1.",
          "Then your first tune: Mary Had a Little Lamb needs only S R G and P.",
        ],
        mistakes: ["2nd finger too low (F instead of F♯).", "Lifting fingers too high between notes."],
        tip: "Tools → Fingerboard shows exactly where every swara sits for your Sa.",
        tool: "fingerboard",
        exercises: ["ex-first-finger-D", "ex-saral"],
        songs: [
          { id: "song-mary", note: "Only S R G and P — open D, fingers 1 and 2, then open A." },
          { id: "song-jingle", note: "Adds m (3rd finger); the repeated notes keep the bow even." },
        ],
        videos: [yt("violin first finger notes D string beginner")],
        ready: [
          { chapter: "rm-sargam" },
          { ex: "ex-first-finger-D", bpm: 72 },
          "R matches open E and m makes open G ring — every time, without adjusting.",
          { song: "song-mary" },
        ],
      },
      {
        id: "l2-sargam", title: "Sargam across two strings", mins: 20,
        read: ["rm-sargam", "rm-practice", "rm-quiz"],
        goal: "The full saptak S R G m P D N S' over the D and A strings.",
        steps: [
          "Sing S R G m P D N S' with the tanpura, slowly, before you touch the violin.",
          "The A string uses the same finger pattern as the D string: P D N S' = A B C♯ D (0-1-2-3, 2nd and 3rd touching).",
          "Saral alankar at 60, one note per bow. At P the bow crosses early, and the fingers on the D string can stay down.",
          "Every Sa and Pa should sound perfectly still against the drone. S' (3rd finger on A) also rings with the open D string.",
          "Paired alankar (SS RR GG…): the second note checks the first. If they differ, fix the finger, not the bow.",
          "Then slur: two notes per bow, keeping each pair even.",
          "Play Twinkle and Song of the Wind — the whole saptak in real tunes.",
        ],
        mistakes: ["Rushing the string change at P.", "N (C♯) too flat."],
        exercises: ["ex-saral", "ex-pairs"],
        tools: ["tanpura"],
        songs: [
          { id: "song-twinkle", note: "S up to D: the D string plus the first finger on A." },
          { id: "song-wind", note: "Climbs all the way to S' — the 3rd finger on the A string." },
        ],
        videos: [yt("sargam on violin beginner sa re ga ma")],
        ready: [
          { trainer: "sight", clean: 1, level: 1, text: "Sight-reading (level 1: D & A strings, quarters): one clean read straight from the staff" },
          { ex: "ex-saral", bpm: 72 },
          { ex: "ex-pairs", bpm: 80 },
          "I can sing the saptak up and down in tune with the drone.",
          { song: "song-twinkle" },
        ],
      },
      {
        id: "l2-patterns", title: "Finger patterns: komal & tivra", mins: 20, visual: "finger-patterns",
        read: ["rm-accidentals"],
        goal: "Move fingers by half steps to play komal (low) and tivra (high) swaras.",
        steps: [
          "On the D string with Sa = D: low 2 is komal g (F), high 2 is shuddha G (F♯). Alternate them, 4 beats each, and hear the half step.",
          "Low 1 (close to the nut) gives komal r (E♭); a high 3rd finger, reaching toward where the 4th would go, gives tivra M (G♯).",
          "Move one finger only — the hand frame and the thumb stay where they are.",
          "The same on the A string: high 2 is N (C♯), low 2 is komal n (C). Find both on the Fingerboard tool.",
          "Finger-pattern drill at 50: high 2, then low 2, on both strings. After every bar, check m against the open G string — if it moved, the hand moved.",
          "Chromatic scale at 50: all twelve swaras in order, each half step really small.",
          "Play the Minuet in G — high 2 on the D string, low 2 on the A and E strings: both patterns in one piece.",
        ],
        mistakes: ["Moving the whole hand instead of one finger.", "Half steps too wide."],
        tool: "fingerboard",
        exercises: ["ex-finger-patterns", "ex-chromatic"],
        songs: [{ id: "song-minuet-g", note: "G major: high 2 on the D string, low 2 on the A and E strings." }],
        videos: [yt("violin finger patterns low 2 high 2")],
        ready: [
          { chapter: "rm-accidentals" },
          { trainer: "notes", acc: 85, n: 30, text: "Note reader (D & A strings or Sharps & flats): 85% over 30+ answers" },
          { ex: "ex-finger-patterns", bpm: 72 },
          { ex: "ex-chromatic", bpm: 60 },
          "I can play low 2 or high 2 on demand without the hand moving.",
        ],
      },
      {
        id: "l2-intonation", title: "Intonation with a drone", mins: 15, visual: "intonation",
        goal: "Hear when a note is in tune. (Intonation just means: is each note exactly where it should be — not a bit high, not a bit low?)",
        steps: [
          "First, just listen: open “In tune or not?” below. Move the slider and hear the wobble stop. That still sound is what in tune means.",
          "The drone is one steady sound — your Sa, your home note. It never changes, so you can compare every note with it.",
          "Turn on a steady Sa (or the tanpura). Bow a long, slow Sa on your violin.",
          "Listen. Smooth and still = in tune. A wobble (wah-wah-wah) = not quite.",
          "Wobble? Move your finger a hair. If the wobble gets faster, go the other way. Stop where it goes still.",
          "Do the same with Pa, then high Sa. These three go fully still when they're right.",
          "Two strings at once: bow the open D string together with D on the A string (3rd finger) — the same note, an octave apart. Still is right, wobble is off.",
          "Train your ear: in Swara ear, a note plays over the steady Sa. Name it, tap it on the fingerboard, or play it on your violin (🎻).",
          "Finish with Canon in D, slowly — two beats per note at 60. Make each note go still against the drone.",
        ],
        mistakes: ["Playing too fast to hear the wobble — go slow, long bows.", "Pressing the bow harder to fix it — the bow can't fix pitch; only the finger can."],
        tool: "tanpura",
        trainers: ["swara", "intervals"],
        exercises: ["ex-double-stops-drone"],
        songs: [
          { id: "song-canon-d", note: "Two slow beats per note — time to tune each one." },
          { id: "song-amazing-grace", note: "Slow 3/4 in Sa = G: set the tanpura to G." },
        ],
        videos: [yt("violin intonation drone practice")],
        ready: [
          { trainer: "swara", acc: 80, n: 30 },
          { ex: "ex-double-stops-drone", bpm: 50 },
          { visual: "intonation" },
          "When I play Sa, Pa and high Sa against the drone, I can make each one go still — no wobble.",
        ],
      },
    ],
  },
  // Clean sound (user, 2026-11-25: "I'm trying to improve my playing sound and make it clean"; their
  // trouble spots: noise on string crossings, a shaky / uneven bow). The two bow lessons from the
  // Western pack (l5-bow-changes, l5-bow-health) are inserted here too (advWestern.js INSERTS).
  // Checks ask for clean runs on different days (`days`), so a level can't be ticked off in one evening.
  {
    id: "lv-sound", title: "Clean sound", subtitle: "An even bow and quiet string crossings", hue: 12,
    lessons: [
      {
        id: "ls-even-bow", title: "An even bow, frog to tip", mins: 20, visual: ["bow-distribution", "sounding-point"],
        goal: "The same sound along the whole bow — no fading near the tip, no shaking in the middle.",
        steps: [
          "Find out first: record four slow whole bows on the open A string and listen back with your eyes closed. Where does the sound get thin? Where does it shake? That's what this lesson fixes.",
          "Why it fades: near the frog, your hand's weight sits right on the string; near the tip it's far away, so the bow gets lighter by itself. Make up for it: on a down-bow, lean a little more into the index finger as the bow travels to the tip. On an up-bow, let the pinky take that weight back as you reach the frog.",
          "Why it shakes: a tight thumb, a held breath, or a bow moving too slowly for its weight. Bend the thumb, breathe out on the stroke, and use a little more bow speed. It's fine to play a bit louder while you learn.",
          "Divide the bow into four quarters by eye. At 60, a whole bow lasts 4 beats — one quarter per beat — so it never runs out early or crawls at the end.",
          "Long tones at 50 on all four strings, then the whole-bow scale: one note per whole bow, in the same lane (halfway between bridge and fingerboard), the same volume from start to end.",
          "Then a real tune: Ode to Joy, one bow per note, every note as loud as its neighbours.",
          "At the end of each week, record the four whole bows again and compare them with your first take in the Library.",
        ],
        mistakes: [
          "Pressing harder to stop the shake — it gets worse. Loosen the thumb and add a little bow speed instead.",
          "Saving bow at the start and rushing at the end, so every note swells or dies away.",
        ],
        tip: "Two minutes of long tones with your eyes closed, every day before anything else. It's the quickest way to a clean sound.",
        exercises: ["ex-long-tones", "ex-even-bow", "ex-bow-distribution"],
        songs: [{ id: "song-ode-to-joy", note: "Even quarter notes — one bow each, all the same volume." }],
        videos: [yt("violin even tone whole bow frog to tip weight"), yt("violin shaky bow fix beginner")],
        ready: [
          { ex: "ex-long-tones", bpm: 60, days: 3 },
          { ex: "ex-even-bow", bpm: 60, days: 3 },
          "On my recording, four whole bows sound the same from frog to tip — no fading, no shaking.",
          { take: true, days: 2, text: "Takes of four whole bows on 2 different days, to compare" },
          { song: "song-ode-to-joy" },
        ],
      },
      {
        id: "ls-crossings", title: "Quiet string crossings", mins: 20, visual: "string-levels",
        goal: "Move from string to string with no scrape, no extra string and no gap.",
        steps: [
          "Find the noise first: play G D A E and back, one note per bow, and record it. Listen for three things: a scrape as the bow arrives, a third string touching, or a silence between notes.",
          "Seven levels, not four: rest the bow silently on G, G+D, D, D+A, A, A+E, E. The two-string levels sit between the single ones, so a crossing always passes through one — keep the move small and quick.",
          "Stay close to the next string: while a note is sounding, keep the arm near the level of the string you're going to. Then the move at the change is tiny.",
          "Stop–move–play at 50: play a note, stop the bow on the string, move to the new level in silence, then play. When that's clean, shrink the stop until it disappears — the arm moves right at the bow change.",
          "Rocking crossings: D–A, two notes per bow, in the middle of the bow (the rocking exercise). The elbow makes a small wave; the bow never leaves the strings.",
          "Keep fingers down while the bow crosses: in line 3 of the rocking exercise, the finger on the D string stays down as you rock to the open A, so nothing buzzes.",
          "Then Song of the Wind and the Minuet in G — both cross strings all the time. Play them slowly and listen only to the crossings.",
        ],
        mistakes: [
          "Big swings of the whole arm — the bow overshoots and touches the next string.",
          "Moving the arm late, after the new note has started, so it begins with a scrape.",
        ],
        tip: "Practise crossings in the middle of the bow first: that's where the bow is easiest to steer.",
        exercises: ["ex-string-crossing", "ex-rocking"],
        songs: [
          { id: "song-wind", note: "Back and forth between the D and A strings — listen to every crossing." },
          { id: "song-minuet-g", note: "Crossings in a real piece: G major over the D, A and E strings." },
        ],
        videos: [yt("violin string crossing noise elbow levels"), yt("violin string crossing exercise slurred")],
        ready: [
          { visual: "string-levels" },
          { ex: "ex-string-crossing", bpm: 72, days: 3 },
          { ex: "ex-rocking", bpm: 60, days: 3 },
          "G D A E and back, 4 times: no scrape, no third string, no gap.",
          { take: true, days: 2, text: "Takes of a crossing piece on 2 different days, to compare" },
          { song: "song-wind" },
        ],
      },
      {
        id: "ls-sound-check", title: "Sound check: one piece, clean", mins: 25,
        goal: "Play one slow piece from start to finish with an even bow and quiet crossings — and hear it on a recording.",
        steps: [
          "Choose one slow piece you can already play: Amazing Grace or the Lullaby. Slow is the point — every note is long enough to hear.",
          "Warm up first, 10 minutes: long tones, the whole-bow scale and the rocking exercise. From now on this is your sound warm-up, every day, before pieces.",
          "Play the piece once and record it. Listen back three times, each time for one thing only: 1 — a fading or shaky bow, 2 — noise at a string crossing, 3 — a bump at a bow change.",
          "Mark the two worst spots (write the bars in the notes below). Fix each one with the drill it belongs to — even bow, crossings or bow changes — then play just that bar of the piece five times, slowly.",
          "Once a week, record the whole piece again. In the Library, compare the first take with the latest.",
          "When the piece sounds clean, choose the next one and do the same. This loop — record, listen, fix, record again — is how you keep improving your sound at every level.",
        ],
        mistakes: [
          "Playing the whole piece again and again instead of fixing the two worst spots.",
          "Only listening while you play — you hear far more on the recording.",
        ],
        tip: "Listen to the recording at ½× speed: bow noise and scrapes at crossings become obvious.",
        exercises: ["ex-long-tones", "ex-even-bow", "ex-rocking"],
        songs: [
          { id: "song-amazing-grace", note: "Long notes in a slow 3/4 — any fade or shake is easy to hear." },
          { id: "song-brahms-lullaby", note: "Soft and even, with gentle crossings." },
        ],
        videos: [yt("violin daily tone exercises routine"), yt("violin practice recording yourself listen back")],
        ready: [
          { take: true, days: 3, text: "Takes of your piece on 3 different days" },
          "Comparing my first and latest takes, the bow is even and the crossings are quiet.",
          "My 10-minute sound warm-up comes before pieces every day.",
          { song: "song-amazing-grace" },
        ],
      },
    ],
  },
  {
    id: "lv3", title: "Scales & alankars", subtitle: "The practice engine", hue: 265,
    lessons: [
      {
        id: "l3-alankars", title: "The alankar method", mins: 20,
        goal: "Use alankars to train fingers, ear and rhythm at once.",
        steps: [
          "Warm up with the saral alankar at your easy tempo — every other alankar is built on it.",
          "The order: saral → pairs → turns (S R S · R G R) → triplets → fours. Add one new pattern a week.",
          "Turns are the best intonation check there is: the returning note must land exactly where it started.",
          "Use the BPM ladder: start where it's perfect, climb one rung only after three clean run-throughs in a row.",
          "Always play the avroh too, and lean lightly on the first note of each group so the groups are clear.",
          "Once a pattern is clean with separate bows, slur each group in one bow.",
          "Play every alankar in at least two raags — Bilawal (all shuddha) and Kafi (komal g and n) are a good pair.",
        ],
        mistakes: ["Climbing the tempo while still making mistakes.", "Only practicing upward — avroh matters equally."],
        exercises: ["ex-return-turns", "ex-triplets", "ex-quads"],
        songs: [{ id: "song-bilawal-keherwa", note: "All shuddha swaras — the alankars' own notes, as a tune." }],
        videos: [yt("alankar on violin hindustani")],
        ready: [
          { ex: "ex-return-turns", bpm: 90 },
          { ex: "ex-triplets", bpm: 80 },
          { ex: "ex-quads", bpm: 76 },
          "I can play the triplet alankar in Kafi as cleanly as in Bilawal.",
        ],
      },
      {
        id: "l3-skips", title: "Skips: thirds & fourths", mins: 20,
        read: ["rm-intervals"],
        goal: "Play wider intervals in tune by hearing them first.",
        steps: [
          "Sing S G R m G P… with the tanpura, then play it. If you can't sing the skip, you won't place it.",
          "Thirds: hear the target before you move, then place the finger in one go — no sliding to find it.",
          "Across strings, prepare the next finger before the bow arrives: put it down while the previous note is still sounding.",
          "Fourths usually sit one finger lower on the next string (R → P is 1st finger to open A; Ga → Dha is 2nd finger on D to 1st on A). Fifths are the ones played with one finger flat across two strings.",
          "Thirds at 60, then fourths at 60, one note per bow; slur the pairs once they're in tune.",
          "Find the skips in Lightly Row and the May Song, then play them.",
        ],
        mistakes: ["Sliding into the upper note instead of placing it.", "Leaving the next finger's preparation until the bow has already crossed."],
        exercises: ["ex-thirds", "ex-fourths"],
        trainers: ["intervals"],
        songs: [
          { id: "song-lightly-row", note: "Sa = A on the A and E strings — full of thirds." },
          { id: "song-may-song", note: "Opens with S G P S' — a leap up a whole chord." },
        ],
        videos: [yt("violin scales in thirds exercise beginner")],
        ready: [
          { chapter: "rm-intervals" },
          { ex: "ex-thirds", bpm: 72 },
          { ex: "ex-fourths", bpm: 72 },
          { trainer: "intervals", acc: 75, n: 30 },
          "I can sing S G R m G P… in tune with the drone.",
        ],
      },
      {
        id: "l3-two-octaves", title: "Two-octave scales", mins: 25,
        read: ["rm-keys", "rm-minor"],
        goal: "G major and A major across two octaves in first position.",
        steps: [
          "Learn the pattern string by string. G major: high 2 (2nd and 3rd fingers touching) on the G and D strings, low 2 (1st and 2nd touching) on the A and E strings.",
          "A major starts with the 1st finger on the G string: high 2 on every string, and the 3rd finger reaches up a little on the G and D strings for C♯ and G♯.",
          "One note per bow at 60, with the tanpura on the scale's own Sa (the exercise sets it).",
          "Ringing notes are your checkpoints: G, D, A and E make the open strings vibrate when they're in tune.",
          "Slur 2, then 4 notes per bow. Divide the bow equally and cross strings early.",
          "Then a piece in G major — Minuet in G or Eine kleine Nachtmusik, both with Sa = G.",
        ],
        mistakes: ["Carrying G major's low 2 into A major.", "Running out of bow on the 4-note slurs — plan the distribution before you start."],
        exercises: ["ex-g-major-2oct", "ex-a-major-2oct"],
        songs: [
          { id: "song-minuet-g", note: "G major from the D string up to B with the 4th finger on E." },
          { id: "song-nachtmusik", note: "G major arpeggios — crisp and in tune." },
        ],
        videos: [yt("G major two octave scale violin first position")],
        ready: [
          { chapter: "rm-minor" },
          { chapter: "rm-keys" },
          { trainer: "keys", acc: 80, n: 20, text: "Key signatures: 80% over 20+ answers" },
          { ex: "ex-g-major-2oct", bpm: 72 },
          { ex: "ex-a-major-2oct", bpm: 72 },
          "Both scales up and down, 4 notes per bow, with every ringing note in tune.",
        ],
      },
      {
        id: "l3-slurs", title: "Slurs & dugun", mins: 15,
        read: ["rm-syncopation"],
        goal: "Two or more notes per bow, with even notes and a steady beat.",
        steps: [
          "Two notes per bow on one string first: S R in one down-bow, G m in one up-bow. Divide the bow equally between them.",
          "The fingers move, the bow keeps travelling at the same speed — no bump at the finger change.",
          "Then slurs across strings (m P): the crossing happens during the stroke, led by the elbow.",
          "Dugun: two swaras per matra while the theka keeps the same tempo. Play the saral alankar at one per beat (thah), then the dugun alankar at the same BPM.",
          "Slur each beat's pair at 50; climb when both halves of every beat are equal.",
          "Then 4 notes per bow — plan the bow so you don't run out at the tip.",
          "Play Silent Night and the Lullaby legato, slurring where the words flow.",
        ],
        mistakes: ["Squeezing the second note of a slur short.", "Bow speeding up at the string crossing inside a slur."],
        exercises: ["ex-dugun"],
        songs: [
          { id: "song-silent-night", note: "Long legato lines in 3/4." },
          { id: "song-brahms-lullaby", note: "Smooth slurs with a soft, even bow." },
        ],
        videos: [yt("violin slurs exercise beginner")],
        ready: [
          { ex: "ex-dugun", bpm: 72 },
          "The saral alankar with 4 notes per bow, even and in tune.",
          "No bump in the sound at a finger change or string change inside a slur.",
        ],
      },
    ],
  },
  {
    id: "lv4", title: "Positions & vibrato", subtitle: "Beyond first position", hue: 205,
    lessons: [
      {
        id: "l4-third", title: "Third position", mins: 20, visual: "shifting",
        read: ["rm-positions"],
        goal: "Know the geography of third position on all four strings.",
        steps: [
          "The 1st finger in third position goes where the 3rd finger was in first (on the A string: D instead of B).",
          "The hand moves as one unit — thumb, wrist and fingers together. The base of the hand comes close to the violin's shoulder; let it touch lightly as a guide.",
          "Your checkpoint: the 2nd finger in third position is the same note as the next open string up (E on the A string matches open E). The 1st finger is an octave above the next open string down.",
          "On the A string play S' R' G' m' (D E F♯ G) slowly with the drone — fingers 1 2 3 4, with the 3rd and 4th touching.",
          "Play the opening of Canon in D (F♯ E D C♯ B A) entirely in third position across the A and D strings.",
          "Move between first and third on one finger at 50 (the shifting exercise) — slow bow, light finger.",
        ],
        mistakes: ["Leaving the thumb behind in first position.", "Squeezing the neck when the hand arrives."],
        exercises: ["ex-shifting", "ex-sevcik-op8"],
        songs: [
          { id: "song-canon-d", note: "Its opening line lies entirely in third position." },
          { id: "song-happy-birthday", note: "The high phrase from taar Pa sits neatly in third position." },
        ],
        videos: [yt("violin third position lesson")],
        ready: [
          { chapter: "rm-positions" },
          { trainer: "notes", acc: 80, n: 30, set: "third", text: "Note reader (3rd position set): 80% over 30+ answers" },
          { visual: "shifting" },
          "The 2nd finger in third position matches the next open string, every time.",
          { ex: "ex-shifting", bpm: 50 },
          "Canon in D's opening, in third position, in tune with the drone.",
        ],
      },
      {
        id: "l4-vibrato", title: "Vibrato", mins: 20, visual: "vibrato",
        goal: "A relaxed, even vibrato built from slow rhythmic motion.",
        steps: [
          "Without the bow: 'polish the string' — the 2nd finger slides lightly back and forth on the D string while the thumb stays soft. One minute.",
          "Then plant the finger and let it roll: the fingertip rocks back toward the scroll and returns. Starting in third position, with the hand touching the violin's shoulder, makes this easier.",
          "Metronome at 60: 2 rocks per beat for 4 beats, then 3, then 4 (the rhythmic vibrato exercise).",
          "Vibrato rocks below the pitch and returns — never above. The top of each wave is the note.",
          "Each finger in turn: 2, 3, then 1, then 4. One string for a week, then all four.",
          "Add it to long notes in a slow song: start each note plain, then let the vibrato bloom after a beat.",
        ],
        mistakes: ["Tension in the thumb.", "Jumping to fast vibrato before slow is even."],
        exercises: ["ex-vibrato"],
        songs: [
          { id: "song-amazing-grace", note: "Long notes in a slow 3/4 — room for the vibrato to bloom." },
          { id: "song-auld-lang-syne", note: "Slow and singing; vibrato on the held notes." },
        ],
        videos: [yt("violin vibrato lesson step by step")],
        ready: [
          { visual: "vibrato" },
          { ex: "ex-vibrato", bpm: 72, days: 3 },
          "Even 4-per-beat vibrato on fingers 1, 2 and 3 with a relaxed thumb.",
        ],
      },
      {
        id: "l4-etudes", title: "First études", mins: 30,
        read: ["rm-roadmap", "rm-sightreading", "rm-practice-2"],
        goal: "Learn a complete étude from score — reading, bowing and intonation together.",
        steps: [
          "Open the free IMSLP score from the exercise card; start with Wohlfahrt Op.45 No.1.",
          "Before playing, scan it: key, time signature, bowings, and the 2–3 hardest bars. Mark them.",
          "Practise 4 bars at a time, slowly, with the metronome — the hardest bars first, while you're fresh.",
          "Chain the blocks: bars 1–4, then 5–8, then 1–8 together. Climb the ladder only on clean run-throughs.",
          "Record a full take every week (Library) and compare it with last week's.",
          "Order: Wohlfahrt 1 → Wohlfahrt 2 → Kayser 1; move on to Mazas Op.36 once Kayser feels musical.",
          "Alongside, learn a complete short piece from notation, like the Minuet in G (BWV Anh. 116).",
        ],
        mistakes: ["Always starting from bar 1, so the ending never gets practised.", "Speeding up through the easy bars."],
        exercises: ["ex-wohlfahrt-1", "ex-wohlfahrt-2", "ex-kayser-1", "ex-mazas-op36"],
        songs: [{ id: "song-minuet-116", note: "Learn it like an étude: 4 bars at a time, then chain them." }],
        videos: [yt("Wohlfahrt op 45 no 1 tutorial")],
        ready: [
          { chapter: "rm-sightreading" },
          { chapter: "rm-roadmap" },
          { trainer: "sight", clean: 5, level: 2, text: "Sight-reading (level 2: all of 1st position, dotted rhythms & rests): 5 clean reads" },
          { ex: "ex-wohlfahrt-1", bpm: 88 },
          { ex: "ex-kayser-1", bpm: 72 },
          "One étude from start to finish without stopping, at any tempo.",
          { take: true, text: "A full take of an étude or piece in the Library" },
        ],
      },
      {
        id: "l4-shifting", title: "Clean shifts", mins: 20, visual: "shifting",
        read: ["rm-positions"],
        goal: "Shift accurately with a guide finger, then make the slide inaudible (or expressive).",
        steps: [
          "Shift on the finger you're leaving (the guide finger): lighten it, slide, then press — never jump.",
          "Keep the bow moving slowly through the shift; the shift happens inside the stroke.",
          "Hear the target note before you go. Practise first with the slide fully audible, like a slow glissando.",
          "Then faster and lighter, until it's nearly silent — release the pressure and let the thumb travel with the hand.",
          "The 1st ↔ 3rd exercise at 50, then one line of Ševčík Op.8 a day from the free score.",
          "Audible slides are meend's cousin: in a melody, a slow slide up to a long note can sing — use it on purpose.",
          "Play the Londonderry Air, shifting up for the high phrases so they stay on one string.",
        ],
        mistakes: ["Pressing the finger down during the slide.", "Jumping without a guide finger and fixing the pitch afterwards."],
        exercises: ["ex-shifting", "ex-sevcik-op8"],
        songs: [{ id: "song-londonderry", note: "Long-breathed phrases that climb — shift for tone, not just reach." }],
        videos: [yt("violin shifting technique guide finger")],
        ready: [
          { ex: "ex-shifting", bpm: 60 },
          { ex: "ex-sevcik-op8", bpm: 60 },
          "A shift lands in tune at the first try 4 times out of 5.",
          "I can play the same shift audibly (expressive) and silently.",
        ],
      },
    ],
  },
  {
    id: "lv5", title: "Bowing & ornaments", subtitle: "Colour and speed", hue: 168,
    lessons: [
      {
        id: "l5-articulation", title: "Martelé, staccato, spiccato", mins: 25,
        read: ["rm-marks", "rm-bowing"],
        goal: "Three classic bow strokes and when to use each.",
        steps: [
          "Martelé on open A at 60: set weight into the string first ('bite'), release with a fast, short stroke, stop on the string. Silence between notes.",
          "Then on a scale, in the upper half of the bow, one note per beat. Every note starts clean — never scratchy.",
          "Staccato: several short martelé-like notes in one up-bow — 2, then 3, then 4 stops per bow.",
          "Spiccato: find the balance point, a little below the middle of the bow. Let it drop and bounce on open D in eighths at 72 — the hand guides, the stick does the work.",
          "Spiccato on the scale, still in eighths; the bow leaves the string by the same small amount each note.",
          "Choose the stroke by the music: martelé for accents, spiccato for light, quick notes, détaché when in doubt.",
          "Play In the Hall of the Mountain King with short strokes, and the opening of Eine kleine Nachtmusik with martelé.",
        ],
        mistakes: ["Pressing at the start of a spiccato note — it should bounce, not dig.", "Martelé notes that keep sounding after the bow stops: release the weight as the bow moves."],
        exercises: ["ex-staccato", "ex-spiccato"],
        songs: [
          { id: "song-mountain-king", note: "Short notes that get faster — martelé, then spiccato." },
          { id: "song-nachtmusik", note: "The opening wants crisp martelé." },
        ],
        videos: [yt("violin bow strokes martele spiccato staccato explained")],
        ready: [
          { chapter: "rm-bowing" },
          { ex: "ex-staccato", bpm: 72 },
          { ex: "ex-spiccato", bpm: 84 },
          "I can switch between martelé, détaché and spiccato on one scale without stopping.",
        ],
      },
      {
        id: "l5-double-stops", title: "Double stops", mins: 20, visual: "string-levels",
        read: ["rm-chords"],
        goal: "Two strings at once, both in tune and both singing.",
        steps: [
          "Open strings first: D+A, A+E, G+D at 60. Tilt the bow so it rests on both strings with equal weight — both sound equally.",
          "One stopped note plus an open string: S R G m on the D string with open A, then P D N S' on the A string with open D. Tune each until the beating stops.",
          "Two stopped notes: tune the lower one against an open string first, then add the upper one.",
          "Thirds and sixths: hear the interval, and adjust the higher note.",
          "Ševčík Op.9 at 40–50: one interval family a week, slow bows.",
          "Twinkle with a drone: under each note of the tune, sound the neighbouring open string — the whole melody becomes double stops.",
        ],
        mistakes: ["Pressing harder to make the second string sound — tilt the bow instead.", "Tuning both notes at once: fix one, then the other."],
        exercises: ["ex-double-stops-drone", "ex-sevcik-op9"],
        songs: [{ id: "song-twinkle", note: "Add the neighbouring open string under every note." }],
        videos: [yt("violin double stops beginner exercise")],
        ready: [
          { ex: "ex-double-stops-drone", bpm: 60 },
          { ex: "ex-sevcik-op9", bpm: 50 },
          "Open-string double stops on all three pairs, even and without beating.",
        ],
      },
      {
        id: "l5-speed", title: "Speed & taans", mins: 25,
        read: ["rm-sixteenths"],
        goal: "Fast, clean passages in chaugun.",
        steps: [
          "Speed comes from relaxed fingers and small movements: fingers stay close to the string and lift only a few millimetres.",
          "Find your clean tempo — the fastest BPM with three perfect run-throughs in a row — and start each session 10 BPM below it.",
          "Rhythms clean up fast runs: play each group long-short, then short-long, then 'stop-go' (four notes, pause, four notes), then even again.",
          "Chaugun (four per beat) at 40–50, slurring each beat. The metronome's speed trainer can add 2 BPM every few cycles.",
          "Taan patterns: four swaras per beat, rising and falling through the saptak (the taan-pattern exercise). Taans in a particular raag come later, with that raag.",
          "Left-hand independence: Schradieck or Ševčík, 2–3 lines a day, slurred groups of 8.",
          "Play the Hamsadhwani drut bandish up to its full 120.",
        ],
        mistakes: ["Practising fast with mistakes — it trains the mistakes.", "Bow arm tensing as the fingers speed up."],
        exercises: ["ex-chaugun", "ex-taan", "ex-schradieck-1", "ex-sevcik-1"],
        tool: "metronome",
        songs: [{ id: "song-hamsadhwani-teentaal", note: "A drut bandish at 120 — the speed and clarity test." }],
        videos: [yt("violin taan practice"), yt("violin finger speed exercises")],
        ready: [
          { ex: "ex-chaugun", bpm: 60 },
          { ex: "ex-taan", bpm: 60 },
          "My taans stay even and in tune at my top tempo — checked on a recording at ½×.",
        ],
      },
      {
        id: "l5-ornaments", title: "Meend, gamak, kan, murki", mins: 25, visual: "ornaments",
        read: ["rm-ornaments"],
        goal: "The basic Hindustani ornaments on the violin: meend, gamak, kan and murki — plus andolan.",
        steps: [
          "Watch the ornament lesson to see each pitch curve, and sing each ornament before you play it.",
          "Meend: a slow slide between swaras on one finger. R → G on the 1st finger (D string), then G → m on the 2nd — arriving exactly on pitch and on the beat, with a smooth bow.",
          "Kan: a quick grace note touched just before the main swara — a flick of the 3rd finger (m) before G. Heard, but not counted.",
          "Andolan: a slow, gentle sway on one swara — Bhairav's komal r and d. Slower and wider than vibrato, but it never leaves the note.",
          "Murki: a fast turn of 3–4 notes around a swara, tucked into the end of a beat.",
          "Gamak: a forceful oscillation that touches the neighbouring swara, in rhythm — G m G on each beat at 40.",
          "Use them in a bandish: Desh's R m P and S' n D P phrases ask for meend; Bhairav's r and d for andolan.",
        ],
        exercises: ["ex-meend", "ex-gamak"],
        songs: [
          { id: "song-desh-rupak", note: "Meend on R m P and on the way down from S'." },
          { id: "song-bhairav-teentaal", note: "Andolan on komal r and d." },
        ],
        videos: [yt("hindustani violin meend gamak lesson"), yt("murki kan swar violin")],
        ready: [
          { chapter: "rm-ornaments" },
          { visual: "ornaments" },
          { ex: "ex-meend", bpm: 50 },
          { ex: "ex-gamak", bpm: 50 },
          "A meend that lands exactly on pitch and on the beat, 4 times in a row.",
        ],
      },
    ],
  },
  {
    id: "lv6", title: "Expression & mastery", subtitle: "Making music", hue: 140,
    lessons: [
      {
        id: "l6-dynamics", title: "Dynamics & tone colour", mins: 20, visual: "sounding-point",
        read: ["rm-marks"],
        goal: "Control volume and colour with bow speed, weight and contact point.",
        steps: [
          "Three levers, one at a time: play a long A and change only the bow speed; then only the weight; then only the lane.",
          "pp: a light bow with little of it used, near the fingerboard. ff: arm weight plus plenty of bow speed, close to the bridge. mf lives in between.",
          "Dynamic ladder on an open string: 4 bows each at pp, p, mf, f, ff — then back down. Each level clearly different.",
          "Messa di voce at 40: grow each note from pp to ff and back within one bow, drifting toward the bridge as it grows.",
          "Colour: sul tasto (over the fingerboard) is airy; sul ponticello (near the bridge) is glassy. Play one phrase each way.",
          "Plan a song's dynamics before playing it — mark where it grows and where it fades — then play the Lullaby pp and the Londonderry Air with full swells.",
        ],
        mistakes: ["Getting louder by pressing alone — the sound chokes. Add bow speed and move toward the bridge too.", "Every dynamic sounding mf."],
        exercises: ["ex-messa"],
        songs: [
          { id: "song-brahms-lullaby", note: "Pianissimo all the way through — fast, light bow." },
          { id: "song-londonderry", note: "Long swells to the peak of each phrase." },
        ],
        videos: [yt("violin dynamics tone colour sounding point")],
        ready: [
          { visual: "sounding-point" },
          { ex: "ex-messa", bpm: 50 },
          "Five clearly different dynamic levels on one open string, up and down.",
        ],
      },
      {
        id: "l6-phrasing", title: "Phrasing — singing on the violin", mins: 20,
        read: ["rm-tempo"],
        goal: "Shape phrases like a singer: where they breathe, where they lean, where they rest.",
        steps: [
          "Sing the phrase first (gayaki ang). Where would a singer breathe? Mark those spots — they're where the bow can change or the sound can lift.",
          "Find the peak note of each phrase and lead toward it: a little more bow and weight on the way up, a release after it.",
          "Shape the endings: the last note of a phrase gets lighter, not just shorter.",
          "Join notes like a voice: smooth bow changes, slurs where the words would flow, small meends between neighbouring swaras in raag music.",
          "One slow melody for a week — Amazing Grace or the Bhimpalasi bandish — about two minutes per phrase.",
          "Record, then compare takes in the Library: does the peak arrive where you meant it to?",
        ],
        mistakes: ["Phrasing every bar the same way.", "Accenting bow changes that should be invisible."],
        exercises: ["ex-mazas-op36", "ex-meend"],
        tool: "tanpura",
        songs: [
          { id: "song-amazing-grace", note: "Sing every phrase first, then match it on the violin." },
          { id: "song-bhimpalasi-ektaal", note: "A slow Ektaal bandish — shape it like a singer." },
        ],
        videos: [yt("gayaki ang violin"), yt("violin phrasing lesson")],
        ready: [
          "I can sing a phrase and show where it breathes and where it peaks.",
          { take: true, text: "A recorded take of a slow melody" },
          "Two takes of the same piece a week apart — the second shapes the phrases more clearly.",
        ],
      },
      {
        id: "l6-improv", title: "Raag improvisation basics", mins: 30,
        goal: "Play a short alaap that stays inside a raag's grammar.",
        steps: [
          "Pick a raag you know well — Yaman is ideal. Read its card: vadi, samvadi and pakad.",
          "Alaap with the tanpura and no beat: start from Sa, add one new swara per phrase, and return to Sa or the vadi. Two or three minutes in the lower and middle octaves.",
          "Rules of thumb: begin and end phrases on the raag's important notes, use the pakad as home base, and never play a swara the raag doesn't have.",
          "Jor: add a steady pulse (metronome at 60) and play the same ideas in even notes, one then two per beat.",
          "Simple taans: take one from the Yaman taans and vary it — change the order, start on another swara, end on Sa.",
          "Then the bandish: play the Yaman practice bandish, improvise for one cycle, and come back to its opening line on sam.",
          "Record the whole thing. Did every phrase sound like Yaman?",
        ],
        mistakes: ["Running up and down the scale instead of making phrases.", "Losing the cycle while improvising — keep counting, and land on sam."],
        tool: "raags",
        exercises: ["ex-yaman", "ex-yaman-taan"],
        trainers: ["swara"],
        songs: [
          { id: "song-yaman-teentaal", note: "Improvise a cycle, then return to the bandish on sam." },
          { id: "song-bhoopali-teentaal", note: "Five swaras make it easy to stay inside the raag." },
        ],
        videos: [yt("how to play alaap on violin")],
        ready: [
          "A three-minute alaap in one raag that never leaves its swaras.",
          { ex: "ex-yaman-taan", bpm: 50 },
          { trainer: "swara", acc: 85, n: 60 },
          "I can improvise for one cycle and land back on the bandish at sam.",
        ],
      },
      {
        id: "l6-performing", title: "Performing a whole piece", mins: 30,
        read: ["rm-roadmap", "rm-tempo", "rm-practice-3"],
        goal: "Play a piece start to finish without stopping, as if for an audience.",
        steps: [
          "Choose a piece a little below your limit — something you can play well at 90% tempo. Pressure takes the rest.",
          "Map it: split it into sections, mark the three hardest passages, and practise those first every day.",
          "A daily 'performance run': once through, no stopping for mistakes — keep the pulse and the bow going.",
          "Record it, then practise only the bars that went wrong, slowly; finish with another run.",
          "Memorise from the end backwards, section by section, so the ending is what you know best.",
          "Simulate the stage: announce the piece, then play it for a friend, a video call or the phone camera. Nerves shrink with repetition.",
          "Performance week: no new material, 90% tempo, one full run every day.",
        ],
        mistakes: ["Stopping to fix mistakes during a run.", "Only ever starting from the top."],
        songs: [
          { id: "song-minuet-116", note: "A complete Bach-era minuet." },
          { id: "song-fur-elise", note: "The famous opening theme — even semiquavers, clean leaps." },
          { id: "song-bihag-teentaal", note: "A full bandish to present with the theka." },
        ],
        videos: [yt("how to practice violin for performance")],
        ready: [
          { trainer: "keys", acc: 90, n: 60, text: "Key signatures (All 15, major and minor): 90% over 60+ answers" },
          { chapter: "rm-practice-3" },
          "Three performance runs in a row without stopping.",
          { take: true, text: "A full performance take in the Library" },
          "Played for someone (in person or on a call) at least once.",
          "The piece from memory, starting from any section.",
        ],
      },
      {
        id: "l6-expert", noViolin: true, title: "The expert path", mins: 30,
        read: ["rm-sightreading", "rm-high"],
        goal: "Know what the next years of serious practice look like.",
        steps: [
          "Western: Kreutzer & Rode études, Bach Sonatas and Partitas, three-octave scales and double-stop scales (Flesch, Galamian).",
          "A typical order: Kreutzer with Dont Op.37 alongside → Rode caprices → Bach's solo works. One étude every 2–4 weeks.",
          "Hindustani: bandishes in many raags, layakari (dugun, tigun, chaugun), tihais, extended alaap.",
          "A serious daily plan: scales and arpeggios, then études, then repertoire, then riyaz in a raag — the hardest work while you're fresh.",
          "Find a teacher for regular feedback; even a monthly lesson catches habits a recording can't.",
          "Weekly: one recording in the Library, compared against last month's.",
        ],
        exercises: ["ex-three-octaves", "ex-kreutzer-2", "ex-dont-op37", "ex-rode-caprices", "ex-bach-partita"],
        songs: [
          { id: "song-todi-teentaal", note: "Komal r, g, d with tivra M — a demanding morning raag." },
          { id: "song-darbari-ektaal", note: "A slow, grave bandish in the lower octave." },
        ],
        videos: [yt("Bach partita 3 preludio violin"), yt("hindustani violin concert")],
        ready: [
          { trainer: "sight", clean: 20, level: 4, text: "Sight-reading (level 4: high positions, syncopation & ties, accidentals): 20 clean reads" },
          "My weekly practice plan is written in the notes below.",
          { ex: "ex-three-octaves", bpm: 60 },
          { ex: "ex-kreutzer-2", bpm: 72 },
        ],
      },
    ],
  },
];

/**
 * Content packs slot in without editing the base path:
 *   LEVELS:  [{ after: "<level id>", level: { id, title, subtitle, hue, lessons } }]  — a whole new level
 *   INSERTS: [{ level: "<level id>", after: "<lesson id>", lesson }]               — a lesson inside a level
 */
function mergePath(base, packs) {
  const levels = base.map((lv) => ({ ...lv, lessons: [...lv.lessons] }));
  for (const p of packs) {
    for (const { after, level } of p.LEVELS || []) {
      const i = levels.findIndex((l) => l.id === after);
      levels.splice(i < 0 ? levels.length : i + 1, 0, { ...level, lessons: [...level.lessons] });
    }
  }
  for (const p of packs) {
    for (const { level, after, lesson } of p.INSERTS || []) {
      const lv = levels.find((l) => l.id === level);
      if (!lv) continue;
      const i = lv.lessons.findIndex((l) => l.id === after);
      lv.lessons.splice(i < 0 ? lv.lessons.length : i + 1, 0, lesson);
    }
  }
  return levels;
}
export const PATH = mergePath(BASE_PATH, [W, H]);

export const ALL_LESSONS = PATH.flatMap((lv) => lv.lessons.map((l) => ({ ...l, levelId: lv.id, levelTitle: lv.title, hue: lv.hue })));

/**
 * The "No violin" track: practice for the commute, a late night, or a rest
 * day. Kept outside PATH so the path's progress stays about playing.
 * `trainers` link to components/Trainers.jsx ids.
 */
export const AWAY_LESSONS = [
  {
    id: "nv-sing", title: "Sing your sargam (swar sadhana)", mins: 10,
    goal: "Put the swaras in your ear and voice — the quickest route to in-tune fingers.",
    steps: [
      "Start the tanpura at your Sa (Tools → Tanpura). Sing a soft, long Sa until it melts into the drone.",
      "Sing S R G m P D N S' slowly, four beats on each swara, then come back down.",
      "Sing the alankars you play on the violin (saral, pairs, triplets) while tapping the beat on your knee.",
      "Pick today's song and sing its first line in sargam before you ever play it.",
      "Check yourself with Swara ear: name what you hear, then sing it back over the drone.",
    ],
    mistakes: ["Singing loudly — a soft voice hears the drone better.", "Drifting away from Sa: stop, hum Sa with the drone, then carry on."],
    tip: "If you can sing it in tune, your fingers find it faster. Indian teaching starts from the voice for exactly this reason.",
    tool: "tanpura", trainers: ["swara"],
    songs: [
      { id: "song-twinkle", note: "Sing it in sargam: S S P P D D P…" },
      { id: "song-bhoopali-teentaal", note: "Five swaras — easy to sing in tune with the drone." },
    ],
    videos: [yt("swar sadhana sargam with tanpura for beginners"), yt("how to sing sargam in tune with tanpura")],
    ready: [
      "A soft Sa held for 10 seconds that sits still against the drone.",
      "The saral alankar sung up and down in tune.",
      { trainer: "swara", acc: 75, n: 20 },
    ],
  },
  {
    id: "nv-clap", title: "Clap the taal (taali & khali)", mins: 10,
    goal: "Feel the cycle in your hands so it is already there when you play.",
    steps: [
      "Teentaal (16): clap on 1, 5 and 13 (×, 2, 3) and wave the hand on 9 (khali, 0). Count every matra aloud.",
      "Turn on the theka (Tools → Metronome → Taal theka) and clap along; land exactly on sam.",
      "Keherwa (8): clap on 1, wave on 5. Dadra (6): clap on 1, wave on 4. Jhaptaal (10): clap on 1, 3 and 8, wave on 6.",
      "Rupak (7) begins on khali: wave on 1, clap on 4 and 6.",
      "Say the bols (Dha Dhin Dhin Dha…) while clapping, then speak a sargam line in rhythm over them.",
    ],
    mistakes: ["Rushing the khali wave — it lasts a full matra.", "Losing count after sam: say “one” out loud every cycle."],
    tool: "taals", trainers: ["taal"],
    videos: [yt("teentaal taali khali hand counting"), yt("how to keep taal with hands hindustani")],
    ready: [
      "Four cycles of Teentaal with taali and khali along with the theka, landing on sam.",
      "Rupak, starting on khali, for four cycles without losing count.",
      { trainer: "taal", acc: 80, n: 20 },
    ],
  },
  {
    id: "nv-rhythm", title: "Rhythm without the violin", mins: 10,
    goal: "Read and feel rhythms by tapping, with no bow arm to worry about.",
    steps: [
      "Metronome in 4/4 at 60 with sixteenths (Tools → Metronome → Subdivide ♬); count “1 e & a” along with it.",
      "Work through the Rhythm tapper's levels. It scores your note-to-note timing, so delay on the device doesn't count against you.",
      "Tap a rhythm from today's song with one hand while the other keeps the beat.",
      "Clap the rhythm, then speak it in sargam (“Sa – Re Ga…”) at the same tempo.",
    ],
    tool: "metronome", trainers: ["rhythm"],
    videos: [yt("counting rhythm 1 e and a practice")],
    ready: [
      "A full minute of “1 e & a” at 60 without drifting from the click.",
      { trainer: "rhythm", best: 85 },
    ],
  },
  {
    id: "nv-score", title: "Score study & silent practice", mins: 15,
    goal: "Learn the next piece before you pick up the violin.",
    steps: [
      "Open a song and press Listen; follow the sargam, or the Staff view, with your eyes.",
      "Sing it with the playback off. Where you stumble is the bar to practise later.",
      "Hold your right forearm up like the violin's neck and finger it silently with your left hand, saying the string and finger for each note (the Fingers view shows them).",
      "Plan the bowing: where you need a whole bow and where a short one. Write it in the song's notes.",
      "Write one goal for your next violin session.",
    ],
    tip: "Mental practice is an old performer's habit: when you finally play, your attention is free for the sound.",
    trainers: ["sight"],
    songs: [
      { id: "song-ode-to-joy", note: "Follow the Staff view while it plays." },
      { id: "song-minuet-g", note: "Plan its slurs and bowings on paper first." },
    ],
    videos: [yt("mental practice for musicians"), yt("violin score study away from the instrument")],
    ready: [
      "One song sung through and fingered silently without stumbling.",
      "A bowing plan written in a song's notes.",
    ],
  },
  {
    id: "nv-ear", title: "Ear-training workout", mins: 10,
    goal: "Ten minutes a day of naming what you hear.",
    steps: [
      "Swara ear: start with S R G P and add swaras once you score above 80%.",
      "Intervals: name each one and its sargam twin (a major third is Sa → Ga).",
      "Name that taal: hear a theka, find sam, name the taal.",
      "Finish by singing Sa without the drone, then check it against the tanpura.",
      "No violin today? Set Answer with → Fingerboard: hear the note, then tap where you'd play it on the drawing. With the violin, choose 🎻 Violin and play it instead.",
    ],
    trainers: ["swara", "intervals", "taal"],
    videos: [yt("ear training for violinists")],
    ready: [
      { trainer: "swara", acc: 80, n: 50 },
      { trainer: "intervals", acc: 75, n: 40 },
      { trainer: "taal", acc: 80, n: 20 },
    ],
  },
  {
    id: "nv-hands", title: "Hands & body (rest-day care)", mins: 10,
    goal: "Keep the hands supple and the bow hold alive on days without the violin.",
    steps: [
      "Bow hold on a pencil: bent thumb, curved pinky; “spider crawl” up and down the pencil ten times.",
      "Finger taps on a table: hand rounded as if on the fingerboard; lift and drop fingers 1–2–3–4 with the metronome, then pairs (1–3, 2–4).",
      "Wrist circles and gentle finger spreads; lift the shoulders, drop them, turn the neck slowly.",
      "Vibrato motion with a pencil held like the neck: slow, even rocking (the Vibrato visual lesson shows the motion).",
    ],
    mistakes: ["Pushing through pain — stop if anything hurts.", "Squeezing the pencil: the hold should be loose enough to wiggle the pinky."],
    tool: "metronome", visual: ["bow-hold", "vibrato"],
    videos: [yt("violin finger exercises without violin"), yt("violin warm up stretches before practice")],
    ready: [
      "One minute of pencil bow hold with a bent thumb and curved pinky.",
      "Finger taps 1–2–3–4 at 60 for a minute, even and relaxed.",
    ],
  },
  {
    id: "nv-listen", title: "Active listening", mins: 15,
    goal: "Listen like a musician: find Sa, the raag, the taal and the phrasing.",
    steps: [
      "Play a recording of a raag you're learning and find Sa: hum it.",
      "Which swaras appear? Compare them with the aroh and avroh in Tools → Raags.",
      "Count the taal and clap sam every cycle.",
      "Pick one short phrase you love and sing it back three times.",
      "Then listen to your own latest take in the Library at ½× and note one thing to fix.",
    ],
    tool: "raags",
    songs: [{ id: "song-yaman-teentaal", note: "Listen to the playback: hum Sa, then clap sam each cycle." }],
    videos: [yt("raag yaman violin"), yt("hindustani violin raag recital")],
    ready: [
      "I found Sa in a recording and hummed it with the music.",
      "I named a recording's taal by counting its cycle.",
    ],
  },
].map((l) => ({ ...l, noViolin: true, levelId: "away", levelTitle: "No violin", hue: 190 }));

/** Everything that can be practised without the violin in hand. */
export const NO_VIOLIN_LESSONS = [...AWAY_LESSONS, ...ALL_LESSONS.filter((l) => l.noViolin)];

export const lessonById = (id) => ALL_LESSONS.find((l) => l.id === id) || AWAY_LESSONS.find((l) => l.id === id);

/** Short stable hash (djb2, base 36) — keys manual "ready" checks by their wording. */
function hash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** `done` key of a manually ticked "ready" check (synced like any other completion). */
export const readyKey = (lessonId, text) => `ready:${lessonId}:${hash(text)}`;
export const isReadyKey = (id) => id.startsWith("ready:");

/** Tools a lesson links to (`tools` list and/or the older single `tool`). */
export const lessonTools = (l) => [...new Set([...(l.tools || []), ...(l.tool ? [l.tool] : [])])];

/** Song ids + per-lesson notes, whichever form the lesson uses. */
export const lessonSongs = (l) => (l.songs || []).map((x) => (typeof x === "string" ? { id: x } : x));

/**
 * The lesson you're on: the first not-done lesson from the starting point chosen
 * in the welcome (settings.startAt), else the first not-done lesson anywhere.
 */
export function currentLesson(s) {
  const at = ALL_LESSONS.findIndex((l) => l.id === s?.settings?.startAt);
  const done = s?.done || {};
  return ALL_LESSONS.slice(Math.max(0, at)).find((l) => !done[l.id]) || ALL_LESSONS.find((l) => !done[l.id]) || null;
}
