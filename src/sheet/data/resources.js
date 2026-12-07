// Curated external resources. Every URL below was fetched and checked to be
// the right page on 2026-11-17 (see the research notes in docs/PLAN-violin-sheet.md).
// The second batch (études, libraries, ear training, practice, more raag
// references) was fetched the same day: HTTP 200 + page title matched.

import { link } from "./links.js";

const CK = "https://chandrakantha.com/music-and-dance/film-and-pop/film-songs-rags/";

export const RESOURCE_GROUPS = [
  {
    id: "teachers", title: "Violin teachers on YouTube", icon: "video",
    items: [
      link("Violinspiration — Julia Termeer (adult beginners)", "https://www.youtube.com/@Violinspiration", "video"),
      link("Violin Lounge — Zlata Brouwer", "https://www.youtube.com/@violinlounge", "video"),
      link("professorV — Todd Ehle (violin method)", "https://www.youtube.com/@professorV", "video"),
      link("Violin Lab — Beth Blackerby", "https://www.youtube.com/@violinlab", "video"),
      link("Fiddlerman — Pierre Holstein", "https://www.youtube.com/@1stfiddlerman", "video"),
      link("Red Desert Violin", "https://www.youtube.com/@RedDesertViolin", "video"),
      link("Violin Masterclass — Kurt Sassmannshaus (free technique videos)", "https://www.youtube.com/@ViolinMasterclass", "video"),
      link("ViolinMasterclass.com — the same lessons, organised by topic", "https://www.violinmasterclass.com/"),
      link("Nathan Cole (LA Phil) — articles & videos on practising", "https://natesviolin.com/"),
      link("TwoSetViolin — for fun and motivation", "https://www.youtube.com/@TwoSetViolin", "video"),
    ],
  },
  {
    id: "indian", title: "Indian classical violin", icon: "video",
    items: [
      link("TheSingingViolin — Kala Ramnath (raag lessons, Indian violin technique)", "https://www.youtube.com/@thesingingviolin", "video"),
      link("Learn Raag Yaman, Episode 1 (gayaki style)", "https://www.youtube.com/watch?v=3LuSFB1Pnic", "video"),
      link("Violin with Chinmay — alankar series (Hindi)", "https://www.youtube.com/@violinwithchinmay749", "video"),
      link("Music Tutorials with Manoranjan — thaat-wise violin (Hindi)", "https://www.youtube.com/@musictutorialswithmanoranj7952", "video"),
    ],
  },
  {
    id: "theory", title: "Reading music & theory", icon: "book",
    items: [
      link("musictheory.net — all lessons", "https://www.musictheory.net/lessons"),
      link("The staff, clefs & ledger lines", "https://www.musictheory.net/lessons/10"),
      link("Note duration", "https://www.musictheory.net/lessons/11"),
      link("Measures & time signature", "https://www.musictheory.net/lessons/12"),
      link("Key signatures", "https://www.musictheory.net/lessons/24"),
      link("Note identification trainer", "https://www.musictheory.net/exercises/note"),
      link("Key signature trainer", "https://www.musictheory.net/exercises/keysig"),
      link("Musicca — treble clef exercises", "https://www.musicca.com/treble-clef-exercises"),
      link("teoria.com — reading music tutorial", "https://www.teoria.com/en/tutorials/reading/"),
      link("Open Music Theory — free online textbook", "https://viva.pressbooks.pub/openmusictheory/", "book"),
    ],
  },
  {
    id: "scores", title: "Free scores (IMSLP)", icon: "score",
    items: [
      link("Wohlfahrt 60 Studies Op.45", "https://imslp.org/wiki/60_Studies_for_the_Violin,_Op.45_(Wohlfahrt,_Franz)", "score"),
      link("Kayser 36 Studies Op.20", "https://imslp.org/wiki/36_Violin_Studies,_Op.20_(Kayser,_Heinrich_Ernst)", "score"),
      link("Ševčík Op.1", "https://imslp.org/wiki/School_of_Violin_Technique,_Op.1_(%C5%A0ev%C4%8D%C3%ADk,_Otakar)", "score"),
      link("Schradieck School of Violin Technics", "https://imslp.org/wiki/School_of_Violin_Technics_(Schradieck,_Henry)", "score"),
      link("Kreutzer Études ou caprices", "https://imslp.org/wiki/%C3%89tudes_ou_caprices_(Kreutzer,_Rodolphe)", "score"),
      link("Bach Sonatas & Partitas BWV 1001–1006", "https://imslp.org/wiki/6_Violin_Sonatas_and_Partitas,_BWV_1001-1006_(Bach,_Johann_Sebastian)", "score"),
      link("Ševčík Op.8 — changes of position (shifting)", "https://imslp.org/wiki/Changes_of_Position_and_Preparatory_Scale_Studies,_Op.8_(%C5%A0ev%C4%8D%C3%ADk,_Otakar)", "score"),
      link("Ševčík Op.9 — preparatory double stops", "https://imslp.org/wiki/Preparatory_Exercises_in_Double-Stopping,_Op.9_(%C5%A0ev%C4%8D%C3%ADk,_Otakar)", "score"),
      link("Mazas Études Op.36", "https://imslp.org/wiki/Etudes,_Op.36_(Mazas,_Jacques_F%C3%A9r%C3%A9ol)", "score"),
      link("Dont 24 Preparatory Exercises Op.37", "https://imslp.org/wiki/24_Preparatory_Exercises,_Op.37_(Dont,_Jakob)", "score"),
      link("Rode 24 Caprices Op.22", "https://imslp.org/wiki/24_Caprices_for_Solo_Violin,_Op.22_(Rode,_Pierre)", "score"),
      link("Minuet in G, BWV Anh.116", "https://imslp.org/wiki/Minuet_in_G_major,_BWV_Anh.116_(Bach,_Johann_Sebastian)", "score"),
      link("Musette in D, BWV Anh.126", "https://imslp.org/wiki/Musette_in_D_major,_BWV_Anh.126_(Bach,_Johann_Sebastian)", "score"),
      link("Minuet in G, BWV Anh.114 (Pezold)", "https://imslp.org/wiki/Minuet_in_G_major,_BWV_Anh.114_(Pezold,_Christian)", "score"),
      link("Pachelbel — Canon and Gigue P.37", "https://imslp.org/wiki/Canon_and_Gigue_in_D_major,_P.37_(Pachelbel,_Johann)", "score"),
      link("Beethoven — Für Elise WoO 59", "https://imslp.org/wiki/F%C3%BCr_Elise,_WoO_59_(Beethoven,_Ludwig_van)", "score"),
    ],
  },
  {
    id: "raags", title: "Raag references", icon: "book",
    items: [
      link("Film songs by raag — chandrakantha.com (David Courtney)", CK),
      link("List of film songs based on ragas — Wikipedia", "https://en.wikipedia.org/wiki/List_of_film_songs_based_on_ragas"),
      link("Raag Durga — tanarang.com", "https://tanarang.com/?p=831"),
      link("SwarGanga — raag database (aroh, avroh, pakad, bandish)", "https://www.swarganga.org/raags"),
      link("ITC Sangeet Research Academy — raag & thaat articles", "https://www.itcsra.org/"),
      link("Rajan Parrikar Music Archive — essays on raags with recordings", "https://www.parrikar.org/hindustani/"),
      link("Raag Hindustani — raag lessons and notations", "https://raag-hindustani.com/"),
      link("Raag Bhimpalasi — Wikipedia", "https://en.wikipedia.org/wiki/Bhimpalasi"),
      link("Raag Hamsadhwani — Wikipedia", "https://en.wikipedia.org/wiki/Hamsadhvani"),
      link("Raag Bihag — Wikipedia", "https://en.wikipedia.org/wiki/Bihag"),
    ],
  },
  {
    id: "library", title: "Public-domain sheet music", icon: "score",
    items: [
      link("Mutopia Project — free engraved scores (PDF + LilyPond)", "https://www.mutopiaproject.org/", "score"),
      link("Mutopia — everything for violin", "https://www.mutopiaproject.org/cgibin/make-table.cgi?Instrument=Violin", "score"),
      link("Mutopia — Bach minuets Anh.114–116 arranged for violins", "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1619", "score"),
      link("IMSLP — works for solo violin", "https://imslp.org/wiki/Category:For_violin", "score"),
      link("IMSLP — every score featuring the violin", "https://imslp.org/wiki/Category:Scores_featuring_the_violin", "score"),
    ],
  },
  {
    id: "ear", title: "Ear training", icon: "headphones",
    items: [
      link("musictheory.net — interval ear training", "https://www.musictheory.net/exercises/ear-interval"),
      link("musictheory.net — note ear training", "https://www.musictheory.net/exercises/ear-note"),
      link("teoria.com — interval ear training", "https://www.teoria.com/en/exercises/ie.php"),
      link("teoria.com — all exercises (chords, scales, rhythm dictation)", "https://www.teoria.com/en/exercises/"),
      link("ToneDear — free ear-training drills", "https://tonedear.com/"),
      link("Online tone generator — any pitch as a steady drone", "https://www.szynalski.com/tone-generator/"),
    ],
  },
  {
    id: "practice", title: "How to practise", icon: "target",
    items: [
      link("Bulletproof Musician — the science of practice (Noa Kageyama)", "https://bulletproofmusician.com/blog/"),
      link("How many hours a day should you practise?", "https://bulletproofmusician.com/how-many-hours-a-day-should-you-practice/"),
      link("Nathan Cole — practice articles & videos", "https://natesviolin.com/"),
    ],
  },
];

export const SCORE_LINKS = {
  "song-minuet-g": link("Original score — IMSLP", "https://imslp.org/wiki/Minuet_in_G_major,_BWV_Anh.114_(Pezold,_Christian)", "score"),
  "song-canon-d": link("Full score — IMSLP", "https://imslp.org/wiki/Canon_and_Gigue_in_D_major,_P.37_(Pachelbel,_Johann)", "score"),
  "song-fur-elise": link("Original piano score — IMSLP", "https://imslp.org/wiki/F%C3%BCr_Elise,_WoO_59_(Beethoven,_Ludwig_van)", "score"),
  "song-minuet-116": link("Original score — IMSLP", "https://imslp.org/wiki/Minuet_in_G_major,_BWV_Anh.116_(Bach,_Johann_Sebastian)", "score"),
  // Folk tunes: the melody notated in each Wikipedia article is the source these were checked against.
  "song-lightly-row": link("Melody & history — Wikipedia (German)", "https://de.wikipedia.org/wiki/H%C3%A4nschen_klein", "score"),
  "song-wind": link("Melody & history — Wikipedia (German)", "https://de.wikipedia.org/wiki/Fuchs,_du_hast_die_Gans_gestohlen", "score"),
  "song-kinderlein": link("Melody & history — Wikipedia (German)", "https://de.wikipedia.org/wiki/Ihr_Kinderlein,_kommet", "score"),
  "song-may-song": link("Melody & history — Wikipedia (German)", "https://de.wikipedia.org/wiki/Alle_V%C3%B6gel_sind_schon_da", "score"),
  "song-frere-jacques": link("Melody & history — Wikipedia", "https://en.wikipedia.org/wiki/Fr%C3%A8re_Jacques", "score"),
  "song-auld-lang-syne": link("Melody & history — Wikipedia", "https://en.wikipedia.org/wiki/Auld_Lang_Syne", "score"),
  "song-amazing-grace": link("Melody & history — Wikipedia", "https://en.wikipedia.org/wiki/Amazing_Grace", "score"),
  "song-silent-night": link("Melody & history — Wikipedia", "https://en.wikipedia.org/wiki/Silent_Night", "score"),
  "song-londonderry": link("Melody & history — Wikipedia", "https://en.wikipedia.org/wiki/Londonderry_Air", "score"),
  "song-brahms-lullaby": link("Melody — Wikipedia (German, 'Guten Abend, gut' Nacht')", "https://de.wikipedia.org/wiki/Guten_Abend,_gut%E2%80%99_Nacht", "score"),
  "song-mountain-king": link("Theme & history — Wikipedia", "https://en.wikipedia.org/wiki/In_the_Hall_of_the_Mountain_King", "score"),
  "song-nachtmusik": link("Themes & history — Wikipedia", "https://en.wikipedia.org/wiki/Eine_kleine_Nachtmusik", "score"),
};

export const CK_URL = CK;
