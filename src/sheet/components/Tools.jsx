import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore, setSetting } from "../lib/store.js";
import { go } from "../lib/session.js";
import { getCtx, playMidi, startDrone, MelodyPlayer } from "../lib/audio.js";
import { nameToMidi, midiToHz, midiToName, swaraToWestern, SWARA_NAMES, parseLine, toEvents } from "../lib/notation.js";
import { openStrings, fingerFor, TUNING_INFO } from "../lib/fingering.js";
import { TaalScheduler } from "../../audio/scheduler.js";
import { Metronome, METERS, METRO_SOUNDS, defaultAccents, tempoName } from "../lib/metronome.js";
import { Tanpura } from "../../audio/tanpura.js";
import { TAALS, TAAL_IDS, isVibhagStart, vibhagOf } from "../../audio/taals.js";
import { RAAGS, GLOSSARY } from "../data/reference.js";
import { FILM_SONGS, SONGS } from "../data/songs.js";
import { EXERCISES } from "../data/exercises.js";
import { Icon, Seg, Stepper, PageHead, Tag, Chips, Portal } from "./ui.jsx";
import { SaPicker } from "./Songs.jsx";
import { TunerCard } from "./Listen.jsx";

/** Tools tabs: [route id, icon, label] (Path's lesson tool buttons use the same list). */
export const TOOL_TABS = [
  ["metronome", "metro", "Metronome"], ["tanpura", "tanpura", "Tanpura"], ["tuning", "tuner", "Tuning"], ["fingerboard", "fingerboard", "Fingerboard"],
  ["taals", "drum", "Taals"], ["raags", "moon", "Raags"], ["glossary", "book", "Glossary"],
];

// ---------------- metronome / theka ----------------
const METRO_KEY = "violin-sheet.metro.v1";
const loadMetro = () => {
  try { return JSON.parse(localStorage.getItem(METRO_KEY)) || {}; } catch { return {}; }
};
const SUBDIVS = [[1, "♩"], [2, "♫"], [3, "3"], [4, "♬"]];

// Pendulum: swings on the audio clock (a beat lands at each end of the swing),
// and its sliding weight is a tempo control, like a real metronome — weight
// high = slow, low = fast. Drag the weight (or anywhere on the stage) to set BPM.
const P_MIN = 30;
const P_MAX = 300;
const P_NEAR = 34;   // weight distance from the pivot at the fastest tempo (px)
const P_RANGE = 118; // extra distance at the slowest tempo (px)
const weightDist = (bpm) => P_NEAR + ((Math.log(P_MAX) - Math.log(Math.min(P_MAX, Math.max(P_MIN, bpm)))) / (Math.log(P_MAX) - Math.log(P_MIN))) * P_RANGE;
const bpmAtDist = (d) => Math.round(Math.exp(Math.log(P_MAX) - (Math.min(P_RANGE, Math.max(0, d - P_NEAR)) / P_RANGE) * (Math.log(P_MAX) - Math.log(P_MIN))));
const SCALE = [40, 60, 80, 120, 160, 208];

function Pendulum({ on, bpm, setBpm, getAnchor, onFrameBeat }) {
  const arm = useRef(null);
  const stage = useRef(null);
  const drag = useRef(false);
  const lastN = useRef(-1);
  const [grab, setGrab] = useState(false);

  useEffect(() => {
    const el = arm.current;
    if (!el) return undefined;
    if (!on) { el.style.transform = "rotate(0deg)"; lastN.current = -1; return undefined; }
    const ctx = getCtx();
    let raf = 0;
    const frame = () => {
      const now = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
      const a = getAnchor(now);
      if (a) {
        const x = (now - a.t) / a.spb;
        const amp = Math.min(1, Math.max(0, (now - a.start) / a.spb + 0.35)); // ease in from rest
        el.style.transform = `rotate(${(27 * amp * Math.cos(Math.PI * (a.n + x))).toFixed(2)}deg)`;
        const n = a.n + Math.floor(Math.max(0, x) + 1e-6);
        if (n !== lastN.current && x >= 0) { lastN.current = n; onFrameBeat?.(a, n); }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [on, getAnchor, onFrameBeat]);

  const fromPointer = (e) => {
    const r = stage.current.getBoundingClientRect();
    const pivotY = r.bottom - 22;
    setBpm(bpmAtDist(pivotY - e.clientY));
  };
  const d = weightDist(bpm);
  return (
    <div ref={stage} className={`pend ${grab ? "grab" : ""}`} aria-label="pendulum — drag the weight up for slower, down for faster"
      onPointerDown={(e) => { drag.current = true; setGrab(true); e.currentTarget.setPointerCapture?.(e.pointerId); fromPointer(e); }}
      onPointerMove={(e) => { if (drag.current) fromPointer(e); }}
      onPointerUp={() => { drag.current = false; setGrab(false); }}
      onPointerCancel={() => { drag.current = false; setGrab(false); }}>
      <div className="pend-scale" aria-hidden="true">
        {SCALE.map((v) => (
          <span key={v} className={Math.abs(v - bpm) < 6 ? "near" : ""} style={{ bottom: 22 + weightDist(v) }}>{v}</span>
        ))}
      </div>
      <div className="pend-case" aria-hidden="true" />
      <div ref={arm} className="pend-arm">
        <div className="pend-rod" />
        <div className="pend-weight" style={{ bottom: d - 10 }} />
      </div>
      <div className="pend-pivot" aria-hidden="true" />
    </div>
  );
}

function MetronomeTool() {
  const saved = useMemo(loadMetro, []);
  const [mode, setMode] = useState(saved.mode || "beats"); // "beats" | "taal"
  const [bpm, setBpm] = useState(saved.bpm || 80);
  const [beats, setBeats] = useState(saved.beats || 4);
  const [accents, setAccents] = useState(saved.accents?.length === (saved.beats || 4) ? saved.accents : defaultAccents(saved.beats || 4));
  const [subdiv, setSubdiv] = useState(saved.subdiv || 1);
  const [sound, setSound] = useState(saved.sound || "click");
  const [volume, setVolume] = useState(saved.volume ?? 0.8);
  const [taalId, setTaalId] = useState(saved.taalId || "teentaal");
  const [taalSound, setTaalSound] = useState(saved.taalSound || "tabla");
  const [flash, setFlash] = useState(!!saved.flash); // screen-edge pulse on every beat (loud rooms), off by default
  const [on, setOn] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [trainer, setTrainer] = useState(false);
  const [step, setStep] = useState(4);
  const [every, setEvery] = useState(2);
  const [target, setTarget] = useState(120);
  const metro = useRef(null);
  const sched = useRef(null);
  const taps = useRef([]);
  const cycles = useRef(0);
  const trainerRef = useRef({ trainer, step, every, target });
  trainerRef.current = { trainer, step, every, target };
  const taal = TAALS[taalId];
  const taalHist = useRef([]);
  const startT = useRef(0);

  // Pendulum anchor: the beat that last sounded, from whichever engine is running.
  const getAnchor = useCallback((now) => {
    if (metro.current) {
      const a = metro.current.anchorAt(now);
      return a && { ...a, start: metro.current.startedAt };
    }
    const h = taalHist.current;
    let a = null;
    for (const x of h) { if (x.t <= now) a = x; else break; }
    a = a || h[0];
    return a && { ...a, start: startT.current };
  }, []);
  const flashEl = useRef(null);
  const flashSpb = useRef(0.75);
  flashSpb.current = 60 / bpm;
  // Fired by the pendulum's frame loop on the audio clock, so the pulse lands with the click.
  const onFrameBeat = useCallback((a, n) => {
    const b = metro.current ? (a.beat + (n - a.n)) % Math.max(1, metro.current.beats) : (a.beat + (n - a.n)) % TAALS[taalIdRef.current].matras;
    setBeat(b);
    const el = flashEl.current;
    if (el?.animate) {
      el.classList.toggle("one", b === 0);
      el.animate([{ opacity: b === 0 ? 1 : 0.75 }, { opacity: 0 }], { duration: Math.max(90, Math.min(320, flashSpb.current * 700)), easing: "ease-out" });
    }
  }, []);
  const taalIdRef = useRef(taalId);
  taalIdRef.current = taalId;

  useEffect(() => {
    try { localStorage.setItem(METRO_KEY, JSON.stringify({ mode, bpm, beats, accents, subdiv, sound, volume, taalId, taalSound, flash })); } catch { /* blocked */ }
  }, [mode, bpm, beats, accents, subdiv, sound, volume, taalId, taalSound, flash]);

  const stop = () => {
    metro.current?.dispose(); metro.current = null;
    sched.current?.stop(); sched.current = null;
    setOn(false); setBeat(-1);
  };
  useEffect(() => stop, []);
  useEffect(() => { metro.current?.set({ bpm }); sched.current?.setBpm(bpm); }, [bpm]);
  useEffect(() => { metro.current?.set({ beats, accents, subdiv, sound, volume }); }, [beats, accents, subdiv, sound, volume]);
  useEffect(() => { sched.current?.setSound(taalSound); }, [taalSound]);
  useEffect(() => { sched.current?.setTaal(taalId); }, [taalId]);

  const onCycle = () => {
    cycles.current++;
    const t = trainerRef.current;
    if (t.trainer && cycles.current > 1 && (cycles.current - 1) % t.every === 0) {
      setBpm((b) => (b < t.target ? Math.min(t.target, b + t.step) : b));
    }
  };

  const start = (m = mode) => {
    cycles.current = 0;
    if (m === "beats") {
      const mt = new Metronome({ bpm, beats, accents, subdiv, sound, volume,
        onBeat: (b) => { if (b === 0) onCycle(); } });
      mt.start();
      metro.current = mt;
    } else {
      taalHist.current = [];
      let n = 0;
      const s = new TaalScheduler(getCtx(), { taalId, bpm, sound: taalSound, dayanHz: 294,
        onMatra: (i, time) => {
          const h = taalHist.current;
          h.push({ t: time, n: n++, beat: i, spb: 60 / s.bpm });
          if (h.length > 12) h.shift();
          if (i === 0) onCycle();
        } });
      startT.current = getCtx().currentTime + 0.15;
      s.start();
      sched.current = s;
    }
    setOn(true);
  };
  const switchMode = (m) => { const was = on; stop(); setMode(m); if (was) setTimeout(() => start(m), 30); };

  const tap = () => {
    const now = performance.now();
    taps.current = [...taps.current.filter((t) => now - t < 3000), now];
    if (taps.current.length >= 3) {
      const gaps = taps.current.slice(1).map((t, i) => t - taps.current[i]);
      const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      setBpm(Math.round(Math.max(30, Math.min(300, 60000 / avg))));
    }
  };
  const pickBeats = (n) => { setBeats(n); setAccents(defaultAccents(n)); setBeat(-1); };
  const cycleAccent = (i) => setAccents((a) => a.map((v, j) => (j !== i ? v : v >= 2 ? 1 : v >= 1 ? 0 : 2)));
  const spb = 60 / bpm;
  const meterLabel = METERS.find(([n]) => n === beats)?.[2] || `${beats} beats`;
  const flashRow = (
    <div className="row between wrap">
      <span><span className="row" style={{ gap: 6, fontWeight: 700 }}><Icon name="zap" size={16} /> Flash on beat</span>
        <span className="small muted">A pulse around the screen edge, for loud rooms.</span></span>
      <Seg value={flash} onChange={setFlash} options={[[false, "Off"], [true, "On"]]} />
    </div>
  );

  return (
    <div className="stack">
      <div className="card stack" style={{ textAlign: "center" }}>
        <Seg value={mode} onChange={switchMode} options={[["beats", "Beats (4/4, 3/4…)"], ["taal", "Taal theka"]]} />
        <Pendulum on={on} bpm={bpm} setBpm={setBpm} getAnchor={getAnchor} onFrameBeat={onFrameBeat} />
        <div>
          <div key={on ? beat : "x"} className={`bpm-big ${on && beat >= 0 ? "pulse" : ""}`}>{bpm}</div>
          <div className="tempo-name">{tempoName(bpm)}</div>
        </div>
        <input type="range" min="30" max="300" value={bpm} onChange={(e) => setBpm(+e.target.value)} aria-label="tempo" />
        <div className="row" style={{ justifyContent: "center", gap: 8 }}>
          <Stepper value={bpm} onChange={setBpm} step={1} min={30} max={300} />
          <button className="btn small" onClick={tap}>Tap tempo</button>
        </div>
        {mode === "beats" ? (
          <div className="stack-sm">
            <div className="beat-row">
              {accents.map((a, i) => (
                <button key={i} className={`a${String(a).replace(".", "")} ${i === beat && on ? "on" : ""}`} onClick={() => cycleAccent(i)}
                  title="Tap: accent → normal → silent">{i + 1}</button>
              ))}
            </div>
            <div className="small muted">{meterLabel} · tap a beat to accent, soften or silence it</div>
          </div>
        ) : (
          <div className="cycle-dots">
            {Array.from({ length: taal.matras }, (_, i) => {
              const v = isVibhagStart(taal, i) ? taal.marks[vibhagOf(taal, i)] : null;
              return <i key={i} className={`${i === 0 ? "sam" : ""} ${v === "0" ? "khali" : ""} ${i === beat ? "on" : ""}`} title={`${i + 1}${v ? ` (${v})` : ""}`} />;
            })}
          </div>
        )}
        <button className={`btn ${on ? "" : "primary"} block`} onClick={on ? stop : () => start()}>
          <Icon name={on ? "stop" : "play"} size={18} /> {on ? "Stop" : "Start"}
        </button>
      </div>

      {mode === "beats" ? (
        <div className="card stack-sm">
          <div style={{ fontWeight: 800 }}>Beats per bar</div>
          <div className="chip-row" style={{ flexWrap: "wrap" }}>
            {METERS.map(([n, , label]) => <button key={n} className={`chip ${beats === n ? "on" : ""}`} onClick={() => pickBeats(n)}>{label}</button>)}
            <Stepper value={beats} onChange={(n) => pickBeats(Math.max(1, Math.min(16, n)))} step={1} min={1} max={16} />
          </div>
          <div className="row between wrap"><span style={{ fontWeight: 700 }}>Subdivide</span>
            <Seg value={subdiv} onChange={setSubdiv} options={SUBDIVS} /></div>
          <div className="row between wrap"><span style={{ fontWeight: 700 }}>Sound</span>
            <Seg value={sound} onChange={setSound} options={METRO_SOUNDS} /></div>
          <label className="row between"><span style={{ fontWeight: 700 }}>Volume</span>
            <input type="range" min="0.1" max="1" step="0.05" value={volume} onChange={(e) => setVolume(+e.target.value)} style={{ width: 170 }} /></label>
          {flashRow}
        </div>
      ) : (
        <div className="card stack-sm">
          <div className="row between wrap">
            <span style={{ fontWeight: 700 }}>Taal</span>
            <select value={taalId} onChange={(e) => setTaalId(e.target.value)} style={{ width: 200 }}>
              {TAAL_IDS.map((t) => <option key={t} value={t}>{TAALS[t].name} ({TAALS[t].matras})</option>)}
            </select>
          </div>
          <div className="row between wrap"><span style={{ fontWeight: 700 }}>Sound</span><Seg value={taalSound} onChange={setTaalSound} options={[["tabla", "Tabla theka"], ["click", "Click"]]} /></div>
          {flashRow}
        </div>
      )}

      <div className="card stack-sm">
        <div className="row between">
          <div><div style={{ fontWeight: 800 }}>Speed trainer</div><div className="small muted">Raise the tempo automatically every few {mode === "beats" ? "bars" : "cycles"}.</div></div>
          <Seg value={trainer} onChange={setTrainer} options={[[false, "Off"], [true, "On"]]} />
        </div>
        {trainer && (
          <div className="stack-sm">
            <label className="row between small"><span>+ <b>{step}</b> BPM</span><input type="range" min="1" max="20" value={step} onChange={(e) => setStep(+e.target.value)} style={{ width: 190 }} /></label>
            <label className="row between small"><span>every <b>{every}</b> {mode === "beats" ? "bar" : "cycle"}{every > 1 ? "s" : ""}</span><input type="range" min="1" max="16" value={every} onChange={(e) => setEvery(+e.target.value)} style={{ width: 190 }} /></label>
            <label className="row between small"><span>up to <b>{target}</b> BPM</span><input type="range" min="40" max="300" value={target} onChange={(e) => setTarget(+e.target.value)} style={{ width: 190 }} /></label>
            {on && <div className="storage-bar"><div style={{ width: `${Math.min(100, (bpm / Math.max(bpm, target)) * 100)}%`, background: "var(--accent)" }} /></div>}
          </div>
        )}
      </div>
      {on && flash && <Portal><div ref={flashEl} className="beat-flash" aria-hidden="true" /></Portal>}
    </div>
  );
}

// ---------------- tanpura ----------------
function TanpuraTool() {
  const s = useStore();
  const [sa, setSa] = useState(s.settings.saName);
  const [first, setFirst] = useState("P");
  const [vol, setVol] = useState(0.5);
  const [on, setOn] = useState(false);
  const [plucks, setPlucks] = useState([0, 0, 0, 0]);
  const tan = useRef(null);
  const timers = useRef([]);

  const stop = () => { tan.current?.stop(); tan.current = null; timers.current.forEach(clearTimeout); setOn(false); };
  useEffect(() => stop, []);
  useEffect(() => { if (tan.current) tan.current.setSa(midiToHz(nameToMidi(sa))); }, [sa]);
  useEffect(() => { if (tan.current) tan.current.first = first; }, [first]);
  useEffect(() => { tan.current?.setVolume(vol * 0.3); }, [vol]);

  const start = () => {
    const t = new Tanpura(getCtx(), getCtx().destination, midiToHz(nameToMidi(sa)));
    t.first = first;
    t.setVolume(vol * 0.3);
    t.onPluck = (i, delay) => {
      timers.current.push(setTimeout(() => setPlucks((p) => p.map((v, j) => (j === i ? v + 1 : v))), delay));
    };
    t.start();
    tan.current = t;
    setOn(true);
  };

  const labels = [first === "m" ? "Ma" : first === "N" ? "Ni" : "Pa", "Sa", "Sa", "Sa (low)"];
  return (
    <div className="stack">
      <div className="card stack" style={{ textAlign: "center" }}>
        <div className="strings">
          {plucks.map((n, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <div key={n} className={`string ${n ? "pluck" : ""}`} style={{ height: 130, width: i === 3 ? 4 : 3 }} />
              <span className="small muted" style={{ fontWeight: 700 }}>{labels[i]}</span>
            </div>
          ))}
        </div>
        <button className={`btn ${on ? "" : "primary"} block`} onClick={on ? stop : start}><Icon name={on ? "stop" : "play"} size={18} /> {on ? "Stop drone" : "Start drone"}</button>
        <div className="small muted" style={{ textAlign: "left" }}>
          A tanpura plucks its 4 strings one after another. Each keeps ringing, so together they make one steady hum around
          your <b>Sa</b> — your home note. Play along and listen: <b>in tune sounds still, out of tune wobbles.</b>{" "}
          <a href="#/visual/intonation" onClick={(e) => { e.preventDefault(); go("visual/intonation"); }}>Hear the difference →</a>
        </div>
      </div>
      <div className="card stack-sm">
        <div className="row between"><span style={{ fontWeight: 700 }}>Sa</span><SaPicker value={sa} onChange={(v) => { setSa(v); }} /></div>
        <div className="row between wrap">
          <span style={{ fontWeight: 700 }}>First string</span>
          <Seg value={first} onChange={setFirst} options={[["P", "Pa"], ["m", "Ma"], ["N", "Ni"]]} />
        </div>
        <div className="small muted">Not sure? Leave it on <b>Pa</b> — that suits most music. A raag that never uses Pa (like Malkauns) uses Ma; Marwa and Puriya use Ni.</div>
        <label className="row" style={{ gap: 10 }}><Icon name="volume" size={18} /><input type="range" min="0.05" max="1" step="0.05" value={vol} onChange={(e) => setVol(+e.target.value)} /></label>
        {sa !== s.settings.saName && <button className="btn small tonal" onClick={() => setSetting("saName", sa)}>Make {sa.replace(/\d/, "")} my default Sa</button>}
      </div>
    </div>
  );
}

// ---------------- tuning ----------------
function TuningTool() {
  const s = useStore();
  const [tuning, setTuning] = useState(s.settings.tuning);
  const [active, setActive] = useState(null);
  const stopRef = useRef(null);
  const saMidi = nameToMidi(s.settings.saName);
  const strings = openStrings(tuning, saMidi);

  const toggle = (i) => {
    stopRef.current?.();
    stopRef.current = null;
    if (active === i) { setActive(null); return; }
    stopRef.current = startDrone(midiToHz(strings[i]));
    setActive(i);
  };
  useEffect(() => () => stopRef.current?.(), []);

  return (
    <div className="stack">
      <TunerCard />
      <div className="card stack-sm">
        <Seg value={tuning} onChange={(v) => { stopRef.current?.(); setActive(null); setTuning(v); setSetting("tuning", v); }}
          options={Object.entries(TUNING_INFO).map(([k, v]) => [k, v.name])} />
        <div className="small muted">{tuning === "indian" ? `Strings tuned P, S P S' for your Sa (${s.settings.saName.replace(/\d/, "")}) — change Sa in Settings.` : "Standard tuning, A4 = 440 Hz. Tune A first, then D, G and E."}</div>
      </div>
      <div className="grid-2">
        {strings.map((m, i) => (
          <button key={i} className={`card ${active === i ? "" : "tap"}`} onClick={() => toggle(i)}
            style={{ textAlign: "center", border: active === i ? "2px solid var(--accent)" : undefined, cursor: "pointer" }}>
            <div className="serif" style={{ fontSize: 40, fontWeight: 800 }}>{midiToName(m).replace(/\d/, "")}</div>
            <div className="small muted">{midiToName(m)} · {midiToHz(m).toFixed(1)} Hz</div>
            <div className="small" style={{ marginTop: 6, fontWeight: 700, color: active === i ? "var(--accent)" : "var(--muted)" }}>
              {active === i ? "♪ sounding — tap to stop" : `string ${4 - i} · tap to hear`}
            </div>
          </button>
        ))}
      </div>
      <div className="callout tip small">Bow the string while the reference sounds. If you hear slow "wah-wah" beats, you're close — turn the fine tuner until the beats disappear.</div>
    </div>
  );
}

// ---------------- fingerboard ----------------
function FingerboardTool() {
  const s = useStore();
  const [raag, setRaag] = useState("all");
  const [ping, setPing] = useState(null);
  const saName = s.settings.saName;
  const saMidi = nameToMidi(saName);
  const tuning = s.settings.tuning;
  const strings = openStrings(tuning, saMidi);
  const allowed = raag === "all" ? null : new Set(raagSwaras(RAAGS.find((r) => r.id === raag)));
  const W = 300, TOP = 40, ROW = 34, X0 = 60, DX = 60;
  const H = TOP + ROW * 8 + 20;

  const dots = [];
  strings.forEach((open, si) => {
    for (let semis = 0; semis <= 7; semis++) {
      const midi = open + semis;
      const f = fingerFor(midi, tuning, saMidi);
      if (!f || f.string !== si) continue; // show each pitch on its first-position string only
      const swIdx = (((midi - saMidi) % 12) + 12) % 12;
      if (allowed && !allowed.has(swIdx)) continue;
      const oct = Math.floor((midi - saMidi) / 12);
      dots.push({ si, semis, midi, swIdx, oct, f });
    }
  });

  return (
    <div className="stack">
      <div className="card stack-sm">
        <div className="row between wrap" style={{ gap: 8 }}>
          <span className="small muted">Sa = <strong>{saName.replace(/\d/, "")}</strong> · {TUNING_INFO[tuning].name}</span>
          <Seg value={tuning} onChange={(v) => setSetting("tuning", v)} options={[["western", "G D A E"], ["indian", "Indian"]]} />
        </div>
        <Chips value={raag} onChange={setRaag} options={[["all", "All 12 swaras"], ...RAAGS.map((r) => [r.id, r.name])]} />
      </div>
      <div className="card fb-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 380 }}>
          <rect x={X0 - 22} y={TOP - 10} width={DX * 3 + 44} height={ROW * 7.6 + 20} rx="10" fill="#1c1917" />
          <rect x={X0 - 22} y={TOP - 12} width={DX * 3 + 44} height="6" rx="2" fill="#e7e5e4" />
          {[1, 2, 3, 4, 5, 6, 7].map((r) => <line key={r} x1={X0 - 22} x2={X0 + DX * 3 + 22} y1={TOP + r * ROW - ROW / 2} y2={TOP + r * ROW - ROW / 2} stroke="#3f3a36" strokeDasharray="2 4" />)}
          {strings.map((m, i) => (
            <g key={i}>
              <line x1={X0 + i * DX} x2={X0 + i * DX} y1={TOP - 6} y2={TOP + ROW * 7.6} stroke="#d6d3d1" strokeWidth={2.4 - i * 0.4} />
              <text x={X0 + i * DX} y={TOP - 18} textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--ink-2)">{midiToName(m).replace(/\d/, "")}</text>
            </g>
          ))}
          {["open", "1 low", "1", "2 low", "2", "3", "3 high", "4"].map((t, r) => (
            <text key={r} x={4} y={TOP + r * ROW + 4} fontSize="10" fill="var(--muted)" fontWeight="700">{t}</text>
          ))}
          {dots.map((d) => {
            const cx = X0 + d.si * DX;
            const cy = TOP + d.semis * ROW;
            const isSa = d.swIdx === 0;
            const key = `${d.si}-${d.semis}`;
            return (
              <g key={key} className={`fb-dot ${ping === key ? "ping" : ""}`} onClick={() => { playMidi(d.midi, 0.8); setPing(null); requestAnimationFrame(() => setPing(key)); }}>
                <circle cx={cx} cy={cy} r="14" fill={isSa ? "var(--accent)" : d.semis === 0 ? "#57534e" : "#2563eb"} stroke="#fff" strokeWidth="1.5" />
                <text x={cx} y={cy + 4} textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff">
                  {SWARA_NAMES[d.swIdx]}{d.oct > 0 ? "'" : d.oct < 0 ? "," : ""}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="small muted">Rows are half-steps from the nut (first position). Orange = Sa, grey = open strings. Tap a dot to hear it. Komal swaras are lowercase.</div>
    </div>
  );
}

function raagSwaras(r) {
  if (!r) return [];
  const set = new Set();
  for (const str of [r.aroh, r.avroh]) {
    try {
      for (const bar of parseLine(str).bars) for (const beat of bar) for (const p of beat.parts) if (p.kind === "note") set.add(p.idx);
    } catch { /* ignore */ }
  }
  return [...set];
}

// ---------------- taals ----------------
function TaalsTool() {
  const [playing, setPlaying] = useState(null);
  const [beat, setBeat] = useState(-1);
  const [bpm, setBpm] = useState(80);
  const sched = useRef(null);
  const stop = () => { sched.current?.stop(); sched.current = null; setPlaying(null); setBeat(-1); };
  useEffect(() => stop, []);
  const play = (id) => {
    stop();
    const s = new TaalScheduler(getCtx(), { taalId: id, bpm, sound: "tabla", dayanHz: 294, onMatra: setBeat });
    s.start();
    sched.current = s;
    setPlaying(id);
  };
  return (
    <div className="stack">
      <div className="row between"><span className="small muted">Theka tempo</span><Stepper value={bpm} onChange={(v) => { setBpm(v); sched.current?.setBpm(v); }} step={4} min={40} max={240} unit="BPM" /></div>
      {TAAL_IDS.map((id) => {
        const t = TAALS[id];
        let idx = 0;
        return (
          <div key={id} className="card stack-sm">
            <div className="row">
              <div className="grow">
                <h3 className="h2">{t.name}</h3>
                <div className="small muted">{t.matras} matras · vibhags {t.vibhags.join("+")} · marks {t.marks.join(" ")}</div>
              </div>
              <button className={`play-main ${playing === id ? "" : "tonal"}`} style={{ width: 44, height: 44 }} onClick={() => (playing === id ? stop() : play(id))}
                aria-label={playing === id ? `stop ${t.name}` : `play ${t.name} theka`}><Icon name={playing === id ? "stop" : "play"} size={18} /></button>
            </div>
            <div className="theka-grid">
              {t.vibhags.map((len, v) => (
                <div className="vib" key={v}>
                  {Array.from({ length: len }, () => {
                    const m = idx++;
                    return <div key={m} className={`bol ${playing === id && beat === m ? "on" : ""}`}>{m === t.vibhags.slice(0, v).reduce((a, b) => a + b, 0) && <span className="m">{t.marks[v]}</span>}{t.bols[m].label}</div>;
                  })}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------------- raags ----------------
function RaagsTool() {
  const s = useStore();
  const [open, setOpen] = useState(null);
  const [playing, setPlaying] = useState(null);
  const player = useRef(null);
  useEffect(() => () => player.current?.stop(), []);
  const saMidi = nameToMidi(s.settings.saName);
  const play = (r, which) => {
    const key = `${r.id}-${which}`;
    if (!player.current) player.current = new MelodyPlayer();
    if (playing === key) { player.current.stop(); setPlaying(null); return; }
    const { events, totalBeats } = toEvents([parseLine(r[which])]);
    player.current.play({ events, totalBeats, saMidi, bpm: 90, onEnd: () => setPlaying(null) });
    setPlaying(key);
  };
  return (
    <div className="stack stagger">
      {RAAGS.map((r) => {
        const films = FILM_SONGS.filter((f) => f.raag === r.id);
        const songs = SONGS.filter((x) => x.raag === r.id);
        const ex = EXERCISES.find((e) => e.id === `ex-${r.id}`);
        const isOpen = open === r.id;
        return (
          <div key={r.id} className="card">
            <div className="row" style={{ cursor: "pointer" }} onClick={() => setOpen(isOpen ? null : r.id)}>
              <div className="grow">
                <h3 className="h2">{r.name}</h3>
                <div className="small muted">{r.thaat} thaat · {r.time}</div>
              </div>
              <Icon name={isOpen ? "x" : "right"} size={18} />
            </div>
            <div className="stack-sm" style={{ marginTop: 10 }}>
              {[["aroh", "Aroh ↑"], ["avroh", "Avroh ↓"]].map(([k, label]) => (
                <div key={k} className="row" style={{ gap: 10 }}>
                  <button className="icon-btn" onClick={() => play(r, k)} aria-label={`play ${k}`}><Icon name={playing === `${r.id}-${k}` ? "stop" : "play"} size={14} /></button>
                  <span className="small muted" style={{ width: 62 }}>{label}</span>
                  <span style={{ fontWeight: 800, letterSpacing: 1 }}>{r[k]}</span>
                </div>
              ))}
            </div>
            {isOpen && (
              <div className="stack-sm pop" style={{ marginTop: 12 }}>
                <div className="tags">
                  {r.vadi && <Tag tone="accent">Vadi {r.vadi}</Tag>}
                  {r.samvadi && <Tag tone="accent">Samvadi {r.samvadi}</Tag>}
                  <Tag>{r.mood}</Tag>
                </div>
                {r.pakad && <div className="small"><strong>Pakad:</strong> {r.pakad}</div>}
                <p className="sub small">{r.notes}</p>
                <div className="row wrap" style={{ gap: 6 }}>
                  {ex && <button className="chip" onClick={() => go(`exercise/${ex.id}`)}><Icon name="target" size={14} />{ex.title}</button>}
                  {songs.map((x) => <button key={x.id} className="chip" onClick={() => go(`song/${x.id}`)}><Icon name="music" size={14} />{x.title}</button>)}
                  {films.map((f) => <button key={f.id} className="chip" onClick={() => go(`song/${f.id}`)}><Icon name="film" size={14} />{f.title}</button>)}
                </div>
              </div>
            )}
          </div>
        );
      })}
      <p className="small muted">Aroh/avroh are played on your Sa ({s.settings.saName.replace(/\d/, "")}). Film-song raags are from chandrakantha.com and Wikipedia.</p>
    </div>
  );
}

function GlossaryTool() {
  const [q, setQ] = useState("");
  const list = GLOSSARY.filter(([t, d]) => `${t} ${d}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="stack">
      <input type="search" placeholder="Search terms…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="card">
        {list.map(([t, d]) => (
          <div key={t} className="list-item"><strong style={{ minWidth: 120 }}>{t}</strong><span className="muted" style={{ lineHeight: 1.5 }}>{d}</span></div>
        ))}
      </div>
    </div>
  );
}

const TOOL_CHIPS = TOOL_TABS.map(([id, icon, label]) => [id, <><Icon name={icon} size={16} />{label}</>]);

export function ToolsPage({ tool = "metronome" }) {
  const active = TOOL_TABS.some(([k]) => k === tool) ? tool : "metronome";
  return (
    <div className="page stack">
      <PageHead kicker="Tools" title={TOOL_TABS.find(([k]) => k === active)[2]} />
      <div className="tool-tabs"><Chips value={active} onChange={(v) => go(`tools/${v}`)} options={TOOL_CHIPS} /></div>
      <div key={active} className="page">
        {active === "metronome" && <MetronomeTool />}
        {active === "tanpura" && <TanpuraTool />}
        {active === "tuning" && <TuningTool />}
        {active === "fingerboard" && <FingerboardTool />}
        {active === "taals" && <TaalsTool />}
        {active === "raags" && <RaagsTool />}
        {active === "glossary" && <GlossaryTool />}
      </div>
      <button className="link-row" onClick={() => go("print")} style={{ textAlign: "left" }}><span className="lk-icon"><Icon name="print" size={16} /></span><span className="grow">Printables: blank sargam sheets, staff paper, practice log, songbook</span><Icon name="right" size={14} /></button>
      <a className="link-row" href="/riyaz.html"><span className="lk-icon"><Icon name="sparkle" size={16} /></span><span className="grow">Labs: the old riyaz detector (experimental)</span><Icon name="right" size={14} /></a>
    </div>
  );
}
