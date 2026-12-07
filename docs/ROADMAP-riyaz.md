# Riyaz — Roadmap

The goal: a complete riyaz companion that plays the taal, holds the drone, and
points out both taal (timing) and sur (intonation) mistakes — live and from
recordings. Nothing on this list is a show-stopper for anything else; the
architecture (pure browser audio, interval-based scoring) keeps every path open.

## Done (2026-11-16 rebuild)
- [x] Live theka playback: 6 taals (Teentaal, Keherwa, Dadra, Jhaptaal, Rupak, Ektaal),
      synthesized tabla tuned to Sa, or plain click; visual cycle with sam/khali marks.
- [x] Tanpura drone (Pa–Sa–Sa–Sa pluck cycle).
- [x] Live taal feedback: interval-based, latency-immune scoring (unchanged principle).
- [x] Live sur feedback: swara + cents meter vs chosen Sa.
- [x] Clip upload & offline report: record on a phone, analyze here — timing chart,
      pitch track on the swara lattice, per-swara intonation bars, worst-notes list.
- [x] Session accuracy chips in live mode (now including live sur in-tune %).
- [x] Session history (same day, continued): live + clip sessions persisted in
      localStorage, trend charts for taal and sur accuracy, per-session table.
- [x] Exercise mode: preset alankars + custom sargam patterns; live mode follows
      your position and flags wrong notes; clip reports align the whole detected
      note sequence against the pattern (Needleman–Wunsch) and list every
      wrong / extra / missed note with its timestamp.
- [x] Laya: thah / dugun / chaugun — scoring pulse subdivides, theka stays on the matra.
- [x] Report JSON export; settings persist across restarts; theka "Off" option
      (silent cycle display, for exercise-only practice).

- [x] Raga-aware sur analysis: 13 ragas as allowed-note sets; live meter flags
      varjit swaras in red, clip reports list them with timestamps and % of time.
- [x] Report export as a self-contained HTML page (plus JSON).
- [x] Spacebar starts/stops live practice.

- [x] 2026-11-17, from first real phone testing (runs on phone via `adb reverse` +
      vite): fullscreen focus practice view (giant bol/swara/verdict, wake lock),
      in-app recording with optional theka → auto-analyze (raw PCM, no encode),
      auto BPM detection from the playing, listen-back on every flagged moment
      (tap chart dots / ▶ in tables), history grouped by day + streak calendar,
      settings scoped per tab, tabla synthesis v2 (harmonic ratios, pitch-settle,
      two-stage gumki, master bus with lowpass+compressor), general visual polish.

- [x] 2026-11-17 (round 2): hold-to-advance exercise mechanic with BPM-based
      charge bar (no more advancing the instant a swara is touched), live-swara
      playback HUD + chart playheads during listen-back, tap-anywhere listening
      on the pitch chart, chart draw-in / count-up / pop animations with
      reduced-motion support, opt-in diagnostics trace (onset/signal/judgment
      log, downloadable JSON).

## Next
- [ ] Real tabla samples as an optional soundfont (swap inside `audio/tabla.js`).
- [ ] Raga grammar beyond note-sets: aroha/avaroha asymmetry, vakra patterns.
- [ ] Clip report: detect the sam from accent pattern and show per-matra placement.
- [ ] Live detection: handle bow-release blips (offline already filters them with lookahead).

## Phone path (decided)
- Near term: record on phone → upload clip here (works today).
- Later: serve over LAN with HTTPS (or `adb reverse` for Android, since
  getUserMedia needs a secure context), then a Tauri 2 Android build.
- Rejected: streaming phone mic through the Orbit home-automation daemon
  (audio transport doesn't belong there); custom mic drivers (Linux has
  EasyEffects/PipeWire DSP, and enhancement DSP hurts onset detection anyway).
