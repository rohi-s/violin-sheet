// Practice dock: on wide screens, the tools you reach for while reading a
// song or lesson stay on the right — timer, a compact metronome, the tanpura,
// and record. Hidden on phones (CSS), where the same tools live in their tabs.
// ≥1440px it is docked (can be hidden, remembered — SheetApp's layout state);
// 1100–1439px it opens as an overlay drawer (`drawer`) from the edge handle.
// It stays mounted while hidden, so a running metronome/drone keeps going.
// Its buttons are tonal: the page beside it owns the one gradient primary action.
// A card whose tool the page already shows (Tools → Metronome / Tanpura, Today's
// session timer) steps aside — unless it is running, so it can still be stopped.

import React, { useEffect, useRef, useState } from "react";
import { useStore } from "../lib/store.js";
import { useTimer, startTimer, pauseTimer, go, useRoute } from "../lib/session.js";
import { useRecordContextValue, openRecorder } from "../lib/recordCtx.js";
import { fmtClock, fmtMinutes, todayKey } from "../lib/dates.js";
import { getCtx } from "../lib/audio.js";
import { nameToMidi, midiToHz, swaraToWestern } from "../lib/notation.js";
import { Metronome, tempoName, defaultAccents } from "../lib/metronome.js";
import { Tanpura } from "../../audio/tanpura.js";
import { Icon, Ring, Seg } from "./ui.jsx";
import { HubChip, SyncSheet } from "./Sync.jsx";

function DockMetronome({ suggested, here }) {
  const [bpm, setBpm] = useState(80);
  const [beats, setBeats] = useState(4);
  const [on, setOn] = useState(false);
  const [beat, setBeat] = useState(-1);
  const m = useRef(null);
  useEffect(() => () => m.current?.dispose(), []);
  useEffect(() => { m.current?.set({ bpm }); }, [bpm]);
  useEffect(() => { m.current?.set({ beats, accents: defaultAccents(beats) }); setBeat(-1); }, [beats]);
  const toggle = () => {
    if (on) { m.current?.dispose(); m.current = null; setOn(false); setBeat(-1); return; }
    const mt = new Metronome({ bpm, beats, sound: "click", volume: 0.75, onBeat: (b) => setBeat(b) });
    mt.start();
    m.current = mt;
    setOn(true);
  };
  return (
    <div className={`dock-card stack-sm ${here && !on ? "dock-dup" : ""}`}>
      <div className="row between">
        <span className="dock-title"><Icon name="metro" size={15} /> Metronome</span>
        <span className="small muted">{tempoName(bpm).split(" · ")[0]}</span>
      </div>
      <div className="row" style={{ gap: 10 }}>
        <button className="icon-btn" onClick={() => setBpm((b) => Math.max(30, b - 2))} aria-label="slower"><Icon name="minus" size={16} /></button>
        <div className="dock-bpm grow"><b>{bpm}</b><span className="small muted"> BPM</span></div>
        <button className="icon-btn" onClick={() => setBpm((b) => Math.min(300, b + 2))} aria-label="faster"><Icon name="plus" size={16} /></button>
      </div>
      <input type="range" min="30" max="240" value={bpm} onChange={(e) => setBpm(+e.target.value)} aria-label="tempo" />
      <div className="row between">
        <Seg value={beats} onChange={setBeats} options={[[2, "2"], [3, "3"], [4, "4"], [6, "6"]]} />
        <div className="dock-beats">{Array.from({ length: beats }, (_, i) => <i key={i} className={`${i === 0 ? "one" : ""} ${on && i === beat ? "on" : ""}`} />)}</div>
      </div>
      {suggested && suggested !== bpm && (
        <button className="chip" onClick={() => setBpm(suggested)}>Use this page's tempo · {suggested}</button>
      )}
      <button className={`btn small ${on ? "" : "tonal"} block`} onClick={toggle}><Icon name={on ? "stop" : "play"} size={14} /> {on ? "Stop" : "Start"}</button>
    </div>
  );
}

function DockTanpura({ here }) {
  const s = useStore();
  const [on, setOn] = useState(false);
  const [vol, setVol] = useState(0.45);
  const t = useRef(null);
  const saName = s.settings.saName;
  useEffect(() => () => t.current?.stop(), []);
  useEffect(() => { t.current?.setSa?.(midiToHz(nameToMidi(saName))); }, [saName]);
  useEffect(() => { t.current?.setVolume(vol * 0.3); }, [vol]);
  const toggle = () => {
    if (on) { t.current?.stop(); t.current = null; setOn(false); return; }
    const tp = new Tanpura(getCtx(), getCtx().destination, midiToHz(nameToMidi(saName)));
    tp.setVolume(vol * 0.3);
    tp.start();
    t.current = tp;
    setOn(true);
  };
  return (
    <div className={`dock-card stack-sm ${here && !on ? "dock-dup" : ""}`}>
      <div className="row between">
        <span className="dock-title"><Icon name="tanpura" size={15} /> Tanpura</span>
        <span className="small muted">Sa = {swaraToWestern(0, 0, saName)}</span>
      </div>
      <label className="row small muted" style={{ gap: 8 }}>volume
        <input type="range" min="0.1" max="1" step="0.05" value={vol} onChange={(e) => setVol(+e.target.value)} className="grow" />
      </label>
      <button className={`btn small ${on ? "" : "tonal"} block`} onClick={toggle}><Icon name={on ? "stop" : "play"} size={14} /> {on ? "Stop drone" : "Start drone"}</button>
    </div>
  );
}

// `onSync` opens the app-level Sync sheet: a sheet rendered inside the dock would be
// trapped in it (the dock's backdrop-filter makes it the containing block for fixed children).
export function PracticeDock({ onHide, onSync, drawer = false }) {
  const s = useStore();
  const timer = useTimer();
  const linked = useRecordContextValue();
  const [sync, setSync] = useState(false);
  const goalSec = s.settings.goalMin * 60;
  const todaySec = (s.practice[todayKey()] || 0) + timer.chunk;
  const nextStep = s.routineSteps.find((x) => !(s.routine[todayKey()] || {})[x.id]);
  const [head, sub] = useRoute().split("/");
  const toolHere = head === "tools" ? sub || "metronome" : null;
  return (
    <aside className="dock" aria-label="practice dock">
      <div className="row between">
        <span className="kicker">Practice dock</span>
        <div className="row" style={{ gap: 6 }}>
          <HubChip onOpen={onSync || (() => setSync(true))} />
          {onHide && (
            <button className="icon-btn ghost dock-hide" onClick={onHide}
              aria-label={drawer ? "Close practice dock" : "Hide practice dock"} title={drawer ? "Close (Esc)" : "Hide practice dock (])"}>
              <Icon name={drawer ? "x" : "chevronsRight"} size={16} />
            </button>
          )}
        </div>
      </div>

      <div className={`dock-card ${head === "today" ? "dock-dup" : ""}`}>
        <div className="row" style={{ gap: 12 }}>
          <Ring value={todaySec / goalSec} size={64} stroke={7}>
            <span style={{ fontSize: 12 }}>{Math.floor(todaySec / 60)}m</span>
          </Ring>
          <div className="grow">
            <div className="dock-clock">{fmtClock(timer.elapsed)}</div>
            <div className="small muted">{todaySec >= goalSec ? "Goal reached 🌟" : `${fmtMinutes(goalSec - todaySec)} to today's goal`}</div>
          </div>
        </div>
        <button className={`btn small ${timer.running ? "" : "tonal"} block`} style={{ marginTop: 10 }} onClick={() => (timer.running ? pauseTimer() : startTimer())}>
          <Icon name={timer.running ? "pause" : "play"} size={14} /> {timer.running ? "Pause session" : timer.elapsed > 0 ? "Resume session" : "Start session"}
        </button>
        {nextStep && (
          <button className="dock-next" onClick={() => go("today")}>Up next: <b>{nextStep.text}</b></button>
        )}
      </div>

      <DockMetronome suggested={linked?.bpm} here={toolHere === "metronome"} />
      <DockTanpura here={toolHere === "tanpura"} />

      <div className="dock-card stack-sm">
        <span className="dock-title"><Icon name="mic" size={15} /> Record</span>
        <div className="small muted">{linked ? <>Files under <b>{linked.linkedTitle}</b></> : "Free practice — open a song or exercise to file it there"}</div>
        <button className="btn rec-tonal small block" onClick={openRecorder}><Icon name="mic" size={14} /> Record a take</button>
      </div>
      {!onSync && <SyncSheet open={sync} onClose={() => setSync(false)} />}
    </aside>
  );
}
