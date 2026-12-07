// App volume UI: the top-bar speaker button (opens a slider), the same slider for
// Settings, the keyboard shortcuts (− / + and M, on every page) and the little
// on-screen level shown when the keys change it. State: lib/volume.js; sound:
// the master gain in lib/audio.js. Kept light — loaded with the app shell.

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getVolume, setVolume, stepVolume, toggleMute, subscribeVolume, volumeLabel, VOL_MAX } from "../lib/volume.js";
import { Icon, Portal } from "./ui.jsx";
import "../styles/volume.css";

export const useVolume = () => useSyncExternalStore(subscribeVolume, getVolume, getVolume);
const iconFor = (s) => (s.muted || s.v === 0 ? "volumeMute" : s.v < 0.7 ? "volumeLow" : "volume");
const pctOf = (s) => (s.muted ? 0 : Math.round(s.v * 100));

/** Mute button + slider (0–200 %, a mark at 100 %) + the level. */
export function VolumeSlider({ autoFocus = false }) {
  const s = useVolume();
  const pct = pctOf(s);
  return (
    <div className="vol-ctl">
      <button className={`icon-btn vol-mute ${s.muted ? "on" : ""}`} onClick={() => toggleMute()} aria-pressed={s.muted}
        aria-label={s.muted ? "Unmute" : "Mute"} title={`${s.muted ? "Unmute" : "Mute"} (M)`}>
        <Icon name={iconFor(s)} size={18} />
      </button>
      <div className="vol-track">
        <input type="range" min="0" max={VOL_MAX * 100} step="5" value={pct} autoFocus={autoFocus}
          onChange={(e) => setVolume(+e.target.value / 100)}
          aria-label="App volume" aria-valuetext={volumeLabel(s)} />
        <span className="vol-mark" aria-hidden="true" />
      </div>
      <span className={`vol-pct ${s.v > 1 && !s.muted ? "boost" : ""}`}>{volumeLabel(s)}</span>
    </div>
  );
}

const Keys = () => (
  <div className="vol-keys small muted">
    <span><kbd>−</kbd> <kbd>+</kbd> quieter / louder</span>
    <span><kbd>M</kbd> mute</span>
    <span>— on any page</span>
  </div>
);

/** The explanation shared by the pop-over and Settings. */
export function VolumeNote() {
  return (
    <>
      <div className="vol-scale small muted" aria-hidden="true"><span>0</span><span>100 % · as made</span><span>200 %</span></div>
      <div className="small muted">
        Above 100 % the app makes its <b>own</b> sound louder — useful when the computer or phone volume is low.
        The loudest peaks are held back, so a boost gets fuller, not crackly. This device only.
      </div>
      <Keys />
    </>
  );
}

/** Top-bar speaker button with the slider in a small pop-over. */
export function VolumeButton() {
  const s = useVolume();
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const key = (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setOpen(false);
      wrap.current?.querySelector(".top-vol")?.focus();
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down, true); document.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div className="vol-wrap" ref={wrap}>
      <button className={`icon-btn top-vol ${s.muted || s.v === 0 ? "muted" : ""}`} onClick={() => setOpen(!open)} aria-expanded={open}
        aria-label={`App volume, ${volumeLabel(s)}`} title={`App volume · ${volumeLabel(s)}  (− / +, M)`}>
        <Icon name={iconFor(s)} size={18} />
        {s.v > 1 && !s.muted && <span className="vol-badge" aria-hidden="true">{Math.round(s.v * 100)}</span>}
      </button>
      {open && (
        <div className="vol-pop pop" role="dialog" aria-label="App volume">
          <div className="row between"><b>App volume</b><span className="small muted">{volumeLabel(s)}</span></div>
          <VolumeSlider autoFocus />
          <VolumeNote />
        </div>
      )}
    </div>
  );
}

const NON_TEXT = new Set(["range", "checkbox", "radio", "button", "submit", "reset", "color", "file"]);
const typing = (el) => !!el && (el.isContentEditable || el.tagName === "TEXTAREA" || el.tagName === "SELECT"
  || (el.tagName === "INPUT" && !NON_TEXT.has((el.type || "").toLowerCase())));

/** − / + (also _ and =) step 10 %, M mutes — everywhere except while typing.
 *  A page that uses plain keys itself (the rhythm tapper while you tap) claims them with preventDefault. */
export function useVolumeKeys() {
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
      const k = e.key;
      const act = k === "-" || k === "_" || k === "−" ? () => stepVolume(-1)
        : k === "=" || k === "+" ? () => stepVolume(1)
        : (k === "m" || k === "M") && !e.repeat ? () => toggleMute("key") : null;
      if (act) setTimeout(() => { if (!e.defaultPrevented) act(); }, 0);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

/** A small level read-out at the top of the screen when the keys change the volume. */
export function VolumeHud() {
  const [show, setShow] = useState(null);
  useEffect(() => {
    let t = 0;
    const off = subscribeVolume((st, how) => {
      if (how !== "key") return;
      setShow(st);
      clearTimeout(t);
      t = setTimeout(() => setShow(null), 1300);
    });
    return () => { off(); clearTimeout(t); };
  }, []);
  if (!show) return null;
  const pct = pctOf(show);
  return (
    <Portal>
      <div className="vol-hud" role="status" aria-live="polite">
        <Icon name={iconFor(show)} size={18} />
        <div className="vol-hud-bar" aria-hidden="true">
          <i style={{ width: `${(pct / (VOL_MAX * 100)) * 100}%` }} className={pct > 100 ? "boost" : ""} />
          <b />
        </div>
        <span>{volumeLabel(show)}</span>
      </div>
    </Portal>
  );
}
