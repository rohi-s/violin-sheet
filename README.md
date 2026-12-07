# Violin Sheet

**A practice companion for violin that speaks both Hindustani and Western music.** Learn with sargam and taal, read the staff, and build a clean sound, one lesson, exercise and recording at a time.

![Today: practice ring, streak heatmap, today's routine and the practice dock](docs/screenshots/today.png)

Violin Sheet is a browser app (installable as a PWA, with a thin Android shell) that I built for my own daily riyaz. It turns a practice hour into a plan: what to play today, at what tempo, what to listen for, and how far you've come. All progress, recordings and photos stay on your own devices and sync through a small hub that runs at home. No accounts, no cloud.

## Features

**A learning path from first bow to raag**
- 80+ lessons in levels: foundations → bowing → left hand → **clean sound** → scales & alankars → positions & vibrato → ornaments → raags, one at a time → laya & taal → expression.
- Every lesson opens with **"Why learn this?"**, then steps, common mistakes and a **"Ready to move on when…"** checklist. Tracked checks fill in as you practise; some need clean runs on several *different days*, because one good evening doesn't make a habit.
- **Core vs Extra**: what you need to play versus deeper theory you can skip for now.
- Every lesson and chapter is also written in **Hinglish**, at the tap of a switch.
- **Practice loop**: when today's part is done, rounds of ~4 minutes that go on until you stop. The lesson's exercise comes back with a new focus each round (lower half, upper half, eyes closed, soft, strong, recorded…), with a piece, an older drill and the next lesson's exercise in between.

| Learning path | A lesson |
|---|---|
| ![Path](docs/screenshots/path.png) | ![Lesson](docs/screenshots/lesson.png) |

**Exercises and songs in sargam *and* staff notation**
- A sargam notation language (`S R G m P`, komal/tivra, taar/mandra, holds, beat splits, taal cycles), rendered with Western note names and first-position fingering for your Sa.
- **Bowing marks**: ⊓ / V and an arc over every bow, plus one plain sentence per line ("16 bows, one note per bow, half a beat long").
- Playback with a bowed-string synth, tabla theka and tanpura drone, all on one audio clock. Play-along highlighting, a line repeater with count-in and an optional tempo climb per round, and BPM ladders that remember your working tempo.
- The same piece as **staff notation**, with sargam or letter labels (or none, to practise reading).

| Exercise with bowing marks | Song on the staff |
|---|---|
| ![Exercise](docs/screenshots/exercise.png) | ![Staff view](docs/screenshots/song-staff.png) |

**Reading music, trained**
- A 33-chapter read-music course (beginner → advanced): annotated staves where every symbol is pointed at and explained, playable examples, sargam ↔ staff bridges and check-yourself questions.
- Trainers: note reader, sight-reading with fresh melodies, rhythm tapper, swara ear, intervals, key signatures and name-that-taal. Answer by name, by tapping a fingerboard drawing, or by **playing the note**: the mic checks the pitch of held notes.

| Read-music chapter | Note reader |
|---|---|
| ![Reading](docs/screenshots/reading.png) | ![Trainer](docs/screenshots/trainer.png) |

**Practice tools and your journey**
- Today: a daily routine that opens the real thing, a practice timer and goal ring, streak heatmap, and a "Done for today — what else?" card.
- Practice dock: metronome (worker-timed, accents, subdivisions), tanpura, live tuner and one-tap recording.
- Library: takes, progress photos and milestones on one timeline, first-vs-latest comparisons and a before/after slider.
- Printing: song sheets, exercises, blank sargam/staff paper and **saddle-stitched booklets** with covers, imposed for a home printer.
- A "No violin today" track and routine (ear, voice, reading and rhythm work) for days without the instrument.

| Done for today → practice loop | On a phone |
|---|---|
| ![Practice loop](docs/screenshots/lesson-more.png) | ![Phone](docs/screenshots/phone.png) |

## How it works

- **Frontend:** React 19 + Vite, plain CSS with light/dark themes, every page a lazy chunk, offline via a service worker.
- **Audio:** Web Audio only. One shared `AudioContext` with a master gain and limiter; synthesized bowed-string voice, tabla theka, tanpura (long overlapping plucks with a jawari-style filter sweep) and steady drones. Everything that schedules ahead goes through stoppable sound groups.
- **Pitch:** an NSDF pitch tracker on raw mic input (browser voice processing off), a note follower that tolerates vibrato, and grading by cents. A phone can "lend its mic" to a laptop: pitch numbers stream over Server-Sent Events, never audio.
- **Storage & sync:** progress lives in `localStorage`, media in IndexedDB. A ~400-line Node hub (`server/`) syncs devices on the home network: per-entry clocks so the newest change wins, deletion tombstones and media on demand. It has no database and no dependencies.
- **Notation:** pure, tested modules for the sargam grammar, sargam → staff conversion (ties, tuplets, key choice), a staff-string language with repeats, ornaments and bowing marks, and booklet imposition.
- **Android:** a WebView shell built without Gradle (`aapt2 → javac → d8 → apksigner`) for mic, camera, downloads and printing.

## Running it

```sh
npm install
npm run dev        # dev server at http://localhost:1420 (open /?seed for demo data)
npm test           # ~2,000 checks: notation, path data, sync, pitch, player timing, SSR smoke test of ~230 pages
npm run build      # production build in dist/
npm run hub        # build, then serve the app + sync hub on port 5173 for your phone and other computers
```

Optional, machine-specific settings live in a `hub.config.json` that is never committed:

```json
{ "remote": "http://<hub-ip>:5173", "key": "<pairing key>", "deploy": "user@<hub-ip>", "appUrl": "https://<hub>.<tailnet>.ts.net" }
```

`remote` + `key` make the dev server forward sync requests to an always-on hub. `deploy` is the SSH target for `npm run deploy:hub`, and `appUrl` is the address the Android shell opens. The mic needs a secure context: `localhost`, or HTTPS (e.g. `tailscale serve`).

## Project layout

```
src/sheet/        the app: components/, lib/ (pure logic), data/ (lessons, exercises, songs, course), styles/
src/companion/    "Violin Capture": a phone page to record a take or snap a photo and file it under a piece
src/audio/        tanpura, tabla theka scheduler, pitch detection
server/           the sync hub (Node, no dependencies)
android-app/      WebView shell + Gradle-free build script
tests/            node test suites + server-side render smoke tests
src/ (rest)       Riyaz, an earlier experiment in live taal/sur feedback, kept as a paused labs page
docs/             planning notes and screenshots
```

## Content

Every built-in melody is public domain or an original composition written for this app. Film songs appear only as cards (raag, taal, tempo, key and links), and you add your own notation in the app. Lesson videos link to YouTube searches.

## License

[MIT](LICENSE)
