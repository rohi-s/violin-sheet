import React, { useEffect, useRef, useState } from "react";
import { analyzeClip, analyzeBuffer } from "../analysis/offline";
import { saveSession } from "../analysis/history";
import { EXERCISES, EXERCISE_IDS, parsePattern } from "../analysis/exercises";
import { checkSequence } from "../analysis/sequence";
import { findVarjitNotes } from "../analysis/ragas";
import { RAGAS, RAGA_IDS } from "../analysis/ragas";
import { TAALS, TAAL_IDS } from "../audio/taals";
import { openMic } from "../audio/mic";
import { Recorder } from "../audio/recorder";
import { TaalScheduler } from "../audio/scheduler";
import { MODE_DEFAULTS } from "../audio/onset";
import { Field, Seg, SaField, InputModeField } from "./fields";
import Report from "./Report";

const fmtClock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function UploadMode({ settings, set, saHz }) {
  const [exerciseId, setExerciseId] = useState("none");
  const [customPattern, setCustomPattern] = useState("S R G m P D N S'  S' N D P m G R S");
  const [thekaWhileRec, setThekaWhileRec] = useState(true);
  const [recording, setRecording] = useState(false);
  const [recSecs, setRecSecs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [report, setReport] = useState(null);
  const [sourceName, setSourceName] = useState(null);
  const inputRef = useRef(null);
  const recRef = useRef(null); // { ctx, mic, recorder, scheduler, timer, wake }

  const parseExercise = () => {
    if (exerciseId === "none") return null;
    return parsePattern(exerciseId === "custom" ? customPattern : EXERCISES[exerciseId].pattern);
  };

  const finishReport = (result, name, usedTheka, recInfo = null) => {
    const full = { ...result, clipName: name, matraBpm: settings.bpm, laya: settings.laya };
    full.varjit = findVarjitNotes(result.sur.notes, settings.ragaId);

    // ---- sanity checks: explain a bad-looking report instead of leaving it mysterious ----
    const warnings = [];
    const rs = result.rhythm.summary;
    if (recInfo && recInfo.droppedPct > 2) {
      warnings.push(
        `The recorder (${recInfo.kind}) lost ~${recInfo.droppedPct.toFixed(0)}% of the audio timeline — ` +
        "timing verdicts are unreliable for this take. Try again; if it repeats, tell me the loss %."
      );
    }
    const ratio = rs.estBpm / result.bpm;
    if (!result.detectedBpm && rs.scoredCount >= 6 && ratio > 1.7 && ratio < 2.4) {
      warnings.push(
        `I detected about twice as many onsets as the target pulse (played ~${rs.estBpm.toFixed(0)} vs target ${Math.round(result.bpm)}). ` +
        (usedTheka
          ? "If the theka was on the speaker instead of headphones, the mic recorded the tabla too — tap the timing chart to hear what the mic actually captured."
          : "If this wasn't intentional double-time, check the laya/tempo settings.")
      );
    }
    if (!result.detectedBpm && settings.laya > 1 && rs.steadyPct < 30 && !(ratio > 1.7 && ratio < 2.4)) {
      warnings.push(
        `Laya is set to ×${settings.laya}, so the scoring pulse is ${Math.round(result.bpm)} (not ${settings.bpm}). ` +
        "If you played one note per matra, switch Laya back to Thah."
      );
    }
    if (!result.detectedBpm && rs.scoredCount >= 6 && rs.steadyPct < 30 && Math.abs(ratio - 1) > 0.12 && !(ratio > 1.7 && ratio < 2.4)) {
      warnings.push(
        `Your actual pulse was ~${rs.estBpm.toFixed(0)} BPM but scoring used ${Math.round(result.bpm)} — ` +
        "that alone marks everything off. Re-analyze with 'Detect from playing', or set the BPM you really played at."
      );
    }
    full.warnings = warnings;
    const tokens = recRef.current?.tokens ?? null;
    const toks = tokens || (exerciseId !== "none" ? parseExercise() : null);
    if (toks) {
      full.sequence = checkSequence(result.sur.notes, toks);
      full.exerciseName = exerciseId === "custom" ? "custom pattern" : EXERCISES[exerciseId]?.name || "pattern";
    }
    setReport(full);
    saveSession({
      kind: "clip",
      clipName: name,
      bpm: Math.round(result.bpm),
      laya: usedTheka ? settings.laya : 1,
      mode: settings.mode,
      durationSec: result.durationSec,
      stats: {
        intervals: result.rhythm.summary.scoredCount,
        steadyPct: result.rhythm.summary.steadyPct,
        meanAbsErrMs: result.rhythm.summary.meanAbsErrMs,
        estBpm: result.rhythm.summary.estBpm,
        surInTunePct: result.sur.summary.voicedSec > 3 ? result.sur.summary.inTunePct : null,
        overallDevCents: result.sur.summary.overallDevCents,
      },
    });
  };

  const analysisOpts = (usedTheka) => ({
    // theka playing → we know the pulse; otherwise honor the auto toggle
    bpm: usedTheka ? settings.bpm * settings.laya : (settings.autoBpm ? null : settings.bpm * settings.laya),
    saHz,
    mode: settings.mode,
    multiplier: settings.multiplier,
    onProgress: setProgress,
  });

  // ---------- file upload path ----------
  const handleFile = async (file) => {
    if (!file) return;
    setError(null);
    setReport(null);
    try { parseExercise(); } catch (err) { setError(`Exercise pattern problem: ${err.message}`); return; }
    setSourceName(file.name);
    setBusy(true);
    setProgress(0);
    try {
      const buf = await file.arrayBuffer();
      const result = await analyzeClip(buf, analysisOpts(false));
      finishReport(result, file.name, false);
    } catch (err) {
      setError(
        `Could not analyze "${file.name}": ${err.message || err}. ` +
        "If decoding failed, try WAV, MP3, OGG or FLAC — phone .m4a files sometimes lack a codec on Linux."
      );
    } finally {
      setBusy(false);
    }
  };

  // ---------- in-app recording path ----------
  const startRecording = async () => {
    setError(null);
    setReport(null);
    let tokens = null;
    try { tokens = parseExercise(); } catch (err) { setError(`Exercise pattern problem: ${err.message}`); return; }
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      await ctx.resume();
      const mic = await openMic(ctx);
      const recorder = await Recorder.create(ctx, mic.source);
      let scheduler = null;
      if (thekaWhileRec) {
        scheduler = new TaalScheduler(ctx, {
          taalId: settings.taalId,
          bpm: settings.bpm,
          sound: settings.sound === "off" ? "click" : settings.sound,
          dayanHz: saHz,
        });
        scheduler.start();
      }
      let wake = null;
      try { wake = await navigator.wakeLock?.request("screen"); } catch { /* unsupported */ }
      const timer = setInterval(() => setRecSecs((s) => s + 1), 1000);
      recRef.current = { ctx, mic, recorder, scheduler, timer, wake, tokens };
      setRecSecs(0);
      setRecording(true);
    } catch (err) {
      setError(`🎤 Mic error: ${err.name || err}`);
    }
  };

  const stopRecording = async () => {
    const r = recRef.current;
    if (!r) return;
    clearInterval(r.timer);
    r.scheduler?.stop();
    const { data, sr, droppedPct, kind } = r.recorder.stop();
    r.mic.close();
    r.ctx.close();
    r.wake?.release?.();
    setRecording(false);

    if (data.length < sr * 3) {
      setError("Recording too short to analyze (under 3 seconds).");
      recRef.current = null;
      return;
    }
    const usedTheka = !!r.scheduler;
    setSourceName(`recording ${new Date().toLocaleTimeString()}`);
    setBusy(true);
    setProgress(0);
    try {
      const result = await analyzeBuffer(data, sr, analysisOpts(usedTheka));
      finishReport(
        result,
        `recording ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
        usedTheka,
        { droppedPct, kind }
      );
    } catch (err) {
      setError(`Analysis failed: ${err.message || err}`);
    } finally {
      setBusy(false);
      recRef.current = null;
    }
  };

  useEffect(() => () => { // abandon a recording on unmount
    const r = recRef.current;
    if (!r) return;
    clearInterval(r.timer);
    r.scheduler?.stop();
    r.recorder.stop();
    r.mic.close();
    r.ctx.close();
    r.wake?.release?.();
    recRef.current = null;
  }, []);

  if (recording) {
    return (
      <div className="card" style={{ textAlign: "center", gap: 18 }}>
        <div className="rec-pulse">● REC</div>
        <div className="rec-clock">{fmtClock(recSecs)}</div>
        <div className="hint">
          {thekaWhileRec
            ? `${TAALS[settings.taalId].name} · ${settings.bpm} BPM playing — headphones in, play along`
            : "no theka — hold your own tempo, I'll detect it"}
        </div>
        <button className="btn stop" onClick={stopRecording}>■ Stop &amp; Analyze</button>
      </div>
    );
  }

  return (
    <>
      <div className="card">
        <div className="settings-grid">
          <Field label="Tempo (pulse)">
            <div className="stepper">
              <button onClick={() => set("bpm", Math.max(30, settings.bpm - 5))}>−</button>
              <span className="value">{settings.bpm}</span>
              <button onClick={() => set("bpm", Math.min(300, settings.bpm + 5))}>+</button>
              <span className="unit">BPM</span>
            </div>
          </Field>
          <Field label="Tempo source (uploads)">
            <Seg value={settings.autoBpm} onChange={(v) => set("autoBpm", v)}
              options={[[true, "Detect from playing"], [false, "Use set BPM"]]} />
          </Field>
          <SaField settings={settings} set={set} />
          <InputModeField settings={settings} set={set} modeDefaults={MODE_DEFAULTS} />
          <Field label="Raga">
            <select value={settings.ragaId} onChange={(e) => set("ragaId", e.target.value)}>
              {RAGA_IDS.map((id) => <option key={id} value={id}>{RAGAS[id].name}</option>)}
            </select>
          </Field>
          <Field label="Check against exercise">
            <select value={exerciseId} onChange={(e) => setExerciseId(e.target.value)}>
              <option value="none">None — free play</option>
              {EXERCISE_IDS.map((id) => <option key={id} value={id}>{EXERCISES[id].name}</option>)}
              <option value="custom">Custom pattern…</option>
            </select>
          </Field>
          {exerciseId === "custom" && (
            <Field label="Pattern (' taar · , mandra · komal lowercase · M tivra)" span={2}>
              <input type="text" className="text-input" value={customPattern}
                onChange={(e) => setCustomPattern(e.target.value)} />
            </Field>
          )}
        </div>
      </div>

      <div className="card rec-card">
        <div className="rec-row">
          <button className="btn rec-btn" onClick={startRecording}>● Record now</button>
          <Seg value={thekaWhileRec} onChange={setThekaWhileRec}
            options={[[true, `With theka (${TAALS[settings.taalId].name}, ${settings.bpm})`], [false, "Silent"]]} />
        </div>
        <div className="hint">
          Theka plays through your headphones while the mic records only your playing, and the report
          scores against the set tempo. Silent mode detects your tempo from the playing itself.
        </div>
      </div>

      <div className="card">
        <div
          className="drop"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]); }}
        >
          {sourceName ? <b>{sourceName}</b> : <>…or drop a recording here / tap to choose a file</>}
          <div className="hint" style={{ marginTop: 6 }}>
            e.g. recorded on another phone. WAV / MP3 / OGG / FLAC are safest.
          </div>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="audio/*"
          style={{ display: "none" }}
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        {busy && (
          <>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${(progress * 100).toFixed(1)}%` }} />
            </div>
            <div className="hint">
              {progress < 0.5 ? "detecting onsets…" : "tracking pitch…"} {(progress * 100).toFixed(0)}%
            </div>
          </>
        )}
        {error && <div className="error-text">{error}</div>}
      </div>

      {report && <Report report={report} />}
    </>
  );
}
