// "Hear it, play it" UI: where the listening comes from (this device's mic, a
// phone lending its mic, or no mic — check yourself), the answer panel the ear
// trainers show in 🎻 Violin mode, a live tuner, and the phone's "lend the
// mic" page + the bar that offers it when a computer is listening.

import React, { useEffect, useMemo, useRef, useState } from "react";
import { canUseDeviceMic, startPitchTracker, listenToPhone, lendMic, liveState } from "../lib/listen.js";
import { NoteFollower, gradeNote, gradeSequence, floorFrom, tuneWord, hzToMidi, median, collapse } from "../lib/pitchCheck.js";
import { DEVICE } from "../lib/recordings.js";
import { getCtx } from "../lib/audio.js";
import { DEVICE_ID, useStore } from "../lib/store.js";
import { go } from "../lib/session.js";
import { nameToMidi, midiToName, SWARA_NAMES, SWARA_LONG } from "../lib/notation.js";
import { Icon, Ring, Seg, PageHead, haptic, prefersReducedMotion } from "./ui.jsx";
import "../styles/listen.css";

const isPhone = DEVICE === "phone";

/** useState that remembers itself in localStorage (per-viewer convenience). */
export function usePref(key, def) {
  const k = `violin-sheet.pref.${key}`;
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(k); return s == null ? def : JSON.parse(s); } catch { return def; }
  });
  const set = (nv) => { setV(nv); try { localStorage.setItem(k, JSON.stringify(nv)); } catch { /* storage blocked */ } };
  return [v, set];
}

/** Where a trainer listens from, remembered across trainers. */
export function useListenSource() {
  const fallback = canUseDeviceMic() ? "device" : isPhone ? "self" : "phone";
  const [src, setSrc] = usePref("listenSource", fallback);
  const ok = (src === "device" && canUseDeviceMic()) || (src === "phone" && !isPhone) || src === "self";
  return [ok ? src : fallback, setSrc];
}

/** How a trainer takes answers: names (buttons) · board (tap the fingerboard) · violin (play it). */
export const ANSWER_MODES = [["names", "Names"], ["board", "Fingerboard"], ["violin", <span key="v" className="row" style={{ gap: 5, display: "inline-flex" }}><Icon name="violin" size={14} /> Violin</span>]];
export function AnswerWith({ value, onChange, modes = ANSWER_MODES, hints }) {
  const h = {
    names: "Tap the answer.",
    board: "No violin needed — tap where you'd play it on the fingerboard.",
    violin: "Play it on your violin — the mic checks the note and your intonation.",
    ...hints,
  };
  return (
    <div className="stack-sm">
      <div className="row between wrap" style={{ gap: 8 }}>
        <span className="small" style={{ fontWeight: 800 }}>Answer with</span>
        <Seg value={value} onChange={onChange} options={modes} />
      </div>
      <div className="small muted">{h[value]}</div>
    </div>
  );
}

/**
 * Pitch frames from the chosen source while `active`.
 * → { status, name, error, subscribe(fn(frames)), recent(ms, before) }
 * status: off | starting | live | waiting (phone not lending yet) | offline | denied | unsupported | error
 */
export function useListener(source, active) {
  const [st, setSt] = useState({ status: "off" });
  const subs = useRef(new Set());
  const buf = useRef([]);
  const lastAt = useRef(0);
  const set = (next) => setSt((cur) => (cur.status === next.status && cur.name === next.name && cur.error === next.error ? cur : next));

  useEffect(() => {
    if (!active || source === "self") { set({ status: "off" }); return undefined; }
    let dead = false;
    let stop = null;
    const feed = (frames) => {
      const b = buf.current;
      b.push(...frames);
      const cut = frames[frames.length - 1].t - 3000;
      while (b.length && b[0].t < cut) b.shift();
      lastAt.current = performance.now();
      subs.current.forEach((fn) => fn(frames));
    };
    if (source === "device") {
      if (!canUseDeviceMic()) { set({ status: "unsupported" }); return undefined; }
      set({ status: "starting" });
      startPitchTracker((f) => feed([f]))
        .then((t) => { if (dead) t.stop(); else { stop = () => t.stop(); set({ status: "live", name: isPhone ? "this phone" : "this device" }); } })
        .catch((e) => { if (!dead) set({ status: e?.name === "NotAllowedError" ? "denied" : "error", error: e?.message }); });
    } else {
      let conn = "connecting";
      let err = "";
      let mics = [];
      const upd = () => {
        if (dead) return;
        const fresh = performance.now() - lastAt.current < 2500;
        if (conn === "offline") set({ status: "offline", error: err });
        else if (conn !== "connected") set({ status: "starting" });
        else set({ status: mics.length && fresh ? "live" : "waiting", name: mics[0]?.name || "phone" });
      };
      const h = listenToPhone({
        onFrames: (fr) => { const was = performance.now() - lastAt.current < 2500; feed(fr); if (!was) upd(); },
        onEvent: (e) => { if (e.type === "state") { conn = e.state; err = e.error || ""; } else if (e.type === "mics") mics = e.mics; upd(); },
      });
      const iv = setInterval(upd, 1000);
      stop = () => { h.close(); clearInterval(iv); };
    }
    return () => { dead = true; stop?.(); buf.current = []; };
  }, [source, active]);

  const api = useMemo(() => ({
    subscribe: (fn) => { subs.current.add(fn); return () => subs.current.delete(fn); },
    recent: (ms, before = performance.now()) => buf.current.filter((f) => f.t >= before - ms && f.t <= before),
  }), []);
  return { ...st, ...api };
}

function ListenStatus({ L, source }) {
  let tone = "";
  let text;
  if (source === "self") text = "No mic: play it, reveal the answer, and mark yourself.";
  else if (L.status === "live") { tone = "live"; text = source === "phone" ? `Listening through your ${L.name || "phone"}` : "Listening — keep the violin close to the mic"; }
  else if (L.status === "starting") text = source === "phone" ? "Connecting to the hub…" : "Asking for the microphone…";
  else if (L.status === "waiting") {
    tone = "wait";
    text = <>Waiting for your phone: open <b>Violin Sheet</b> on it and tap <b>Lend the mic</b> on the bar that appears (or Tools → Tuning → Lend this phone's mic).</>;
  } else if (L.status === "offline") { tone = "bad"; text = `Can't reach the hub — ${L.error || "is it on?"}`; }
  else if (L.status === "denied") { tone = "bad"; text = "Microphone blocked — allow it for this app, or choose another option."; }
  else if (L.status === "unsupported") { tone = "bad"; text = "This page can't use a mic here — use your phone's mic, or no mic."; }
  else if (L.status === "error") { tone = "bad"; text = `Mic problem: ${L.error || "unknown"}`; }
  else text = "";
  return text ? <div className={`listen-status small ${tone}`}>{tone === "live" && <span className="live-dot" />}{text}</div> : null;
}

/** "Listen with: This device · 📱 Phone · No mic" + status. */
export function ListenBar({ source, setSource, L, allowSelf = true }) {
  const opts = [];
  if (canUseDeviceMic()) opts.push(["device", isPhone ? "This phone" : "This device"]);
  if (!isPhone) opts.push(["phone", <span key="p" className="row" style={{ gap: 5, display: "inline-flex" }}><Icon name="phone" size={14} /> Phone mic</span>]);
  if (allowSelf) opts.push(["self", "No mic"]);
  return (
    <div className="stack-sm">
      <div className="row between wrap" style={{ gap: 8 }}>
        <span className="small" style={{ fontWeight: 800 }}>Listen with</span>
        {opts.length > 1 ? <Seg value={source} onChange={setSource} options={opts} /> : <span className="small muted">{opts[0]?.[1]}</span>}
      </div>
      <ListenStatus L={L} source={source} />
    </div>
  );
}

const INTERVAL_NAMES = ["unison", "minor 2nd", "major 2nd", "minor 3rd", "major 3rd", "perfect 4th", "tritone", "perfect 5th", "minor 6th", "major 6th", "minor 7th", "major 7th", "octave"];
const signed = (c) => `${c > 0 ? "+" : ""}${c}¢`;

/** Note namer for results: letters, or sargam relative to Sa. */
export function noteNamer(kind, saMidi) {
  if (kind === "sargam") return (m) => { const idx = (((m - saMidi) % 12) + 12) % 12; const oct = Math.floor((m - saMidi) / 12); return `${SWARA_NAMES[idx]}${oct > 0 ? "'".repeat(oct) : oct < 0 ? ",".repeat(-oct) : ""}`; };
  return (m) => midiToName(m).replace("#", "♯");
}

/**
 * The 🎻 Violin answer panel for one question. Listens from `openAt`
 * (performance.now() ms — after the question has finished sounding), then:
 *   one target  → the first note held steadily for `holdMs` is the answer
 *   several     → notes are collected until enough are heard, or a silence
 * onResult({ ok, note?, seq?, played: [midi], self? }) fires once.
 * Mount with key={question id}; change `openAt` to listen again after a replay.
 */
export function ViolinAnswer({ L, source, targets, octave = "any", interval = false, openAt = 0, name, onResult, onReveal, holdMs = 450, silenceMs = 1600, prompt, stopOnCount = true }) {
  const single = targets.length === 1;
  const T = useMemo(() => collapse(targets).length, [targets.join(",")]);
  const [phase, setPhase] = useState("wait"); // wait | listen | done | timeout
  const [prog, setProg] = useState(0);
  const [count, setCount] = useState(0);
  const [liveMidi, setLiveMidi] = useState(null);
  const [res, setRes] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [showLive, setShowLive] = usePref("showLiveNote", false);
  const fol = useRef(null);
  const doneRef = useRef(false);
  const live = L.status === "live";
  const cb = useRef(onResult);
  cb.current = onResult;

  const finish = (f, st) => {
    if (doneRef.current) return;
    doneRef.current = true;
    let r;
    if (single) {
      const g = gradeNote(targets[0], st.midi, octave);
      r = { ok: g.ok, note: g, played: [st.midi] };
    } else {
      const notes = f.finish();
      const g = gradeSequence(targets, notes, { octave, interval });
      r = { ok: g.ok, seq: g, played: notes.map((n) => n.midi) };
    }
    setRes(r);
    setPhase("done");
    setProg(1);
    cb.current?.(r);
  };

  useEffect(() => {
    if (source === "self" || !live) return undefined;
    doneRef.current = false;
    setRes(null);
    setProg(0);
    setCount(0);
    setLiveMidi(null);
    const now = performance.now();
    const tOpen = Math.max(now, openAt || now);
    setPhase(tOpen > now + 30 ? "wait" : "listen");
    const f = new NoteFollower({ minMs: single ? 120 : 150 });
    f.setFloor(floorFrom(L.recent(900, now).map((x) => x.lv)));
    f.reset({ ignoreCurrent: true });
    fol.current = f;
    let lastVoiced = 0;
    let lastPaint = 0;
    const unsub = L.subscribe((frames) => {
      if (doneRef.current) return;
      let any = false;
      for (const fr of frames) {
        if (fr.t < tOpen) continue;
        any = true;
        f.push(fr);
        if (f.voiced(fr)) lastVoiced = fr.t;
      }
      if (!any) return;
      const lastT = frames[frames.length - 1].t;
      const cur = f.current();
      if (single) {
        const st = f.steady(holdMs);
        if (st) { finish(f, st); return; }
      } else {
        const holding = cur && !cur.stale ? cur.ms : 0;
        if (stopOnCount && (f.notes.length >= T || (f.notes.length === T - 1 && holding >= holdMs))) { finish(f); return; }
        if (f.notes.length && lastVoiced && lastT - lastVoiced > silenceMs) { finish(f); return; }
      }
      const t = performance.now();
      if (t - lastPaint > 60) {
        lastPaint = t;
        setProg(f.holdProgress(holdMs));
        setCount(f.notes.length + (cur && !cur.stale && cur.ms >= 150 ? 1 : 0));
        setLiveMidi(cur && !cur.stale ? cur.midi : null);
      }
    });
    const tWait = setTimeout(() => setPhase((p) => (p === "wait" ? "listen" : p)), Math.max(0, tOpen - now));
    const tOut = setTimeout(() => {
      if (doneRef.current) return;
      if (!single && f.notes.length) finish(f);
      else { doneRef.current = true; setPhase("timeout"); }
    }, Math.max(0, tOpen - now) + (single ? 12000 : 12000 + T * 1500));
    return () => { unsub(); clearTimeout(tWait); clearTimeout(tOut); };
  }, [openAt, attempt, source, live]);

  if (source === "self") return <SelfCheck key={openAt} onReveal={onReveal} onResult={onResult} prompt={prompt} />;
  if (!live) {
    return (
      <div className="va card flat">
        <div className="va-icon"><Icon name="mic" size={22} /></div>
        <div className="small muted">{L.status === "waiting" ? "Waiting for your phone's mic…" : L.status === "starting" ? "Getting the mic ready…" : "The mic isn't available — pick another way to answer above."}</div>
      </div>
    );
  }

  const heardName = liveMidi != null ? name(Math.round(liveMidi)) : null;
  return (
    <div className={`va card flat ${phase}`}>
      {phase === "wait" && <div className="va-line"><Icon name="volume" size={18} /> Listen…</div>}
      {(phase === "listen" || phase === "wait") && (
        <>
          {single ? (
            <div className="row" style={{ gap: 14, justifyContent: "center" }}>
              <Ring value={prog} size={58} stroke={6} color="var(--good)">
                <span className="va-live">{showLive && heardName ? heardName : liveMidi != null ? "♪" : ""}</span>
              </Ring>
              <div style={{ textAlign: "left" }}>
                <div style={{ fontWeight: 800 }}>{phase === "wait" ? "Get ready…" : prompt || "Play it — hold the note"}</div>
                <div className="small muted">{liveMidi != null ? (prog < 1 ? "hold it steady…" : "") : "the ring fills while you hold a steady note"}</div>
              </div>
            </div>
          ) : (
            <>
              <div style={{ fontWeight: 800 }}>{phase === "wait" ? "Get ready…" : prompt || `Play the ${T} notes`}</div>
              <div className="va-dots">
                {Array.from({ length: T }, (_, i) => <span key={i} className={i < count ? "on" : ""} />)}
                {showLive && heardName && <span className="va-now">{heardName}</span>}
              </div>
              <button className="btn small" onClick={() => fol.current && finish(fol.current)} disabled={phase !== "listen" || !count}>Done</button>
            </>
          )}
          <label className="va-toggle small muted"><input type="checkbox" checked={showLive} onChange={(e) => setShowLive(e.target.checked)} /> show what I'm playing</label>
        </>
      )}
      {phase === "timeout" && (
        <div className="stack-sm">
          <div className="small muted">Didn't catch a steady note. Bow a little longer and closer to the mic.</div>
          <button className="btn small primary" onClick={() => setAttempt((a) => a + 1)}><Icon name="mic" size={14} /> Listen again</button>
        </div>
      )}
      {phase === "done" && res && <ResultLine res={res} targets={targets} name={name} interval={interval} />}
      {phase === "done" && res && !res.ok && (
        <button className="btn small ghost" onClick={() => setAttempt((a) => a + 1)} style={{ marginTop: 6 }}>Try again (doesn't change the score)</button>
      )}
    </div>
  );
}

/** "You played Ga · a little sharp (+18¢)" / per-note chips for a phrase. */
export function ResultLine({ res, targets, name, interval }) {
  if (res.self) return null;
  if (res.note) {
    const g = res.note;
    return (
      <div className={`va-result ${g.ok ? "ok" : "bad"}`}>
        {g.ok ? "✓ " : "✗ "}You played <b>{name(g.heard)}</b>
        {g.ok ? <> · {tuneWord(g.cents)} <span className="muted">({signed(g.cents)})</span>{g.octaveOff ? <span className="muted"> · another octave</span> : null}</>
          : g.octaveOff ? <> — right note, wrong octave</> : <> — it was <b>{name(targets[0])}</b></>}
      </div>
    );
  }
  const g = res.seq;
  if (interval && res.played.length >= 2) {
    const want = targets[1] - targets[0];
    const got = Math.round(res.played[1]) - Math.round(res.played[0]);
    const say = (n) => { const w = INTERVAL_NAMES[Math.min(12, Math.abs(n))]; return `${/^[aeiou]/.test(w) ? "an" : "a"} ${w}${n ? (n > 0 ? " up" : " down") : ""}`; };
    return (
      <div className={`va-result ${g.ok ? "ok" : "bad"}`}>
        {g.ok ? <>✓ Right — <b>{say(want)}</b></> : <>✗ You played <b>{say(got)}</b> ({name(Math.round(res.played[0]))} → {name(Math.round(res.played[1]))}) — it was <b>{say(want)}</b></>}
        {g.extra ? <span className="muted"> · {g.extra} extra note{g.extra > 1 ? "s" : ""}</span> : null}
      </div>
    );
  }
  return (
    <div className="stack-sm">
      {targets.length <= 8 && <div className="va-chips">
        {targets.map((t, i) => {
          const p = g.perTarget[i];
          return (
            <span key={i} className={`va-chip ${p?.ok ? "ok" : "bad"}`}>
              <b>{name(t)}</b>
              <small>{p?.played != null ? (p.ok ? (interval ? "✓" : signed(p.cents)) : name(Math.round(p.played))) : "missed"}</small>
            </span>
          );
        })}
      </div>}
      <div className={`va-result ${g.ok ? "ok" : "bad"}`}>
        {g.ok ? "✓ All right" : `${g.right} of ${g.total} right`}{g.extra ? ` · ${g.extra} extra note${g.extra > 1 ? "s" : ""}` : ""}
      </div>
    </div>
  );
}

function SelfCheck({ onReveal, onResult, prompt }) {
  const [shown, setShown] = useState(false);
  const [marked, setMarked] = useState(null);
  if (marked != null) return null;
  return (
    <div className="va card flat">
      {!shown ? (
        <>
          <div style={{ fontWeight: 800 }}>{prompt || "Play it on your violin"}</div>
          <button className="btn small primary" onClick={() => { setShown(true); onReveal?.(); }}><Icon name="eye" size={14} /> Show the answer</button>
        </>
      ) : (
        <>
          <div className="small muted">Did your violin match it?</div>
          <div className="row" style={{ gap: 8, justifyContent: "center" }}>
            <button className="btn small good" onClick={() => { setMarked(true); onResult?.({ ok: true, self: true, played: [] }); }}><Icon name="check" size={14} /> Matched</button>
            <button className="btn small" onClick={() => { setMarked(false); onResult?.({ ok: false, self: true, played: [] }); }}>Not quite</button>
          </div>
        </>
      )}
    </div>
  );
}

// ---------------- live tuner ----------------
/** Smoothed live pitch from a listener: { midi, hz } or null after a short silence. */
function useLivePitch(L, floor = 0.006) {
  const [p, setP] = useState(null);
  useEffect(() => {
    const recent = [];
    let lastVoiced = 0;
    let lastPaint = 0;
    return L.subscribe((frames) => {
      for (const f of frames) {
        if (f.hz > 0 && f.c >= 0.85 && f.lv >= floor) {
          recent.push(hzToMidi(f.hz));
          if (recent.length > 5) recent.shift();
          lastVoiced = f.t;
        } else if (f.t - lastVoiced > 350) recent.length = 0;
      }
      const now = performance.now();
      if (now - lastPaint < 50) return;
      lastPaint = now;
      setP(recent.length >= 2 ? { midi: median(recent) } : null);
    });
  }, [L.subscribe, floor]);
  return p;
}

// The needle is a damped spring chasing the measured cents (it settles instead of jittering);
// holding within ±LOCK_CENTS for LOCK_MS "locks" the tuner: green glow + a short buzz, once per hold.
const LOCK_CENTS = 5;
const UNLOCK_CENTS = 9; // hysteresis: a wobble of a few cents doesn't break the lock
const LOCK_MS = 500;

/** Moves `ref`'s element (CSS `left`, in % of the scale) towards `target` cents with a critically-damped-ish spring. */
function useSpringNeedle(ref, target) {
  const goal = useRef(target);
  goal.current = target;
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof requestAnimationFrame === "undefined") return undefined;
    let x = goal.current ?? 0;
    let v = 0;
    let last = performance.now();
    let raf = 0;
    const K = 170; // stiffness
    const C = 2 * Math.sqrt(K) * 0.78; // a touch under critical: one soft settle, no ringing
    const paint = () => { el.style.left = `${50 + Math.max(-50, Math.min(50, x))}%`; };
    const step = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const g = goal.current;
      if (g != null) {
        if (prefersReducedMotion()) { x = g; v = 0; } else {
          v += (K * (g - x) - C * v) * dt;
          x += v * dt;
        }
        paint();
      }
      raf = requestAnimationFrame(step);
    };
    paint();
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}

export function LiveTuner({ L, saMidi }) {
  const p = useLivePitch(L);
  const near = p ? Math.round(p.midi) : null;
  const exact = p ? (p.midi - near) * 100 : 0;
  const cents = Math.round(exact);
  const idx = near != null ? (((near - saMidi) % 12) + 12) % 12 : 0;
  const needle = useRef(null);
  useSpringNeedle(needle, p ? exact : null);
  // in-tune lock
  const [locked, setLocked] = useState(false);
  const [lockIn, setLockIn] = useState(0); // bumps on each new lock (re-runs the pop)
  const since = useRef(0);
  const lockedNote = useRef(null);
  useEffect(() => {
    const now = performance.now();
    if (!p) { since.current = 0; lockedNote.current = null; if (locked) setLocked(false); return undefined; }
    if (locked) {
      if (Math.abs(exact) > UNLOCK_CENTS || near !== lockedNote.current) { setLocked(false); since.current = 0; lockedNote.current = null; }
      return undefined;
    }
    if (Math.abs(exact) > LOCK_CENTS) { since.current = 0; return undefined; }
    if (!since.current) since.current = now;
    const lock = () => { lockedNote.current = near; setLocked(true); setLockIn((n) => n + 1); haptic(35); };
    if (now - since.current >= LOCK_MS) { lock(); return undefined; }
    // frames can pause on a perfectly steady note: finish the hold on a timer, too
    const t = setTimeout(lock, LOCK_MS - (now - since.current));
    return () => clearTimeout(t);
  }, [p, near, exact, locked]); // eslint-disable-line react-hooks/exhaustive-deps
  const tone = !p ? "" : Math.abs(cents) <= 10 ? "ok" : Math.abs(cents) <= 25 ? "near" : "off";
  return (
    <div className={`tuner ${tone} ${locked && p ? "locked" : ""}`}>
      <div className={`tuner-note ${lockIn ? "lock-pop" : ""}`} key={lockIn}>
        <span className="serif">{p ? midiToName(near).replace(/-?\d+$/, "").replace("#", "♯") : "—"}</span>
        {p && <sub>{midiToName(near).match(/-?\d+$/)?.[0]}</sub>}
      </div>
      <div className="tuner-sw">{p ? <>{SWARA_LONG[idx]} <span className="muted">· Sa = {midiToName(saMidi).replace(/-?\d+$/, "").replace("#", "♯")}</span></> : <span className="muted">play a note</span>}</div>
      <div className="tuner-scale">
        <span className="tuner-zero" />
        <span ref={needle} className="tuner-needle spring" style={{ visibility: p ? "visible" : "hidden" }} />
      </div>
      <div className="row between small muted"><span>−50¢ flat</span><b style={{ color: "var(--ink)" }}>{p ? signed(cents) : ""}</b><span>sharp +50¢</span></div>
      <div className="tuner-lock" role="status" aria-live="polite">
        <Icon name="checkCircle" size={16} />{locked && p ? "In tune" : p ? `hold within ±${LOCK_CENTS}¢ to lock` : ""}
      </div>
      {p && <div className="small muted" style={{ textAlign: "center" }}>{(440 * 2 ** ((p.midi - 69) / 12)).toFixed(1)} Hz</div>}
    </div>
  );
}

/** Tools → Tuning: a live tuner from this device or the phone. */
export function TunerCard() {
  const s = useStore();
  const saMidi = nameToMidi(s.settings.saName);
  const [on, setOn] = useState(false);
  const [source, setSource] = useListenSource();
  const src = source === "self" ? (canUseDeviceMic() ? "device" : "phone") : source;
  const L = useListener(src, on);
  return (
    <div className="card stack-sm">
      <div className="row between">
        <div><div style={{ fontWeight: 800 }}>Live tuner</div><div className="small muted">Shows the note you're playing, its swara, and how many cents off.</div></div>
        <button className={`btn small ${on ? "" : "primary"}`} onClick={() => setOn(!on)}><Icon name={on ? "stop" : "mic"} size={14} /> {on ? "Stop" : "Listen"}</button>
      </div>
      {on && (
        <>
          {!(isPhone && canUseDeviceMic()) && <ListenBar source={src} setSource={setSource} L={L} allowSelf={false} />}
          {L.status === "live" && <LiveTuner L={L} saMidi={saMidi} />}
        </>
      )}
      {isPhone && canUseDeviceMic() && (
        <button className="link-row" onClick={() => go("mic")} style={{ textAlign: "left" }}>
          <span className="lk-icon"><Icon name="laptop" size={16} /></span><span className="grow">Lend this phone's mic to a computer</span><Icon name="right" size={14} />
        </button>
      )}
    </div>
  );
}

// ---------------- phone: lend the mic ----------------
function LevelMeter({ L }) {
  const [lv, setLv] = useState(0);
  useEffect(() => {
    let last = 0;
    let peak = 0;
    return L.subscribe((frames) => {
      for (const f of frames) peak = Math.max(peak * 0.85, f.lv);
      const now = performance.now();
      if (now - last > 80) { last = now; setLv(peak); }
    });
  }, [L.subscribe]);
  const db = lv > 0 ? 20 * Math.log10(lv) : -80;
  return <div className="lv-meter"><div style={{ width: `${Math.max(0, Math.min(1, (db + 60) / 54)) * 100}%` }} /></div>;
}

export function MicLendPage({ auto = false }) {
  const s = useStore();
  const saMidi = nameToMidi(s.settings.saName);
  const [on, setOn] = useState(false);
  const [st, setSt] = useState(null);
  const [err, setErr] = useState(null);
  const [note, setNote] = useState(null);
  const [needsTap, setNeedsTap] = useState(false);
  const [showNotes, setShowNotes] = usePref("lendShowNotes", false);
  const handle = useRef(null);
  const wake = useRef(null);
  const lastHeard = useRef(Date.now());
  const subs = useRef(new Set());
  const L = useMemo(() => ({ status: "live", subscribe: (fn) => { subs.current.add(fn); return () => subs.current.delete(fn); }, recent: () => [] }), []);

  const keepAwake = async () => { try { wake.current = await navigator.wakeLock?.request("screen"); } catch { /* optional */ } };
  const start = async () => {
    setErr(null);
    setNote(null);
    try {
      handle.current = await lendMic({
        onFrame: (f) => subs.current.forEach((fn) => fn([f])),
        onState: (x) => { setSt(x); if (x.listeners?.length) lastHeard.current = Date.now(); },
      });
      lastHeard.current = Date.now();
      setOn(true);
      keepAwake();
      // opened without a tap (straight from the bar after a page load): audio may wait for one
      setNeedsTap(getCtx().state !== "running");
    } catch (e) {
      setErr(e?.name === "NotAllowedError" ? "Microphone permission was refused — allow it for Violin Sheet in the phone's settings." : e?.message || "Couldn't open the mic");
    }
  };
  const stop = (why) => {
    handle.current?.stop();
    handle.current = null;
    setOn(false);
    setSt(null);
    try { wake.current?.release?.(); } catch { /* gone */ }
    wake.current = null;
    if (why) setNote(why);
  };
  useEffect(() => {
    if (auto && canUseDeviceMic()) start();
    const vis = () => { if (document.visibilityState === "visible" && handle.current) keepAwake(); };
    document.addEventListener("visibilitychange", vis);
    return () => { document.removeEventListener("visibilitychange", vis); stop(); };
  }, []);
  useEffect(() => {
    if (!on) return undefined;
    const iv = setInterval(() => { if (Date.now() - lastHeard.current > 180000) stop("Stopped after 3 minutes with nobody listening."); }, 5000);
    return () => clearInterval(iv);
  }, [on]);

  const listeners = st?.listeners || [];
  return (
    <div className="page detail stack">
      <PageHead kicker="Phone mic" title="Lend the mic" sub="Practise from the computer's screen while this phone listens to your violin." onBack={() => go("tools/tuning")} />
      {!canUseDeviceMic() ? (
        <div className="callout warn small">This page can't use the microphone here. Open it in the Violin Sheet app (or the https address) on your phone.</div>
      ) : (
        <div className={`card stack mic-card ${on ? "on" : ""}`} style={{ textAlign: "center" }}>
          <div className="mic-orb"><Icon name="mic" size={40} /></div>
          {on ? (
            <>
              <div className={`listen-status ${listeners.length ? "live" : st?.ok === false ? "bad" : "wait"}`} style={{ justifyContent: "center" }}>
                {listeners.length ? <><span className="live-dot" />Sending to your {listeners[0].name}{listeners.length > 1 ? ` (+${listeners.length - 1})` : ""}</>
                  : st?.ok === false ? `Can't reach the hub — ${st.error}`
                  : "Mic on — nobody listening yet. On the computer, open a trainer → 🎻 Violin → 📱 Phone mic."}
              </div>
              {needsTap && <button className="btn primary block" onClick={() => getCtx().resume().then(() => setNeedsTap(false)).catch(() => {})}>Tap to start listening</button>}
              <LevelMeter L={L} />
              {showNotes ? <LiveTuner L={L} saMidi={saMidi} /> : <div className="small muted">Notes are hidden here so you can't peek during ear training.</div>}
              <label className="va-toggle small muted" style={{ justifyContent: "center" }}><input type="checkbox" checked={showNotes} onChange={(e) => setShowNotes(e.target.checked)} /> show notes on the phone (tuner)</label>
              <button className="btn block" onClick={() => stop()}><Icon name="stop" size={16} /> Stop lending</button>
            </>
          ) : (
            <>
              <div className="muted small">{note || "The phone works out the notes itself and sends only the pitch — no audio leaves it."}</div>
              {err && <div className="callout warn small">{err}</div>}
              <button className="btn primary block" onClick={start}><Icon name="mic" size={16} /> Lend the mic</button>
            </>
          )}
          <div className="small muted">Put the phone on the music stand or a table, about half a metre from the violin. The screen stays on while lending.</div>
        </div>
      )}
    </div>
  );
}

/** Phone: "your computer is listening — lend the mic" bar (polls the hub only while visible). */
export function MicBanner({ route = "", href }) {
  const [req, setReq] = useState(null);
  useEffect(() => {
    if (!isPhone || !canUseDeviceMic()) return undefined;
    let t = 0;
    let dead = false;
    const poll = async () => {
      if (document.visibilityState === "visible") {
        try {
          const st = await liveState();
          const mine = (st.mics || []).some((m) => m.dev === DEVICE_ID);
          if (!dead) setReq(mine ? null : (st.listeners || []).find((l) => l.dev !== DEVICE_ID) || null);
        } catch { if (!dead) setReq(null); }
      }
      if (!dead) t = setTimeout(poll, 4000);
    };
    poll();
    return () => { dead = true; clearTimeout(t); };
  }, []);
  if (!req || route.startsWith("mic")) return null;
  const body = <><span className="mic-b-icon"><Icon name="violin" size={18} /></span><span className="grow">Your {req.name} is listening for your violin</span><b>Lend the mic</b><Icon name="right" size={14} /></>;
  return href ? <a className="mic-banner" href={href}>{body}</a> : <button className="mic-banner" onClick={() => go("mic/start")}>{body}</button>;
}
