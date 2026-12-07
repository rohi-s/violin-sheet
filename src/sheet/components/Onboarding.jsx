// First-run welcome: what this is, where to start, Sa / tuning / notation,
// and a daily goal. Choices go into settings (synced); `settings.onboarded`
// marks it done everywhere so it never reappears on another device. Today
// opens it automatically for a fresh profile and on demand ("Welcome & setup").

import React, { useEffect, useRef, useState } from "react";
import { useStore, getState, setSettings } from "../lib/store.js";
import { go } from "../lib/session.js";
import { swaraToWestern } from "../lib/notation.js";
import { PATH, ALL_LESSONS } from "../data/lessons.js";
import { Icon, Portal, useDialogFocus } from "./ui.jsx";
import { SaPicker } from "./Songs.jsx";

export const LEVELS = [
  { id: "new", title: "New to the violin", text: "Never played, or it has just come out of its case.", level: "lv0", icon: "sparkle" },
  { id: "some", title: "Some experience", text: "I can hold it, bow the open strings and play a few notes.", level: "lv2", icon: "violin" },
  { id: "play", title: "I play already", text: "First position is comfortable — I want scales, positions, vibrato and reading.", level: "lv3", icon: "trophy" },
];

/** The lesson a level starts from (the first lesson of its path level). */
export function startLessonFor(levelId) {
  const lv = LEVELS.find((x) => x.id === levelId) || LEVELS[0];
  const level = PATH.find((p) => p.id === lv.level) || PATH[0];
  return ALL_LESSONS.find((l) => l.levelId === level.id) || ALL_LESSONS[0];
}

const GOALS = [
  [10, "A little, every day"],
  [15, "Light"],
  [20, "Steady progress"],
  [30, "Serious"],
  [45, "Riyaz"],
  [60, "Deep practice"],
];
const STEPS = ["Welcome", "Your level", "Sa & notation", "Daily goal"];
const SHUDDH = [0, 2, 4, 5, 7];
const SARGAM = ["S", "R", "G", "m", "P"];

export default function Onboarding({ onClose }) {
  const s = useStore();
  const st = s.settings;
  const repeat = !!st.onboarded;
  const [step, setStep] = useState(0);
  const [d, setD] = useState(() => ({
    level: st.level || "new", saName: st.saName, tuning: st.tuning, notation: st.notation, goalMin: st.goalMin,
  }));
  const set = (p) => setD((x) => ({ ...x, ...p }));
  const ref = useRef(null);
  const bodyRef = useRef(null);
  useDialogFocus(true, ref);

  const lesson = startLessonFor(d.level);
  const lessonNo = ALL_LESSONS.findIndex((l) => l.id === lesson.id) + 1;
  const last = step === STEPS.length - 1;

  const skip = () => {
    if (!getState().settings.onboarded) setSettings({ onboarded: Date.now() });
    onClose();
  };
  const save = () => setSettings({ ...d, startAt: lesson.id, onboarded: getState().settings.onboarded || Date.now() });
  const finish = (open) => {
    save();
    onClose();
    if (open) go(`lesson/${lesson.id}`);
  };

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") skip(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const moved = useRef(false);
  useEffect(() => {
    // a new step: back to its top, and screen readers hear its heading (not on first open — focus is on "Get started")
    if (!moved.current) { moved.current = true; return; }
    bodyRef.current?.scrollTo?.(0, 0);
    ref.current?.querySelector(".ob-step h2")?.focus?.({ preventScroll: true });
  }, [step]);

  const scale = SHUDDH.map((i) => swaraToWestern(i, 0, d.saName));
  const sa = scale[0];

  return (
    <Portal>
      <div className="scrim ob-scrim" />
      <div className="ob" role="dialog" aria-modal="true" aria-label="Welcome to Violin Sheet" ref={ref} tabIndex={-1}>
        <div className="ob-card">
          <div className="ob-top">
            <div className="ob-dots" aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
              {STEPS.map((name, i) => <i key={name} className={i === step ? "on" : i < step ? "past" : ""} />)}
            </div>
            <span className="small muted ob-count">{step + 1} / {STEPS.length}</span>
            <button className="btn small ghost" onClick={skip}>{repeat ? "Close" : "Skip"}</button>
          </div>

          <div className="ob-body" ref={bodyRef}>
            {step === 0 && (
              <div className="ob-step" key="0">
                <div className="ob-mark"><Icon name="violin" size={30} /></div>
                <h2 className="h1" tabIndex={-1}>{repeat ? "Welcome back" : "Welcome to Violin Sheet"}</h2>
                <p className="sub">Your practice companion for Hindustani violin and reading music — from the first bow stroke to raag improvisation.</p>
                <div className="ob-features">
                  <div><span><Icon name="path" size={18} /></span><p><b>A lesson path</b>Beginner to expert. Each lesson has its exercises, songs and “ready to move on” checks.</p></div>
                  <div><span><Icon name="target" size={18} /></span><p><b>Exercises that climb</b>BPM ladders remember your working tempo, rung by rung.</p></div>
                  <div><span><Icon name="music" size={18} /></span><p><b>Songs in sargam and staff</b>Play along with tanpura and tabla theka, or follow the fingerboard.</p></div>
                  <div><span><Icon name="headphones" size={18} /></span><p><b>No violin today?</b>Ear, rhythm and reading practice for the commute or a rest day.</p></div>
                </div>
                <p className="small muted">Four quick questions. Everything can be changed later in Settings.</p>
              </div>
            )}

            {step === 1 && (
              <div className="ob-step" key="1">
                <div className="kicker">Where to start</div>
                <h2 className="h2" tabIndex={-1}>How much have you played?</h2>
                <div className="ob-options" role="radiogroup" aria-label="Your level">
                  {LEVELS.map((lv) => (
                    <button key={lv.id} role="radio" aria-checked={d.level === lv.id} className={`ob-opt ${d.level === lv.id ? "on" : ""}`} onClick={() => set({ level: lv.id })}>
                      <span className="ob-opt-ico"><Icon name={lv.icon} size={20} /></span>
                      <span className="grow"><b>{lv.title}</b><span>{lv.text}</span></span>
                      <span className="ob-radio" aria-hidden="true" />
                    </button>
                  ))}
                </div>
                <div className="ob-start">
                  <Icon name="path" size={18} />
                  <div className="grow">
                    <div className="kicker">You'll start at · {lesson.levelTitle}</div>
                    <b>Lesson {lessonNo}: {lesson.title}</b>
                    <div className="small muted">{lesson.goal}</div>
                  </div>
                </div>
                <p className="small muted">{d.level === "new" ? "Lessons build on each other — no instrument needed for the first one." : "Earlier lessons stay open: skim them any time, tick what you already know."}</p>
              </div>
            )}

            {step === 2 && (
              <div className="ob-step" key="2">
                <div className="kicker">Your sound</div>
                <h2 className="h2" tabIndex={-1}>Sa, tuning and notation</h2>
                <div className="ob-field">
                  <div className="row between wrap">
                    <div><b>Your Sa</b><div className="small muted">The tonic for exercises, the tanpura and the fingerboard</div></div>
                    <SaPicker value={d.saName} onChange={(v) => set({ saName: v })} />
                  </div>
                  <div className="ob-scale" aria-label={`S R G m P = ${scale.join(" ")}`}>
                    {SARGAM.map((x, i) => <span key={x}><b>{x}</b><i>{scale[i]}</i></span>)}
                  </div>
                  <div className="small muted">Sa = D sits on the open D string — the easiest start. Singers often choose C♯ to E.</div>
                </div>
                <div className="ob-field">
                  <b>Violin tuning</b>
                  <div className="ob-options two" role="radiogroup" aria-label="Violin tuning">
                    {[["western", "G D A E", "Western — the standard tuning"], ["indian", "Pa Sa Pa Sa", `Indian — strings tuned to P, S P S' (Sa = ${sa})`]].map(([v, t, sub]) => (
                      <button key={v} role="radio" aria-checked={d.tuning === v} className={`ob-opt ${d.tuning === v ? "on" : ""}`} onClick={() => set({ tuning: v })}>
                        <span className="grow"><b>{t}</b><span>{sub}</span></span>
                        <span className="ob-radio" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="ob-field">
                  <b>Show notes as</b>
                  <div className="ob-options three" role="radiogroup" aria-label="Notation">
                    {[["sargam", "Sargam"], ["both", "Both"], ["western", "Western"]].map(([v, t]) => (
                      <button key={v} role="radio" aria-checked={d.notation === v} className={`ob-opt ob-notation ${d.notation === v ? "on" : ""}`} onClick={() => set({ notation: v })}>
                        <b>{t}</b>
                        <span className="ob-preview" aria-hidden="true">
                          {v !== "western" && <span className="sg">{SARGAM.slice(0, 4).join(" ")}</span>}
                          {v !== "sargam" && <span className="we">{scale.slice(0, 4).join(" ")}</span>}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="ob-step" key="3">
                <div className="kicker">Daily goal</div>
                <h2 className="h2" tabIndex={-1}>How long most days?</h2>
                <p className="sub">Short and daily beats long and rare. The ring on Today fills as the timer runs — with or without the violin.</p>
                <div className="ob-goals" role="radiogroup" aria-label="Daily goal in minutes">
                  {GOALS.map(([m, label]) => (
                    <button key={m} role="radio" aria-checked={d.goalMin === m} className={`ob-goal ${d.goalMin === m ? "on" : ""}`} onClick={() => set({ goalMin: m })}>
                      <b>{m}<small> min</small></b><span>{label}</span>
                    </button>
                  ))}
                </div>
                <div className="ob-summary">
                  <div><Icon name="path" size={15} /><span>Start at <b>{lesson.title}</b></span></div>
                  <div><Icon name="tanpura" size={15} /><span>Sa = <b>{sa}</b> · {d.tuning === "indian" ? "Pa Sa Pa Sa" : "G D A E"} · {d.notation === "both" ? "sargam + Western" : d.notation}</span></div>
                  <div><Icon name="clock" size={15} /><span><b>{d.goalMin} minutes</b> a day</span></div>
                </div>
              </div>
            )}
          </div>

          <div className="ob-foot">
            {step > 0 ? <button className="btn ghost ob-back" onClick={() => setStep(step - 1)} aria-label="Back"><Icon name="left" size={16} /><span>Back</span></button> : <span />}
            {last ? (
              <div className="ob-finish">
                <button className="btn ghost" onClick={() => finish(false)}>{repeat ? "Save" : "Go to Today"}</button>
                <button className="btn primary" onClick={() => finish(true)} data-autofocus><Icon name="play" size={16} />{lessonNo === 1 ? "Start lesson 1" : `Start “${lesson.title}”`}</button>
              </div>
            ) : (
              <button className="btn primary" onClick={() => setStep(step + 1)} data-autofocus>{step === 0 ? "Get started" : "Next"}<Icon name="right" size={16} /></button>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
}
