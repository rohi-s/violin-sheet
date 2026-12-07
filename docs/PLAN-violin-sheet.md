# Plan: "The Violin Sheet" — one place with everything to learn violin

## Status — BUILT 2026-11-17 (phases 1–3 + recording library)

Shipped: lesson path (7 levels / 32 lessons, interactive violin diagram), 40
exercises with BPM ladders + metronome/play-along, 37 songs (public-domain,
original raag compositions, 23 film-song cards with verified raag/BPM/key),
read-music course (10 chapters, SVG staff, note quiz), recording library
(IndexedDB, auto-linking, waveform, ½×/¾× playback, loop, notes, download),
tools (metronome + tap tempo + speed trainer, tanpura with Pa/Ma/Ni string,
tuning drones for both tunings, fingerboard map with raag filter, taal & raag
references, glossary), Today dashboard (timer, goal ring, streak heatmap,
editable routine), global search, settings + backup/restore, light/dark,
PWA offline cache. Link research done by a background agent (all URLs fetched).

## Round 2 — BUILT 2026-11-17 evening

- **Phone companion "Capture"** (capture.html, installable PWA, works offline):
  record a take (optional click), photo / video / gallery import, file under
  an item, rating + notes; everything saved on the phone first.
- **Sync hub** (`npm run hub`, folder ~/ViolinSheet): every copy of the app
  converges (last-writer-wins + tombstones); USB pairs the phone, then Wi-Fi.
- **Library → "Your journey"**: timeline of takes, photos and milestones
  (lessons, BPM records, streak records), weekly minutes, then-vs-now photo
  slider, A/B take compare; per-exercise BPM progress chart.
- Metronome: beats per bar (2/4…12/8), tap-to-accent/mute, subdivisions,
  sounds, pendulum, slider-based speed trainer. BPM sliders + count-in choice
  in the player and recorder; swipeable rails on Today and Learn.
- Reading & ear trainers (note reader, rhythm tapper, sight-reading, swara ear,
  intervals, key signatures, name-that-taal); songs in staff notation;
  fingerboard follow-along; more read-music chapters.
- Animated visual lessons (#/visual/…) linked from lessons.
- Content: 22 more notated pieces (PD folk/classical + 10 original raag
  compositions), 3 more raags, 11 more exercises, 3 new verified resource groups.
- New app icons (main + Capture), desktop window renamed.

## Round 3 — BUILT 2026-11-18

- Progress sync across devices (ticks, BPMs, practice time per device, notes,
  routine, settings, custom songs, versions) through the hub; hub moved to the
  always-on home server orbit-hub (`npm run deploy:hub`).
- "No violin" track: 7 off-instrument lessons + tagged lessons, trainers, visuals.
- Sheets: several notation versions per song, lyrics under notation, swara
  keypad editor, import/export sheet files, copy as text.
- Printing: songs (one/all versions), exercises with a paper BPM ladder, blank
  sargam grid / staff paper, weekly practice log, songbook with contents;
  A4/A5/Letter/custom, orientation, margins, size, notation style, B&W.

### Ideas for next rounds
- Tanpura drone underneath song/exercise playback.
- Real tabla / violin samples instead of synthesis (opt-in download).
- Practice reminders (notification) and weekly progress summary.
- Spaced-repetition "review" queue for learned songs.
- Phone notification of weekly report via Orbit (user's home-automation project).
- Optional: bring back the riyaz detector *only* as a tuner, if the user wants.

---


Decided 2026-11-17. The riyaz detection app is paused (user verdict: not reliable
enough to practice with). New direction: a beautiful, phone-first, single-sheet
learning compendium. **No detection, no mic** — curated content + progress
tracking. The old engine survives as an optional "practice mode" launcher later
(Phase 4), not as the core.

## What it is

One self-contained web app (reuse the Vite/React setup; no backend) that feels
like one continuous "sheet" with sections — multi-page navigation allowed, but
everything loads instantly and works offline (PWA). All progress in
localStorage with JSON export/import (same pattern as the riyaz history).

## Sections

### 1. Learning Path — Beginner → Expert
Ordered levels, each a set of lessons with a goal, steps, common mistakes,
1–3 curated video links, and a ✓ complete toggle.

- **L0 Foundations**: parts of the violin (interactive labeled SVG diagram),
  posture, bow grip, rosin, tuning (GDAE + tuning Sa for Hindustani style).
- **L1 Bowing basics**: open strings, straight bow, whole/half bows, string
  crossings, tone production.
- **L2 Left hand**: first position, finger patterns, sargam on one string,
  finger tapes on/off.
- **L3 Scales & sargam**: major scales / Bilawal thaat, 1 then 2 octaves,
  slurred bowings; BPM ladders.
- **L4 Shifting & vibrato**: positions 1→3, vibrato development routine.
- **L5 Advanced bowing & ornamentation**: staccato, spiccato, double stops;
  Hindustani gamak, meend, krintan.
- **L6 Expression & repertoire**: dynamics, phrasing, performing full pieces.

Each level shows a progress ring; completing items animates.

### 2. Exercise Library
Every exercise carded with: title, level tag, focus tag (intonation / bowing /
shifting / speed / rhythm), the pattern itself (sargam tokens, same grammar as
the riyaz app: `S R G m …`, komal lowercase, M tivra, ' taar, , mandra),
**recommended taal**, and a **BPM ladder** (e.g. 60 → 72 → 90 → 110) with a
per-exercise "current BPM" stepper the user updates as they level up — that IS
the progress tracker for exercises, plus a ✓ when the top BPM is reached.

Content: the alankar sets already in the riyaz app (saral, triplets, pairs,
chaugun) + expanded alankar series; western etude links from IMSLP (public
domain: Wohlfahrt op.45, Ševčík op.1, Schradieck) with specific exercise
numbers per level.

### 3. Songs & Repertoire
Each song: sargam notation written by us (never copied sheet music; link out
for licensed full sheets), with tags: **category** (Bollywood / Hindustani
classical / Western / folk), **raag** (where it applies), **taal**,
**recommended BPM**, **difficulty**, recommended Sa, and a reference-recording
link (YouTube). A ✓ learned toggle + favorite star. Filterable by any tag.

Starter list (verify links at build time):
- Beginner: Ode to Joy, Twinkle (Suzuki var.), Sare Jahan Se Achha, Vande Mataram.
- Bollywood: Tum Hi Ho, Kal Ho Naa Ho, Tujhe Dekha To, Pehla Nasha, Kesariya.
- Hindustani: Raag Yaman bandish (Teentaal), Raag Bhoopali sargam-geet,
  Raag Durga composition.
- Western classical: Canon in D (lead line), Bach Minuets 1–3, Meditation
  from Thaïs (aspirational/expert).

### 4. Reading Sheet Music — mini-course
Staff, treble clef, note names ↔ sargam mapping table (movable Sa vs fixed
pitch explained), note values & rests, time signatures ↔ taal parallels, key
signatures, reading first-position notes per string, a "read this bar" ladder
of examples. Later: interactive flash-card quiz.

### 5. Reference
Taal library (theka bols — port the data from `src/audio/taals.js`), laya
table, raag cheat-sheets (the 13 note-sets from `ragas.js`), tuning charts,
practice-session templates (warmup → scales → exercise → repertoire).

## Design

- Keep the existing dark-slate + amber brand (it's already good on the phone),
  but lighter-weight cards, generous type for reading, sticky bottom tab bar
  on mobile.
- Animations: section transitions, ✓ check micro-animation, progress rings
  filling, the interactive violin SVG; `prefers-reduced-motion` respected.
- Tag chips everywhere; one global search box (fuzzy over titles/tags).

## Data model (content as JSON files, not hardcoded JSX)

```json
{ "id": "ex-alankar-03", "kind": "exercise", "title": "Triplet alankar",
  "level": "beginner", "focus": ["intonation", "speed"],
  "pattern": "S R G  R G m  …", "taal": "teentaal",
  "bpmLadder": [60, 72, 90, 110], "video": "https://…", "prereq": ["l2-first-position"] }
```
Progress (localStorage `sheet.progress.v1`): `{ [id]: { done, bpm, ts } }` +
export/import buttons.

## Phases

1. **Skeleton + content v1** (1 session): data model, Path/Exercises/Songs/
   Notation/Reference tabs, ticks + BPM steppers + progress rings, ~20 lessons,
   ~25 exercises, ~10 songs, notation course text. Web-search pass to verify
   every external link before shipping it.
2. **Polish**: tag filters + search, embedded video players, violin SVG,
   animations, PWA manifest (installable on the phone, offline).
3. **Practice hooks**: quick metronome per exercise (reuse `scheduler.js`
   lookahead + click only — tiny, reliable, no mic), progress export,
   practice-streak calendar (port from HistoryMode).
4. **Later / user's idea**: live listening to songs from external sources;
   optional bridge back to the riyaz detection engine ("practice this exercise
   with feedback") once detection earns trust.

## Open questions (non-blocking, defaults chosen)

- Language mix: default English UI with Hindi/sanskrit terms where natural
  (sargam, taal, gamak).
- Sargam-first with staff notation as the companion (default), or staff-first.
- Hosting: localhost/`adb reverse` now; GitHub Pages or a PWA later.
- Same repo (new `sheet/` app or new route) vs fresh repo — default: fresh
  top-level app in this repo reusing tooling, so taal/raga data can be imported.
