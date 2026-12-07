// Song library. Notation uses lib/notation.js. Every built-in notation here is
// either public domain (traditional / classical) or an original practice
// composition written for this app. Film songs are listed as cards with
// reference links — add your own notation to any of them in the app.
//
// status: "full" | "excerpt" | "none" (card only — notation added by the player)
// meter: beats per bar for validation; taal drives the accompaniment.

import { yt } from "./links.js";
import * as W from "./advWestern.js";
import * as H from "./advHindustani.js";

export const CATEGORIES = ["Traditional", "Western classical", "Raag composition", "Raag-based film song", "Bollywood"];

const BASE_SONGS = [
  // ---------------- traditional / public domain ----------------
  {
    id: "song-twinkle", title: "Twinkle Twinkle Little Star", composer: "Traditional (French melody)",
    category: "Traditional", taal: "keherwa", meter: 4, bpm: 90, sa: "D4", difficulty: 1, status: "full",
    about: "Every violinist's first tune. All on the D and A strings with Sa = D.",
    sections: [
      { name: "Melody", lines: ["S S P P | D D P - | m m G G | R R S -", "P P m m | G G R - | P P m m | G G R -", "S S P P | D D P - | m m G G | R R S -"] },
    ],
    refs: [yt("twinkle twinkle little star violin tutorial")],
  },
  {
    id: "song-mary", title: "Mary Had a Little Lamb", composer: "Traditional",
    category: "Traditional", taal: "keherwa", meter: 4, bpm: 96, sa: "D4", difficulty: 1, status: "full",
    about: "Only three swaras for most of it — great for first-finger patterns.",
    sections: [{ name: "Melody", lines: ["G R S R | G G G - | R R R - | G P P -", "G R S R | G G G G | R R G R | S - - -"] }],
    refs: [yt("mary had a little lamb violin tutorial")],
  },
  {
    id: "song-jingle", title: "Jingle Bells (chorus)", composer: "James Lord Pierpont, 1857",
    category: "Traditional", taal: "keherwa", meter: 4, bpm: 112, sa: "D4", difficulty: 1, status: "full",
    about: "Repeated notes train an even détaché bow.",
    sections: [
      { name: "Chorus", lines: ["G G G - | G G G - | G P S R | G - - -", "m m m m | m G G [G G] | G R R G | R - P -", "G G G - | G G G - | G P S R | G - - -", "m m m m | m G G [G G] | P P m R | S - - -"] },
    ],
    refs: [yt("jingle bells violin tutorial easy")],
  },
  {
    id: "song-happy-birthday", title: "Happy Birthday", composer: "Patty & Mildred Hill (public domain)",
    category: "Traditional", taal: "dadra", meter: 3, bpm: 100, sa: "D4", difficulty: 2, status: "full",
    about: "In 3/4. The jump to taar Pa (P') in the third phrase is the challenge.",
    sections: [
      { name: "Melody", lines: ["_ _ [P P] | D P S' | N - [P P] | D P R' | S' - [P P]", "P' G' S' | N D [m' m'] | G' S' R' | S' - -"] },
    ],
    refs: [yt("happy birthday violin tutorial")],
  },
  // The next five are the folk tunes of a typical first-year violin book —
  // transcribed from the original folk melodies (verified against the scores
  // in their Wikipedia articles), never from any modern arrangement.
  {
    id: "song-lightly-row", title: "Lightly Row (Hänschen klein)", composer: "German folk song",
    category: "Traditional", taal: "keherwa", meter: 4, bpm: 100, sa: "A4", difficulty: 1, status: "full",
    about: "With Sa = A it lives on the A and E strings — open E is Pa. One beat here = one eighth of the German 2/4 original, so every note gets a full count.",
    sections: [
      { name: "A (twice)", lines: ["P G G - | m R R - | S R G m | P P P -", "P G G - | m R R - | S G P P | S - _ _"] },
      { name: "B", lines: ["R R R R | R G m - | G G G G | G m P -"] },
      { name: "A'", lines: ["P G G - | m R R - | S G P P | S - - -"] },
    ],
    refs: [yt("lightly row violin tutorial")],
  },
  {
    id: "song-wind", title: "Song of the Wind (Fuchs, du hast die Gans gestohlen)", composer: "German folk song",
    category: "Traditional", taal: "keherwa", meter: 4, bpm: 104, sa: "D4", difficulty: 1, status: "full",
    about: "Up the scale and four repeated Pa's — a test of a steady, even détaché. The long notes (P - - -) want a full, unhurried bow.",
    sections: [
      { name: "A", lines: ["S R G m | P P P P | D m S' D | P - - -", "D m S' D | P - - -"] },
      { name: "B (twice)", lines: ["P m m m | m G G G | G R G R | S G P -", "P m m m | m G G G | G R G R | S - - -"] },
    ],
    refs: [yt("song of the wind violin tutorial")],
  },
  {
    id: "song-kinderlein", title: "O Come, Little Children (Ihr Kinderlein, kommet)", composer: "J. A. P. Schulz, 1794",
    category: "Traditional", taal: "keherwa", meter: 4, bpm: 112, sa: "D4", difficulty: 1, status: "full",
    about: "Starts with a pickup on the last beat (the rests in the first bar). One beat = one eighth note of the original 2/4.",
    sections: [
      { name: "Melody", lines: ["_ _ _ P | P - G P | P - G P | m - R m | G - _ P", "P - G P | P - G P | m - R m | G - _ G", "R - R R | m - m m | G - G G | D - _ D", "P - P P | S' - P G | m - R N, | S - - -"] },
    ],
    refs: [yt("o come little children violin")],
  },
  {
    id: "song-may-song", title: "May Song (Alle Vögel sind schon da)", composer: "German folk song",
    category: "Traditional", taal: "keherwa", meter: 4, bpm: 96, sa: "D4", difficulty: 1, status: "full",
    about: "Your first dotted rhythms: S [- G] is a long Sa and a quick Ga. Lean into the long note, let the short one fall off the bow.",
    sections: [
      { name: "A", lines: ["S [- G] P S' | D [S' D] P - | m [- P] G S | R - S _"] },
      { name: "B", lines: ["P P m m | G [P G] R - | P P m m | G [P G] R -"] },
      { name: "A", lines: ["S [- G] P S' | D [S' D] P - | m [- P] G S | R - S _"] },
    ],
    refs: [yt("may song violin tutorial")],
  },
  {
    id: "song-frere-jacques", title: "Frère Jacques", composer: "French traditional round",
    category: "Traditional", taal: "keherwa", meter: 4, bpm: 100, sa: "D4", difficulty: 1, status: "full",
    about: "A round: record yourself (the mic button), then play it again starting when your recording reaches line 2.",
    sections: [{ name: "Round", lines: ["S R G S | S R G S", "G m P - | G m P -", "[P D] [P m] G S | [P D] [P m] G S", "S P, S - | S P, S -"] }],
    refs: [yt("frere jacques violin easy")],
  },
  {
    id: "song-auld-lang-syne", title: "Auld Lang Syne", composer: "Scottish traditional (words: Robert Burns, 1788)",
    category: "Traditional", taal: "keherwa", meter: 4, bpm: 80, sa: "D4", difficulty: 2, status: "full",
    about: "Look at the swaras: only S R G P D — exactly Raag Bhoopali's five notes. Same scale, a completely different world.",
    sections: [
      { name: "Verse", lines: ["_ _ _ P, | S [- S] S G | R [- S] R G | S [- S] G P | D - - D", "P [- G] G S | R [- S] R G | S [- D,] D, P, | S - - D"] },
      { name: "Chorus", lines: ["P [- G] G S | R [- S] R D | P [- G] G P | D - - D", "P [- G] G S | R [- S] R G | S [- D,] D, P, | S - - -"] },
    ],
    refs: [yt("auld lang syne violin")],
  },
  {
    id: "song-amazing-grace", title: "Amazing Grace", composer: "Hymn tune 'New Britain' (1829) · words John Newton",
    category: "Traditional", taal: "dadra", meter: 3, bpm: 72, sa: "G4", difficulty: 2, status: "full",
    about: "A slow 3/4 hymn — sing it, then play it with long, singing bows. [G S] are two slurred eighths.",
    sections: [
      { name: "First half", lines: ["_ _ P, | S - [G S] | G - R | S - D, | P, - P,", "S - [G S] | G - R | P - G"] },
      { name: "Second half", lines: ["P [- G] [P G] | S - P, | D, [- S] [S D,] | P, - P,", "S - [G S] | G - R | S - -"] },
    ],
    refs: [yt("amazing grace violin tutorial")],
  },
  {
    id: "song-silent-night", title: "Silent Night (Stille Nacht)", composer: "Franz Xaver Gruber, 1818",
    category: "Traditional", taal: "dadra", meter: 6, bpm: 108, sa: "D4", difficulty: 2, status: "full",
    about: "In 6/8: one beat here = one eighth note, two groups of three per bar. P [- D] P is the gentle dotted lilt.",
    sections: [
      { name: "Melody", lines: ["P [- D] P G - - | P [- D] P G - -", "R' - R' N - - | S' - S' P - -", "D - D S' [- N] D | P [- D] P G - -", "D - D S' [- N] D | P [- D] P G - -", "R' - R' m' [- R'] N | S' - - G' - _", "S' [- P] G P [- m] R | S - - - - _"] },
    ],
    refs: [yt("silent night violin tutorial")],
  },
  {
    id: "song-londonderry", title: "Londonderry Air (Danny Boy)", composer: "Irish traditional (Petrie Collection, 1855)",
    category: "Traditional", taal: "keherwa", meter: 4, bpm: 60, sa: "D4", difficulty: 3, status: "full",
    about: "One of the great violin melodies — slow, with a climb to G' near the end. Plan the bow for each long phrase. The one chromatic note — the d, in D, d, D, — sounds as A♯ in this key.",
    sections: [
      { name: "A", lines: ["_ _ [_ N,] [S R] | G [- R] [G D] [P G] | [R S] D, [_ S] [G m] | P [- D] [P G] [S G] | R - [_ N,] [S R]", "G [- R] [G D] [P G] | [R S] [D, d,] [D, N,] [S R] | G [- m] [G R] [S R] | S - [_ P] [D N]"] },
      { name: "B", lines: ["S' [- N] [N D] [P G] | [P G] S [_ P] [D N] | S' [- N] [N D] [P G] | R - [_ P] [P P]", "G' [- R'] [R' S'] [D S'] | [P G] S [_ N,] [S R] | [G D] [P G] [R S] [D, N,] | S - - -"] },
    ],
    refs: [yt("danny boy londonderry air violin")],
  },

  // ---------------- western classical ----------------
  {
    id: "song-ode-to-joy", title: "Ode to Joy", composer: "Ludwig van Beethoven, Symphony No. 9",
    category: "Western classical", taal: "keherwa", meter: 4, bpm: 100, sa: "D4", difficulty: 2, status: "full",
    about: "Mostly stepwise — the perfect first 'real' melody. [- R] is the dotted rhythm at the end of a phrase.",
    sections: [
      { name: "A", lines: ["G G m P | P m G R | S S R G | G [- R] R -", "G G m P | P m G R | S S R G | R [- S] S -"] },
      { name: "B", lines: ["R R G S | R [G m] G S | R [G m] G R | S R P, -"] },
      { name: "A'", lines: ["G G m P | P m G R | S S R G | R [- S] S -"] },
    ],
    refs: [yt("ode to joy violin tutorial D major")],
  },
  {
    id: "song-minuet-g", title: "Minuet in G", composer: "Christian Petzold (BWV Anh. 114)",
    category: "Western classical", taal: "dadra", meter: 3, bpm: 104, sa: "G4", difficulty: 2, status: "full",
    about: "The famous minuet from Anna Magdalena Bach's notebook. Graceful 3/4 — lean on beat one. The second half visits D major: M is C♯ here.",
    sections: [
      { name: "First half", lines: ["P [S R] [G m] | P S S | D [m P] [D N] | S' S S", "m [P m] [G R] | G [m G] [R S] | N, [S R] [G S] | R - -"] },
      { name: "First half, close", lines: ["P [S R] [G m] | P S S | D [m P] [D N] | S' S S", "m [P m] [G R] | G [m G] [R S] | R [G R] [S N,] | S - -"] },
      { name: "Second half", lines: ["G' [S' R'] [G' S'] | R' [P D] [N P] | S' [D N] [S' P] | M [G M] R", "[R G] [M P] [D N] | S' N D | N R M | P - -", "P [S N,] S | D [S N,] S | P m G | [R S] [N, S] R", "[P, D,] [N, S] [R G] | m G R | [G P] S N, | S - -"] },
    ],
    refs: [yt("minuet in G Petzold violin")],
  },
  {
    id: "song-fur-elise", title: "Für Elise (opening theme)", composer: "Ludwig van Beethoven, WoO 59",
    category: "Western classical", taal: "dadra", meter: 3, bpm: 132, sa: "A4", difficulty: 3, status: "excerpt",
    about: "Sa = A (A minor). The famous P–M (E–D♯) half-step trill and the arpeggio answers. One beat = one eighth note.",
    sections: [
      { name: "Theme", lines: ["_ _ [P M] | [P M] [P R] [m g] | S [_ g,] [P, S] | R [_ P,] [N, R] | g [_ P,] [P M]", "[P M] [P R] [m g] | S [_ g,] [P, S] | R [_ P,] [g R] | S - -"] },
    ],
    refs: [yt("fur elise violin tutorial")],
  },
  {
    id: "song-canon-d", title: "Canon in D (opening violin line)", composer: "Johann Pachelbel",
    category: "Western classical", taal: "keherwa", meter: 4, bpm: 60, sa: "D4", difficulty: 2, status: "excerpt",
    about: "The first entry of the violin melody, in long notes. Use whole, singing bows.",
    sections: [{ name: "Entry", lines: ["G' - R' - | S' - N - | D - P - | D - N -", "S' - N - | D - P - | m - G - | m - R -"] }],
    refs: [yt("canon in D violin tutorial easy")],
  },
  {
    id: "song-minuet-116", title: "Minuet in G, BWV Anh. 116", composer: "Anna Magdalena Bach notebook (1725)",
    category: "Western classical", taal: "dadra", meter: 3, bpm: 100, sa: "G4", difficulty: 3, status: "full",
    about: "The companion minuet to Anh. 114: broken chords, a triplet turn ([R G m]) and a second half in E minor. Its D♯ is written d (komal Dha) — same pitch, spelled as E♭ in the Western labels.",
    sections: [
      { name: "First half", lines: ["[S G] [P S'] [R N] | S' S S | [S G] [P S'] [R N] | S' S S", "D D [D S'] | P P [P S'] | m [P m] [G m] | R - -", "[S G] [P S'] [R N] | S' S S | [S G] [P S'] [R N] | S' S S", "D [P m] [G R] | P [m G] [R S] | [R G m] P, N, | S - -"] },
      { name: "Second half", lines: ["[S R] [G R] [S N,] | S D, D, | [S' N] [D S'] [N D] | N G G", "[S' N] [D S'] [N D] | N G D | [N S' R'] G d | D [d D] N", "S' [S' N] [D P] | D [D P] [m G] | m [m G] [R S] | N, [D, N,] P,", "R P, P, | G P, P, | m [P m] [G m] | R - -"] },
      { name: "Return", lines: ["[S G] [P S'] [R N] | S' S S | [S G] [P S'] [R N] | S' S S", "D [P m] [G R] | P [m G] [R S] | [R G] P, N, | S - -"] },
    ],
    refs: [yt("Bach minuet BWV Anh 116 violin")],
  },
  {
    id: "song-brahms-lullaby", title: "Lullaby (Wiegenlied)", composer: "Johannes Brahms, Op. 49 No. 4 (1868)",
    category: "Western classical", taal: "dadra", meter: 3, bpm: 66, sa: "D4", difficulty: 2, status: "full",
    about: "Written in E♭; here in D so it sits in first position. Rock gently in 3/4 — the eighth-note pickups [G G] lead into each phrase.",
    sections: [
      { name: "A", lines: ["_ _ [G G] | P [- G] G | P _ [G P] | S' N [- D] | D P [R G]", "m R [R G] | m _ [R m] | [N D] P N | S' _ [S S]"] },
      { name: "B", lines: ["S' - [D m] | P - [G S] | m P D | P - [S S]", "S' - [D m] | P - [G S] | m G R | S - -"] },
    ],
    refs: [yt("brahms lullaby violin")],
  },
  {
    id: "song-mountain-king", title: "In the Hall of the Mountain King", composer: "Edvard Grieg, Peer Gynt (1875)",
    category: "Western classical", taal: "keherwa", meter: 4, bpm: 92, sa: "B4", difficulty: 3, status: "excerpt",
    about: "B minor with a creepy chromatic twist: M (E♯) then m and r (E, C). Grieg's trick is to repeat it faster and louder — use this as a speed ladder: +4 BPM each time it's clean.",
    sections: [
      { name: "Theme", lines: ["[S R] [g m] [P g] P | [M R] M [m r] m | [S R] [g m] [P g] [P S'] | [n P] [g P] n _"] },
      { name: "Answer", lines: ["[P, D,] [N, S] [R N,] R | [g N,] g [R N,] R | [P, D,] [N, S] [R N,] R | [g N,] g R _"] },
      { name: "Theme", lines: ["[S R] [g m] [P g] P | [M R] M [m r] m | [S R] [g m] [P g] [P S'] | [n P] [g P] n _"] },
    ],
    refs: [yt("hall of the mountain king violin")],
  },
  {
    id: "song-nachtmusik", title: "Eine kleine Nachtmusik (opening)", composer: "W. A. Mozart, K. 525 (1787)",
    category: "Western classical", taal: "keherwa", meter: 4, bpm: 120, sa: "G4", difficulty: 2, status: "excerpt",
    about: "The famous rising 'rocket' opening of the first theme. The rests are as important as the notes — stop the bow crisply on the string.",
    sections: [{ name: "Opening", lines: ["S [_ P,] S [_ P,] | [S P,] [S G] P _ | m [_ R] m [_ R] | [m R] [N, R] P, _"] }],
    refs: [yt("eine kleine nachtmusik violin opening")],
  },

  // ---------------- original raag compositions (written for this app) ----------------
  {
    id: "song-yaman-teentaal", title: "Yaman practice bandish", composer: "Original practice composition",
    category: "Raag composition", raag: "yaman", taal: "teentaal", meter: 4, bpm: 80, difficulty: 2, status: "full", accompaniment: "tabla",
    about: "A simple sthayi–antara in Yaman, written to practise its typical movements: N, R G and M D N S'.",
    sections: [
      { name: "Sthayi", lines: ["N, R G - | R G M P | M G R G | R S - -", "N, R G M | D N S' - | N D P M | G R S -"] },
      { name: "Antara", lines: ["G M D N | S' - S' - | N R' S' N | D P M P", "G M D N | S' R' G' R' | S' N D P | M G R S"] },
    ],
  },
  {
    id: "song-bhoopali-teentaal", title: "Bhoopali practice bandish", composer: "Original practice composition",
    category: "Raag composition", raag: "bhoopali", taal: "teentaal", meter: 4, bpm: 84, difficulty: 2, status: "full", accompaniment: "tabla",
    about: "Pentatonic Bhoopali, built on G–P and D–S' leaps.",
    sections: [
      { name: "Sthayi", lines: ["S R G - | G R G P | D P G R | S R S -", "G P D S' | D P G P | G R S D, | S - - -"] },
      { name: "Antara", lines: ["G P D S' | S' - S' - | D S' R' S' | D P G P", "G P D S' | R' G' R' S' | D P G R | S R S -"] },
    ],
  },
  {
    id: "song-bhairav-teentaal", title: "Bhairav morning bandish", composer: "Original practice composition",
    category: "Raag composition", raag: "bhairav", taal: "teentaal", meter: 4, bpm: 72, difficulty: 3, status: "full", accompaniment: "tabla",
    about: "Slow and serious; komal r and d lean toward their neighbours.",
    sections: [
      { name: "Sthayi", lines: ["S r G m | P - d - | P m G r | S - - -", "G m d N | S' - S' - | N d P m | G r S -"] },
      { name: "Antara", lines: ["m P d N | S' r' S' N | d - P - | m G r S"] },
    ],
  },
  {
    id: "song-malkauns-jhaptaal", title: "Malkauns in Jhaptaal", composer: "Original practice composition",
    category: "Raag composition", raag: "malkauns", taal: "jhaptaal", bpm: 76, difficulty: 3, status: "full", accompaniment: "tabla",
    about: "Jhaptaal's 2-3-2-3 vibhags give this late-night raag a lilting walk.",
    sections: [
      { name: "Sthayi", lines: ["g m | d - n | d m | g - S", "n, S | g m d | n S' | n d m"] },
      { name: "Antara", lines: ["d n | S' - S' | n d | m g S", "g m | d n S' | n d | m g S"] },
    ],
  },
  {
    id: "song-kafi-dadra", title: "Kafi folk tune", composer: "Original practice composition",
    category: "Raag composition", raag: "kafi", taal: "dadra", meter: 3, bpm: 110, difficulty: 2, status: "full", accompaniment: "tabla",
    about: "A light, swinging tune in Kafi — the mood of Holi songs.",
    sections: [
      { name: "Mukhda", lines: ["S R g | m P - | P D n | P - -", "n D P | m g R | g R S | n, S -"] },
      { name: "Antara", lines: ["m P D | n S' - | n D P | m g R", "g m P | m g R | S R g | R S -"] },
    ],
  },
  {
    id: "song-khamaj-keherwa", title: "Khamaj light melody", composer: "Original practice composition",
    category: "Raag composition", raag: "khamaj", taal: "keherwa", meter: 4, bpm: 96, difficulty: 2, status: "full", accompaniment: "tabla",
    about: "Shuddha Ni going up, komal ni coming down — Khamaj's signature.",
    sections: [{ name: "Melody", lines: ["S G m P | D N S' -", "S' n D P | m G R S", "G m P D | n D P m", "G - R S | n, D, S -"] }],
  },
  {
    id: "song-durga-keherwa", title: "Durga melody", composer: "Original practice composition",
    category: "Raag composition", raag: "durga", taal: "keherwa", meter: 4, bpm: 92, difficulty: 2, status: "full", accompaniment: "tabla",
    about: "Durga's five swaras S R m P D — no Ga, no Ni.",
    sections: [{ name: "Melody", lines: ["S R m P | D - P m", "R m P D | S' - - -", "S' D P m | P D m R", "m R S D, | S - - -"] }],
  },
  {
    id: "song-bageshri-teentaal", title: "Bageshri night bandish", composer: "Original practice composition",
    category: "Raag composition", raag: "bageshri", taal: "teentaal", meter: 4, bpm: 72, difficulty: 3, status: "full", accompaniment: "tabla",
    about: "Ma is home here. The sthayi rises from mandra n, D, to Ma; Pa is left out entirely, as many singers do in Bageshri.",
    sections: [
      { name: "Sthayi", lines: ["S - n, D, | S m g m | D - n D | m g R S", "g m D n | S' - n D | m - g m | g R S -"] },
      { name: "Antara", lines: ["m D n S' | S' - S' - | n S' R' S' | n D m -", "g m D n | S' g' R' S' | n D m g | m g R S"] },
    ],
  },
  {
    id: "song-desh-rupak", title: "Desh in Rupak", composer: "Original practice composition",
    category: "Raag composition", raag: "desh", taal: "rupak", bpm: 84, difficulty: 3, status: "full", accompaniment: "tabla",
    about: "Rupak's 3-2-2 cycle begins on khali (0). Desh climbs R m P N S' and comes down with komal n — and R G N, S is its signature close.",
    sections: [
      { name: "Sthayi", lines: ["S R m | P - | N S' | n D P | m G | R -", "R m P | n D | P m | G R G | N, S | - -"] },
      { name: "Antara", lines: ["m P N | S' R' | S' - | n D P | m G | R -", "R m P | N S' | n D | P m G | R G | S -"] },
    ],
  },
  {
    id: "song-bhimpalasi-ektaal", title: "Bhimpalasi in Ektaal", composer: "Original practice composition",
    category: "Raag composition", raag: "bhimpalasi", taal: "ektaal", bpm: 66, difficulty: 3, status: "full", accompaniment: "tabla",
    about: "An afternoon raag: Re and Dha are skipped going up (n, S g m P n S') but used coming down. Twelve-beat Ektaal, two beats per vibhag.",
    sections: [
      { name: "Sthayi", lines: ["n, S | g m | P - | m P | g m | g R", "S - | g m | P n | D P | m g | R S"] },
      { name: "Antara", lines: ["m P | n S' | S' - | n S' | g' R' | S' -", "n D | P m | P n | D P | m g | R S"] },
    ],
  },
  {
    id: "song-hamsadhwani-teentaal", title: "Hamsadhwani drut", composer: "Original practice composition",
    category: "Raag composition", raag: "hamsadhwani", taal: "teentaal", meter: 4, bpm: 120, difficulty: 3, status: "full", accompaniment: "tabla",
    about: "Five bright swaras — S R G P N — at a quick tempo. With no Ma and no Dha, the jumps G–P and P–N are where intonation slips.",
    sections: [
      { name: "Sthayi", lines: ["G R S N, | P, N, S R | G - P G | R S - -", "G P N S' | R' S' N P | G R G P | R S - -"] },
      { name: "Antara", lines: ["G P N S' | S' - S' - | N R' S' N | P - G -", "P N S' R' | G' R' S' N | P N P G | R - S -"] },
    ],
  },
  {
    id: "song-bihag-teentaal", title: "Bihag bandish", composer: "Original practice composition",
    category: "Raag composition", raag: "bihag", taal: "teentaal", meter: 4, bpm: 76, difficulty: 3, status: "full", accompaniment: "tabla",
    about: "Built on Bihag's pakad P M P G m G: tivra Ma only as a quick touch between the two Pa's, shuddha Ma everywhere else.",
    sections: [
      { name: "Sthayi", lines: ["N, S G m | P - M P | G m G - | R S - -", "G m P N | S' - N D | P M P G | m G R S"] },
      { name: "Antara", lines: ["G m P N | S' - S' - | N S' G' R' | S' N D P", "P M P G | m G R S | N, S G m | G R S -"] },
    ],
  },
  {
    id: "song-todi-teentaal", title: "Todi morning bandish", composer: "Original practice composition",
    category: "Raag composition", raag: "todi", taal: "teentaal", meter: 4, bpm: 64, difficulty: 4, status: "full", accompaniment: "tabla",
    about: "One of the hardest raags to play in tune: komal r and g sit very low, tivra M high. Pa appears only on the way down.",
    sections: [
      { name: "Sthayi", lines: ["S r g - | r g r S | d, N, S r | g - - -", "r g M d | N d M g | M g r g | r S - -"] },
      { name: "Antara", lines: ["M d N S' | S' - S' - | N S' r' S' | N d M -", "g M d N | S' r' g' r' | S' N d P | M g r S"] },
    ],
  },
  {
    id: "song-asavari-jhaptaal", title: "Asavari in Jhaptaal", composer: "Original practice composition",
    category: "Raag composition", raag: "asavari", taal: "jhaptaal", bpm: 72, difficulty: 3, status: "full", accompaniment: "tabla",
    about: "Going up, Ga and Ni are skipped (S R m P d S'); the pakad m P d m P g R S closes the antara.",
    sections: [
      { name: "Sthayi", lines: ["S R | m - P | d - | P m P", "n d | P m g | R - | S - -"] },
      { name: "Antara", lines: ["m P | d S' - | S' R' | n d P", "m P | d m P | g - | R S -"] },
    ],
  },
  {
    id: "song-bilawal-keherwa", title: "Bilawal morning song", composer: "Original practice composition",
    category: "Raag composition", raag: "bilawal", taal: "keherwa", meter: 4, bpm: 96, difficulty: 2, status: "full", accompaniment: "tabla",
    about: "All seven shuddha swaras — the major scale — but phrased the Indian way, with G R G P and D N S' turns.",
    sections: [
      { name: "Sthayi", lines: ["S - G R | G P m G | R - G m | G R S -", "G m P D | N S' N D | P m G m | G R S -"] },
      { name: "Antara", lines: ["P D N S' | S' - S' - | R' S' N D | P - P -", "G m P D | N S' R' S' | N D P m | G R S -"] },
    ],
  },
  {
    id: "song-darbari-ektaal", title: "Darbari, slow Ektaal", composer: "Original practice composition",
    category: "Raag composition", raag: "darbari", taal: "ektaal", bpm: 48, difficulty: 4, status: "full", accompaniment: "tabla",
    about: "Slow and heavy, mostly in the lower octave. Hold g and d long and let them sway (andolan) — g - m R S is the phrase that says 'Darbari'.",
    sections: [
      { name: "Sthayi", lines: ["S R | n, S | d, n, | P, - | m, P, | n, S", "R - | g - | m R | S - | R n, | S -"] },
      { name: "Antara", lines: ["m P | d - | n P | m P | g - | m R", "m P | n S' | d - | n P | g m | R S"] },
    ],
  },
];

// Film-song cards: no built-in notation (add your own in the app — tap
// "Add notation"). BPM/key from songbpm.com + tunebat.com (both Spotify-
// derived, checked to agree); raag attributions from chandrakantha.com
// (David Courtney) cross-checked with Wikipedia's list. Verified 2026-11-17.
const CK = "https://chandrakantha.com/music-and-dance/film-and-pop/film-songs-rags/";
const film = (o) => ({ status: "none", difficulty: 3, sections: [], ...o });

// Advanced content packs add their own songs (original compositions / public domain only).
export const SONGS = [...BASE_SONGS, ...W.SONGS, ...H.SONGS];

export const FILM_SONGS = [
  // ---- raag-based classics ----
  film({ id: "film-man-tarpat", title: "Man Tarpat Hari Darshan Ko Aaj", composer: "Naushad · Baiju Bawra (1952)", category: "Raag-based film song", raag: "malkauns", difficulty: 4,
    about: "Widely held to be a model of Raag Malkauns. Learn the Malkauns aroh-avroh first.",
    refs: [{ title: "Malkauns film songs — chandrakantha.com", url: `${CK}film-songs-rag-malkauns/`, kind: "web" }, yt("Man Tarpat Hari Darshan Ko Aaj violin")] }),
  film({ id: "film-o-duniya", title: "O Duniya Ke Rakhwale", composer: "Naushad · Baiju Bawra (1952)", category: "Raag-based film song", raag: "darbari", difficulty: 4,
    about: "Darbari Kanada — slow, grave, with the famous andolit komal Ga.",
    refs: [{ title: "Darbari Kanada film songs — chandrakantha.com", url: `${CK}film-songs-in-rag-darbari-kanada-n-r/`, kind: "web" }, yt("O Duniya Ke Rakhwale violin")] }),
  film({ id: "film-man-re", title: "Man Re Tu Kahe Na Dheer Dhare", composer: "Roshan · Chitralekha (1964)", category: "Raag-based film song", raag: "yaman", difficulty: 3,
    about: "Yaman Kalyan: Yaman's tivra Ma plus a touch of shuddha Ma — the varjit check will flag those m's, and that's expected.",
    refs: [{ title: "Kalyan film songs — chandrakantha.com", url: `${CK}film-songs-in-rag-kalyan-k-r/`, kind: "web" }, yt("Man Re Tu Kahe Na Dheer Dhare violin")] }),
  film({ id: "film-jab-deep", title: "Jab Deep Jale Aana", composer: "Ravindra Jain · Chitchor (1976)", category: "Raag-based film song", raag: "yaman", difficulty: 3,
    about: "Usually listed as Yaman; chandrakantha.com hears Yaman Kalyan (with shuddha Ma too).",
    refs: [{ title: "Kalyan film songs — chandrakantha.com", url: `${CK}film-songs-in-rag-kalyan-i/`, kind: "web" }, yt("Jab Deep Jale Aana violin")] }),
  film({ id: "film-ansu-bhari", title: "Ansu Bhari Hai Ye Jivan Ki Rahe", composer: "Parvarish (1958)", category: "Raag-based film song", raag: "yaman", difficulty: 3,
    about: "Called 'a good example of Yaman' by chandrakantha.com.",
    refs: [{ title: "Yaman film songs — chandrakantha.com", url: `${CK}film-songs-in-rag-kalyan/`, kind: "web" }, yt("Ansu Bhari Hai Ye Jivan Ki Rahe")] }),
  film({ id: "film-jyoti-kalash", title: "Jyoti Kalash Chhalke", composer: "Sudhir Phadke · Bhabhi Ki Chudiyan (1961)", category: "Raag-based film song", raag: "bhoopali", difficulty: 3,
    about: "Opinion is divided between Bhoopali and Deshkar — the same five swaras, different emphasis.",
    refs: [{ title: "Bhupali film songs — chandrakantha.com", url: `${CK}bhupali/`, kind: "web" }, yt("Jyoti Kalash Chhalke violin")] }),
  film({ id: "film-pankh-hote", title: "Pankh Hote To Ud Aati Re", composer: "Ramlal · Sehra (1963)", category: "Raag-based film song", raag: "bhoopali", difficulty: 3,
    about: "'Really a pretty good example' of Bhupali (chandrakantha.com).",
    refs: [{ title: "Bhupali film songs — chandrakantha.com", url: `${CK}film-songs-in-rag-bhupali-k-z/`, kind: "web" }, yt("Pankh Hote To Ud Aati Re violin")] }),
  film({ id: "film-babul-mora", title: "Babul Mora Naihar Chhooto Jaye", composer: "K. L. Saigal · Street Singer (1938)", category: "Raag-based film song", raag: "bhairavi", difficulty: 3,
    about: "'An excellent example of Bhairavi!' — chandrakantha.com.",
    refs: [{ title: "Bhairavi film songs — chandrakantha.com", url: `${CK}film-songs-in-rag-bhairavi-b/`, kind: "web" }, yt("Babul Mora Naihar Chhooto Jaye violin")] }),
  film({ id: "film-radha-na-bole", title: "Radha Na Bole Na Bole", composer: "C. Ramchandra · Azaad (1955)", category: "Raag-based film song", raag: "bageshri", difficulty: 3,
    about: "A 'pretty good example' of Bageshri.",
    refs: [{ title: "Bageshri film songs — chandrakantha.com", url: `${CK}film-songs-in-bageshri-j-z/`, kind: "web" }, yt("Radha Na Bole Na Bole")] }),
  film({ id: "film-kaali-ghodi", title: "Kaali Ghodi Dwar Khadi", composer: "Chashme Buddoor (1981)", category: "Raag-based film song", raag: "kafi", difficulty: 2,
    about: "'A very good example of Kafi' — light and playful.",
    refs: [{ title: "Kafi film songs — chandrakantha.com", url: `${CK}kafi/`, kind: "web" }, yt("Kaali Ghodi Dwar Khadi")] }),
  film({ id: "film-dil-ne-kaha", title: "Dil Ne Kaha Chupke Se", composer: "R. D. Burman · 1942: A Love Story (1994)", category: "Raag-based film song", raag: "desh", difficulty: 3,
    about: "A 'pretty good example of Desh'.",
    refs: [{ title: "Desh film songs — chandrakantha.com", url: `${CK}desh-2/`, kind: "web" }, yt("Dil Ne Kaha Chupke Se violin")] }),
  film({ id: "film-jaago-mohan", title: "Jaago Mohan Pyare", composer: "Salil Chowdhury · Jagte Raho (1956)", category: "Raag-based film song", raag: "bhairav", difficulty: 3,
    about: "A dawn song in Bhairav.",
    refs: [{ title: "Bhairav film songs — chandrakantha.com", url: `${CK}bhairav/`, kind: "web" }, yt("Jaago Mohan Pyare")] }),
  film({ id: "film-chanda-re", title: "Chanda Re Mori Patiya", composer: "Banjaarin (1960)", category: "Raag-based film song", raag: "durga", difficulty: 3,
    about: "Listed under Durga (Bilawal thaat) by both chandrakantha.com and Wikipedia.",
    refs: [{ title: "Durga film songs — chandrakantha.com", url: `${CK}film-songs-rag-durga/`, kind: "web" }, yt("Chanda Re Mori Patiya")] }),

  // ---- modern Bollywood violin favourites (tempo & key verified) ----
  film({ id: "bw-tum-hi-ho", title: "Tum Hi Ho", composer: "Mithoon · Aashiqui 2 (2013)", category: "Bollywood", taal: "keherwa", bpm: 94, key: "F minor", sa: "F4", difficulty: 3,
    refs: [{ title: "songbpm.com — 94 BPM, F minor", url: "https://songbpm.com/@arijit-singh/tum-hi-ho", kind: "web" }, yt("Tum Hi Ho violin tutorial sargam")] }),
  film({ id: "bw-kesariya", title: "Kesariya", composer: "Pritam · Brahmāstra (2022)", category: "Bollywood", taal: "keherwa", bpm: 94, key: "C major", sa: "C4", difficulty: 2,
    refs: [{ title: "songbpm.com — 94 BPM, C major", url: "https://songbpm.com/@pritam/kesariya-from-brahmastra-auHbcTRXSi", kind: "web" }, yt("Kesariya violin tutorial sargam")] }),
  film({ id: "bw-tujhe-dekha", title: "Tujhe Dekha To", composer: "Jatin–Lalit · DDLJ (1995)", category: "Bollywood", taal: "keherwa", bpm: 97, key: "E minor", sa: "E4", difficulty: 3,
    refs: [{ title: "songbpm.com — 97 BPM, E minor", url: "https://songbpm.com/@lata-mangeshkar/tujhe-dekha-to-twz1q", kind: "web" }, yt("Tujhe Dekha To violin tutorial")] }),
  film({ id: "bw-pehla-nasha", title: "Pehla Nasha", composer: "Jatin–Lalit · Jo Jeeta Wohi Sikandar (1992)", category: "Bollywood", taal: "keherwa", bpm: 76, key: "F major", sa: "F4", difficulty: 2,
    bpmNote: "Listed at 152 BPM — that's double-time; the felt pulse is ~76.",
    refs: [{ title: "songbpm.com — 152 BPM (double-time), F major", url: "https://songbpm.com/@udit-narayan/pehla-nasha-r3kym", kind: "web" }, yt("Pehla Nasha violin tutorial")] }),
  film({ id: "bw-kal-ho-naa-ho", title: "Kal Ho Naa Ho", composer: "Shankar–Ehsaan–Loy (2003)", category: "Bollywood", taal: "keherwa", bpm: 82, key: "C major", sa: "C4", difficulty: 3,
    bpmNote: "The sad version is 78 BPM in B♭ major.",
    refs: [{ title: "songbpm.com — 82 BPM, C major", url: "https://songbpm.com/@shankar-ehsaan-loy/kal-ho-naa-ho", kind: "web" }, yt("Kal Ho Naa Ho violin tutorial")] }),
  film({ id: "bw-lag-ja-gale", title: "Lag Ja Gale", composer: "Madan Mohan · Woh Kaun Thi? (1964)", category: "Bollywood", taal: "dadra", bpm: 132, key: "A♭ major", sa: "Ab4", difficulty: 3,
    bpmNote: "132 BPM in 3/4 — the felt swing is slower than the number suggests.",
    refs: [{ title: "songbpm.com — 132 BPM, A♭ major", url: "https://songbpm.com/@lata-mangeshkar/lag-ja-gale-se-phir-hvqat", kind: "web" }, yt("Lag Ja Gale violin")] }),
  film({ id: "bw-channa-mereya", title: "Channa Mereya", composer: "Pritam · Ae Dil Hai Mushkil (2016)", category: "Bollywood", taal: "keherwa", bpm: 90, key: "A minor", sa: "A3", difficulty: 3,
    refs: [{ title: "songbpm.com — 90 BPM, A minor", url: "https://songbpm.com/@pritam/channa-mereya-from-ae-dil-hai-mushkil", kind: "web" }, yt("Channa Mereya violin tutorial")] }),
  film({ id: "bw-agar-tum", title: "Agar Tum Saath Ho", composer: "A. R. Rahman · Tamasha (2015)", category: "Bollywood", taal: "keherwa", bpm: 123, key: "E♭ major", sa: "Eb4", difficulty: 3,
    bpmNote: "Listed at 123 BPM; it feels slow, so the felt pulse may be ~61 (unconfirmed).",
    refs: [{ title: "songbpm.com — 123 BPM, E♭ major", url: "https://songbpm.com/@alka-yagnik/agar-tum-saath-ho-from-tamasha", kind: "web" }, yt("Agar Tum Saath Ho violin tutorial")] }),
  film({ id: "bw-raabta", title: "Raabta", composer: "Pritam · Agent Vinod (2012)", category: "Bollywood", taal: "keherwa", bpm: 118, key: "C major", sa: "C4", difficulty: 3,
    bpmNote: "Not the 2017 'Raabta' title track (F major, 114).",
    refs: [{ title: "songbpm.com — 118 BPM, C major", url: "https://songbpm.com/@arijit-singh/raabta", kind: "web" }, yt("Raabta Agent Vinod violin")] }),
  film({ id: "bw-tera-ban-jaunga", title: "Tera Ban Jaunga", composer: "Akhil Sachdeva · Kabir Singh (2019)", category: "Bollywood", taal: "keherwa", bpm: 94, key: "B major", sa: "B3", difficulty: 3,
    refs: [{ title: "songbpm.com — 94 BPM, B major", url: "https://songbpm.com/@akhil-sachdeva/tera-ban-jaunga-from-kabir-singh", kind: "web" }, yt("Tera Ban Jaunga violin tutorial")] }),
];

export const allBuiltInSongs = () => [...SONGS, ...FILM_SONGS];
