// Laya & taal, and advanced Hindustani playing: layakari, tihai, alaap–jor–jhala, bandish/gat, raag development, accompaniment.
// Content pack merged by data/lessons.js (PATH), data/exercises.js (EXERCISES)
// and data/songs.js (SONGS). Same schemas as those files. Import helpers only
// from ./links.js (yt, link, IMSLP) — never from lessons/exercises/songs.js
// (that would be an import cycle).
//
// Every notation here is an ORIGINAL composition or exercise written for this
// app (no traditional bandishes, gats or lehras transcribed from memory).
// Raag grammar follows the cards in reference.js (aroh/avroh/pakad checked
// against Wikipedia's raga articles, 2026-11-19).
//
// Tihai arithmetic used throughout: length = 3 × phrase + 2 × gap, counting the
// landing beat as the last beat of the third phrase; start beat = landing beat
// − length + 1 (Teentaal: land on beat 17 = the next sam → start = 18 − length).

import { yt } from "./links.js";
import { RAAG_LESSONS_FIRST, RAAG_LESSONS_MORE } from "./raagLessons.js";

// ============================================================================
// Lessons
// ============================================================================

const LAYA_LESSONS = [
  {
    id: "lh-theka", title: "Playing with a theka", mins: 20, tool: "taals", trainers: ["taal"],
    read: ["rm-time"],
    goal: "Play in time with a tabla theka in Teentaal, Keherwa and Dadra, knowing where you are in the cycle on every beat.",
    steps: [
      "Open Tools → Taals and play Teentaal's theka at 80. Follow the bols on screen: Dha Dhin Dhin Dha | Dha Dhin Dhin Dha | Dha Tin Tin Ta | Ta Dhin Dhin Dha.",
      "Clap it: claps on 1, 5 and 13 (×, 2, 3), a silent wave on 9 (khali, 0). Do two full cycles before you pick up the bow.",
      "Listen for the khali: from beat 10 the deep bass stroke disappears (Dhin becomes Tin, Dha becomes Ta) and comes back on beat 14. That's your signpost that sam is near.",
      "Play “Teentaal under the bow” with the player's accompaniment set to Tabla. It changes note at every vibhag, so your bow arm learns where it is in the cycle.",
      "Keherwa (8 = 4 + 4, × 0) is the groove of most light music: clap 1, wave 5. Play the Keherwa exercise; its four-note phrase always starts on khali and lands on sam.",
      "Dadra (6 = 3 + 3, × 0) swings long–short: clap 1, wave 4. Play the Dadra exercise with a long, full bow on the first beat of each vibhag.",
      "Test your ear: Name that taal plays a random theka. Name it, then find sam by clapping along.",
    ],
    mistakes: [
      "Chasing the tabla instead of feeling the pulse yourself. The theka is a map of the cycle; the beat comes from you.",
      "Losing the count after khali. Say “one” out loud on every sam until it's automatic.",
      "Playing so loudly that you can't hear the theka. If you can't hear Dha on sam, play softer.",
    ],
    tip: "Every exercise and song player has a Click / Tabla switch. Learn a line with the click, then switch to Tabla: hearing the bols is what teaches the cycle.",
    exercises: ["ex-hin-teentaal-pulse", "ex-hin-keherwa-mukhda", "ex-hin-dadra-swing", "ex-open-rhythms"],
    songs: [
      { id: "song-khamaj-keherwa", note: "Keherwa: two vibhags of four. Clap 1, wave 5 while you play." },
      { id: "song-kafi-dadra", note: "Dadra's long–short swing in a Holi-flavoured raag." },
      { id: "song-yaman-teentaal", note: "Teentaal at a gentle laya: play it with the Tabla accompaniment." },
    ],
    ready: [
      { ex: "ex-hin-teentaal-pulse", bpm: 84 },
      { ex: "ex-hin-keherwa-mukhda", bpm: 96 },
      { trainer: "taal", acc: 80, n: 20 },
      "I can clap Teentaal, Keherwa and Dadra with taali and khali while counting aloud.",
    ],
    videos: [yt("teentaal theka 16 beats tabla explained"), yt("keherwa and dadra taal theka explained"), yt("practice violin with tabla teentaal")],
  },
  {
    id: "lh-steady", title: "Steady laya", mins: 15, tool: "metronome", trainers: ["rhythm"], visual: "bow-distribution",
    read: ["rm-tempo"],
    goal: "Hold the laya without dragging the long notes or rushing the short ones, then keep it with only a few clicks.",
    steps: [
      "Laya is tempo, and Hindustani music talks about three broad bands: vilambit (slow), madhya (medium) and drut (fast). Pick the exercise's lowest ladder rung as your laya for today.",
      "Play “Hold still, then move”. Players tend to drag the long notes and then rush the dugun pairs that follow.",
      "Count the holds. In S - - - the three dashes are beats you feel, so keep the bow moving at an even speed through them.",
      "Thin out the clicks: in Tools → Metronome set 4 beats and tap beats 2, 3 and 4 until they're silent. Play the exercise from memory with only beat 1 sounding.",
      "Then try 8 beats with only beat 1 sounding. If your next phrase starts exactly on the click, your laya held.",
      "Record a take with the tabla (the record button) and listen back: does the first note of every line sit right on the Dha?",
      "Raise the tempo one ladder rung at a time, or let the Speed trainer add 2 BPM every 4 cycles. Don't raise it by feel.",
    ],
    mistakes: [
      "Speeding up as soon as the notes get shorter.",
      "Cutting held notes short (S - - - played as two beats).",
      "Pushing the tempo because a passage feels good. Stay with the click.",
    ],
    tip: "Tap your foot or nod on every matra while you play. Laya you can feel in your body is much harder to lose.",
    exercises: ["ex-hin-steady-laya", "ex-long-tones"],
    ready: [
      { ex: "ex-hin-steady-laya", bpm: 72 },
      { trainer: "rhythm", best: 80 },
      "With only beat 1 clicking (4 beats), my phrases still start on the click.",
    ],
    videos: [yt("how to stop rushing tempo musicians practice"), yt("metronome practice with silent beats exercise")],
  },
  {
    id: "lh-sam-khali", title: "Sam and khali under the bow", mins: 20, tool: "taals", trainers: ["taal", "rhythm"],
    read: ["rm-time"],
    goal: "Feel sam and khali while you play, so that every phrase can arrive on sam.",
    steps: [
      "Sam (×) is beat 1, the place every phrase is heading. Performers and listeners alike arrive there together; a nod or a firmer bow marks it.",
      "Khali (0) is the “empty” vibhag: beats 9–12 in Teentaal, 5–8 in Keherwa, 4–6 in Dadra. Treat it as a signpost: once khali has passed, sam is close.",
      "With the tabla on, play long open-string notes: a full, heavier down-bow on sam and a lighter, airier stroke through khali.",
      "Play “Arriving on sam”: four phrases, each starting earlier than the last (on beat 15, 13, 9 and 5), that all land on sam. Start each one exactly on its beat by counting the rests aloud.",
      "Rupak is the exception: its cycle starts on khali. Sam is still beat 1 but it's felt lightly, and the claps fall on 4 and 6.",
      "Away from the violin, clap the cycle and sing a phrase. When its last note lands on your sam clap, you've got it.",
    ],
    mistakes: [
      "Arriving early because the last notes of the phrase rushed.",
      "Treating khali as a rest. The tabla keeps playing, and so do you.",
      "Starting a phrase late because the count was silent. Whisper the numbers.",
    ],
    tip: "In a concert, the audience's nods on sam are the applause line. Practise as if they're watching.",
    exercises: ["ex-hin-sam-landing", "ex-hin-teentaal-pulse"],
    songs: [{ id: "song-bhoopali-teentaal", note: "Every line ends just before sam: feel where the next one lands." }],
    ready: [
      { ex: "ex-hin-sam-landing", bpm: 84 },
      "I can start a phrase on beat 9 or 13 from a silent count and land it on sam.",
    ],
    videos: [yt("sam and khali explained hindustani taal"), yt("how to land on sam hindustani music")],
  },
  {
    id: "lh-mukhda", title: "Mukhda: the phrase that lands on sam", mins: 20, tool: "taals",
    read: ["rm-syncopation"],
    goal: "Start a composition's mukhda from the right beat and land it on sam every cycle, whatever you played before it.",
    steps: [
      "The mukhda (“face”) is the opening phrase of a bandish or gat. It usually starts before sam, from khali or a few beats before, and its key note falls on sam.",
      "Find its starting beat. In the Yaman drill the mukhda N, R G R starts on beat 13 (the third taali) and lands Sa on sam.",
      "Practise only the mukhda with the theka: rest on beats 1–12 while counting, play beats 13–16, land on sam. Repeat it ten times.",
      "Then fill the gap: play a short phrase on beats 5–12 and still start the mukhda on beat 13. The filler changes every time; the mukhda never moves.",
      "Keherwa mukhdas often start on beat 5 (khali). In Dadra a two-note pickup on beats 5–6 is common. Try both exercises.",
      "This is the skeleton of all improvisation in a composition: alaap phrases, taans and tihais all end by handing over to the mukhda.",
    ],
    mistakes: [
      "Rushing into the mukhda because the filler phrase ran short. Wait for the beat.",
      "Changing the mukhda's rhythm. It's fixed, like a refrain.",
      "Landing the right note on the wrong beat, usually one beat early.",
    ],
    tip: "Sing the mukhda over the theka before you play it. If it starts late, you'll hear it immediately.",
    exercises: ["ex-hin-mukhda", "ex-hin-keherwa-mukhda", "ex-hin-dadra-swing"],
    songs: [
      { id: "song-hin-yaman-jhaptaal", note: "A mukhda that starts on khali (beat 6) of Jhaptaal and returns after every section." },
      { id: "song-hin-sarang-drut", note: "A fast mukhda from beat 13: R m P n lands Pa on sam." },
    ],
    ready: [
      { ex: "ex-hin-mukhda", bpm: 84 },
      { ex: "ex-hin-dadra-swing", bpm: 108 },
      "After any filler phrase I start the mukhda on its beat without hesitating.",
    ],
    videos: [yt("mukhda in bandish explained"), yt("how to return to mukhda after taan")],
  },
  {
    id: "lh-padhant", noViolin: true, title: "Padhant: say it, clap it, then play it", mins: 10, tool: "taals", trainers: ["rhythm", "taal"],
    read: ["rm-sixteenths"],
    goal: "Recite rhythms aloud while clapping the taal. This is the Indian way of learning laya before you play it.",
    steps: [
      "Padhant means reciting a rhythm in spoken syllables while the hands keep the taal. Tabla players do it every day, and it works just as well for violinists.",
      "Clap Teentaal (claps on 1, 5 and 13, a wave on 9, and count the beats in between on your fingers). Say the saral alankar at one swara per matra (thah): S R G m P D N S' S' N D P m G R S.",
      "Keep the same claps and say two swaras per beat (dugun), then four (chaugun). Only your voice speeds up; your hands stay where they are.",
      "Tigun is three per beat. The 16-swara alankar now restarts in the middle of a beat; keep going until the third time through ends exactly on beat 16.",
      "Say a tihai: “G m P –, G m P –, G m P” starting on beat 7. The last P should land on your sam clap.",
      "Work out a tihai of your own on paper (the formula is in the Tihai lesson), then recite it until it lands every time.",
    ],
    mistakes: [
      "Letting the claps speed up along with the syllables.",
      "Mumbling. Crisp syllables make the subdivisions audible.",
    ],
    tip: "If you can say it with the claps, you can play it. If you can't say it, the violin won't fix that.",
    videos: [yt("padhant tabla recitation practice"), yt("clapping teentaal dugun tigun chaugun practice")],
    ready: [
      "I can recite the saral alankar in thah, dugun and chaugun over steady Teentaal claps.",
      "I can recite the 11-beat tihai from beat 7 and land on my sam clap.",
    ],
  },
  {
    id: "lh-layakari", title: "Layakari: thah, dugun, tigun, chaugun", mins: 25, tool: "metronome", trainers: ["rhythm"],
    read: ["rm-triplets", "rm-dotted", "rm-tuplets"],
    goal: "Play one, two, three and four notes per matra over a theka that never changes speed, and switch between them on the beat.",
    steps: [
      "Thah (barabar) is one swara per matra. Dugun is two, tigun three and chaugun four. The tabla's laya stays exactly the same throughout.",
      "In the notation, [S R] is dugun, [S R G] tigun and [S R G m] chaugun: one bracket fills one matra.",
      "In dugun and chaugun, each group of swaras fits neatly into the beats (matras). Tigun doesn't: a four-swara pattern in tigun spills across the beats. Accent the first note of every matra, not the first note of each melodic group.",
      "“One alankar, four layas”: in thah the saral alankar fills one Teentaal cycle. Dugun plays it twice, tigun three times and chaugun four times, and every version ends on beat 16.",
      "Bowing: in thah use one note per bow. Slur each matra in dugun and chaugun. In tigun, slur three notes per bow so that every beat starts on a fresh bow direction.",
      "Switching mid-cycle: the Ektaal exercise changes from thah to dugun on beat 3 of its second cycle. Get ready for the switch one beat early, in your head.",
      "A pointer for later: aad is 3 swaras in 2 beats (1½×), kuaad is 5 in 4 (1¼×) and biaad is 7 in 4 (1¾×). The aad exercise is the way in: each note lasts ⅔ of a beat.",
    ],
    mistakes: [
      "Letting the theka speed up along with the notes.",
      "Turning tigun into “two quick notes and a long one”. All three notes must be even.",
      "Accents drifting to the start of each melodic group instead of staying on the beat.",
    ],
    tip: "Learn every switch three ways: first spoken with claps (padhant), then on one open string, then with the left hand.",
    exercises: ["ex-dugun", "ex-thah-dugun-ektaal", "ex-hin-tigun", "ex-hin-saral-layakari", "ex-chaugun", "ex-hin-aad"],
    songs: [{ id: "song-hin-bihag-vilambit", note: "Slow Ektaal with tigun and chaugun taans: layakari inside a real piece." }],
    ready: [
      { trainer: "rhythm", best: 85, text: "Rhythm tapper (Triplets, 6/8, or 9/8 & 12/8): a score of 85% or more" },
      { chapter: "rm-triplets" },
      { ex: "ex-hin-tigun", bpm: 56 },
      { ex: "ex-hin-saral-layakari", bpm: 56 },
      { ex: "ex-thah-dugun-ektaal", bpm: 72 },
      "I can switch between thah, dugun, tigun and chaugun mid-cycle without the beat moving.",
    ],
    videos: [yt("layakari dugun tigun chaugun explained"), yt("aad kuaad biaad laya explained")],
  },
  {
    id: "lh-odd-taals", title: "Odd cycles: Rupak, Jhaptaal, Ektaal", mins: 25, tool: "taals", trainers: ["taal"],
    read: ["rm-compound", "rm-odd"],
    goal: "Feel the uneven vibhags of Rupak (3 + 2 + 2) and Jhaptaal (2 + 3 + 2 + 3), and Ektaal's six vibhags of 2, and play phrases that fit them.",
    steps: [
      "Rupak has 7 matras split 3 + 2 + 2, and its sam falls on khali, so the cycle starts lightly: wave on 1, clap on 4 and 6. Count “1 2 3 · 1 2 · 1 2”.",
      "Jhaptaal has 10 matras split 2 + 3 + 2 + 3 (× 2 0 3). Its long–short lope is easier than it looks: two five-swara phrases fit in each cycle.",
      "Ektaal has 12 matras in six vibhags of 2 (× 0 2 0 3 4). It's the taal of vilambit khayal, often taken so slowly that every matra is subdivided.",
      "For each taal: play its theka in Tools → Taals, clap one full cycle, then play the pulse exercise with the player's tabla on.",
      "Place the strong notes: in Jhaptaal, start phrases on × and 0 (beats 1 and 6). In Rupak, lean into beat 4, the first clap.",
      "Play the short tihais in Jhaptaal and Rupak. The arithmetic only works if you feel how long the cycle is.",
      "Test yourself: Name that taal mixes all six thekas. You can recognise the odd ones by their “limp”.",
    ],
    mistakes: [
      "Squaring Rupak off into 8 beats. The seventh beat leads straight back to 1.",
      "Feeling Jhaptaal as 5 + 5. The inner 2 + 3 matters.",
      "Losing count in slow Ektaal. Subdivide each matra out loud.",
    ],
    tip: "In slow Ektaal, count the subdivisions (“1-and-2-and…”) so that the long matras don't shrink.",
    exercises: ["ex-rupak-pulse", "ex-hin-rupak-tihai", "ex-five-jhaptaal", "ex-hin-jhaptaal-tihai", "ex-thah-dugun-ektaal"],
    songs: [
      { id: "song-desh-rupak", note: "Rupak, 3 + 2 + 2, starting on khali." },
      { id: "song-malkauns-jhaptaal", note: "Jhaptaal's 2-3-2-3 walk in a late-night raag." },
      { id: "song-bhimpalasi-ektaal", note: "Ektaal in six vibhags of two." },
      { id: "song-hin-durga-rupak", note: "Rupak with dugun taans and a 15-beat bedam tihai." },
    ],
    ready: [
      { chapter: "rm-odd" },
      { trainer: "rhythm", best: 90, text: "Rhythm tapper (5/4 & 7/8 — Jhaptaal, Rupak): a score of 90% or more" },
      { ex: "ex-rupak-pulse", bpm: 84 },
      { ex: "ex-five-jhaptaal", bpm: 84 },
      { ex: "ex-hin-jhaptaal-tihai", bpm: 72 },
      { trainer: "taal", acc: 85, n: 30 },
    ],
    videos: [yt("rupak jhaptaal ektaal clapping explained"), yt("jhaptaal theka 10 beats tabla"), yt("rupak taal 7 beats explained")],
  },
  {
    id: "lh-tihai", title: "Tihai: bedam and damdar", mins: 25, tool: "taals", trainers: ["rhythm"],
    read: ["rm-rests"],
    goal: "Build a tihai (one phrase played three times) so that its last note lands exactly on sam, with or without gaps.",
    steps: [
      "A tihai repeats a phrase three times, and the last note of the third repeat lands on sam (or on the mukhda). It's how Hindustani music says “full stop”.",
      "A damdar tihai (with dam, a breath) has a gap between the repeats. In a bedam tihai (without breath) the repeats run straight into each other.",
      "The arithmetic: length = 3 × phrase + 2 × gap, with the landing beat counted as the last beat of the third phrase. Example: G m P (3 beats) with 1-beat gaps → 3 × 3 + 2 × 1 = 11 beats.",
      "Where to start: start beat = landing beat − length + 1. Landing on the next sam is beat 17 in Teentaal, so an 11-beat tihai starts on 17 − 11 + 1 = beat 7. That's “Your first tihai”.",
      "A bedam tihai of a 5-beat phrase is 15 beats long and starts on beat 3. A 5-beat phrase with 1-beat gaps makes 17 beats: it starts on sam and lands on the next sam (sam-se-sam).",
      "Play the three Teentaal exercises with the tabla on, reciting each one first (padhant). Give the landing note a heavier bow.",
      "Make your own: take a phrase from a raag you know, choose a gap, do the sum, and write it into a song version in the editor to hear whether it lands.",
    ],
    mistakes: [
      "Forgetting that the landing note counts as part of the last phrase. This off-by-one error is the classic mistake.",
      "Rushing the gaps. They're beats, not breaths.",
      "Landing on sam with a weak bow, when the last note is the whole point of the tihai.",
    ],
    tip: "Teentaal shortcuts for landing on sam: a tihai of 11 beats starts on beat 7, one of 15 on beat 3, and one of 17 on sam.",
    exercises: ["ex-tihai", "ex-hin-tihai-bedam", "ex-hin-tihai-sam"],
    songs: [
      { id: "song-hin-sarang-drut", note: "Closes with a sam-to-sam tihai: 3 × 5 + 2 × 1 = 17 beats." },
      { id: "song-hin-durga-rupak", note: "A bedam tihai in Rupak: 3 × 5 = 15 beats over two cycles." },
    ],
    ready: [
      { ex: "ex-tihai", bpm: 84 },
      { ex: "ex-hin-tihai-bedam", bpm: 84 },
      { ex: "ex-hin-tihai-sam", bpm: 84 },
      "I can work out where a tihai must start from its phrase and gap lengths.",
    ],
    videos: [yt("how to calculate a tihai hindustani music"), yt("bedam and damdar tihai explained")],
  },
  {
    id: "lh-chakradar", title: "Chakradar: a tihai of tihais", mins: 25, tool: "taals", trainers: ["rhythm"],
    goal: "Understand and play a chakradar: a whole tihai played three times, with only the very last note on sam.",
    steps: [
      "A chakradar (“wheel”) repeats an entire tihai three times. The first two tihais land somewhere inside the cycle; only the third lands on sam.",
      "The arithmetic is the same formula one level up: chakradar = 3 × tihai + 2 × the gap between tihais.",
      "In the exercise, the inner tihai is [P D] N S' with 2-beat gaps: 3 × 3 + 2 × 2 = 13 beats. Three of them with 5-beat gaps make 3 × 13 + 2 × 5 = 49 beats, which is three Teentaal cycles plus the sam.",
      "So it starts on sam and lands on sam three cycles later. The inner tihais end on beat 13 of the first cycle and beat 15 of the second: feel them land “nowhere”, then the last one lands on sam.",
      "Count it with padhant first: say the swaras, clap the taal, and nod at each inner landing.",
      "Then play it with the tabla at the lowest ladder rung. The long dashes are held notes (the dam): keep counting through them.",
      "Design your own: choose an inner tihai of length T and a gap G, then solve 3T + 2G = 16 × cycles + 1 so that it can start on sam.",
    ],
    mistakes: [
      "Losing count during the long held gaps.",
      "Making the inner landings heavy. Save the weight for the last one.",
    ],
    tip: "The first time, write the beat numbers above the phrase on paper. Nobody does a chakradar in their head on day one.",
    exercises: ["ex-hin-chakradar", "ex-hin-tihai-sam"],
    ready: [
      { ex: "ex-hin-chakradar", bpm: 72 },
      "I have designed one chakradar of my own on paper and recited it onto sam.",
    ],
    videos: [yt("chakradar tihai explained"), yt("chakradar tihai calculation teentaal")],
  },
];

const RAAG_LESSONS = [
  {
    id: "lh-alaap", title: "Alaap: unfolding a raag", mins: 30, visual: "ornaments", tool: "tanpura",
    read: ["rm-ornaments"],
    goal: "Play a slow, unmetered alaap that reveals a raag one swara at a time, using meend, kan and clear resting notes (nyas).",
    steps: [
      "Tanpura on, Sa in tune. Begin around Sa in the madhya and mandra saptak: the first phrases only circle Sa and the swaras just below it (in Yaman: N, R S, then N, D, N, R S).",
      "Badhat means adding one new swara at a time. Each phrase reaches one step higher than the last, then comes home. Don't touch the next swara until you've explored the current one.",
      "Nyas swaras are where phrases come to rest. Rest on the raag's strong notes (in Yaman: Ga, Ni, Re, Pa), not on passing notes like Yaman's tivra Ma.",
      "Meend: approach the important swaras with a slide on one finger (Yaman's N, sliding up to R, or G gliding down to R). Keep the bow slow and even while the left hand sings.",
      "Kan: touch the neighbouring swara lightly just before the main one, for example a flick of Ga before Re. It colours the note without taking any time.",
      "Bowing: long, slow bows that start quietly, with no accent, because alaap has no beat. Change bow where a singer would breathe — between phrases — never in the middle of one.",
      "Shape a 3-minute alaap: mandra and madhya up to Ma or Pa → upper madhya to Sa' → a touch of the taar saptak → a slow descent ending with the raag's closing phrase on Sa. Record it.",
    ],
    mistakes: [
      "Playing scales. Alaap is made of phrases, and each one has a shape and a resting note.",
      "Rushing upward. A good alaap spends most of its time in the lower half.",
      "Accenting every bow change. Bow changes should be invisible.",
    ],
    tip: "The Yaman alaap exercise writes the phrases with a slow click so you learn their proportions. Once they're in your hands, set the accompaniment to No beat, keep the drone, and stretch them freely.",
    exercises: ["ex-hin-alaap-yaman", "ex-meend"],
    songs: [{ id: "song-hin-bihag-vilambit", note: "Vilambit: the slow, alaap-like singing style inside a taal." }],
    ready: [
      { ex: "ex-hin-alaap-yaman", bpm: 46 },
      { take: true, text: "A recorded 3-minute alaap in one raag" },
      "Every phrase of my alaap rests on a nyas swara.",
    ],
    videos: [yt("raag yaman alaap violin"), yt("N Rajam violin alaap"), yt("how to develop alaap step by step raag")],
  },
  {
    id: "lh-jor-jhala", title: "Jor and jhala on the violin", mins: 30, visual: "string-levels", tool: "tanpura",
    read: ["rm-chords"],
    goal: "Add a steady pulse to the alaap (jor), then drive it to a fast, rhythmic climax (jhala) with open-string strokes like a sitar's chikari.",
    steps: [
      "Jor comes after alaap. There's still no tabla and no taal cycle, but now there's a steady pulse: play the alaap's phrases in even notes, one per beat, then two.",
      "The sitar and sarod have chikari, drone strings struck between the melody notes. On the violin your open strings do this job: with Sa = D, the open D string is Sa and the open A string is Pa, in both Western and Indian tuning.",
      "Jor pattern: a melody note plus open Sa, two notes per beat ([D S] [N S] [S' S]…). Keep the melody on the A string so the bow crosses just one string per stroke.",
      "Jhala pattern: one melody note and three open-Sa strokes per beat ([P S S S]). Use short, light strokes in the upper half of the bow, driven from a loose wrist. The left hand moves only once per beat.",
      "Build speed the way a sitarist does: start at the lowest ladder rung and move up only when the crossings are clean and the melody note still sings above the drone.",
      "Give the jhala a shape: let the melody note climb through the raag (Pa, Dha, Ni, Sa'…), then finish with a tihai, as the exercise does.",
      "Some violinists play the melody and the open string together as a double stop instead. Try both and keep whichever rings better.",
    ],
    mistakes: [
      "Big arm movements. The crossings should come from the wrist and fingers, close to the strings.",
      "Open strings drowning out the melody. Play the drone lighter and put more weight on the melody note.",
      "Pushing past your clean tempo. Jhala should sound exciting, not panicked.",
    ],
    tip: "Practise the bow pattern on open strings first (open A, then open D three times) until it runs by itself, then add the left hand.",
    exercises: ["ex-hin-jor-yaman", "ex-hin-jhala-yaman", "ex-string-crossing"],
    ready: [
      { ex: "ex-hin-jor-yaman", bpm: 84 },
      { ex: "ex-hin-jhala-yaman", bpm: 64 },
      "In jhala the melody note still sings clearly above the open-string strokes.",
    ],
    videos: [yt("jor jhala violin hindustani"), yt("sitar jhala chikari explained"), yt("jhala technique violin indian classical")],
  },
  {
    id: "lh-bandish", title: "Bandish and gat: sthayi, antara, mukhda", mins: 25, tool: "taals",
    read: ["rm-roadmap"],
    goal: "Know how a composition is built, and how to repeat and develop it in performance.",
    steps: [
      "A bandish (vocal) or gat (instrumental) has two main parts: the sthayi, centred on Sa in the lower and middle octave, and the antara, which climbs to taar Sa and above.",
      "The mukhda is the sthayi's opening phrase. It leads to sam and comes back after every improvisation. For example, the sitar's slow masitkhani gat begins its mukhda on the 12th matra of Teentaal.",
      "Learn the composition exactly first: sthayi twice, antara once, then back to the sthayi, all with the theka. Mark the sam note in every line.",
      "The usual performance order: sthayi → vistar (slow phrases, each ending with the mukhda) → antara → layakari and taans → a tihai to finish.",
      "Each return to the sthayi can be decorated with a kan, a meend or a different bowing, but the mukhda's rhythm stays fixed.",
      "Instrumentalists play gats; violinists in the gayaki (vocal) style often play vocal bandishes, phrasing them as if singing the words. Both kinds are in Songs → Raag composition.",
      "Learn the four new compositions in the Songs library (Yaman in Jhaptaal, the Brindavani Sarang drut gat, Bihag in vilambit Ektaal and Durga in Rupak) and label their parts in your notes.",
    ],
    mistakes: [
      "Rushing through the sthayi to get to the taans.",
      "Losing the mukhda's starting beat after an improvisation.",
      "Playing the antara with the same weight as the sthayi, when it's the high point.",
    ],
    tip: "Hum the mukhda while the theka plays. If you can't find its first beat by ear, you'll miss it after a taan.",
    exercises: ["ex-hin-mukhda"],
    songs: [
      { id: "song-hin-yaman-jhaptaal", note: "Madhya-laya gat: sthayi, antara, taans and a tihai." },
      { id: "song-hin-sarang-drut", note: "Drut gat with dugun and chaugun taans." },
      { id: "song-hin-bihag-vilambit", note: "Vilambit piece with a badhat section." },
      { id: "song-hin-durga-rupak", note: "A short Rupak composition: the whole form in a few minutes." },
    ],
    ready: [
      { song: "song-hin-yaman-jhaptaal" },
      { song: "song-hin-durga-rupak" },
      "I can name the sthayi, antara and mukhda of each piece I play and say where the mukhda starts.",
    ],
    videos: [yt("bandish structure sthayi antara explained"), yt("masitkhani gat razakhani gat explained"), yt("hindustani violin bandish performance")],
  },
  {
    id: "lh-vistar", title: "Raag vistar and badhat", mins: 25, tool: "raags",
    goal: "Develop a raag step by step inside the taal, with phrases that grow one swara at a time and always return to the mukhda.",
    steps: [
      "Vistar means expansion, and badhat is the gradual growth that drives it. In a bandish you improvise between mukhdas: each vistar phrase hands over to the mukhda, which lands on sam.",
      "Go stage by stage: first only Sa and the swaras around it, then up to Ga, Pa, Dha and finally taar Sa. The Bhoopali exercise walks through these stages.",
      "At each stage, play two or three phrases that rest on the new swara, then come back down to the mukhda. Don't jump ahead.",
      "Use the raag's chalan (its typical movements), not just its scale. Bhoopali, for example, leans on Ga and Dha and leaps G–P and D–S'.",
      "Watch for forbidden turns: no Ma or Ni in Bhoopali, tivra Ma only between two Pa's in Bihag, komal ni only on the way down in Desh.",
      "Rhythm: early stages use long notes in thah, later stages can add dugun phrases. Keep the theka going the whole time.",
      "Record a 5-minute vistar of one raag and listen back. Does every phrase rest on a nyas swara and hand over cleanly to the mukhda?",
    ],
    mistakes: [
      "Running up and down the scale.",
      "Reaching the top swara too early, so the antara has nowhere left to go.",
      "Arriving late at the mukhda because the phrase was too long. Plan its last two beats.",
    ],
    tip: "Write three phrases for each stage in your notes. Next session, improvise using only those.",
    exercises: ["ex-hin-badhat", "ex-bhoopali", "ex-hin-mukhda"],
    songs: [
      { id: "song-hin-bihag-vilambit", note: "Its Badhat section grows from Ga to Ni and Sa' between mukhdas." },
      { id: "song-bhoopali-teentaal", note: "Improvise between its mukhdas, stage by stage." },
    ],
    ready: [
      { ex: "ex-hin-badhat", bpm: 72 },
      { take: true, text: "A recorded 5-minute vistar of one raag" },
    ],
    videos: [yt("raag vistar badhat explained"), yt("how to improvise in a bandish vistar")],
  },
  {
    id: "lh-taans", title: "Taan types: sapat, alankarik, gamak, chhoot", mins: 30, visual: "ornaments", tool: "metronome",
    read: ["rm-tuplets"],
    goal: "Play the main kinds of taan cleanly on the violin, fit them into the taal and end them on the mukhda.",
    steps: [
      "Sapat (straight) taans run up and down the raag's aroh and avroh without a twist. Learn these first.",
      "Alankarik taans follow a pattern, like an alankar (S R G R, R G m G…, or groups of three). The pattern must bend to the raag's rules and skip its varjit swaras.",
      "Gamak taans shake every swara against its neighbour. On the violin, give each note two bow pulses with a quick finger push toward the upper swara between them. They're slower than sapat taans.",
      "Chhoot taans jump: a fast phrase from the taar saptak swoops down to the madhya. On the violin that's a shift or string crossing done in one gesture.",
      "Singers also sing bol-taans on the words of the bandish. The violin version: group the bow strokes like the syllables of the lyric, with a new bow where a new syllable starts and slurs within a syllable.",
      "A taan must end exactly where the mukhda begins, or with a tihai on sam. Plan its last cycle backwards from that point.",
      "Play every taan at the lowest ladder rung, first in dugun and then in chaugun. Speed without clarity isn't a taan.",
    ],
    mistakes: [
      "Breaking the raag at speed. Slow down and check that every swara belongs.",
      "Running out of cycle before the mukhda. Count the matras of your taan.",
      "A tense left hand. Taans need light fingers.",
    ],
    tip: "Record a taan at full speed, then play it back at ½× in the Library. Muddy notes are obvious at half speed.",
    exercises: ["ex-hin-taan-types", "ex-taan", "ex-yaman-taan", "ex-bhoopali-taan", "ex-gamak"],
    songs: [
      { id: "song-hin-yaman-jhaptaal", note: "Dugun and chaugun taans that hand over to a khali mukhda." },
      { id: "song-hin-sarang-drut", note: "Drut taans ending on a beat-13 mukhda." },
    ],
    ready: [
      { ex: "ex-hin-taan-types", bpm: 60 },
      { ex: "ex-yaman-taan", bpm: 60 },
      "My taans end exactly where the mukhda starts.",
    ],
    videos: [yt("types of taan sapat alankarik gamak chhoot"), yt("hindustani violin taan practice"), yt("gamak taan technique")],
  },
  {
    id: "lh-raag-taans", title: "Taans in six raags", mins: 30, tool: "metronome",
    read: ["rm-sixteenths"],
    goal: "Turn each raag's aroh, avroh and pakad into clean chaugun taans that never break its grammar.",
    steps: [
      "Start from the raag's own slow exercise (its lesson in “Raags, one at a time” or “More raags”). A taan is only as good as your slow version of the same swaras.",
      "Play each taan line at the lowest ladder rung with the drone on. Stop at any swara that doesn't match the slow version and fix it there.",
      "Watch each raag's trap: Desh and Khamaj switch between N and n, Bihag allows tivra Ma only as P M P, Bageshri and Durga have skips that need the next finger ready, and Todi's r and g creep upward at speed.",
      "Slur one matra per bow. Once that's even, try two matras per bow for a smoother line.",
      "Make your own: take one group from the exercise, change its order, and check every swara and every turn against the raag card.",
      "End every taan on a strong note (Sa, Pa or the vadi) or hand it over to a mukhda, as in the compositions.",
    ],
    mistakes: [
      "Speed before grammar: a fast taan with a wrong Ni is a different raag.",
      "Letting komal swaras drift sharp at speed, especially Todi's r and g.",
    ],
    tip: "Practise the hardest raag (Todi) first in the session, while your ear is fresh.",
    exercises: ["ex-hin-desh-taan", "ex-hin-khamaj-taan", "ex-hin-bihag-taan", "ex-hin-bageshri-taan", "ex-hin-durga-taan", "ex-hin-todi-taan"],
    ready: [
      { ex: "ex-hin-desh-taan", bpm: 60 },
      { ex: "ex-hin-durga-taan", bpm: 60 },
      { ex: "ex-hin-todi-taan", bpm: 50 },
      "I can play a taan of my own in each raag without a single wrong swara.",
    ],
    videos: [yt("hindustani violin taan practice raag"), yt("how to compose taans in a raag")],
  },
  {
    id: "lh-tabla", title: "Playing with a tabla player", mins: 25, tool: "taals", trainers: ["taal"],
    read: ["rm-odd"],
    goal: "Work with a live tabla player: agree on the laya, give a clear sam, and hold a steady lehra while the tabla takes a solo.",
    steps: [
      "Before you start, agree on Sa (the tabla is tuned to your Sa), the taal and the starting laya. Play the mukhda once so the tabla player knows where it lands.",
      "Make sam clear: land important phrases on sam with a firm bow. A nod helps for the first few cycles.",
      "Lehra (also called nagma): during a tabla solo you play a short, fixed melody that fills exactly one cycle and repeats. It is the tabla's timekeeper, so it must never change speed or shape.",
      "Play the lehra exercise for five minutes non-stop with the theka. Then play it while someone claps or talks over you, which is what a tabla solo feels like.",
      "Listen for the tabla's tihais. When one lands on sam, your lehra should be landing on sam with it. Then simply keep going.",
      "Tempo changes: whoever is soloing leads. Signal a change with a look or a nod at the end of a cycle, and change only on sam.",
      "Sawal–jawab (question and answer): you play a phrase ending on sam and the tabla answers with one of the same length. Start with one-cycle questions.",
    ],
    mistakes: [
      "Speeding up the lehra during an exciting tabla solo.",
      "Decorating the lehra. It's a clock, not a solo.",
      "Not watching the tabla player. Half the communication is visual.",
    ],
    tip: "No tabla player yet? The app's theka is a patient partner. Play the lehra with it daily, record yourself and check your sams.",
    exercises: ["ex-hin-lehra", "ex-hin-chakradar"],
    songs: [{ id: "song-hin-sarang-drut", note: "Try its sthayi as a lehra: one cycle, looped." }],
    ready: [
      { ex: "ex-hin-lehra", bpm: 96 },
      "Five minutes of lehra with the theka without drifting, recorded and checked.",
    ],
    videos: [yt("lehra for tabla solo teentaal violin"), yt("violin tabla sawal jawab"), yt("violin tabla jugalbandi hindustani")],
  },
  {
    id: "lh-vocal", title: "Accompanying a vocalist", mins: 20, tool: "tanpura", trainers: ["swara"],
    goal: "Support a singer the way violinists and sarangi players do: follow, echo and fill, without competing.",
    steps: [
      "Tune to the singer's tanpura, not to your own reference. Check Sa and Pa on your open strings before the concert.",
      "Follow, don't lead: play softly, just behind the singer, shadowing each phrase as it unfolds.",
      "Echo: when the singer finishes a phrase, repeat its tail (the last few swaras) in the gap before they start again.",
      "Fill the silences, not the words. While the bandish text is being sung, stay quiet or hold a soft drone note; play more in the alaap and in the gaps.",
      "Learn the bandish's sthayi so you can play it as a refrain whenever the singer returns to it.",
      "Taans: answer a taan with a short one of your own only when the singer invites it. Keep it shorter than theirs, in the same raag and laya, and land on the mukhda.",
      "Practise with recordings: play along with a vocal recording of a raag you know, echoing only the tails of phrases.",
    ],
    mistakes: [
      "Playing louder than the voice.",
      "Anticipating phrases. You'll guess wrong and clash.",
      "Echoing every phrase. Leave space.",
    ],
    tip: "The best accompanists are remembered as much for what they didn't play as for what they did.",
    videos: [yt("violin accompaniment hindustani vocal concert"), yt("sarangi accompaniment technique for vocal"), yt("how to accompany a singer on violin indian classical")],
    ready: [
      "I have played along with a vocal recording, echoing only phrase tails.",
      { trainer: "swara", acc: 85, n: 40 },
    ],
  },
  {
    id: "lh-carnatic", title: "Carnatic violin: a first look", mins: 20, tool: "raags",
    read: ["rm-ornaments"],
    goal: "Know how the violin is played in South Indian (Carnatic) music, and try its gamakas and kalpanaswaram.",
    steps: [
      "The violin entered Carnatic music in the early 19th century and became its main accompanying instrument. Players sit cross-legged with the scroll resting on the foot, which leaves the left hand free to slide.",
      "Carnatic violinists usually tune Sa–Pa–Sa–Pa from the lowest string up, so the open strings act as drones, much like the Hindustani P, S P S' tuning.",
      "Gamakas are the heart of the style: kampita (an oscillation around a note), jaru (a slide, like meend) and many shades in between. A swara is often heard as a movement rather than a fixed pitch.",
      "Ragas are organised under 72 melakarta (parent) scales. Mayamalavagowla, the raga beginners learn first, has the same swaras as Bhairav.",
      "Adi tala has 8 beats (4 + 2 + 2), counted with claps and finger counts. Keherwa's 8-beat click works for practice.",
      "Kalpanaswaram are improvised passages in swara names that must end exactly at the eduppu, the beat where the composition's line begins, before the line is resumed. It's the Carnatic cousin of a taan returning to the mukhda.",
      "Listen to Lalgudi Jayaraman, M. S. Gopalakrishnan, L. Subramaniam and Kunnakudi Vaidyanathan to hear the style.",
    ],
    mistakes: [
      "Playing Carnatic swaras as plain, flat notes. Without gamaka they sound foreign to the style.",
      "Assuming a scale means the same raga in both systems. Grammar and names often differ.",
    ],
    tip: "The kalpanaswaram exercise uses the Bhairav / Mayamalavagowla swaras and an original theme: swara rounds of growing length, each one landing back on the theme.",
    exercises: ["ex-hin-kalpana"],
    ready: [
      { ex: "ex-hin-kalpana", bpm: 72 },
      "I have listened to a Carnatic violin concert and can point out kampita and jaru.",
    ],
    videos: [yt("carnatic violin gamakas lesson"), yt("kalpana swaram explained carnatic"), yt("Lalgudi Jayaraman violin")],
  },
];


/** Whole new levels: [{ after: "<level id>", level: { id, title, subtitle, hue, lessons: [...] } }] */
// Raags come later and one at a time (user, 2026-11-25): clean sound, positions and vibrato first, then
// one raag per lesson (data/raagLessons.js); Laya & Taal follows the first raags.
export const LEVELS = [
  { after: "lv5", level: { id: "lh-raags", title: "Raags, one at a time", subtitle: "Six raags, two or three weeks each", hue: 48, lessons: RAAG_LESSONS_FIRST } },
  { after: "lh-raags", level: { id: "lh-laya", title: "Laya & Taal", subtitle: "Theka, layakari, tihai", hue: 300, lessons: LAYA_LESSONS } },
  { after: "lv6", level: { id: "lh-raags-2", title: "More raags", subtitle: "Six more, still one at a time", hue: 60, lessons: RAAG_LESSONS_MORE } },
  { after: "lv7", level: { id: "lh-raag", title: "Raag & performance", subtitle: "Alaap to tihai, and playing with others", hue: 75, lessons: RAAG_LESSONS } },
];

/** Lessons inside existing levels: [{ level: "<level id>", after: "<lesson id>", lesson: {...} }] */
export const INSERTS = [];

// ============================================================================
// Exercises (all original)
// ============================================================================

const LAYA_EXERCISES = [
  {
    id: "ex-hin-teentaal-pulse", title: "Teentaal under the bow", level: "beginner", focus: ["rhythm", "bowing"],
    taal: "teentaal", meter: 4, ladder: [60, 72, 84, 96],
    desc: "Sixteen matras in four vibhags (× 2 0 3). Changing note at every vibhag teaches your bow arm where it is in the cycle; then a melody whose last swara comes home on sam.",
    how: [
      "Set the accompaniment to Tabla and count 1–16 aloud for one cycle before you play.",
      "Line 1: one whole bow per vibhag. S on sam (×), P on 2, S' on khali (0) played lighter, then P again on 3.",
      "Line 2: the same in quarter notes. Lean slightly into the first beat of each vibhag.",
      "Lines 3–4: a melody. Line 3 ends on Re and line 4 begins with Sa on sam, so feel that arrival.",
    ],
    lines: [
      "S - - - | P - - - | S' - - - | P - - -",
      "S S S S | P P P P | S' S' S' S' | P P P P",
      "S R G m | P - m G | R G m P | G m R -",
      "S - R G | m - G R | G m P m | G R S -",
    ],
  },
  {
    id: "ex-hin-keherwa-mukhda", title: "Keherwa: a four-note mukhda", level: "beginner", focus: ["rhythm"],
    taal: "keherwa", meter: 4, ladder: [72, 84, 96, 108, 120],
    desc: "Keherwa's 8 matras (× on 1, khali on 5) carry most light music. The phrase G m P D always starts on khali and lands Pa on sam, whatever comes before it.",
    how: [
      "Line 1 is only the pickup: count 1–4 while the theka plays, then play G m P D from beat 5.",
      "Line 2 lands Pa on sam and plays the same pickup again. Loop lines 1–2 until the landing feels inevitable.",
      "Line 3 lands, wanders up to Sa' and back, and still starts the pickup on beat 5 of its second cycle.",
      "Line 4 lands one last time and walks down to Sa, which falls on the next sam.",
    ],
    lines: [
      "_ _ _ _ | G m P D",
      "P - - - | G m P D",
      "P D N S' | N D P - | m G R S | G m P D",
      "P - - - | m G R G | S - - - | _ _ _ _",
    ],
  },
  {
    id: "ex-hin-dadra-swing", title: "Dadra: long–short swing", level: "beginner", focus: ["rhythm", "bowing"],
    taal: "dadra", meter: 3, ladder: [84, 96, 108, 120, 132],
    desc: "Dadra's 6 matras (3 + 3, × and 0) swing in long–short pairs. A Khamaj-flavoured tune with a two-note pickup (G m) that lands Pa on sam every time.",
    how: [
      "Each “P - D” is long–short: a two-beat note and then a one-beat note. Use more bow on the long one.",
      "The pickup G m on beats 5–6 always lands Pa on the next sam.",
      "Shuddha N going up (N S'), komal n coming down (n D P), as Khamaj wants.",
      "Clap 1, wave 4 and sing it once before you play.",
    ],
    lines: [
      "_ _ _ | _ G m",
      "P - D | n - D | P - m | _ G m",
      "P - D | N - S' | n - D | P - m",
      "G - m | G - R | S - - | _ G m",
    ],
  },
  {
    id: "ex-hin-steady-laya", title: "Hold still, then move (steady laya)", level: "beginner", focus: ["rhythm", "bowing"],
    taal: "teentaal", meter: 4, ladder: [50, 60, 72, 84],
    desc: "Long notes followed by dugun runs: exactly where most players drag (the holds) and then rush (the runs). The theka keeps you honest.",
    how: [
      "Count every held beat. S - - - is four beats of moving bow, not one note followed by a gap.",
      "Each [S R] pair takes exactly as long as one held beat, no faster.",
      "Away from this player: in Tools → Metronome set 4 beats and silence beats 2–4, then play the exercise from memory with only beat 1 sounding.",
      "Record one take and check whether the first note of each line lands with the click.",
    ],
    lines: [
      "S - - - | [S R] [G m] [P D] [N S'] | S' - - - | [S' N] [D P] [m G] [R S]",
      "G - - - | [G m] [P D] [N S'] [R' S'] | N - - - | [N D] [P m] [G R] [S -]",
      "S - P - | S' - P - | [S R] [G m] [P m] [G R] | S - - -",
    ],
  },
  {
    id: "ex-hin-sam-landing", title: "Arriving on sam", level: "intermediate", focus: ["rhythm"],
    taal: "teentaal", meter: 4, ladder: [60, 72, 84, 96],
    desc: "Four phrases, each starting earlier in the cycle than the last (beat 15, 13, 9 on khali, and 5), and all arrive on the next sam. Count the rests; don't skip them.",
    how: [
      "Tabla accompaniment on. Count the rests aloud or in a whisper.",
      "Line 1: R G on beats 15–16 → m on sam. Line 2: G m P D from beat 13 → P on sam.",
      "Line 3 starts on khali (beat 9). Its eight notes land S' on the next sam.",
      "Line 4 starts on beat 5: twelve notes walking down to Sa on sam.",
      "Give every landing note a full bow. It's the point of the phrase.",
    ],
    lines: [
      "_ _ _ _ | _ _ _ _ | _ _ _ _ | _ _ R G",
      "m - - - | _ _ _ _ | _ _ _ _ | G m P D",
      "P - - - | _ _ _ _ | m P D N | S' R' S' N",
      "S' - - - | N D P m | G m P m | G R S N,",
      "S - - - | _ _ _ _ | _ _ _ _ | _ _ _ _",
    ],
  },
  {
    id: "ex-hin-mukhda", title: "Mukhda drill: Yaman from beat 13", level: "intermediate", focus: ["rhythm", "raag"],
    taal: "teentaal", meter: 4, ladder: [60, 72, 84, 96],
    desc: "A four-note Yaman mukhda (N, R G R) that starts on beat 13 and lands Sa on sam. What comes before it changes every cycle; the mukhda never moves.",
    how: [
      "Line 1 is just the mukhda after twelve counted beats. Line 2 lands, waits, and plays it again.",
      "Lines 3–4 put a short phrase on beats 5–12, then go straight into the mukhda on beat 13.",
      "Lines 5–6 take a longer route up to Sa' over two cycles, and the mukhda still starts on beat 13.",
      "Tivra M is a high 3rd finger. Let G and R ring, because they're Yaman's resting notes.",
    ],
    lines: [
      "_ _ _ _ | _ _ _ _ | _ _ _ _ | N, R G R",
      "S - - - | _ _ _ _ | _ _ _ _ | N, R G R",
      "S - - - | N, R G - | M G R S | N, R G R",
      "S - - - | G M D - | P M G R | N, R G R",
      "S - - - | G M D N | S' - - - | N D P M",
      "G - R S | _ _ _ _ | _ _ _ _ | N, R G R",
      "S - - - | - - - - | _ _ _ _ | _ _ _ _",
    ],
  },
  {
    id: "ex-hin-tigun", title: "Tigun alankar: three per matra", level: "intermediate", focus: ["rhythm", "speed"],
    taal: "teentaal", meter: 4, ladder: [40, 48, 56, 64, 72],
    desc: "The triplet alankar (S R G, R G m…) at three swaras per matra. Each group fills exactly one beat, so groups and theka line up: the first step to real tigun.",
    how: [
      "Slur one group per bow: down-bow on beat 1, up-bow on beat 2… so every beat starts a new bow.",
      "Keep all three notes even, not two quick notes and a long one.",
      "Line 3 changes speed inside the cycle: one vibhag of thah, one of tigun, and again. Keep the theka in your head as the anchor.",
    ],
    lines: [
      "[S R G] [R G m] [G m P] [m P D] | [P D N] [D N S'] [S' N D] [N D P] | [D P m] [P m G] [m G R] [G R S] | S - - -",
      "[S R G] [R G m] [G m P] [m P D] | [P D N] [D N S'] [N S' R'] [S' - -] | [S' N D] [N D P] [D P m] [P m G] | [m G R] [G R S] [R S N,] [S - -]",
      "S R G m | [P D N] [S' N D] [P m G] [R S -] | P D N S' | [S' N D] [P m G] [R G R] [S - -]",
    ],
  },
  {
    id: "ex-hin-saral-layakari", title: "One alankar, four layas", level: "advanced", focus: ["rhythm", "speed"],
    taal: "teentaal", meter: 4, ladder: [40, 48, 56, 64, 72],
    desc: "The 16-swara saral alankar in thah (once per cycle), dugun (twice), tigun (three times) and chaugun (four times), while the theka never changes speed. In tigun the alankar restarts in the middle of a beat.",
    how: [
      "One line per laya (thah, dugun, tigun, chaugun), and every line is exactly one Teentaal cycle.",
      "Tigun: the second time through starts on the 2nd note of beat 6, the third on the 3rd note of beat 11. Accent the beats, not the restarts.",
      "Recite it first (padhant): clap the taal and say the swaras in each laya.",
      "The BPM is per matra. Climb the ladder only when the chaugun line is even.",
    ],
    lines: [
      "S R G m | P D N S' | S' N D P | m G R S",
      "[S R] [G m] [P D] [N S'] | [S' N] [D P] [m G] [R S] | [S R] [G m] [P D] [N S'] | [S' N] [D P] [m G] [R S]",
      "[S R G] [m P D] [N S' S'] [N D P] | [m G R] [S S R] [G m P] [D N S'] | [S' N D] [P m G] [R S S] [R G m] | [P D N] [S' S' N] [D P m] [G R S]",
      "[S R G m] [P D N S'] [S' N D P] [m G R S] | [S R G m] [P D N S'] [S' N D P] [m G R S] | [S R G m] [P D N S'] [S' N D P] [m G R S] | [S R G m] [P D N S'] [S' N D P] [m G R S]",
    ],
  },
  {
    id: "ex-hin-aad", title: "Aad laya: three swaras in two beats", level: "expert", focus: ["rhythm"],
    taal: "teentaal", meter: 4, ladder: [40, 48, 56, 64],
    desc: "Aad is one and a half times the laya: three swaras spread evenly over two matras, each lasting ⅔ of a beat. In aad the saral alankar takes two Teentaal cycles to come round three times.",
    how: [
      "Line 1 is the alankar in thah, for reference.",
      "Lines 2–3 are in aad. [S - R] [- G -] means S on the beat, R two-thirds of the way through it, and G a third of the way into the next beat.",
      "The trick: count tigun syllables (ta-ki-ta ta-ki-ta) and play on every second syllable.",
      "Kuaad (5 swaras in 4 beats) and biaad (7 in 4) work the same way with finer subdivisions. Learn them with a teacher once aad is steady.",
    ],
    lines: [
      "S R G m | P D N S' | S' N D P | m G R S",
      "[S - R] [- G -] [m - P] [- D -] | [N - S'] [- S' -] [N - D] [- P -] | [m - G] [- R -] [S - S] [- R -] | [G - m] [- P -] [D - N] [- S' -]",
      "[S' - N] [- D -] [P - m] [- G -] | [R - S] [- S -] [R - G] [- m -] | [P - D] [- N -] [S' - S'] [- N -] | [D - P] [- m -] [G - R] [- S -]",
    ],
  },
  {
    id: "ex-hin-jhaptaal-tihai", title: "Jhaptaal tihais", level: "intermediate", focus: ["rhythm"],
    taal: "jhaptaal", ladder: [60, 72, 84, 96],
    desc: "Two tihais in 10-beat Jhaptaal. G m P with 1-beat gaps is 3 × 3 + 2 × 1 = 11 beats, so it runs from sam to sam. [G m] P with 1-beat gaps is 8 beats, so it starts on beat 4.",
    how: [
      "Line 1 sets up the cycle. Line 2 is the sam-to-sam tihai, and its last P lands at the start of line 3.",
      "Line 4 starts the short tihai on beat 4 (the second note of the 3-beat vibhag). Its last P lands at the start of line 5.",
      "Count the vibhags once aloud: 1 2 · 1 2 3 · 1 2 · 1 2 3.",
    ],
    lines: [
      "S - | R G m | P - | m G R",
      "G m | P - G | m P | - G m",
      "P - | - - - | m G | R S -",
      "S - | R [G m] P | - [G m] | P - [G m]",
      "P - | - - - | m G | R S -",
    ],
  },
  {
    id: "ex-hin-rupak-tihai", title: "Rupak tihais", level: "intermediate", focus: ["rhythm"],
    taal: "rupak", ladder: [60, 72, 84, 96],
    desc: "Rupak's 7 beats plus the landing make 8 = 3 × 2 + 2 × 1, a short damdar tihai from sam to sam. Two cycles plus the landing make 15 = 3 × 5, a bedam tihai of S R G m P.",
    how: [
      "Line 1 is the melody. Line 2 is the damdar tihai, landing P at the start of line 3.",
      "Lines 4–5 hold the bedam tihai: S R G m P three times with no gaps. The last P lands at the start of line 6.",
      "Remember Rupak starts on khali: sam is felt, not hit hard. Give the landing P a full bow anyway.",
    ],
    lines: [
      "S R G | m - | G R",
      "[G m] P - | [G m] P | - [G m]",
      "P - - | m G | R S",
      "S R G | m P | S R",
      "G m P | S R | G m",
      "P - - | _ _ | _ _",
    ],
  },
  {
    id: "ex-hin-tihai-bedam", title: "Bedam tihai in Teentaal", level: "intermediate", focus: ["rhythm"],
    taal: "teentaal", meter: 4, ladder: [60, 72, 84, 96],
    desc: "A five-beat phrase ([S R] G m [P D] P) played three times without a gap: 3 × 5 = 15 beats, so it starts on beat 3 and the last P lands on sam.",
    how: [
      "Line 1 is a cycle of melody to settle in. The tihai starts on beat 3 of line 2.",
      "The joint between repeats (P → S) has no breath. Keep the bow moving.",
      "The last P is the first note of line 3, on sam.",
    ],
    lines: [
      "G - m P | D P m G | m - G R | G R S -",
      "N, - [S R] G | m [P D] P [S R] | G m [P D] P | [S R] G m [P D]",
      "P - - - | m G R G | m - G R | S - - -",
    ],
  },
  {
    id: "ex-hin-tihai-sam", title: "Sam-to-sam and damdar tihais", level: "advanced", focus: ["rhythm"],
    taal: "teentaal", meter: 4, ladder: [60, 72, 84, 96, 108],
    desc: "Two damdar tihais. S R G m P with 1-beat gaps is 17 beats, so it starts on sam and lands on the next sam. [G m] [P D] N S' with 2-beat gaps is 16 beats, so it starts on beat 2.",
    how: [
      "Line 1 is the sam-to-sam tihai: the gaps are the held P's, and the last P opens line 2.",
      "Line 3: beat 1 is a lead-in note, and the tihai starts on beat 2. The held S' (two beats) is the dam.",
      "The final S' lands at the start of line 4. Recite both tihais with claps before you play them.",
    ],
    lines: [
      "S R G m | P - S R | G m P - | S R G m",
      "P - - - | D P m G | R - S R | G - m -",
      "P [G m] [P D] N | S' - - [G m] | [P D] N S' - | - [G m] [P D] N",
      "S' - - - | N D P m | G m R G | R - S -",
    ],
  },
  {
    id: "ex-hin-chakradar", title: "Chakradar: a tihai of tihais", level: "expert", focus: ["rhythm"],
    taal: "teentaal", meter: 4, ladder: [56, 64, 72, 84, 96],
    desc: "The inner tihai [P D] N S' with 2-beat gaps is 13 beats. Played three times with 5-beat gaps it makes 3 × 13 + 2 × 5 = 49 beats: it starts on sam and lands on sam three cycles later.",
    how: [
      "Inner tihai: [P D] N S' – – [P D] N S' – – [P D] N S'. The dashes are held S' (dam).",
      "The first inner tihai ends on beat 13, the second on beat 15 of the next cycle. Only the third lands on sam (the first note of line 4).",
      "Recite it with claps first and nod at each inner landing. Then play it with the tabla on.",
      "Keep the inner landings light and the final S' heavy.",
    ],
    lines: [
      "[P D] N S' - | - [P D] N S' | - - [P D] N | S' - - -",
      "- - [P D] N | S' - - [P D] | N S' - - | [P D] N S' -",
      "- - - - | [P D] N S' - | - [P D] N S' | - - [P D] N",
      "S' - - - | N D P m | G m R G | R - S -",
    ],
  },
];

const RAAG_PERF_EXERCISES = [
  {
    id: "ex-hin-alaap-yaman", title: "Yaman alaap phrases", level: "advanced", focus: ["raag", "ornaments", "tone"],
    taal: "keherwa", meter: 4, ladder: [40, 46, 52],
    desc: "Seven alaap phrases that unfold Yaman from Sa to taar Ga and back, one new swara at a time. The click only fixes their proportions; once learned, play them freely over the drone.",
    how: [
      "Drone on. Every long hold is a nyas: Sa, Ga, Pa, Sa'. Let it ring against the tanpura.",
      "Meend: slide N, → R in line 2, and let G glide down to R in lines 2–3. Use one finger and keep the bow slow.",
      "Kan: touch G lightly before each R. Touch M only on the way to D or as a passing note between two G's.",
      "Bow changes go inside held notes, never at the start of a phrase.",
      "When the phrases feel natural, set the accompaniment to No beat and let each one breathe.",
    ],
    lines: [
      "S - - - | N, D, N, R | S - - - | _ _ _ _",
      "N, R G - | - - R - | G - R S | - - - -",
      "N, R G M | G - - - | R G R S | - - - -",
      "G M D - | - - P - | M G R G | - - - -",
      "M D N - | - - D N | S' - - - | - - - -",
      "N R' G' R' | S' - - - | N D P - | M G R S",
      "N, R G R | S - - - | - - - - | _ _ _ _",
    ],
  },
  {
    id: "ex-hin-jor-yaman", title: "Jor in Yaman: pulse and chikari", level: "advanced", focus: ["bowing", "rhythm", "raag"],
    taal: "keherwa", meter: 4, ladder: [60, 72, 84, 96, 108],
    desc: "Alaap phrases given a steady pulse, first in thah, then in dugun pairs, then melody alternating with open Sa as a violin “chikari”. No tabla in a real jor: use the click, then No beat.",
    how: [
      "Line 1: thah, one note per beat, with phrases like the alaap's.",
      "Line 2: dugun pairs. Slur each pair, with a slight lift between beats.",
      "Line 3: melody on the A string alternating with the open D string (Sa = D), giving one crossing per note. Keep the open Sa lighter than the melody.",
      "Speed up one rung at a time; jor gets faster as it goes.",
    ],
    lines: [
      "N, R G - | R G M G | R - S - | N, R S -",
      "[N, R] [G -] [R G] [M G] | [R G] [M D] [N D] [P -] | [M D] [N S'] [N D] [P M] | [G M] [G R] [S -] [S -]",
      "[P S] [P S] [D S] [D S] | [N S] [N S] [S' S] [S' S] | [R' S] [S' S] [N S] [D S] | [P S] [P S] [P S] [P S]",
    ],
  },
  {
    id: "ex-hin-jhala-yaman", title: "Jhala in Yaman", level: "expert", focus: ["bowing", "speed"],
    taal: "teentaal", meter: 4, ladder: [48, 56, 64, 72, 84, 96],
    desc: "Sitar-style jhala adapted for violin: one melody note on the A string, then three strokes on the open D string (Sa = D) in every matra. It ends with a tihai landing on Sa'.",
    how: [
      "Line 1 is a dugun warm-up: melody + open Sa.",
      "Lines 2–3 are jhala proper, [P S S S]: one crossing out to the melody note and back each beat. Use short strokes in the upper half, driven from the wrist.",
      "Line 3 ends with a damdar tihai ([D S S S] [N S S S] S' –, three times) starting on beat 7; its last S' lands on sam.",
      "BPM is per matra (four notes per beat). The top rungs are concert speed. Take months over them.",
    ],
    lines: [
      "[P S] [P S] [D S] [D S] | [N S] [N S] [S' S] [S' S] | [N S] [N S] [D S] [D S] | [P S] [P S] [P S] [P S]",
      "[P S S S] [P S S S] [D S S S] [D S S S] | [N S S S] [N S S S] [S' S S S] [S' S S S] | [R' S S S] [S' S S S] [N S S S] [D S S S] | [P S S S] [D S S S] [N S S S] [S' S S S]",
      "[P S S S] [D S S S] [N S S S] [S' S S S] | [R' S S S] [S' S S S] [D S S S] [N S S S] | S' - [D S S S] [N S S S] | S' - [D S S S] [N S S S]",
      "S' - - - | _ _ _ _ | _ _ _ _ | _ _ _ _",
    ],
  },
  {
    id: "ex-hin-badhat", title: "Badhat in Bhoopali", level: "advanced", focus: ["raag", "rhythm"],
    taal: "teentaal", meter: 4, ladder: [56, 64, 72, 84],
    desc: "Raag development one swara at a time: each line explores a new upper limit (Sa, Ga, Pa, Dha, Sa', taar) and every line ends with the same mukhda, G R S D, from beat 13, landing Sa on sam.",
    how: [
      "Line 1 is the mukhda alone. Each next line lands Sa on sam, explores, and hands back to the mukhda on beat 13.",
      "No Ma, no Ni. Let Ga (vadi) and Dha (samvadi) ring longest.",
      "Treat the lines as a model: improvise your own phrases at each stage, keeping the mukhda fixed.",
    ],
    lines: [
      "_ _ _ _ | _ _ _ _ | _ _ _ _ | G R S D,",
      "S - - - | D, S R - | S - D, - | G R S D,",
      "S - - - | R G - - | R G R S | G R S D,",
      "S - R G | P - - - | G P G R | G R S D,",
      "S - R G | P D - - | P G - R | G R S D,",
      "S - R G | P D S' - | D P G R | G R S D,",
      "G P D S' | R' G' R' S' | D P G P | G R S D,",
      "S - - - | - - - - | _ _ _ _ | _ _ _ _",
    ],
  },
  {
    id: "ex-hin-taan-types", title: "Four kinds of taan (Kafi)", level: "advanced", focus: ["speed", "raag", "ornaments"],
    taal: "teentaal", meter: 4, ladder: [40, 50, 60, 72],
    desc: "One line each of sapat (straight), alankarik (patterned), gamak (shaken) and chhoot (jumping) taans in Raag Kafi (komal ga and ni), each one cycle long.",
    how: [
      "Line 1 is sapat: straight runs up and down the aroh and avroh.",
      "Line 2 is alankarik: the S R g R, R g m g… pattern climbing and falling.",
      "Line 3 is gamak: each pair is one swara with two bow pulses, and the second pulse is pushed up toward the next swara before it falls back. Use a slower rung.",
      "Line 4 is chhoot: start high, then sweep down in one gesture, with shifts or crossings and no hesitation.",
    ],
    lines: [
      "[S R g m] [P D n S'] [S' n D P] [m g R S] | [R g m P] [D n S' R'] [S' n D P] [m g R S] | [n, S R g] [m P D n] [S' R' S' n] [D P m g] | [m g R S] [R g R S] S -",
      "[S R g R] [R g m g] [g m P m] [m P D P] | [P D n D] [D n S' n] [S' n D n] [n D P D] | [D P m P] [P m g m] [m g R g] [g R S R] | S - - -",
      "[S S] [R R] [g g] [m m] | [P P] [D D] [n n] [S' S'] | [S' S'] [n n] [D D] [P P] | [m m] [g g] [R R] [S S]",
      "S' - [n D P m] [g R S -] | R' - [S' n D P] [m g R S] | [S R g m] [P D n S'] R' - | [S' n D P] [m g R S] S -",
    ],
  },
  {
    id: "ex-hin-lehra", title: "Lehra for a tabla solo (Bhoopali)", level: "intermediate", focus: ["rhythm", "raag"],
    taal: "teentaal", meter: 4, ladder: [60, 72, 84, 96, 112],
    desc: "An original 16-beat lehra (nagma) in Bhoopali, the kind of fixed melody that keeps time under a tabla solo. Line 2 is a variation with the same skeleton. Loop it for minutes without drifting.",
    how: [
      "Turn on Loop and the Tabla accompaniment. Both lines end on Re, which leads back to Ga on sam.",
      "Play it evenly and unadorned: a lehra is a clock, not a solo.",
      "Five minutes non-stop, then record a take and check that every Ga sits on sam.",
    ],
    lines: [
      "G - R S | D, S R G | P - D P | G R S R",
      "G - R S | D, S R G | P D S' D | P G R -",
    ],
  },
  {
    id: "ex-hin-kalpana", title: "Kalpanaswaram-style rounds", level: "advanced", focus: ["raag", "rhythm"],
    taal: "keherwa", meter: 4, ladder: [56, 64, 72, 84],
    desc: "A Carnatic-style drill in the Bhairav / Mayamalavagowla swaras: an original 8-beat theme, then swara rounds of growing length (one cycle, two cycles, then two cycles ending with a korvai) that land back on the theme at its eduppu (sam).",
    how: [
      "The theme is S - r G | m - G r (count Adi tala's 8 beats with Keherwa's click).",
      "Each swara round must end so that the theme's first S falls on sam.",
      "The last round closes with a korvai (Carnatic tihai): G m r three times, bedam.",
      "Lean on komal r and d with a gentle kampita (oscillation) when the tempo allows.",
    ],
    lines: [
      "S - r G | m - G r",
      "G m P d | P m G r",
      "S - r G | m - G r",
      "m P d N | S' - N d | P m G m | G r S N,",
      "S - r G | m - G r",
      "P d N S' | r' S' N G | m r G m | r G m r",
      "S - r G | m - G r",
      "S - - - | _ _ _ _",
    ],
  },
];

// Aroh/avroh + pakad, and a taan exercise, for raags that had no exercises yet.
const RAAG_EXERCISES = [
  {
    id: "ex-hin-desh", title: "Raag Desh: aroh, avroh & pakad", level: "intermediate", focus: ["raag", "intonation"],
    taal: "teentaal", meter: 4, ladder: [50, 60, 72, 90],
    desc: "Desh climbs with shuddha Ni (R m P N S'), skipping Ga and Dha, and descends with komal ni. Re (vadi) and Pa (samvadi) are its pillars, and R G N, S is its signature close.",
    how: [
      "Line 1 is the aroh, line 2 the avroh, line 3 the pakad (R m P N S' R' n D P m G R).",
      "With Sa = D, N going up is a high 2nd finger on the A string and n coming down is a low 2nd. Check both against the open strings.",
      "Slide gently from m down to R through G (line 2): that meend is a hallmark of Desh.",
    ],
    lines: [
      "N, S R - | m P N - | S' - - - | - - - -",
      "S' n D P | D m G R | P m G - | R G N, S",
      "R - m P | N - S' - | R' n D P | m G R -",
      "m P N S' | R' - n D | P D m G | R G N, S",
    ],
  },
  {
    id: "ex-hin-desh-taan", title: "Desh taans", level: "advanced", focus: ["speed", "raag"],
    taal: "teentaal", meter: 4, ladder: [40, 50, 60, 72],
    desc: "Chaugun taans that keep Desh's two Ni's apart: shuddha N on the way up, komal n on the way down, and the R G N, S close.",
    how: ["Slur each matra (four notes per bow).", "Isolate every N–n pair slowly before you add speed."],
    lines: [
      "[N, S R m] [P N S' -] [S' n D P] [D m G R] | [R m P N] [S' R' n D] [P D m G] [R G N, S] | [R m P m] [P N S' N] [S' R' n D] [P - - -] | [m P N S'] [n D P m] [G R G -] [N, S - -]",
      "[R m P N] [S' - - -] [R' n D P] [m G R -] | [m P N S'] [R' m' R' S'] [n D P m] [G R G -] | [P N S' R'] [n D P m] [P D m G] [R - - -] | [R m P N] [S' n D P] [m G R G] [N, S - -]",
    ],
  },
  {
    id: "ex-hin-khamaj", title: "Raag Khamaj: aroh, avroh & pakad", level: "intermediate", focus: ["raag", "intonation"],
    taal: "teentaal", meter: 4, ladder: [50, 60, 72, 90],
    desc: "Khamaj goes up with shuddha Ni and skips Re (S G m P D N S'), then comes down with komal ni. The pakad n D m P D m G sits in the middle of the D and A strings.",
    how: [
      "Line 1 is the aroh and avroh, line 2 the pakad, lines 3–4 typical movements.",
      "Ga is the vadi: rest on it at the end of the pakad and let it ring.",
      "D m G (skipping Pa on the way down) is idiomatic in Khamaj.",
    ],
    lines: [
      "S G m P | D N S' - | S' n D P | m G R S",
      "n D m P | D m G - | - - - - | _ _ _ _",
      "G m P D | n D P - | D m G - | m G R S",
      "m P D N | S' - - - | n D P D | m G R S",
    ],
  },
  {
    id: "ex-hin-khamaj-taan", title: "Khamaj taans", level: "advanced", focus: ["speed", "raag"],
    taal: "teentaal", meter: 4, ladder: [40, 50, 60, 72],
    desc: "Chaugun taans in Khamaj: up with N, down with n, and the pakad turned into a run.",
    how: ["Slur each matra.", "Watch the N → S' → n changes: with Sa = D the 2nd finger on the A string moves a half step between N and n."],
    lines: [
      "[S G m P] [D N S' -] [S' n D P] [m G R S] | [G m P D] [n D P m] [G m G R] [S - - -] | [n D m P] [D m G -] [G m P D] [N S' - -] | [S' n D P] [D m G m] [G R S -] -",
      "[G m P D] [N S' R' S'] [n D P m] [G m G R] | [S G m P] [D N S' N] [S' n D P] [m G R S] | [P D N S'] [R' S' n D] [P D m G] [R S - -] | [n D m P] [D m G -] [R S - -] -",
    ],
  },
  {
    id: "ex-hin-bihag", title: "Raag Bihag: aroh, avroh & pakad", level: "intermediate", focus: ["raag", "intonation"],
    taal: "teentaal", meter: 4, ladder: [50, 60, 72, 90],
    desc: "Bihag skips Re and Dha going up (N, S G m P N S'). Shuddha Ma is everywhere, while tivra Ma appears only as a light touch between two Pa's (P M P G).",
    how: [
      "Line 1 is the aroh, line 2 the avroh, line 3 the pakad, line 4 a typical phrase.",
      "M (tivra) is a quick high 3rd finger between two Pa's; don't rest on it.",
      "Ga is the vadi and Ni the samvadi. Let them ring.",
    ],
    lines: [
      "N, S G m | P - N - | S' - - - | - - - -",
      "S' N D P | M P G m | G - R S | - - - -",
      "N, S G m | P - M P | G m G - | R S - -",
      "G m P N | S' N D P | M P G m | G R S -",
    ],
  },
  {
    id: "ex-hin-bihag-taan", title: "Bihag taans", level: "advanced", focus: ["speed", "raag"],
    taal: "teentaal", meter: 4, ladder: [40, 50, 60, 72],
    desc: "Chaugun taans that keep Bihag's shape: no Re or Dha on the way up, and P M P G whenever tivra Ma appears.",
    how: ["Slur each matra.", "The taar phrase S' G' m' G' R' S' in line 2 needs a shift or the E string. Practise it alone first."],
    lines: [
      "[N, S G m] [P N S' -] [S' N D P] [M P G m] | [G R S -] [G m P N] [S' N D P] [M P G -] | [m G R S] [N, S G m] [P N S' N] [D P M P] | [G m G R] [S - - -] [N, S G m] [G R S -]",
      "[G m P N] [S' - - -] [N S' G' m'] [G' R' S' -] | [S' N D P] [M P G m] [G m P N] [S' N D P] | [M P G m] [G R S -] [N, S G m] [P - - -] | [P M P G] [m G R S] [N, S - -] -",
    ],
  },
  {
    id: "ex-hin-bageshri", title: "Raag Bageshri: aroh, avroh & pakad", level: "intermediate", focus: ["raag", "intonation"],
    taal: "teentaal", meter: 4, ladder: [50, 60, 72, 90],
    desc: "Bageshri rises from mandra Dha (S n, D, S m g m D n S') and rests on Ma, its vadi. Pa is used sparingly or not at all; these lines leave it out.",
    how: [
      "Line 1 is the aroh, line 2 the avroh, line 3 the pakad, line 4 a movement in the upper half.",
      "With Sa = D, komal g and n are low 2nd fingers on the D and A strings. In Western tuning Ma rings with the open G string, so use it to check your hand frame.",
      "Hold Ma long whenever a phrase rests on it.",
    ],
    lines: [
      "S n, D, S | m g m D | n S' - - | - - - -",
      "S' n D m | g m g R | S - - - | - - - -",
      "D, n, S m | - - g m | D n D - | m g R S",
      "m D n S' | R' S' n D | n D m - | g R S -",
    ],
  },
  {
    id: "ex-hin-bageshri-taan", title: "Bageshri taans", level: "advanced", focus: ["speed", "raag"],
    taal: "teentaal", meter: 4, ladder: [40, 50, 60, 72],
    desc: "Chaugun taans circling Ma, with the mandra D, n, S approach and no Pa.",
    how: ["Slur each matra.", "The mandra phrase D, n, S sits on the G string; keep the bow close to the string there."],
    lines: [
      "[S n, D, S] [m g m D] [n S' n D] [m g R S] | [g m D n] [S' - n D] [m g m D] [n D m g] | [m D n S'] [n D m g] [R S n, S] [D, n, S -] | [g m D n] [D m g m] [g R S -] -",
      "[D, n, S m] [g m D n] [S' n D m] [g m g R] | [S g m D] [n S' n D] [m D n S'] [R' S' n D] | [n D m g] [m g R S] [n, S g m] [D - - -] | [n D m g] [R S n, S] [D, n, S -] -",
    ],
  },
  {
    id: "ex-hin-durga", title: "Raag Durga: aroh, avroh & pakad", level: "intermediate", focus: ["raag"],
    taal: "teentaal", meter: 4, ladder: [60, 72, 90, 108],
    desc: "Five swaras (S R m P D) with no Ga and no Ni. Ma is the vadi, and the phrase S R D, S (dropping to mandra Dha before Sa) is Durga's fingerprint.",
    how: [
      "Line 1 is the aroh and avroh, line 2 the pakad (R m P D, m P D, m R, S R D, S), line 3 typical movements.",
      "Pa is a passing note on the way down. Don't rest on it.",
      "D m (skipping Pa) on the way down is idiomatic.",
    ],
    lines: [
      "S R m P | D S' - - | S' D P m | R S - -",
      "R m P D | m P D - | m R - - | S R D, S",
      "m P D S' | R' S' D - | D m P D | m R D, S",
    ],
  },
  {
    id: "ex-hin-durga-taan", title: "Durga taans", level: "advanced", focus: ["speed", "raag"],
    taal: "teentaal", meter: 4, ladder: [40, 50, 60, 72, 84],
    desc: "Pentatonic taans in Durga. With no Ga or Ni, every group has a skip the left hand must prepare.",
    how: ["Slur each matra.", "Prepare the finger for m while still on R, and for S' while still on D."],
    lines: [
      "[S R m P] [D S' D P] [m P D m] [R S D, S] | [R m P D] [S' R' S' D] [P D m P] [D m R S] | [m P D S'] [D P m R] [m P D P] [m R S -] | [D, S R m] [P D m R] [S R D, S] -",
      "[R m P D] [S' - - -] [D S' R' m'] [R' S' D P] | [m P D S'] [D m P D] [m R S R] [D, S - -] | [S R m P] [D P m R] [m P D S'] [R' S' D -] | [D m P D] [m R S R] [D, S - -] -",
    ],
  },
  {
    id: "ex-hin-todi", title: "Raag Todi: aroh, avroh & pakad", level: "advanced", focus: ["raag", "intonation"],
    taal: "teentaal", meter: 4, ladder: [40, 50, 60, 72],
    desc: "Miyan ki Todi: komal r, g and d with tivra Ma, and Pa only on the way down. Komal r and g sit very low; the phrase r g – r S (with a slight oscillation on g) is its signature.",
    how: [
      "Line 1 is the aroh and avroh, line 2 the pakad starting from mandra d, N,, lines 3–4 typical movements.",
      "Map it on Tools → Fingerboard first: r and g are low 1st and low 2nd fingers, M a high 3rd.",
      "Oscillate g slowly (andolan) in line 2; don't let it drift up to shuddha G.",
    ],
    lines: [
      "S r g M | d N S' - | S' N d P | M g r S",
      "d, N, S r | g - - r | - - S - | - - - -",
      "g M d N | S' - N d | P - M d | M g r g",
      "r S - - | d, N, S r | g - r - | S - - -",
    ],
  },
  {
    id: "ex-hin-todi-taan", title: "Todi taans", level: "expert", focus: ["speed", "raag", "intonation"],
    taal: "teentaal", meter: 4, ladder: [40, 50, 60, 72],
    desc: "Chaugun taans in Todi. Intonation is the whole game here: the half steps r–g and d–N are easy to smear at speed.",
    how: ["Slur each matra.", "Play each line at the lowest rung with the drone until every r and g matches the slow version."],
    lines: [
      "[S r g M] [d N S' -] [S' N d P] [M g r S] | [r g M d] [N d P M] [g M d N] [S' N d P] | [M d M g] [r g r S] [d, N, S r] [g - r S] | [g M d N] [S' N d P] [M g r g] [r S - -]",
      "[d, N, S r] [g M d N] [S' r' S' N] [d P M g] | [M d N S'] [r' g' r' S'] [N d P M] [d M g r] | [g M d N] [S' N d P] [M d M g] [r g r S] | [d, N, S r] [g r S -] - -",
    ],
  },
];

export const EXERCISES = [...LAYA_EXERCISES, ...RAAG_PERF_EXERCISES, ...RAAG_EXERCISES];

// ============================================================================
// Songs: original compositions written for this app
// ============================================================================

const ORIGINAL = "Original composition for Violin Sheet";

export const SONGS = [
  {
    id: "song-hin-yaman-jhaptaal", title: "Yaman gat in Jhaptaal", composer: ORIGINAL,
    category: "Raag composition", raag: "yaman", taal: "jhaptaal", bpm: 96, difficulty: 4, status: "full", accompaniment: "tabla",
    about: "A madhya-laya gat. The mukhda N, R G – R starts on khali (beat 6) and lands Sa on sam, and every section returns to it. The taans start on sam and hand over to the mukhda; the closing tihai is a 6-beat Yaman phrase played three times with 1-beat gaps (3 × 6 + 2 = 20), starting on beat 2.",
    sections: [
      { name: "Sthayi", lines: ["_ _ | _ _ _ | N, R | G - R", "S - | N, R G | M - | D P M", "G - | M G R | N, R | G - R"] },
      { name: "Antara", lines: ["S - | - - - | G M | D - N", "S' - | N R' G' | R' S' | N D P", "M - | G R S | N, R | G - R"] },
      { name: "Taans", lines: [
        "[S N,] [R G] | [M D] [N D] [P M] | N, R | G - R",
        "[S N, R G] [M D N S'] | [S' N D P] [M G R G] [M D N S'] | [R' S' N D] [P M G R] | [G M D N] [D P M G] [R S N, S]",
        "[G M D N] [S' N D P] | [M G R G] [M G R S] [N, R S -] | N, R | G - R",
      ] },
      { name: "Tihai", lines: ["S [N, R] | G [R G] M | [G R] S | - [N, R] G", "[R G] M | [G R] S - | [N, R] G | [R G] M [G R]", "S - | - - - | _ _ | _ _ _"],
        lyrics: ["_ 1 | _ _ _ | _ _ | _ 2 _", "_ _ | _ _ _ | 3 _ | _ _ _", "sam"] },
    ],
  },
  {
    id: "song-hin-sarang-drut", title: "Brindavani Sarang drut gat", composer: ORIGINAL,
    category: "Raag composition", raag: "brindavani-sarang", taal: "teentaal", meter: 4, bpm: 132, difficulty: 4, status: "full", accompaniment: "tabla",
    about: "A fast Teentaal gat in a bright midday raag: shuddha Ni going up, komal ni coming down, no Ga or Dha. The mukhda R m P n starts on beat 13 and lands Pa on sam. Dugun and chaugun taans end on the mukhda, and a sam-to-sam tihai closes it (3 × 5 + 2 × 1 = 17 beats).",
    sections: [
      { name: "Sthayi", lines: ["_ _ _ _ | _ _ _ _ | _ _ _ _ | R m P n", "P - m R | S N, S R | m P N S' | n P m R", "S - N, S | R m R - | N, S R S | R m P n"] },
      { name: "Antara", lines: ["P - m P | N - S' - | N S' R' S' | n P m P", "N S' R' m' | R' S' n P | m P N S' | n P m R", "S - N, S | R m R - | N, S R S | R m P n"] },
      { name: "Taans", lines: [
        "[P m] [R S] [N, S] [R m] | [P N] [S' n] [P m] [R m] | [P n] [P m] [R S] [N, S] | R m P n",
        "[P m] [R S] [N, S] [R m] | [P N] [S' R'] [S' n] [P m] | [R m] [P N] [S' R'] [m' R'] | [S' n] [P m] [P n] [P m]",
        "[R S] [N, S] [R m] [P n] | [P m] [R S] [N, S] [R m] | [P N] [S' n] [P m] [R S] | R m P n",
        "[P m R S] [N, S R m] [P N S' R'] [S' n P m] | [R m P N] [S' n P m] [R m P n] [P m R S] | [N, S R m] [P n P m] [R S N, S] [R - S -] | R m P n",
      ] },
      { name: "Tihai", lines: ["[N, S] R m [P n] | P - [N, S] R | m [P n] P - | [N, S] R m [P n]", "P - - - | _ _ _ _ | _ _ _ _ | _ _ _ _"],
        lyrics: ["1 _ _ _ | _ _ 2 _ | _ _ _ _ | 3 _ _ _", "sam"] },
    ],
  },
  {
    id: "song-hin-bihag-vilambit", title: "Bihag in vilambit Ektaal", composer: ORIGINAL,
    category: "Raag composition", raag: "bihag", taal: "ektaal", bpm: 40, difficulty: 5, status: "full", accompaniment: "tabla",
    about: "A slow, ornate piece. Every matra is subdivided, as in a vilambit khayal. The mukhda (N, S G m, P – M P) fills beats 11–12 and lands on Ga, the vadi, on sam. Sthayi, antara, a badhat on Ga and Ni, tigun and chaugun taans, and a closing tihai of 3 × 3 + 2 × 2 = 13 beats from sam to sam.",
    sections: [
      { name: "Sthayi", lines: [
        "_ _ | _ _ | _ _ | _ _ | _ _ | [N, S G m] [P - M P]",
        "G - | [m G] [R S] | N, - | [S G] [m P] | N - | [S' N] [D P]",
        "[M P] [G m] | G - | [G m P N] S' | - [N D] | [P M] P | [N, S G m] [P - M P]",
      ] },
      { name: "Antara", lines: [
        "G - | [m P] N | S' - | [N S'] [G' m'] | G' - | [R' S'] [N S' G' m']",
        "G' - | [R' S'] [N D] | P - | [M P] [G m] | [G R] S | [N, S G m] [P - M P]",
      ] },
      { name: "Badhat", lines: [
        "G - | [m G] [R S] | N, - | [S G] [m G] | - - | [N, S G m] [P - M P]",
        "G - | [m P] [N -] | S' - | [N D] P | [M P] [G m] | [N, S G m] [P - M P]",
      ] },
      { name: "Taans", lines: [
        "[N, S G] [m P N] | [S' N D] [P M P] | [G m G] [R S -] | [G m P] [N S' N] | [D P M] [P G m] | [N, S G m] [P - M P]",
        "[G m P N] [S' N D P] | [M P G m] [G R S -] | [N, S G m] [P N S' -] | [S' N D P] [M P G m] | [G R S -] - | [N, S G m] [P - M P]",
      ] },
      { name: "Tihai", lines: ["[N, S G m] [G m G R] | S - | - [N, S G m] | [G m G R] S | - - | [N, S G m] [G m G R]", "S - | - - | _ _ | _ _ | _ _ | _ _"],
        lyrics: ["1 _ | _ _ | _ 2 | _ _ | _ _ | 3 _", "sam"] },
    ],
  },
  {
    id: "song-hin-durga-rupak", title: "Durga in Rupak", composer: ORIGINAL,
    category: "Raag composition", raag: "durga", taal: "rupak", bpm: 104, difficulty: 3, status: "full", accompaniment: "tabla",
    about: "Rupak's 3 + 2 + 2 cycle starts on khali, so the two-note mukhda P D floats in on beats 6–7 and lands on Ma (Durga's vadi) on sam. Durga's fingerprint, S R D, S, closes the sthayi and the antara. Dugun taans and a bedam tihai (S R m P D – m three times = 15 beats) finish it.",
    sections: [
      { name: "Sthayi", lines: ["_ _ _ | _ _ | P D", "m - R | m P | D S'", "D - m | P D | m R", "S R D, | S - | P D"] },
      { name: "Antara", lines: ["m - P | D S' | - R'", "m' - R' | S' D | P m", "R - m | P D | m R", "S R D, | S - | P D"] },
      { name: "Taans", lines: [
        "[m P] [D S'] [D m] | [P D] [m R] | P D",
        "[m P] [D S'] [R' m'] | [R' S'] [D S'] | [D m] [P D]",
        "[m R] [S R] [D, S] | [R m] [P m] | P D",
      ] },
      { name: "Tihai", lines: ["[S R] [m P] D | - m | [S R] [m P]", "D - m | [S R] [m P] | D -", "m - - | _ _ | _ _"],
        lyrics: ["1 _ _ | _ _ | 2 _", "_ _ _ | 3 _ | _ _", "sam"] },
    ],
  },
];
