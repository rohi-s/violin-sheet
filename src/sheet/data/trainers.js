// Trainer catalogue and note-reader sets — plain data, so pages that only need
// names (Today, Search, lesson readiness) don't load the trainers themselves.

export const TRAINERS = [
  { id: "notes", title: "Note reader", emoji: "🎼", hue: 32, blurb: "Name notes on the staff — as letters, as sargam, by tapping the fingerboard, or by playing them (the mic checks). 60-second sprints." },
  { id: "rhythm", title: "Rhythm tapper", emoji: "🥁", hue: 200, blurb: "Read a rhythm, tap it on the pad. Scored on your note-to-note timing, not on lag." },
  { id: "sight", title: "Sight-reading", emoji: "👀", hue: 150, blurb: "A fresh melody in your key and range every time. Read it, play it — the mic can mark every note." },
  { id: "swara", title: "Swara ear", emoji: "👂", hue: 280, blurb: "A swara sounds over a steady Sa (your home note) — name it, find it on the fingerboard, or play it on your violin. From S R G P to raags and phrases." },
  { id: "intervals", title: "Intervals", emoji: "↕️", hue: 340, blurb: "Hear two notes — name the distance (M3 = Sa→Ga), find it on the fingerboard, or play it back." },
  { id: "keys", title: "Key signatures", emoji: "♯", hue: 50, blurb: "Read the sharps and flats → the key, its relative minor, and where Sa sits." },
  { id: "taal", title: "Name that taal", emoji: "🪘", hue: 15, blurb: "A theka plays — Teentaal, Keherwa, Dadra, Jhaptaal, Rupak or Ektaal?" },
];

export const NOTE_SETS = [
  { id: "open", name: "Open strings", notes: ["G3", "D4", "A4", "E5"] },
  { id: "staff", name: "On the staff", notes: ["E4", "F4", "G4", "A4", "B4", "C5", "D5", "E5", "F5"] },
  { id: "da", name: "D & A strings", notes: ["D4", "E4", "F#4", "G4", "A4", "B4", "C#5", "D5", "E5"], key: "D" },
  { id: "ledger", name: "Ledger lines", notes: ["G3", "A3", "B3", "C4", "D4", "G5", "A5", "B5", "C6", "D6"] },
  { id: "first", name: "1st position", notes: ["G3", "A3", "B3", "C4", "C#4", "D4", "E4", "F4", "F#4", "G4", "G#4", "A4", "B4", "C5", "C#5", "D5", "E5", "F5", "F#5", "G5", "G#5", "A5", "B5"] },
  { id: "acc", name: "Sharps & flats", notes: ["F#4", "Bb4", "C#5", "Eb4", "G#4", "Ab4", "Db5", "F#5", "Bb3", "C#4", "Eb5", "D#4", "A#4", "Gb4"] },
  { id: "keys", name: "In a key", keyed: true },
  // 3rd position: 1st finger a third above each open string (C4 · G4 · D5 · A5) up to the 4th finger on E (D6)
  { id: "third", name: "3rd position", notes: ["C4", "D4", "Eb4", "E4", "F4", "G4", "A4", "Bb4", "B4", "C5", "D5", "E5", "F5", "F#5", "G5", "A5", "B5", "C6", "C#6", "D6"] },
  { id: "high", name: "High notes (to A6)", notes: ["G5", "A5", "B5", "C6", "C#6", "D6", "E6", "F6", "F#6", "G6", "G#6", "A6", "Bb5", "Eb6"] },
  { id: "allkeys", name: "All 15 key signatures", keyed: true, keys: ["C", "G", "D", "A", "E", "B", "F#", "C#", "F", "Bb", "Eb", "Ab", "Db", "Gb", "Cb"] },
];
