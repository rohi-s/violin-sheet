import React, { useEffect, useMemo, useRef, useState } from "react";
import { useStore, setDone, setExBpm, logExRung, touch, setNote } from "../lib/store.js";
import { go, goBack } from "../lib/session.js";
import { FromBar } from "./Flow.jsx";
import { BookletButton } from "./BookletAdd.jsx";
import { useRecordContext, openRecorder } from "../lib/recordCtx.js";
import { useRecordings } from "../lib/recordings.js";
import { CompareSheet } from "./Library.jsx";
import { getCtx } from "../lib/audio.js";
import { TaalScheduler } from "../../audio/scheduler.js";
import { TAALS } from "../../audio/taals.js";
import { EXERCISES, LEVELS, FOCUS, exerciseById } from "../data/exercises.js";
import { midiToHz, nameToMidi } from "../lib/notation.js";
import { Icon, Tag, Chips, Check, PageHead, LinkList, Stepper, Seg, NotFound, confetti, toast, haptic, prefersReducedMotion } from "./ui.jsx";
import { NotationView, NotationPlayer, useParsed, BowSign } from "./Notation.jsx";
import { SongStaff, useStaffLabels, StaffLabelChips } from "./SongStaff.jsx";
import { FollowBoard } from "./Fingers.jsx";

export const exState = (ex, s) => {
  const log = s.exLog[ex.id] || [];
  const best = log.reduce((m, [, b]) => Math.max(m, b), 0);
  const current = s.exBpm[ex.id] ?? ex.ladder[0];
  const reached = ex.ladder.filter((r) => best >= r).length;
  return { best, current, reached, mastered: !!s.done[ex.id] };
};

export function MiniLadder({ ex, s }) {
  const { reached } = exState(ex, s);
  return <span className="mini-ladder">{ex.ladder.map((r, i) => <span key={r} className={i < reached ? "on" : ""} />)}</span>;
}

export function ExerciseMini({ ex, badge }) {
  const s = useStore();
  const st = exState(ex, s);
  return (
    <div className="card tap" onClick={() => go(`exercise/${ex.id}`)}>
      <div className="row">
        <div className="grow">
          <div className="card-name">{ex.title}</div>
          <div className="row small muted" style={{ gap: 8, marginTop: 4 }}>
            <MiniLadder ex={ex} s={s} />
            {st.mastered ? "mastered ✓" : `${st.current} BPM`}
          </div>
        </div>
        {badge}
        <Icon name="right" size={18} />
      </div>
    </div>
  );
}

export function ExercisesPage() {
  const s = useStore();
  const [level, setLevel] = useState("all");
  const [focus, setFocus] = useState("all");
  const list = EXERCISES.filter((e) => (level === "all" || e.level === level) && (focus === "all" || e.focus.includes(focus)));
  const mastered = EXERCISES.filter((e) => s.done[e.id]).length;

  return (
    <div className="page stack">
      <PageHead kicker="Practice" title="Exercise library" sub={`${mastered} of ${EXERCISES.length} mastered. Climb each BPM ladder one rung at a time.`} />
      <Chips value={level} onChange={setLevel} options={[["all", "All levels"], ...LEVELS.map((l) => [l, l[0].toUpperCase() + l.slice(1)])]} />
      <Chips value={focus} onChange={setFocus} options={[["all", "Any focus"], ...FOCUS.map((f) => [f, f])]} />
      <div className="grid-auto stagger">
        {list.map((e) => {
          const st = exState(e, s);
          return (
            <div key={e.id} className="card tap" onClick={() => go(`exercise/${e.id}`)}>
              <div className="row" style={{ alignItems: "flex-start" }}>
                <div className="grow">
                  <div className="row" style={{ gap: 6, marginBottom: 6 }}>
                    <Tag tone={e.level === "beginner" ? "good" : e.level === "intermediate" ? "info" : "accent"}>{e.level}</Tag>
                    {e.taal && <Tag>{TAALS[e.taal]?.name}</Tag>}
                  </div>
                  <div className="card-name">{e.title}</div>
                  <p className="sub small" style={{ marginTop: 4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{e.desc}</p>
                </div>
                {st.mastered && <span className="tag good">✓</span>}
              </div>
              <div className="row between" style={{ marginTop: 10 }}>
                <MiniLadder ex={e} s={s} />
                <span className="small muted">{st.mastered ? "mastered" : `${st.current} → ${e.ladder[e.ladder.length - 1]} BPM`}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Metronome/theka loop for exercises without notation (études from a score).
function MetronomeInline({ bpm, taalId }) {
  const [on, setOn] = useState(false);
  const [sound, setSound] = useState("click");
  const [beat, setBeat] = useState(-1);
  const sched = useRef(null);
  const stop = () => { sched.current?.stop(); sched.current = null; setOn(false); setBeat(-1); };
  useEffect(() => stop, []);
  useEffect(() => { if (sched.current) sched.current.setBpm(bpm); }, [bpm]);
  const start = () => {
    const s = new TaalScheduler(getCtx(), { taalId: taalId || "keherwa", bpm, sound, dayanHz: 294, onMatra: (i) => setBeat(i) });
    s.start();
    sched.current = s;
    setOn(true);
  };
  const taal = TAALS[taalId || "keherwa"];
  return (
    <div className="player">
      <div className="row">
        <button className="play-main" onClick={on ? stop : start}><Icon name={on ? "stop" : "play"} size={22} /></button>
        <div className="grow">
          <strong style={{ fontSize: 14 }}>{on ? `Metronome · ${bpm} BPM` : "Practise with the metronome"}</strong>
          <div className="cycle-dots" style={{ justifyContent: "flex-start", marginTop: 6 }}>
            {Array.from({ length: taal.matras }, (_, i) => <i key={i} className={`${i === 0 ? "sam" : ""} ${i === beat ? "on" : ""}`} />)}
          </div>
        </div>
        <Seg value={sound} onChange={(v) => { setSound(v); if (sched.current) sched.current.setSound(v); }} options={[["click", "Click"], ["tabla", "Tabla"]]} />
      </div>
    </div>
  );
}

/** Shows `value`, but after `from` is set counts up to it (ease-out, ~0.7 s); jumps when motion is reduced. */
function useCountUp(value) {
  const [shown, setShown] = useState(value);
  const from = useRef(null);
  useEffect(() => {
    const a = from.current;
    from.current = null;
    if (a == null || a === value || prefersReducedMotion() || typeof requestAnimationFrame === "undefined") { setShown(value); return undefined; }
    const t0 = performance.now();
    const dur = Math.min(900, 380 + Math.abs(value - a) * 12);
    let raf = 0;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      setShown(Math.round(a + (value - a) * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return [shown, (v) => { from.current = v; }];
}

function Ladder({ ex }) {
  const s = useStore();
  const st = exState(ex, s);
  const top = ex.ladder[ex.ladder.length - 1];
  const max = top * 1.08;
  const [shownBpm, countFrom] = useCountUp(st.current);
  const [fx, setFx] = useState(null); // { done: rung just cleaned, next: rung just unlocked }
  const fxTimer = useRef(0);
  useEffect(() => () => clearTimeout(fxTimer.current), []);

  const nailed = (e) => {
    const bpm = st.current;
    logExRung(ex.id, bpm);
    const nextRung = ex.ladder.find((r) => r > bpm);
    const r = e.currentTarget.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top);
    haptic(bpm >= top ? [30, 60, 30, 60, 60] : [25, 50, 40]);
    clearTimeout(fxTimer.current);
    setFx({ done: ex.ladder.includes(bpm) ? bpm : null, next: bpm < top ? nextRung : null, key: Date.now() });
    fxTimer.current = setTimeout(() => setFx(null), 3200);
    if (bpm >= top) {
      setDone(ex.id, true);
      toast(`Mastered: ${ex.title} at ${bpm} BPM! 🏆`);
    } else if (nextRung) {
      countFrom(bpm);
      setExBpm(ex.id, nextRung);
      toast(`Clean at ${bpm} BPM — next rung ${nextRung} 🚀`);
    }
  };

  return (
    <div className="card">
      <div className="card-title"><Icon name="target" size={18} /><h3 className="h3 grow">BPM ladder</h3><span className="small muted">best {st.best || "—"}</span></div>
      <div className="ladder" style={{ height: 110 }}>
        {ex.ladder.map((r) => (
          <button type="button" key={fx && (fx.done === r || fx.next === r) ? `${r}-${fx.key}` : r}
            className={`rung ${st.best >= r ? "reached" : ""} ${st.current === r && st.best < r ? "current" : ""} ${fx?.done === r ? "sprung" : ""} ${fx?.next === r ? "unlocked" : ""}`}
            style={{ height: `${30 + (r / max) * 70}%` }}
            onClick={() => setExBpm(ex.id, r)} title={`Work at ${r} BPM`} aria-label={`${r} BPM${st.best >= r ? ", cleaned" : ""} — work at this tempo`}>
            <span>{r}</span>
          </button>
        ))}
      </div>
      <div className="row between wrap" style={{ marginTop: 14, gap: 10 }}>
        <div>
          <div className="small muted" style={{ fontWeight: 700 }}>Working tempo</div>
          <Stepper value={shownBpm} onChange={(v) => setExBpm(ex.id, v)} step={2} min={20} max={320} unit="BPM" />
        </div>
        <button className="btn good" onClick={nailed}><Icon name="check" size={18} /><span>Clean at <span className="ladder-bpm">{shownBpm}</span>!</span></button>
      </div>
      <p className="small muted" style={{ marginTop: 10, marginBottom: 0 }}>
        Play it three times in a row without a mistake, then tap the green button — the next rung unlocks. Tap a rung to jump there.
      </p>
    </div>
  );
}

/** BPM climb over time (from the ladder log) + this exercise's takes, with first-vs-latest compare. */
function ProgressCard({ ex }) {
  const s = useStore();
  const { list } = useRecordings();
  const [pair, setPair] = useState(null);
  const takes = list.filter((r) => (r.kind || "audio") === "audio" && r.linkedId === ex.id).sort((a, b) => a.createdAt - b.createdAt);
  const log = s.exLog[ex.id] || [];
  if (!log.length && !takes.length) return null;
  const top = ex.ladder[ex.ladder.length - 1];
  const lo = Math.min(ex.ladder[0], ...log.map((l) => l[1])) * 0.9;
  const hi = Math.max(top, ...log.map((l) => l[1])) * 1.04;
  const t0 = log.length ? log[0][0] : 0;
  const t1 = log.length ? Math.max(log[log.length - 1][0], t0 + 864e5) : 1;
  const W = 300;
  const H = 86;
  const X = (t) => 8 + ((t - t0) / (t1 - t0)) * (W - 16);
  const Y = (b) => H - 8 - ((b - lo) / (hi - lo)) * (H - 16);
  let best = 0;
  const pts = log.map(([t, b]) => { best = Math.max(best, b); return [X(t), Y(best)]; });
  const path = pts.map(([x, y], i) => (i ? `H${x.toFixed(1)}V${y.toFixed(1)}` : `M${x.toFixed(1)},${y.toFixed(1)}`)).join("");
  const fmt = (t) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return (
    <div className="card stack-sm">
      <div className="card-title" style={{ marginBottom: 0 }}><Icon name="timeline" size={18} /><h3 className="h3 grow">Your progress</h3>
        {log.length > 0 && <span className="small muted">{log[0][1]} → {best} BPM</span>}</div>
      {log.length > 0 && (
        <svg viewBox={`0 0 ${W} ${H}`} className="bpm-chart" role="img" aria-label={`Clean tempo rose from ${log[0][1]} to ${best} BPM`}>
          <line x1="8" x2={W - 8} y1={Y(top)} y2={Y(top)} className="goal" />
          <text x={W - 10} y={Y(top) - 4} textAnchor="end" className="lbl">goal {top}</text>
          {pts.length > 1 && <path d={`${path}H${W - 8}`} className="line" />}
          {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === pts.length - 1 ? 4.5 : 3} className={i === pts.length - 1 ? "dot last" : "dot"} />)}
          <text x="8" y={H - 1} className="lbl">{fmt(t0)}</text>
          <text x={W - 8} y={H - 1} textAnchor="end" className="lbl">{fmt(log[log.length - 1][0])}</text>
        </svg>
      )}
      {takes.length > 0 && (
        <div className="row between wrap" style={{ gap: 8 }}>
          <span className="small muted">{takes.length} take{takes.length === 1 ? "" : "s"} recorded</span>
          <div className="row" style={{ gap: 8 }}>
            {takes.length > 1 && <button className="btn small" onClick={() => setPair({ a: takes[0], b: takes[takes.length - 1] })}><Icon name="compare" size={14} /> First vs latest</button>}
            <button className="btn small ghost" onClick={() => go("library/takes")}>All takes <Icon name="right" size={14} /></button>
          </div>
        </div>
      )}
      <CompareSheet pair={pair} pool={takes} onClose={() => setPair(null)} />
    </div>
  );
}

export function ExercisePage({ id }) {
  const s = useStore();
  const ex = exerciseById(id);
  const [active, setActive] = useState(null);
  const [fromLine, setFromLine] = useState(null);
  const [playingLine, setPlayingLine] = useState(null);
  const [view, setView] = useState("sargam");
  const [staffLabels] = useStaffLabels();
  const [fingers, setFingers] = useState(false);
  // bowing marks (⊓ / V, an arc over each bow, a sentence per line) — on by default where the exercise sets one
  const [showBow, setShowBow] = useState(true);
  const [bowPick, setBowPick] = useState(0);
  const bowChoices = ex?.bowings || null;
  const bowing = !showBow ? null : bowChoices ? bowChoices[Math.min(bowPick, bowChoices.length - 1)].bowing : ex?.bowing ?? null;
  const hasBowing = !!(ex?.bowings || ex?.bowing);
  const sections = useMemo(() => (ex?.lines ? [{ name: "", lines: ex.lines }] : []), [ex]);
  const parsed = useParsed(sections);
  const st = ex ? exState(ex, s) : null;
  const saName = ex?.sa || s.settings.saName;
  useRecordContext(ex ? { linkedId: ex.id, linkedKind: "exercise", linkedTitle: ex.title, bpm: st.current, taalId: ex.taal } : null);
  useEffect(() => { if (ex) touch(ex.id); }, [id]);
  if (!ex) return <NotFound what="exercise" onBack={() => goBack("exercises")} backLabel="All exercises" onHome={() => go("today")} />;

  return (
    <div className="page detail stack">
      <FromBar />
      <PageHead kicker={`${ex.level} · ${ex.focus.join(" · ")}`} title={ex.title} sub={ex.desc} onBack={() => goBack("exercises")} />

      {ex.how?.length > 0 && (
        <div className="card">
          <div className="card-title"><Icon name="book" size={18} /><h3 className="h3">How to practise</h3></div>
          {ex.how.map((h, i) => <div key={i} className="list-item"><span className="bullet">{i + 1}</span><span style={{ lineHeight: 1.55 }}>{h}</span></div>)}
        </div>
      )}

      {ex.lines && fingers && <FollowBoard parsed={parsed} saName={saName} active={active} />}
      {ex.lines && (
        <div className="card">
          <div className="row between" style={{ marginBottom: 10 }}>
            <h3 className="h3">Pattern</h3>
            <span className="small muted">Sa = {saName.replace(/\d/, "")}{ex.sa ? " (this exercise's key)" : ""}</span>
          </div>
          <div className="chip-row" style={{ marginBottom: 8 }}>
            <button className={`chip ${view === "sargam" ? "on" : ""}`} onClick={() => setView("sargam")}>Sargam</button>
            <button className={`chip ${view === "staff" ? "on" : ""}`} onClick={() => setView("staff")}>Staff</button>
            <button className={`chip ${fingers ? "on" : ""}`} onClick={() => setFingers(!fingers)}><Icon name="fingerboard" size={15} />Fingers</button>
            {hasBowing && <button className={`chip ${showBow ? "on" : ""}`} onClick={() => setShowBow(!showBow)} aria-pressed={showBow}
              title="Show which notes share one bow"><BowSign dir="dn" /><BowSign dir="up" />Bowing</button>}
            {view === "staff" && <StaffLabelChips />}
          </div>
          {showBow && bowChoices && (
            <div className="row wrap" style={{ gap: 8, marginBottom: 8 }}>
              <span className="small muted" style={{ fontWeight: 700 }}>Bowing</span>
              <Seg value={Math.min(bowPick, bowChoices.length - 1)} onChange={setBowPick} options={bowChoices.map((b, i) => [i, b.label])} />
            </div>
          )}
          {view === "staff"
            ? <SongStaff parsed={parsed} saName={saName} active={active} labels={staffLabels} bowing={bowing} />
            : <NotationView parsed={parsed} saName={saName} display={s.settings.notation} taalId={ex.taal} marks={ex.taal ? "taal" : null} bowing={bowing}
              active={active} fromLine={fromLine} playingLine={playingLine} onLineTap={(l) => setFromLine(fromLine === l ? null : l)} />}
        </div>
      )}

      <Ladder ex={ex} />
      <ProgressCard ex={ex} />

      {ex.lines ? (
        <NotationPlayer parsed={parsed} saName={saName} defaultBpm={st.current} taalId={ex.taal} accDefault="click"
          fromLine={fromLine} onActive={setActive} onPlayingLine={setPlayingLine} countIn={ex.meter || 4}
          bpmOverride={st.current} onBpm={(v) => setExBpm(ex.id, v)} />
      ) : (
        <MetronomeInline bpm={st.current} taalId={ex.taal} />
      )}

      {ex.refs?.length > 0 && <div className="stack-sm"><div className="kicker">Score & videos</div><LinkList links={ex.refs} /></div>}

      <div className="card flat">
        <div className="card-title"><Icon name="edit" size={16} /><h3 className="h3">My notes</h3></div>
        <textarea placeholder="Fingerings, what went wrong, what helped…" defaultValue={s.notes[ex.id] || ""} onBlur={(e) => setNote(ex.id, e.target.value)} />
      </div>

      <div className="row between wrap">
        <Check done={st.mastered} onToggle={() => setDone(ex.id)} label="Mark mastered" doneLabel="Mastered" />
        <div className="row" style={{ gap: 8 }}>
          <button className="btn small" onClick={() => go(`print/exercise/${ex.id}`)}><Icon name="print" size={15} /> Print</button>
          <BookletButton item={{ kind: "exercise", id: ex.id }} title={ex.title} />
          <button className="btn rec small" onClick={openRecorder}><Icon name="mic" size={16} /> Record a take</button>
        </div>
      </div>
    </div>
  );
}
