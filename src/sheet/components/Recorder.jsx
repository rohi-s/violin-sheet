import React, { useEffect, useRef, useState } from "react";
import { startRecorder } from "../lib/recorder.js";
import { addRecording } from "../lib/recordings.js";
import { importFiles } from "../lib/media.js";
import { getRecordContext, useRecordContextValue, useRecorderOpen, closeRecorder } from "../lib/recordCtx.js";
import { go } from "../lib/session.js";
import { fmtClock } from "../lib/dates.js";
import { getCtx } from "../lib/audio.js";
import { TaalScheduler } from "../../audio/scheduler.js";
import { Icon, Sheet, Seg, Stepper, toast } from "./ui.jsx";

const BARS = 28;

export function RecorderSheet() {
  const open = useRecorderOpen();
  const linked = useRecordContextValue();
  const [phase, setPhase] = useState("idle"); // idle | rec | saving
  const [secs, setSecs] = useState(0);
  const [levels, setLevels] = useState(() => new Array(BARS).fill(0));
  const [click, setClick] = useState("off");
  const [bpm, setBpm] = useState(80);
  const [error, setError] = useState(null);
  const rec = useRef(null);
  const sched = useRef(null);
  const timer = useRef(0);
  const started = useRef(0);
  const fileIn = useRef(null);
  const wake = useRef(null);
  // Browsers only allow the microphone on https or localhost — not on a plain http home address.
  const canRecord = typeof window !== "undefined" && window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;

  const addFiles = async (files) => {
    if (!files?.length) return;
    const ctx = getRecordContext();
    const saved = await importFiles(files, ctx ? { linkedId: ctx.linkedId, linkedKind: ctx.linkedKind, linkedTitle: ctx.linkedTitle } : {}, { fresh: true });
    closeRecorder();
    toast(saved.length === 1 ? `${saved[0].kind === "photo" ? "Photo" : saved[0].kind === "video" ? "Video" : "Recording"} added` : `${saved.length} items added`,
      { label: "Open", run: () => go(saved[0].kind === "photo" ? "library/photos" : "library") });
  };

  useEffect(() => { if (open && linked?.bpm) setBpm(linked.bpm); }, [open, linked?.bpm]);

  const cleanupAux = () => {
    wake.current?.release?.().catch?.(() => {});
    wake.current = null;
    clearInterval(timer.current);
    sched.current?.stop();
    sched.current = null;
  };

  const start = async () => {
    setError(null);
    try {
      let last = 0;
      rec.current = await startRecorder((lv) => {
        const now = performance.now();
        if (now - last < 60) return; // ~16 fps is plenty for the meter
        last = now;
        setLevels((l) => [...l.slice(1), lv]);
      });
      if (click !== "off") {
        const s = new TaalScheduler(getCtx(), { taalId: linked?.taalId || "keherwa", bpm, sound: click, dayanHz: 294 });
        s.start();
        sched.current = s;
      }
      // Keep the screen on for the whole take — a sleeping phone can cut the recording.
      try { wake.current = await navigator.wakeLock?.request("screen"); } catch { /* unsupported */ }
      started.current = Date.now();
      setSecs(0);
      timer.current = setInterval(() => setSecs((Date.now() - started.current) / 1000), 250);
      setPhase("rec");
    } catch (e) {
      setError(e?.name === "NotAllowedError" ? "Microphone permission was denied — allow it in the browser's site settings." : `Couldn't start recording: ${e?.message || e}`);
    }
  };

  const stop = async () => {
    cleanupAux();
    setPhase("saving");
    try {
      const out = await rec.current.stop();
      rec.current = null;
      const ctx = getRecordContext();
      const when = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const title = ctx ? `${ctx.linkedTitle}${click !== "off" ? ` · ${bpm} BPM` : ""}` : `Practice take · ${when}`;
      await addRecording(out.blob, {
        title, mime: out.mime, durationSec: out.durationSec, peaks: out.peaks,
        linkedId: ctx?.linkedId || null, linkedKind: ctx?.linkedKind || null, linkedTitle: ctx?.linkedTitle || null,
        bpm: click !== "off" ? bpm : null,
      });
      setPhase("idle");
      closeRecorder();
      toast(`Saved · ${fmtClock(out.durationSec)}`, { label: "Open", run: () => go("library") });
    } catch (e) {
      setPhase("idle");
      setError(`Saving failed: ${e?.message || e}`);
    }
  };

  const cancel = () => {
    cleanupAux();
    rec.current?.cancel();
    rec.current = null;
    setPhase("idle");
  };

  const close = () => {
    if (phase === "rec") { stop(); return; } // closing mid-take saves it rather than losing it
    closeRecorder();
  };

  return (
    <Sheet open={open} onClose={close} title={phase === "rec" ? "Recording" : "New recording"}>
      <div className="stack" style={{ textAlign: "center" }}>
        {linked && <div className="tag accent" style={{ alignSelf: "center" }}><Icon name="link" size={12} /> {linked.linkedKind}: {linked.linkedTitle}</div>}

        {canRecord && (
          <>
        <div className="meter-bars" aria-hidden="true">
          {levels.map((v, i) => <span key={i} style={{ height: `${8 + Math.min(1, v) * 62}px`, opacity: phase === "rec" ? 1 : 0.25 }} />)}
        </div>
        <div className="rec-clock">{fmtClock(secs)}</div>
          </>
        )}

        {!canRecord ? (
          <div className="callout tip small" style={{ textAlign: "left" }}>
            Recording isn't available at this address — browsers only allow the microphone on secure (https) pages.
            Record on your phone in the Violin Sheet app; it lands here once synced. You can still add a photo, video or audio file below.
          </div>
        ) : phase !== "rec" ? (
          <button className="rec-big" onClick={start} disabled={phase === "saving"} aria-label="start recording">
            <Icon name="mic" size={34} />
          </button>
        ) : (
          <button className="rec-big on" onClick={stop} aria-label="stop and save"><span className="sq" /></button>
        )}
        {canRecord && <div className="small muted">{phase === "rec" ? "Tap to stop & save" : phase === "saving" ? "Saving…" : "Tap to record"}</div>}

        {phase === "idle" && canRecord && (
          <div className="card flat stack-sm" style={{ textAlign: "left" }}>
            <div className="row between wrap">
              <span style={{ fontWeight: 700 }}>Beat while recording</span>
              <Seg value={click} onChange={setClick} options={[["off", "Off"], ["click", "Click"], ["tabla", "Tabla"]]} />
            </div>
            {click !== "off" && (
              <>
                <div className="row" style={{ gap: 10 }}>
                  <input type="range" min="30" max="240" value={bpm} onChange={(e) => setBpm(+e.target.value)} aria-label="tempo" className="grow" />
                  <Stepper value={bpm} onChange={setBpm} step={2} min={30} max={300} unit="BPM" />
                </div>
                <span className="small muted"><Icon name="headphones" size={14} /> Use headphones so the beat isn't recorded</span>
              </>
            )}
          </div>
        )}
        {phase === "idle" && (
          <>
            <button className="btn ghost small" onClick={() => fileIn.current?.click()} style={{ alignSelf: "center" }}>
              <Icon name="camera" size={15} /> {canRecord ? "Add a photo or video instead" : "Add a photo, video or audio file"}
            </button>
            <input ref={fileIn} type="file" accept={canRecord ? "image/*,video/*" : "image/*,video/*,audio/*"} hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          </>
        )}
        {phase === "rec" && <button className="btn ghost small" onClick={cancel}>Discard this take</button>}
        {error && <div className="callout warn small" style={{ textAlign: "left" }}>{error}</div>}
      </div>
    </Sheet>
  );
}
