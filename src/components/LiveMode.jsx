import React, { useEffect, useRef, useState } from "react";
import { TAALS, TAAL_IDS, isVibhagStart, vibhagOf } from "../audio/taals";
import { TaalScheduler } from "../audio/scheduler";
import { Tanpura } from "../audio/tanpura";
import { openMic } from "../audio/mic";
import { OnsetGate, SpectralFlux, rmsOf, ABS_FLOOR, MELODIC_FLOOR, FLUX_MAX_HZ, MODE_DEFAULTS } from "../audio/onset";
import { detectPitch } from "../audio/pitch";
import { scoreInterval } from "../analysis/rhythm";
import { hzToSwara, IN_TUNE_CENTS } from "../analysis/sur";
import { isVarjit, RAGAS, RAGA_IDS } from "../analysis/ragas";
import { EXERCISES, EXERCISE_IDS, parsePattern } from "../analysis/exercises";
import { saveSession } from "../analysis/history";
import { diag } from "../analysis/diag";
import { Field, Seg, SaField, InputModeField } from "./fields";

const STABLE_FRAMES = 6; // ~200ms of the same swara (pitch runs every 2nd rAF)

// Exercise advance: the expected swara must be HELD for a full matra at the
// set tempo (not merely touched) — the charging bar the player watches.
// Detection takes ~0.15s to lock a note, so that much is credited back;
// perceived total ≈ exactly one pulse.
const holdNeedSec = (bpm, laya) => Math.min(3, Math.max(0.3, 60 / (bpm * laya) - 0.15));

const BANNER = {
  idle: { msg: "Awaiting input", color: "#475569" },
  first: { msg: "Keep a steady beat going…", color: "#3b82f6" },
};

function bannerFor(score) {
  const abs = Math.abs(score.errorMs).toFixed(0);
  switch (score.verdict) {
    case "steady": return { msg: `🏆 STEADY (${score.errorMs >= 0 ? "+" : "-"}${abs}ms)`, color: "#10b981" };
    case "dragging": return { msg: `⚠️ DRAGGING (+${abs}ms)`, color: "#f59e0b" };
    case "rushing": return { msg: `⚠️ RUSHING (-${abs}ms)`, color: "#f59e0b" };
    case "slow": return { msg: `❌ TOO SLOW (+${abs}ms)`, color: "#ef4444" };
    default: return { msg: `❌ TOO FAST (-${abs}ms)`, color: "#ef4444" };
  }
}

function CycleDisplay({ taalId, activeMatra }) {
  const taal = TAALS[taalId];
  let idx = 0;
  return (
    <div className="cycle">
      {taal.vibhags.map((len, v) => {
        const cells = [];
        for (let i = 0; i < len; i++, idx++) {
          const m = idx;
          cells.push(
            <div key={m} className={`matra ${m === activeMatra ? "active" : ""} ${m === 0 ? "sam" : ""}`}>
              {isVibhagStart(taal, m) && <span className="mark">{taal.marks[v]}</span>}
              <div className="bol">{taal.bols[m].label}</div>
              <div className="num">{m + 1}</div>
            </div>
          );
        }
        return <div key={v} className="vibhag">{cells}</div>;
      })}
    </div>
  );
}

export default function LiveMode({ settings, set, saHz, onFocusChange }) {
  const [running, setRunning] = useState(false);
  const [banner, setBanner] = useState(BANNER.idle);
  const [recentErrors, setRecentErrors] = useState([]);
  const [micLevel, setMicLevel] = useState(0);
  const [trigger, setTrigger] = useState(ABS_FLOOR);
  const [activeMatra, setActiveMatra] = useState(-1);
  const [pitch, setPitch] = useState(null);
  const [counts, setCounts] = useState({ steady: 0, off: 0, way: 0 });
  const [surPct, setSurPct] = useState(null);

  // exercise state
  const [exerciseId, setExerciseId] = useState("none");
  const [customPattern, setCustomPattern] = useState("S R G m P D N S'  S' N D P m G R S");
  const [exError, setExError] = useState(null);
  const [exPos, setExPos] = useState(0);
  const [exStats, setExStats] = useState({ correct: 0, wrong: 0 });
  const [exMsg, setExMsg] = useState(null);
  const [exProgress, setExProgress] = useState(0);

  const ctxRef = useRef(null);
  const micRef = useRef(null);
  const schedulerRef = useRef(null);
  const tanpuraRef = useRef(null);
  const gateRef = useRef(new OnsetGate());
  const fluxRef = useRef(null);
  const rafRef = useRef(null);
  const prevOnsetRef = useRef(0);
  const smoothFreqRef = useRef(0);
  const frameNoRef = useRef(0);
  const surStatsRef = useRef({ voiced: 0, inTune: 0 });
  const startTsRef = useRef(0);
  const wakeRef = useRef(null);
  const countsRef = useRef(counts);
  countsRef.current = counts;

  const exTokensRef = useRef(null);
  const exPosRef = useRef(0);
  const exStatsRef = useRef(exStats);
  exStatsRef.current = exStats;
  // stop() runs from the unmount cleanup (a stale closure), so anything it
  // reads must live in a ref — exerciseId state would freeze at its first value.
  const exerciseIdRef = useRef(exerciseId);
  exerciseIdRef.current = exerciseId;
  const stableRef = useRef({ idx: -1, oct: 0, frames: 0 });
  const lastJudgedRef = useRef(null);
  const holdRef = useRef({ sec: 0, lastT: 0 }); // time the expected swara has been held
  const rearmRef = useRef(false); // after an advance, require a new articulation

  const cfgRef = useRef({ settings, saHz });
  cfgRef.current = { settings, saHz };

  // Parse the active exercise pattern.
  useEffect(() => {
    setExPos(0);
    exPosRef.current = 0;
    setExStats({ correct: 0, wrong: 0 });
    setExMsg(null);
    lastJudgedRef.current = null;
    if (exerciseId === "none") { exTokensRef.current = null; setExError(null); return; }
    try {
      const pattern = exerciseId === "custom" ? customPattern : EXERCISES[exerciseId].pattern;
      exTokensRef.current = parsePattern(pattern);
      setExError(null);
    } catch (err) {
      exTokensRef.current = null;
      setExError(err.message);
    }
  }, [exerciseId, customPattern]);

  // Flag a stable WRONG note immediately (fast feedback). Advancing is the
  // hold-progress mechanic in trackExercise, never this.
  const judgeStable = (s) => {
    const tokens = exTokensRef.current;
    if (!tokens) return;
    const key = `${s.idx}:${s.octave}`;
    const expected = tokens[exPosRef.current];
    const match = s.idx === expected.idx && s.octave === expected.oct;
    if (!match && lastJudgedRef.current !== key) {
      setExStats((st) => ({ ...st, wrong: st.wrong + 1 }));
      setExMsg({ ok: false, text: `✗ expected ${expected.label}, played ${s.name}${s.octave > 0 ? "'" : s.octave < 0 ? "," : ""}` });
      lastJudgedRef.current = key;
      diag.log("ex-wrong", { expected: expected.label, played: s.name, oct: s.octave });
    }
  };

  // Hold-to-advance: accumulate time on the expected swara; a full bar advances.
  const trackExercise = (s, now, cfg) => {
    const tokens = exTokensRef.current;
    if (!tokens) return;
    const expected = tokens[exPosRef.current];
    const match = s && s.idx === expected.idx && s.octave === expected.oct;
    const hold = holdRef.current;

    if (!match || rearmRef.current) {
      if (hold.sec !== 0) { hold.sec = 0; setExProgress(0); }
      hold.lastT = now;
      return;
    }
    const dt = Math.min(0.1, Math.max(0, now - hold.lastT));
    hold.lastT = now;
    hold.sec += dt;
    const need = holdNeedSec(cfg.bpm, cfg.laya);
    const p = Math.min(1, hold.sec / need);
    setExProgress(p);
    if (p >= 1) {
      exPosRef.current = (exPosRef.current + 1) % tokens.length;
      setExPos(exPosRef.current);
      setExStats((st) => ({ ...st, correct: st.correct + 1 }));
      setExMsg({ ok: true, text: `✓ ${expected.label}` });
      diag.log("ex-correct", { label: expected.label, heldSec: +hold.sec.toFixed(2) });
      hold.sec = 0;
      setExProgress(0);
      rearmRef.current = true; // repeated-note patterns need a fresh articulation
    }
  };

  const loop = () => {
    const ctx = ctxRef.current;
    const mic = micRef.current;
    if (!ctx || !mic) return;
    const { settings: cfg, saHz: sa } = cfgRef.current;
    const gate = gateRef.current;
    gate.multiplier = cfg.multiplier;
    gate.absFloor = cfg.mode === "clap" ? ABS_FLOOR : MELODIC_FLOOR;

    // --- onset signal ---
    let signal;
    if (cfg.mode === "clap") {
      mic.analyser.getFloatTimeDomainData(mic.timeBuf);
      signal = rmsOf(mic.timeBuf);
    } else {
      mic.analyser.getFloatFrequencyData(mic.freqBuf);
      signal = fluxRef.current.compute(mic.freqBuf);
    }
    setMicLevel(signal);
    setTrigger(gate.trigger);
    if (frameNoRef.current % 4 === 0) diag.sample(signal, gate.trigger);

    const now = ctx.currentTime;
    if (gate.feed(signal, now)) {
      const score = scoreInterval(prevOnsetRef.current, now, cfg.bpm * cfg.laya);
      prevOnsetRef.current = now;
      // Re-articulation re-arms exercise judging (needed for repeated-note patterns).
      stableRef.current.frames = 0;
      lastJudgedRef.current = null;
      rearmRef.current = false;
      holdRef.current.sec = 0;
      diag.log("onset", {
        at: +now.toFixed(3), sig: +signal.toFixed(4), trig: +gate.trigger.toFixed(4),
        errMs: score ? +score.errorMs.toFixed(0) : null, verdict: score?.verdict || "first",
      });
      if (!score) {
        setBanner(BANNER.first);
      } else {
        setBanner(bannerFor(score));
        setRecentErrors((l) => [...l.slice(-7), score.errorMs]);
        setCounts((c) => ({
          steady: c.steady + (score.verdict === "steady" ? 1 : 0),
          off: c.off + (score.verdict === "dragging" || score.verdict === "rushing" ? 1 : 0),
          way: c.way + (score.verdict === "slow" || score.verdict === "fast" ? 1 : 0),
        }));
      }
    }

    // --- live pitch (melodic input, every other frame to save CPU) ---
    frameNoRef.current++;
    if (cfg.mode === "melodic" && frameNoRef.current % 2 === 0) {
      mic.analyser.getFloatTimeDomainData(mic.timeBuf);
      const p = detectPitch(mic.timeBuf, ctx.sampleRate, { decimate: 2 });
      if (p) {
        let f = p.freq;
        const prev = smoothFreqRef.current;
        if (prev > 0 && Math.abs(f - prev) < 40) f = 0.15 * f + 0.85 * prev;
        smoothFreqRef.current = f;
        const s = hzToSwara(f, sa);
        setPitch(s);

        const st = surStatsRef.current;
        st.voiced++;
        if (Math.abs(s.devCents) <= IN_TUNE_CENTS) st.inTune++;
        if (st.voiced % 30 === 0) setSurPct((st.inTune / st.voiced) * 100);

        const stable = stableRef.current;
        if (stable.idx === s.idx && stable.oct === s.octave) {
          stable.frames++;
          if (stable.frames === STABLE_FRAMES) {
            judgeStable(s);
            diag.log("note", { at: +now.toFixed(3), swara: s.name, oct: s.octave, dev: +s.devCents.toFixed(0) });
          }
        } else {
          stableRef.current = { idx: s.idx, oct: s.octave, frames: 1 };
          rearmRef.current = false; // a new swara counts as a new articulation
        }
        trackExercise(s, now, cfg);
      } else {
        smoothFreqRef.current = 0;
        setPitch(null);
        stableRef.current.frames = 0;
        trackExercise(null, now, cfg);
      }
    }

    rafRef.current = requestAnimationFrame(loop);
  };

  const acquireWake = async () => {
    try { wakeRef.current = await navigator.wakeLock?.request("screen"); } catch { /* unsupported */ }
  };

  const start = async () => {
    try {
      const cfg = cfgRef.current.settings;
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      await ctx.resume();
      ctxRef.current = ctx;
      const mic = await openMic(ctx);
      micRef.current = mic;

      const binHz = ctx.sampleRate / mic.analyser.fftSize;
      fluxRef.current = new SpectralFlux(
        Math.min(mic.analyser.frequencyBinCount, Math.floor(FLUX_MAX_HZ / binHz))
      );
      gateRef.current.reset();
      prevOnsetRef.current = 0;
      smoothFreqRef.current = 0;
      surStatsRef.current = { voiced: 0, inTune: 0 };
      startTsRef.current = Date.now();
      setCounts({ steady: 0, off: 0, way: 0 });
      setSurPct(null);
      setRecentErrors([]);
      setExStats({ correct: 0, wrong: 0 });
      setExPos(0);
      setExProgress(0);
      exPosRef.current = 0;
      holdRef.current = { sec: 0, lastT: 0 };
      rearmRef.current = false;

      diag.enabled = !!cfg.diag;
      if (diag.enabled) {
        diag.begin({
          taal: cfg.taalId, bpm: cfg.bpm, laya: cfg.laya, mode: cfg.mode,
          multiplier: cfg.multiplier, saHz: +cfgRef.current.saHz.toFixed(1),
          exercise: exerciseIdRef.current,
        });
      }

      const scheduler = new TaalScheduler(ctx, {
        taalId: cfg.taalId,
        bpm: cfg.bpm,
        sound: cfg.sound,
        dayanHz: cfgRef.current.saHz,
        onMatra: (idx) => setActiveMatra(idx),
      });
      scheduler.start();
      schedulerRef.current = scheduler;

      if (cfg.drone) {
        const t = new Tanpura(ctx, ctx.destination, cfgRef.current.saHz);
        t.start();
        tanpuraRef.current = t;
      }

      acquireWake();
      setBanner({ msg: cfg.laya > 1 ? `Play ${cfg.laya} notes per matra` : "Play on the theka — one note per matra", color: "#3b82f6" });
      setRunning(true);
      onFocusChange?.(true);
      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      setBanner({ msg: `🎤 Mic error: ${err.name || err}`, color: "#ef4444" });
    }
  };

  const stop = () => {
    if (!ctxRef.current) return; // already stopped — don't double-save history on unmount
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    schedulerRef.current?.stop();
    schedulerRef.current = null;
    tanpuraRef.current?.stop();
    tanpuraRef.current = null;
    micRef.current?.close();
    micRef.current = null;
    ctxRef.current?.close();
    ctxRef.current = null;
    wakeRef.current?.release?.();
    wakeRef.current = null;

    // Persist a meaningful session to history.
    const c = countsRef.current;
    const total = c.steady + c.off + c.way;
    if (total >= 4) {
      const cfg = cfgRef.current.settings;
      const st = surStatsRef.current;
      const ex = exStatsRef.current;
      saveSession({
        kind: "live",
        taalId: cfg.taalId,
        bpm: cfg.bpm,
        laya: cfg.laya,
        mode: cfg.mode,
        durationSec: (Date.now() - startTsRef.current) / 1000,
        stats: {
          intervals: total,
          steadyPct: (c.steady / total) * 100,
          counts: c,
          surInTunePct: cfg.mode === "melodic" && st.voiced > 100 ? (st.inTune / st.voiced) * 100 : null,
          exercise: exerciseIdRef.current !== "none" && ex.correct + ex.wrong > 0
            ? { id: exerciseIdRef.current, correct: ex.correct, wrong: ex.wrong }
            : null,
        },
      });
    }

    diag.log("stop", { counts: countsRef.current });
    setRunning(false);
    onFocusChange?.(false);
    setActiveMatra(-1);
    setMicLevel(0);
    setPitch(null);
    setExProgress(0);
    setBanner(BANNER.idle);
  };

  // Apply setting changes to the running engine.
  useEffect(() => {
    const s = schedulerRef.current;
    if (!s) return;
    s.setBpm(settings.bpm);
    s.setSound(settings.sound);
    s.setDayanHz(saHz);
    if (s.taalId !== settings.taalId) { s.setTaal(settings.taalId); setActiveMatra(-1); }
    prevOnsetRef.current = 0; // drop the stale interval across tempo/laya changes
  }, [settings.bpm, settings.sound, settings.taalId, settings.laya, saHz]);

  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    if (settings.drone && !tanpuraRef.current) {
      const t = new Tanpura(ctx, ctx.destination, saHz);
      t.start();
      tanpuraRef.current = t;
    } else if (!settings.drone && tanpuraRef.current) {
      tanpuraRef.current.stop();
      tanpuraRef.current = null;
    }
    tanpuraRef.current?.setSa(saHz);
  }, [settings.drone, saHz]);

  useEffect(() => () => stop(), []);

  // Re-acquire the wake lock when the tab becomes visible again mid-practice.
  useEffect(() => {
    const onVis = () => {
      if (ctxRef.current && document.visibilityState === "visible") acquireWake();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Spacebar toggles start/stop (unless typing in a control).
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== "Space") return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || tag === "BUTTON") return;
      e.preventDefault();
      if (ctxRef.current) stop(); else start();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const total = counts.steady + counts.off + counts.way;
  const levelPct = Math.min(micLevel / 0.4, 1) * 100;
  const trigPct = Math.min(trigger / 0.4, 1) * 100;
  const exTokens = exTokensRef.current;
  const taal = TAALS[settings.taalId];
  const adjustBpm = (amt) => set("bpm", Math.max(30, Math.min(300, settings.bpm + amt)));

  // ============ FOCUS VIEW (while practicing) ============
  if (running) {
    const bol = activeMatra >= 0 ? taal.bols[activeMatra] : null;
    const mark = activeMatra >= 0 && isVibhagStart(taal, activeMatra) ? taal.marks[vibhagOf(taal, activeMatra)] : null;
    const varjit = pitch && isVarjit(settings.ragaId, pitch.idx);
    return (
      <div className="focus-view">
        <div className="focus-top">
          <span className="focus-meta">{taal.name} · {settings.bpm} BPM{settings.laya > 1 ? ` ×${settings.laya}` : ""}</span>
          <button className="btn stop" style={{ padding: "8px 18px" }} onClick={stop}>■ Stop</button>
        </div>

        <div className="focus-bol">
          {mark && <span className="focus-mark">{mark}</span>}
          <div className="focus-bol-text" key={`${activeMatra}-${bol?.label}`}>{bol ? bol.label : "…"}</div>
          <div className="focus-matra-num">{activeMatra >= 0 ? `${activeMatra + 1} / ${taal.matras}` : ""}</div>
        </div>

        <div className="focus-strip">
          {taal.bols.map((_, m) => (
            <span key={m} className={`focus-dot ${m === activeMatra ? "on" : ""} ${m === 0 ? "sam" : ""} ${isVibhagStart(taal, m) ? "vib" : ""}`} />
          ))}
        </div>

        <div className="banner focus-banner" style={{ backgroundColor: banner.color }}>{banner.msg}</div>

        {settings.mode === "melodic" && (
          <div className="focus-sur">
            {pitch ? (
              <>
                <div
                  className="pitch-swara focus-swara pop"
                  key={`${pitch.name}${pitch.octave}`}
                  style={varjit ? { color: "#ef4444" } : undefined}
                >
                  {pitch.name}
                  <span className="oct">{pitch.octave > 0 ? " ʼ" : pitch.octave < 0 ? " ˌ" : ""}</span>
                </div>
                <div className="meter-track" style={{ maxWidth: 360, margin: "10px auto 0" }}>
                  <div className="meter-mark" style={{ left: "50%" }} />
                  <div
                    className="meter-dot"
                    style={{
                      left: `${50 + Math.max(-50, Math.min(50, pitch.devCents))}%`,
                      backgroundColor: Math.abs(pitch.devCents) <= IN_TUNE_CENTS ? "#10b981" : "#ef4444",
                    }}
                  />
                </div>
                <div className="pitch-sub">
                  {varjit ? `varjit in ${RAGAS[settings.ragaId].name}!`
                    : Math.abs(pitch.devCents) <= 5 ? "in tune"
                    : pitch.devCents > 0 ? `${pitch.devCents.toFixed(0)}¢ sharp`
                    : `${Math.abs(pitch.devCents).toFixed(0)}¢ flat`}
                </div>
              </>
            ) : (
              <div className="pitch-sub" style={{ padding: "18px 0" }}>listening…</div>
            )}
          </div>
        )}

        {exTokens && (
          <div className="focus-ex">
            <span className="hint">play:</span>
            {[0, 1, 2, 3].map((d) => {
              const tk = exTokens[(exPos + d) % exTokens.length];
              return (
                <span
                  key={d}
                  className={`ex-token ${d === 0 ? "now charge" : ""}`}
                  style={d === 0 ? { "--p": `${(exProgress * 100).toFixed(0)}%` } : undefined}
                >
                  {tk.label}
                </span>
              );
            })}
            {exMsg && (
              <span className="chip" style={{ borderColor: exMsg.ok ? "#10b981" : "#ef4444", color: exMsg.ok ? "#10b981" : "#ef4444" }}>
                {exMsg.text}
              </span>
            )}
          </div>
        )}

        <div className="chips">
          {total > 0 && (
            <>
              <span className="chip" style={{ borderColor: "#10b981" }}>🏆 {counts.steady}</span>
              <span className="chip" style={{ borderColor: "#f59e0b" }}>⚠️ {counts.off}</span>
              <span className="chip" style={{ borderColor: "#ef4444" }}>❌ {counts.way}</span>
              <span className="chip">taal {((counts.steady / total) * 100).toFixed(0)}%</span>
            </>
          )}
          {surPct !== null && <span className="chip">sur {surPct.toFixed(0)}%</span>}
        </div>

        <div className="focus-gate">
          <input
            type="range" min="1.5" max="8" step="0.1"
            value={settings.multiplier}
            onChange={(e) => set("multiplier", parseFloat(e.target.value))}
          />
          <div className="meter-track">
            <div className="meter-mark" style={{ left: `${trigPct}%` }} />
            <div
              className="meter-dot"
              style={{ left: `${levelPct}%`, backgroundColor: micLevel > trigger ? "#10b981" : "#475569" }}
            />
          </div>
          {recentErrors.length > 0 && (
            <div className="errors-strip">
              {recentErrors.map((d) => `${d > 0 ? "+" : ""}${d.toFixed(0)}`).join("  ")}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============ SETUP VIEW ============
  return (
    <>
      <div className="card">
        <div className="settings-grid">
          <Field label="Taal">
            <select value={settings.taalId} onChange={(e) => set("taalId", e.target.value)}>
              {TAAL_IDS.map((id) => (
                <option key={id} value={id}>{TAALS[id].name} ({TAALS[id].matras})</option>
              ))}
            </select>
          </Field>

          <Field label="Tempo (matra)">
            <div className="stepper">
              <button onClick={() => adjustBpm(-5)}>−</button>
              <span className="value">{settings.bpm}</span>
              <button onClick={() => adjustBpm(5)}>+</button>
              <span className="unit">BPM</span>
            </div>
          </Field>

          <SaField settings={settings} set={set} />

          <Field label="Theka sound">
            <Seg value={settings.sound} onChange={(v) => set("sound", v)}
              options={[["tabla", "Tabla"], ["click", "Click"], ["off", "Off"]]} />
          </Field>

          <Field label="Laya (notes / matra)">
            <Seg value={settings.laya} onChange={(v) => set("laya", v)}
              options={[[1, "Thah"], [2, "Dugun"], [4, "Chaugun"]]} />
          </Field>

          <InputModeField settings={settings} set={set} modeDefaults={MODE_DEFAULTS} />

          <Field label="Raga (flags varjit swaras)">
            <select value={settings.ragaId} onChange={(e) => set("ragaId", e.target.value)}>
              {RAGA_IDS.map((id) => <option key={id} value={id}>{RAGAS[id].name}</option>)}
            </select>
          </Field>

          <Field label="Tanpura drone">
            <Seg value={settings.drone} onChange={(v) => set("drone", v)} options={[[false, "Off"], [true, "On"]]} />
          </Field>

          <Field label="Exercise">
            <select value={exerciseId} onChange={(e) => setExerciseId(e.target.value)}>
              <option value="none">Free play</option>
              {EXERCISE_IDS.map((id) => <option key={id} value={id}>{EXERCISES[id].name}</option>)}
              <option value="custom">Custom pattern…</option>
            </select>
          </Field>

          {exerciseId === "custom" && (
            <Field label="Pattern (komal lowercase · M tivra · ' taar · , mandra)" span={2}>
              <input
                type="text"
                className="text-input"
                value={customPattern}
                onChange={(e) => setCustomPattern(e.target.value)}
              />
            </Field>
          )}

          <Field label="Diagnostics trace">
            <Seg value={!!settings.diag} onChange={(v) => set("diag", v)} options={[[false, "Off"], [true, "On"]]} />
          </Field>
        </div>
        {exError && <div className="error-text">{exError}</div>}
        <div className="hint" style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
          <span>Sa = {saHz.toFixed(1)} Hz · headphones required — raw mic, the theka would self-trigger on speakers.</span>
          {settings.diag && diag.hasData && (
            <button className="chip" onClick={() => diag.download()}>⬇ debug trace (last session)</button>
          )}
        </div>
      </div>

      <div className="card">
        <CycleDisplay taalId={settings.taalId} activeMatra={activeMatra} />
        <button className="btn" onClick={start}>▶ Start Practice</button>
      </div>

      {total > 0 && (
        <div className="chips">
          <span className="chip" style={{ borderColor: "#10b981" }}>🏆 steady {counts.steady}</span>
          <span className="chip" style={{ borderColor: "#f59e0b" }}>⚠️ slightly off {counts.off}</span>
          <span className="chip" style={{ borderColor: "#ef4444" }}>❌ way off {counts.way}</span>
          <span className="chip">taal {((counts.steady / total) * 100).toFixed(0)}%</span>
          {surPct !== null && <span className="chip">sur in tune {surPct.toFixed(0)}%</span>}
          {exTokens && exStats.correct + exStats.wrong > 0 && (
            <span className="chip">exercise ✓{exStats.correct} ✗{exStats.wrong}</span>
          )}
        </div>
      )}
    </>
  );
}
