// Violin Capture — the phone companion. One screen: record a take, snap a
// progress photo or video, file it under an exercise/song, and it syncs to the
// hub (and so to the main app's timeline) on its own.

import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { startRecorder } from "../sheet/lib/recorder.js";
import { addRecording, useRecordings } from "../sheet/lib/recordings.js";
import { importFiles } from "../sheet/lib/media.js";
import { startAutoSync, useHubStatus } from "../sheet/lib/hub.js";
import { Metronome } from "../sheet/lib/metronome.js";
import { fmtClock } from "../sheet/lib/dates.js";
import { useStore } from "../sheet/lib/store.js";
import { Icon, Sheet, Toasts, toast } from "../sheet/components/ui.jsx";
import { HubChip, SyncSheet, consumePairingHash } from "../sheet/components/Sync.jsx";
import { AudioPlayer, PhotoView, VideoView, MediaEditor, LinkPicker, SyncBadge, PhotoViewer, Waveform, kindOfItem } from "../sheet/components/Media.jsx";

// The mic-lending banner (and the pitch/listen code behind it) loads after the
// first paint — it only ever shows while another device is listening.
const LazyMicBanner = lazy(() => import("../sheet/components/Listen.jsx").then((m) => ({ default: m.MicBanner })));
const MicBanner = (props) => <Suspense fallback={null}><LazyMicBanner {...props} /></Suspense>;

const LINK_KEY = "violin-capture.link.v1";
const loadLink = () => { try { return JSON.parse(localStorage.getItem(LINK_KEY)) || { current: null, recent: [] }; } catch { return { current: null, recent: [] }; } };

function useTheme() {
  const s = useStore();
  useEffect(() => {
    const pref = s.settings.theme;
    const apply = () => {
      const dark = pref === "dark" || (pref === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b1020" : "#f6f3ec");
    };
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener?.("change", apply);
    return () => mq.removeEventListener?.("change", apply);
  }, [s.settings.theme]);
}

function ReviewSheet({ item, onClose, onOpenPhoto }) {
  const kind = item ? kindOfItem(item) : null;
  return (
    <Sheet open={!!item} onClose={onClose} title={kind === "photo" ? "Photo saved" : kind === "video" ? "Video saved" : "Take saved"}>
      {item && (
        <div className="stack">
          {kind === "audio" && <AudioPlayer item={item} compact />}
          {kind === "photo" && <PhotoView item={item} onOpen={onOpenPhoto} />}
          {kind === "video" && <VideoView item={item} />}
          <MediaEditor item={item} onDeleted={onClose} />
          <button className="btn primary block" onClick={onClose}><Icon name="check" size={16} /> Done</button>
        </div>
      )}
    </Sheet>
  );
}

const RING = 2 * Math.PI * 70;

export default function Companion() {
  useTheme();
  const { list, loaded } = useRecordings();
  const hub = useHubStatus();
  const [link, setLinkState] = useState(loadLink);
  const [phase, setPhase] = useState("idle"); // idle | rec | saving
  const [secs, setSecs] = useState(0);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState(null);
  const [reviewId, setReviewId] = useState(null);
  const [picker, setPicker] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [click, setClick] = useState(false);
  const [bpm, setBpm] = useState(80);
  const [beat, setBeat] = useState(-1);
  const [viewer, setViewer] = useState(null);
  const [install, setInstall] = useState(null);
  const rec = useRef(null);
  const metro = useRef(null);
  const timer = useRef(0);
  const started = useRef(0);
  const wake = useRef(null);
  const photoIn = useRef(null);
  const videoIn = useRef(null);
  const galleryIn = useRef(null);
  const audioIn = useRef(null);

  const live = typeof window !== "undefined" && window.isSecureContext && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";

  useEffect(() => { consumePairingHash(); startAutoSync(); }, []);
  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setInstall(e); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);
  useEffect(() => () => { clearInterval(timer.current); metro.current?.dispose(); rec.current?.cancel(); }, []);

  const setLink = (t) => {
    const next = {
      current: t ? { id: t.id, kind: t.kind, title: t.title } : null,
      recent: t ? [t.id, ...link.recent.filter((x) => x !== t.id)].slice(0, 6) : link.recent,
    };
    setLinkState(next);
    try { localStorage.setItem(LINK_KEY, JSON.stringify(next)); } catch { /* blocked */ }
  };
  const linkFields = () => (link.current ? { linkedId: link.current.id, linkedKind: link.current.kind, linkedTitle: link.current.title } : { linkedId: null, linkedKind: null, linkedTitle: null });

  const start = async () => {
    setError(null);
    try {
      let last = 0;
      rec.current = await startRecorder((lv) => {
        const now = performance.now();
        if (now - last < 50) return;
        last = now;
        setLevel(lv);
      });
      if (click) {
        metro.current = new Metronome({ bpm, beats: 4, sound: "click", volume: 0.7, onBeat: (b) => setBeat(b) });
        metro.current.start();
      }
      try { wake.current = await navigator.wakeLock?.request("screen"); } catch { /* optional */ }
      started.current = Date.now();
      setSecs(0);
      timer.current = setInterval(() => setSecs((Date.now() - started.current) / 1000), 200);
      setPhase("rec");
      navigator.vibrate?.(20);
    } catch (e) {
      setError(e?.name === "NotAllowedError" ? "Microphone permission was denied — allow it for this site in Chrome's settings." : `Couldn't start recording: ${e?.message || e}`);
    }
  };

  const stopAux = () => {
    clearInterval(timer.current);
    metro.current?.dispose();
    metro.current = null;
    setBeat(-1);
    setLevel(0);
    wake.current?.release?.().catch(() => {});
    wake.current = null;
  };

  const stop = async () => {
    stopAux();
    setPhase("saving");
    try {
      const out = await rec.current.stop();
      rec.current = null;
      const when = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const item = await addRecording(out.blob, {
        kind: "audio",
        title: link.current ? `${link.current.title}${click ? ` · ${bpm} BPM` : ""}` : `Practice take · ${when}`,
        mime: out.mime, durationSec: out.durationSec, peaks: out.peaks, bpm: click ? bpm : null, ...linkFields(),
      });
      navigator.vibrate?.([15, 40, 15]);
      setPhase("idle");
      setReviewId(item.id);
    } catch (e) {
      setPhase("idle");
      setError(`Saving failed: ${e?.message || e}`);
    }
  };

  const discard = () => { stopAux(); rec.current?.cancel(); rec.current = null; setPhase("idle"); toast("Take discarded"); };

  const onFiles = async (files, fresh) => {
    if (!files?.length) return;
    try {
      const saved = await importFiles(files, linkFields(), { fresh });
      if (saved.length === 1) setReviewId(saved[0].id);
      else toast(`${saved.length} items added`);
    } catch (e) {
      toast(`Couldn't add that: ${e?.message || e}`);
    }
  };

  const review = list.find((x) => x.id === reviewId) || null;
  const recent = list.slice(0, 24);
  const photos = list.filter((x) => kindOfItem(x) === "photo");
  const ringFill = phase === "rec" ? Math.min(1, 0.12 + level * 1.6) : 0;

  return (
    <div className="cap">
      <header className="cap-top">
        <div className="brand"><div className="brand-mark">🎻</div><div className="brand-name">Capture</div></div>
        <div className="grow" />
        <HubChip onOpen={() => setSyncOpen(true)} />
      </header>
      <MicBanner href="/#/mic/start" />

      <button className="cap-link" onClick={() => setPicker(true)} disabled={phase === "rec"}>
        <span className="small muted">Filed under</span>
        <strong>{link.current?.title || "Free practice"}</strong>
        <Icon name="right" size={14} />
      </button>

      <section className="cap-hero">
        <div className={`cap-rec ${phase}`}>
          <svg className="cap-ring" viewBox="0 0 160 160" aria-hidden="true">
            <circle cx="80" cy="80" r="70" className="track" />
            <circle cx="80" cy="80" r="70" className="lvl" style={{ strokeDasharray: RING, strokeDashoffset: RING * (1 - ringFill) }} />
          </svg>
          {live ? (
            <button className="cap-btn" onClick={phase === "rec" ? stop : start} disabled={phase === "saving"} aria-label={phase === "rec" ? "stop and save" : "record"}>
              {phase === "rec" ? <span className="sq" /> : <Icon name="mic" size={40} />}
            </button>
          ) : (
            <button className="cap-btn" onClick={() => audioIn.current?.click()} aria-label="record with the phone's recorder"><Icon name="mic" size={40} /></button>
          )}
        </div>
        <div className="cap-clock">{fmtClock(secs)}</div>
        <div className="small muted">
          {phase === "rec" ? "Recording — tap to stop & save" : phase === "saving" ? "Saving…" : live ? "Tap to record a take" : "Opens your phone's recorder"}
        </div>
        {phase === "rec" && click && (
          <div className="cap-beats">{[0, 1, 2, 3].map((i) => <i key={i} className={i === beat ? "on" : ""} />)}</div>
        )}
        {phase === "rec" && <button className="btn ghost small" onClick={discard}>Discard</button>}
        {phase === "idle" && live && (
          <div className="cap-click">
            <button className={`chip ${click ? "on" : ""}`} onClick={() => setClick(!click)}><Icon name="metro" size={13} /> Click {click ? "on" : "off"}</button>
            {click && (
              <label className="row small" style={{ gap: 8 }}>
                <input type="range" min="40" max="200" value={bpm} onChange={(e) => setBpm(+e.target.value)} style={{ width: 130 }} />
                <b style={{ minWidth: 58 }}>{bpm} BPM</b>
              </label>
            )}
          </div>
        )}
        {click && phase === "idle" && <div className="small muted"><Icon name="headphones" size={12} /> Use headphones so the click isn't recorded</div>}
        {!live && (
          <div className="small muted" style={{ maxWidth: 320, textAlign: "center" }}>
            Live recording needs the USB connection or the installed app. Over plain Wi-Fi this button uses your phone's own recorder.
          </div>
        )}
        {error && <div className="callout warn small">{error}</div>}
      </section>

      <section className="cap-actions">
        <button onClick={() => photoIn.current?.click()} disabled={phase === "rec"}><span><Icon name="camera" size={22} /></span>Photo</button>
        <button onClick={() => videoIn.current?.click()} disabled={phase === "rec"}><span><Icon name="film" size={22} /></span>Video</button>
        <button onClick={() => galleryIn.current?.click()} disabled={phase === "rec"}><span><Icon name="image" size={22} /></span>From gallery</button>
      </section>
      <input ref={photoIn} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { onFiles(e.target.files, true); e.target.value = ""; }} />
      <input ref={videoIn} type="file" accept="video/*" capture="environment" hidden onChange={(e) => { onFiles(e.target.files, true); e.target.value = ""; }} />
      <input ref={galleryIn} type="file" accept="image/*,video/*,audio/*" multiple hidden onChange={(e) => { onFiles(e.target.files, false); e.target.value = ""; }} />
      <input ref={audioIn} type="file" accept="audio/*" capture hidden onChange={(e) => { onFiles(e.target.files, true); e.target.value = ""; }} />

      <section className="stack-sm">
        <div className="row between">
          <div className="kicker">Recent</div>
          <span className="small muted">{hub.pending ? `${hub.pending} waiting to sync` : list.length ? `${list.length} saved` : ""}</span>
        </div>
        {loaded && list.length === 0 && (
          <div className="card flat small muted" style={{ textAlign: "center", padding: 22 }}>
            Your takes and photos appear here, and on every device's timeline once synced.
          </div>
        )}
        <div className="cap-recent stagger">
          {recent.map((m) => {
            const kind = kindOfItem(m);
            return (
              <button key={m.id} className={`cap-item ${kind}`} onClick={() => setReviewId(m.id)}>
                {kind === "audio" ? (
                  <div className="cap-audio"><Icon name="mic" size={14} /><Waveform peaks={m.peaks} mini /></div>
                ) : (
                  <div className="cap-thumb" style={m.thumb ? { backgroundImage: `url(${m.thumb})` } : undefined}>
                    {kind === "video" && <Icon name="play" size={18} />}
                  </div>
                )}
                <div className="cap-meta">
                  <span className="t">{m.title}</span>
                  <span className="small muted">{new Date(m.createdAt).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}{m.durationSec ? ` · ${fmtClock(m.durationSec)}` : ""}</span>
                </div>
                <SyncBadge item={m} hubState={hub.state} />
              </button>
            );
          })}
        </div>
      </section>

      <footer className="cap-foot">
        {install && <button className="btn block" onClick={() => { install.prompt(); setInstall(null); }}><Icon name="download" size={16} /> Install Capture as an app</button>}
        <a className="btn ghost block" href="/">Open the full Violin Sheet <Icon name="right" size={14} /></a>
      </footer>

      <LinkPicker open={picker} onClose={() => setPicker(false)} value={link.current?.id} recent={link.recent} onPick={setLink} />
      <ReviewSheet item={review} onClose={() => setReviewId(null)}
        onOpenPhoto={() => { const i = photos.findIndex((p) => p.id === reviewId); if (i >= 0) setViewer(i); }} />
      <SyncSheet open={syncOpen} onClose={() => setSyncOpen(false)} phone />
      {viewer != null && <PhotoViewer items={photos} index={viewer} onIndex={setViewer} onClose={() => setViewer(null)} />}
      <Toasts />
    </div>
  );
}
