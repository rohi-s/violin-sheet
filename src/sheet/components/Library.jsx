// Library = your journey: a progress timeline (takes, photos, milestones),
// the takes list with A/B comparison, and a photo wall with a before/after
// slider. Phone captures arrive here through the sync hub.

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRecordings, storageInfo, getBlob } from "../lib/recordings.js";
import { importFiles } from "../lib/media.js";
import { useHubStatus } from "../lib/hub.js";
import { buildJourney, firstAndLatestTakes, firstAndLatestPhotos } from "../lib/journey.js";
import { dayKey, dayLabel, fmtClock, fmtMinutes } from "../lib/dates.js";
import { openRecorder } from "../lib/recordCtx.js";
import { go } from "../lib/session.js";
import { useStore } from "../lib/store.js";
import { EXERCISES } from "../data/exercises.js";
import { SONGS, FILM_SONGS } from "../data/songs.js";
import { ALL_LESSONS, AWAY_LESSONS } from "../data/lessons.js";
import { COURSE } from "../data/course.js";
import { VISUAL_META as VISUALS } from "../data/visuals.js";
import { Icon, Chips, Seg, Empty, PageHead, Tag, Sheet, toast, prefersReducedMotion } from "./ui.jsx";
import { Waveform, useAudio, AudioPlayer, VideoView, MediaEditor, PhotoViewer, SyncBadge, Stars, PHOTO_TAGS, tagLabel, kindOfItem } from "./Media.jsx";
import { HubChip, SyncSheet } from "./Sync.jsx";

export { Waveform } from "./Media.jsx";

const fmtDate = (ts, opts = { day: "numeric", month: "short" }) => new Date(ts).toLocaleDateString(undefined, opts);
const timeOf = (ts) => new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function buildTitles(customSongs) {
  const m = new Map();
  for (const l of [...ALL_LESSONS, ...AWAY_LESSONS]) m.set(l.id, { title: l.title, kind: "lesson" });
  for (const c of COURSE) m.set(c.id, { title: c.title, kind: "chapter" });
  for (const e of EXERCISES) m.set(e.id, { title: e.title, kind: "exercise" });
  for (const s of [...SONGS, ...FILM_SONGS, ...(customSongs || [])]) m.set(s.id, { title: s.title, kind: "song" });
  for (const v of VISUALS) m.set(`vis-${v.id}`, { title: v.title, kind: "visual" });
  return m;
}

/** Fade entries in as they scroll into view. */
function useReveal(root, deps) {
  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const items = el.querySelectorAll(".tl-entry:not(.seen)");
    if (typeof IntersectionObserver === "undefined") { items.forEach((n) => n.classList.add("seen")); return undefined; }
    const io = new IntersectionObserver((list) => {
      for (const e of list) if (e.isIntersecting) { e.target.classList.add("seen"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -30px 0px" });
    items.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

// ---------------- item sheet (audio / video details) ----------------
function ItemSheet({ item, onClose, onCompare, takesOf }) {
  const kind = item ? kindOfItem(item) : null;
  return (
    <Sheet open={!!item} onClose={onClose} title={item?.title}>
      {item && (
        <div className="stack">
          <div className="small muted">
            {fmtDate(item.createdAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {timeOf(item.createdAt)}
            {item.device === "phone" ? " · from phone" : ""}{item.bpm ? ` · ${item.bpm} BPM` : ""}
          </div>
          {kind === "audio" && <AudioPlayer item={item} />}
          {kind === "video" && <VideoView item={item} />}
          <MediaEditor item={item} onDeleted={onClose} extra={(
            <>
              {kind === "audio" && takesOf(item).length > 1 && (
                <button className="btn small" onClick={() => onCompare(item)}><Icon name="compare" size={15} /> Compare</button>
              )}
              {item.linkedId && (
                <button className="btn small" onClick={() => { onClose(); go(`${item.linkedKind}/${item.linkedId}`); }}><Icon name="link" size={15} /> Open {item.linkedKind}</button>
              )}
            </>
          )} />
        </div>
      )}
    </Sheet>
  );
}

// ---------------- A/B compare ----------------
export function CompareSheet({ pair, onClose, pool }) {
  const [aId, setAId] = useState(null);
  const [bId, setBId] = useState(null);
  useEffect(() => { if (pair) { setAId(pair.a.id); setBId(pair.b.id); setSide("a"); } }, [pair]);
  const A = pool.find((x) => x.id === aId) || pair?.a;
  const B = pool.find((x) => x.id === bId) || pair?.b;
  const pa = useAudio(A, !!pair);
  const pb = useAudio(B, !!pair);
  const [side, setSide] = useState("a");
  const [rate, setRate] = useState(1);
  const cur = side === "a" ? pa : pb;
  useEffect(() => () => { pa.pause(); pb.pause(); }, [pair]); // eslint-disable-line react-hooks/exhaustive-deps

  const switchTo = (k) => {
    if (k === side) { cur.toggle(); return; }
    const from = side === "a" ? pa : pb;
    const to = k === "a" ? pa : pb;
    const playing = from.playing;
    const t = from.progress * from.duration();
    from.pause();
    to.seek(Math.min(1, t / Math.max(0.1, to.duration())));
    if (playing) to.play();
    setSide(k);
  };
  const close = () => { pa.pause(); pb.pause(); onClose(); };
  const Side = ({ k, item, p }) => (
    <button className={side === k ? "on" : ""} onClick={() => switchTo(k)}>
      <div className="row between"><span className="big">{k.toUpperCase()}</span>{side === k && p.playing && <span className="beat-led on pop" />}</div>
      <div style={{ fontWeight: 800, fontSize: 13 }}>{fmtDate(item.createdAt)} · {timeOf(item.createdAt)}</div>
      <div className="small muted">{fmtClock(item.durationSec || 0)}{item.bpm ? ` · ${item.bpm} BPM` : ""}</div>
      {item.rating ? <Stars value={item.rating} size={12} /> : null}
    </button>
  );
  return (
    <Sheet open={!!pair} onClose={close} title="Compare takes">
      {pair && A && B && (
        <div className="stack">
          <div className="small muted">Tap A or B to switch at the same moment, so you can hear exactly what changed.</div>
          <div className="ab-switch"><Side k="a" item={A} p={pa} /><Side k="b" item={B} p={pb} /></div>
          <div className="stack-sm">
            <div className="row" style={{ gap: 8 }}><b style={{ width: 16 }}>A</b><div className="grow"><Waveform peaks={A.peaks} progress={pa.progress} onSeek={(f) => { pa.seek(f); }} /></div></div>
            <div className="row" style={{ gap: 8 }}><b style={{ width: 16 }}>B</b><div className="grow"><Waveform peaks={B.peaks} progress={pb.progress} onSeek={(f) => { pb.seek(f); }} /></div></div>
          </div>
          <div className="row">
            <button className="play-main" onClick={() => cur.toggle()} disabled={!cur.ready} aria-label={cur.playing ? "pause" : "play"}><Icon name={cur.playing ? "pause" : "play"} size={22} /></button>
            <div className="grow small muted">Playing {side.toUpperCase()}</div>
            <Seg value={rate} onChange={(v) => { setRate(v); pa.setRate(v); pb.setRate(v); }} options={[[0.5, "½×"], [0.75, "¾×"], [1, "1×"]]} />
          </div>
          {pool.length > 2 && (
            <div className="grid-2">
              {[["A", aId, setAId], ["B", bId, setBId]].map(([label, val, set]) => (
                <label className="field" key={label}>Take {label}
                  <select value={val || ""} onChange={(e) => { pa.pause(); pb.pause(); set(e.target.value); }}>
                    {pool.map((t) => <option key={t.id} value={t.id}>{fmtDate(t.createdAt)} {timeOf(t.createdAt)} · {fmtClock(t.durationSec || 0)}</option>)}
                  </select>
                </label>
              ))}
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}

// ---------------- before / after photo slider ----------------
// When it opens, the divider makes one slow sweep (right, left, back to the middle) so it is obvious
// that it moves; any touch on the photo or the slider stops the sweep and hands over.
const SWEEP = [[0, 50], [0.32, 72], [0.72, 28], [1, 50]];
const sweepAt = (k) => {
  for (let i = 1; i < SWEEP.length; i++) {
    const [t1, v1] = SWEEP[i];
    const [t0, v0] = SWEEP[i - 1];
    if (k <= t1) { const u = (k - t0) / (t1 - t0); return v0 + (v1 - v0) * (0.5 - Math.cos(Math.PI * u) / 2); }
  }
  return 50;
};

function PhotoCompare({ pair, onClose }) {
  const [pos, setPos] = useState(50);
  const [urls, setUrls] = useState([null, null]);
  const wipe = useRef(null);
  const sweep = useRef(0);
  const dragging = useRef(false);
  const stopSweep = () => { cancelAnimationFrame(sweep.current); sweep.current = 0; };
  useEffect(() => {
    if (!pair || prefersReducedMotion() || typeof requestAnimationFrame === "undefined") return undefined;
    let t0 = 0;
    const DUR = 2600;
    const step = (t) => {
      if (!t0) t0 = t;
      const k = Math.min(1, (t - t0) / DUR);
      setPos(sweepAt(k));
      sweep.current = k < 1 ? requestAnimationFrame(step) : 0;
    };
    const start = setTimeout(() => { sweep.current = requestAnimationFrame(step); }, 650); // after the sheet has slid up
    return () => { clearTimeout(start); stopSweep(); };
  }, [pair]);
  const fromPointer = (e) => {
    const r = wipe.current.getBoundingClientRect();
    setPos(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)));
  };
  useEffect(() => {
    if (!pair) return undefined;
    let alive = true;
    const made = [];
    Promise.all([pair.a, pair.b].map((p) => getBlob(p.id))).then((blobs) => {
      if (!alive) return;
      const u = blobs.map((b) => (b ? URL.createObjectURL(b) : null));
      made.push(...u);
      setUrls(u);
    });
    setPos(50);
    return () => { alive = false; made.forEach((u) => u && URL.revokeObjectURL(u)); setUrls([null, null]); };
  }, [pair]);
  if (!pair) return null;
  const [a, b] = [pair.a, pair.b];
  return (
    <Sheet open onClose={onClose} title="Then & now">
      <div className="stack">
        <div ref={wipe} className="wipe" style={{ aspectRatio: a.width && a.height ? `${a.width} / ${a.height}` : "3 / 4" }}
          onPointerDown={(e) => { stopSweep(); dragging.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); fromPointer(e); }}
          onPointerMove={(e) => { if (dragging.current) fromPointer(e); }}
          onPointerUp={() => { dragging.current = false; }} onPointerCancel={() => { dragging.current = false; }}>
          <img src={urls[1] || b.thumb} alt="now" draggable={false} />
          <img src={urls[0] || a.thumb} alt="then" draggable={false} style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
          <div className="wipe-line" style={{ left: `${pos}%` }}><span><Icon name="arrowsH" size={18} /></span></div>
          <span className="wipe-tag l">Then · {fmtDate(a.createdAt, { day: "numeric", month: "short", year: "numeric" })}</span>
          <span className="wipe-tag r">Now · {fmtDate(b.createdAt, { day: "numeric", month: "short", year: "numeric" })}</span>
        </div>
        <input type="range" min="0" max="100" value={Math.round(pos)} onPointerDown={stopSweep} onKeyDown={stopSweep}
          onChange={(e) => { stopSweep(); setPos(+e.target.value); }} aria-label="before / after" />
        <div className="small muted">Drag across the photo (or the slider) to wipe between them — check the scroll height, elbow and wrist line.</div>
      </div>
    </Sheet>
  );
}

// ---------------- timeline ----------------
function TakeRow({ item, onOpen, hubState }) {
  const [armed, setArmed] = useState(false);
  const [want, setWant] = useState(false);
  const p = useAudio(item, armed);
  useEffect(() => { if (want && p.ready) { p.play(); setWant(false); } }, [want, p.ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (want && p.blobState === "missing") { setWant(false); setArmed(false); toast("This take is on your hub — connect to it to play"); } }, [want, p.blobState]);
  return (
    <div className="card rec-card tl-take">
      <div className="row">
        <button className="play-main" style={{ width: 40, height: 40 }} aria-label={p.playing ? "pause" : "play"}
          onClick={() => { if (!armed) { setArmed(true); setWant(true); } else p.toggle(); }}>
          {want && p.blobState === "loading" ? <span className="spin" /> : <Icon name={p.playing ? "pause" : "play"} size={17} />}
        </button>
        <div className="grow" onClick={() => onOpen(item)} style={{ cursor: "pointer" }}>
          <div className="row" style={{ gap: 6 }}>
            {item.starred && <span style={{ color: "var(--accent)" }}><Icon name="star" size={13} /></span>}
            <strong style={{ fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</strong>
          </div>
          <div className="small muted">
            {timeOf(item.createdAt)} · {fmtClock(item.durationSec || 0)}{item.bpm ? ` · ${item.bpm} BPM` : ""}
            {item.device === "phone" && <> · <span title="recorded on the phone" style={{ verticalAlign: -2 }}><Icon name="phone" size={13} /></span></>}
          </div>
        </div>
        {item.rating ? <Stars value={item.rating} size={11} /> : null}
        <SyncBadge item={item} hubState={hubState} />
      </div>
      <div style={{ marginTop: 6 }} onClick={() => onOpen(item)}><Waveform peaks={item.peaks} progress={armed ? p.progress : 0} mini /></div>
      {item.notes && <div className="small" style={{ marginTop: 6, color: "var(--ink-2)" }}>“{item.notes}”</div>}
    </div>
  );
}

const MILE = {
  lesson: ["graduation", "Lesson completed"], chapter: ["score", "Chapter completed"], exercise: ["award", "Exercise mastered"],
  song: ["music", "Song learned"], visual: ["film", "Visual lesson watched"],
};

function Milestone({ e }) {
  if (e.type === "bpm") {
    return (
      <div className="tl-mile bpm" onClick={() => go(`exercise/${e.id}`)} style={{ cursor: "pointer" }}>
        <span className="ico"><Icon name="metro" size={16} /></span>
        <span className="grow"><b>{e.bpm} BPM</b> clean on {e.title}{e.prev ? <span className="muted"> · up from {e.prev}</span> : ""}</span>
      </div>
    );
  }
  if (e.type === "streak") {
    return (
      <div className="tl-mile streak"><span className="ico"><Icon name="flame" size={16} /></span><span className="grow"><b>{e.n}-day streak</b> — practised {e.n} days in a row</span></div>
    );
  }
  const [icon, label] = MILE[e.kind] || ["check", "Completed"];
  const route = e.kind === "chapter" ? `read/${e.id}` : e.kind === "visual" ? `visual/${e.id.replace(/^vis-/, "")}` : `${e.kind}/${e.id}`;
  return (
    <div className="tl-mile done" onClick={() => go(route)} style={{ cursor: "pointer" }}>
      <span className="ico"><Icon name={icon} size={16} /></span>
      <span className="grow"><span className="muted small">{label}</span><br /><b>{e.title}</b></span>
    </div>
  );
}

function JourneyHeader({ j, list, onPhoto, onCompare, onPhotoCompare }) {
  const maxW = Math.max(1, ...j.weeks.map((w) => w.sec));
  const takes = useMemo(() => firstAndLatestTakes(list), [list]);
  const photos = useMemo(() => firstAndLatestPhotos(list), [list]);
  const thisWeek = j.weeks[j.weeks.length - 1]?.sec || 0;
  return (
    <div className="stack journey-head">
      <div className="card stack-sm">
        <div className="kicker">Your journey · since {fmtDate(j.stats.since, { day: "numeric", month: "long", year: "numeric" })}</div>
        <div className="stat-row">
          <div><b>{j.stats.daysPractised}</b><span className="small muted">days</span></div>
          <div><b>{fmtHours(j.stats.totalSec)}</b><span className="small muted">practised</span></div>
          <div><b>{j.stats.takes}</b><span className="small muted">takes</span></div>
          <div><b>{j.stats.photos}</b><span className="small muted">photos</span></div>
        </div>
        <div className="row between" style={{ marginTop: 6 }}>
          <span className="small muted">Practice per week</span>
          <span className="small"><b>{fmtMinutes(thisWeek)}</b> <span className="muted">this week</span></span>
        </div>
        <div className="weekbars" role="img" aria-label="minutes practised per week, last 12 weeks">
          {j.weeks.map((w, i) => (
            <div key={w.key} title={`Week of ${fmtDate(new Date(`${w.key}T12:00`).getTime())}: ${fmtMinutes(w.sec)}`}>
              <i className={`${w.sec ? "" : "zero"} ${w.current ? "now" : ""}`} style={{ height: `${Math.max(3, (w.sec / maxW) * 100)}%`, animationDelay: `${i * 0.04}s` }} />
            </div>
          ))}
        </div>
      </div>

      {photos && (
        <div className="card stack-sm">
          <div className="row between">
            <div className="kicker">Then & now{photos.tag ? ` · ${tagLabel(photos.tag)}` : ""}</div>
            <button className="btn small ghost" onClick={() => onPhotoCompare({ a: photos.first, b: photos.latest })}><Icon name="compare" size={14} /> Slider</button>
          </div>
          <div className="then-now">
            {[["Then", photos.first], ["Now", photos.latest]].map(([label, p]) => (
              <figure key={p.id} style={{ backgroundImage: p.thumb ? `url(${p.thumb})` : undefined }} onClick={() => onPhoto(p)}>
                <figcaption>{label} · {fmtDate(p.createdAt, { day: "numeric", month: "short", year: "numeric" })}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}

      {takes && (
        <button className="card tap" style={{ textAlign: "left", font: "inherit", color: "inherit", width: "100%" }} onClick={() => onCompare(takes.first, takes.latest)}>
          <div className="row">
            <span className="tl-mile-ico" style={{ color: "var(--accent)" }}><Icon name="headphones" size={26} /></span>
            <div className="grow">
              <div className="kicker">Hear your progress</div>
              <div style={{ fontWeight: 800, marginTop: 2 }}>{takes.first.linkedTitle}</div>
              <div className="small muted">First take ({fmtDate(takes.first.createdAt)}) vs latest ({fmtDate(takes.latest.createdAt)}) · {takes.count} takes</div>
            </div>
            <Icon name="compare" size={20} />
          </div>
        </button>
      )}
    </div>
  );
}

function QuietStretch({ q }) {
  const days = [...q.days].sort();
  const a = new Date(`${days[0]}T12:00`);
  const b = new Date(`${days[days.length - 1]}T12:00`);
  const range = days.length === 1 ? dayLabel(days[0])
    : a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${b.toLocaleDateString(undefined, { month: "short" })}`
    : `${fmtDate(a.getTime())} – ${fmtDate(b.getTime())}`;
  return (
    <div className="tl-quiet tl-entry">
      <Icon name="violin" size={15} /><span className="grow">{days.length === 1 ? "Practised" : `Practised ${days.length} days`} · <b>{fmtMinutes(q.sec)}</b></span>
      <span className="small muted">{range}</span>
    </div>
  );
}

function TimelineDay({ d, shown, onOpen, onPhoto, hubState }) {
  const visual = shown.filter((e) => e.type === "media" && kindOfItem(e.item) !== "audio");
  const audio = shown.filter((e) => e.type === "media" && kindOfItem(e.item) === "audio");
  const miles = shown.filter((e) => e.type !== "media");
  return (
    <div className="stack-sm" style={{ marginBottom: 10 }}>
      <div className="tl-day"><div className="kicker">{dayLabel(d.key)}{d.practiceSec >= 60 && <span className="muted" style={{ textTransform: "none", letterSpacing: 0 }}>· {fmtMinutes(d.practiceSec)} practised</span>}</div></div>
      {visual.length > 0 && (
        <div className="tl-photos tl-entry">
          {visual.map(({ item }) => (
            <button key={item.id} style={{ backgroundImage: item.thumb ? `url(${item.thumb})` : undefined }} onClick={() => (kindOfItem(item) === "photo" ? onPhoto(item) : onOpen(item))} aria-label={item.title}>
              {kindOfItem(item) === "video" && <span className="play"><Icon name="play" size={22} /></span>}
              {item.tag && <span className="tagpill">{tagLabel(item.tag)}</span>}
            </button>
          ))}
        </div>
      )}
      {audio.map(({ item }) => <div key={item.id} className="tl-entry"><TakeRow item={item} onOpen={onOpen} hubState={hubState} /></div>)}
      {miles.map((e, i) => <div key={`${e.type}${e.id || ""}${e.ts}${i}`} className="tl-entry"><Milestone e={e} /></div>)}
    </div>
  );
}

const fmtHours = (sec) => (sec < 3600 ? `${Math.round(sec / 60)}m` : `${(sec / 3600).toFixed(sec < 36000 ? 1 : 0)}h`);

function Timeline({ list, s, hubState, onOpen, onPhoto, onCompare, onPhotoCompare }) {
  const titles = useMemo(() => buildTitles(s.customSongs), [s.customSongs]);
  const j = useMemo(() => buildJourney({ media: list, state: s, titles }), [list, s.done, s.exLog, s.practice, titles]); // eslint-disable-line react-hooks/exhaustive-deps
  const [filter, setFilter] = useState("all");
  const root = useRef(null);
  useReveal(root, [j, filter]);
  const keep = (e) => filter === "all" || (filter === "media" ? e.type === "media" : e.type !== "media");

  if (!list.length && !j.months.length) {
    return (
      <Empty icon="timeline" title="Your timeline starts here" text="Record a take, add a photo of how you hold the violin, finish a lesson or practise with the timer — it all lands here, so you can watch yourself improve.">
        <div className="row" style={{ justifyContent: "center", gap: 8 }}>
          <button className="btn rec" onClick={openRecorder}><Icon name="mic" size={16} /> Record</button>
        </div>
      </Empty>
    );
  }
  return (
    <div className="stack">
      <JourneyHeader j={j} list={list} onPhoto={onPhoto} onCompare={(a, b) => onCompare(a, b)} onPhotoCompare={onPhotoCompare} />
      <Chips value={filter} onChange={setFilter} options={[["all", "Everything"], ["media", "Takes & photos"], ["mile", "Milestones"]]} />
      <div className="tl" ref={root}>
        {j.months.map((m) => {
          // Days with only practice time collapse into one quiet line per stretch.
          const blocks = [];
          let quiet = null;
          for (const d of m.days) {
            const shown = d.entries.filter(keep);
            if (!shown.length) {
              if (filter !== "all" || d.practiceSec < 60) continue;
              if (!quiet) { quiet = { days: [], sec: 0 }; blocks.push({ quiet }); }
              quiet.days.push(d.key);
              quiet.sec += d.practiceSec;
              continue;
            }
            quiet = null;
            blocks.push({ d, shown });
          }
          if (!blocks.length) return null;
          return (
            <div key={m.key}>
              <div className="tl-month">{m.label}</div>
              {blocks.map((b) => (b.quiet ? <QuietStretch key={`q${b.quiet.days[0]}`} q={b.quiet} /> : <TimelineDay key={b.d.key} d={b.d} shown={b.shown} onOpen={onOpen} onPhoto={onPhoto} hubState={hubState} />))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------- takes list ----------------
function TakesView({ list, hubState, onOpen }) {
  const [filter, setFilter] = useState("all");
  const takes = list.filter((r) => kindOfItem(r) !== "photo");
  const shown = takes.filter((r) => {
    if (filter === "all") return true;
    if (filter === "star") return r.starred;
    if (filter === "free") return !r.linkedKind;
    if (filter === "video") return kindOfItem(r) === "video";
    if (["exercise", "song", "lesson"].includes(filter)) return r.linkedKind === filter;
    return r.linkedId === filter;
  });
  const groups = [];
  for (const r of shown) {
    const k = dayKey(r.createdAt);
    if (!groups.length || groups[groups.length - 1].key !== k) groups.push({ key: k, items: [] });
    groups[groups.length - 1].items.push(r);
  }
  const itemFilter = !["all", "star", "free", "video", "exercise", "song", "lesson"].includes(filter) ? takes.find((r) => r.linkedId === filter) : null;
  const linkedCounts = useMemo(() => {
    const m = new Map();
    for (const r of takes) if (r.linkedId) m.set(r.linkedId, { title: r.linkedTitle, n: (m.get(r.linkedId)?.n || 0) + 1 });
    return [...m.entries()].filter(([, v]) => v.n > 1).sort((a, b) => b[1].n - a[1].n).slice(0, 6);
  }, [takes]);

  return (
    <div className="stack">
      <Chips value={filter} onChange={setFilter}
        options={[["all", "All"], ["star", <><Icon name="star" size={14} />Starred</>], ["exercise", "Exercises"], ["song", "Songs"], ["lesson", "Lessons"], ["free", "Free practice"], ["video", "Videos"],
          ...linkedCounts.filter(([id]) => id !== filter).map(([id, v]) => [id, `${v.title} (${v.n})`]),
          ...(itemFilter ? [[filter, `Takes: ${itemFilter.linkedTitle}`]] : [])]} />
      {takes.length === 0 && (
        <Empty icon="mic" title="No recordings yet" text="Tap the red mic button on any page to record a take. On an exercise or song page, the take is filed under it automatically.">
          <button className="btn rec" onClick={openRecorder}><Icon name="mic" size={16} /> Record your first take</button>
        </Empty>
      )}
      {takes.length > 0 && shown.length === 0 && <Empty icon="search" title="Nothing here" text="No recordings match this filter." />}
      {groups.map((g) => (
        <div key={g.key} className="stack-sm">
          <div className="kicker">{dayLabel(g.key)}</div>
          <div className="stack-sm stagger">
            {g.items.map((r) => (kindOfItem(r) === "video"
              ? (
                <button key={r.id} className="card tap rec-card row" style={{ font: "inherit", color: "inherit", textAlign: "left" }} onClick={() => onOpen(r)}>
                  <span className="cap-thumb-sm" style={{ backgroundImage: r.thumb ? `url(${r.thumb})` : undefined }}><Icon name="play" size={14} /></span>
                  <span className="grow"><strong style={{ fontSize: 14 }}>{r.title}</strong><br /><span className="small muted">{timeOf(r.createdAt)} · video{r.durationSec ? ` · ${fmtClock(r.durationSec)}` : ""}</span></span>
                  <SyncBadge item={r} hubState={hubState} />
                </button>
              )
              : <TakeRow key={r.id} item={r} onOpen={onOpen} hubState={hubState} />))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------- photos ----------------
function PhotosView({ list, onPhoto, onPhotoCompare, onAdd }) {
  const [tag, setTag] = useState("all");
  const [pick, setPick] = useState(null); // null | [] (choosing two to compare)
  const photos = list.filter((r) => kindOfItem(r) === "photo");
  const tags = PHOTO_TAGS.filter(([id]) => photos.some((p) => p.tag === id));
  const shown = photos.filter((p) => tag === "all" || p.tag === tag);
  const months = [];
  for (const p of shown) {
    const k = dayKey(p.createdAt).slice(0, 7);
    if (!months.length || months[months.length - 1].key !== k) months.push({ key: k, items: [] });
    months[months.length - 1].items.push(p);
  }
  const tapPhoto = (p) => {
    if (!pick) { onPhoto(p); return; }
    const next = pick.includes(p.id) ? pick.filter((x) => x !== p.id) : [...pick, p.id];
    if (next.length === 2) {
      const [a, b] = next.map((id) => photos.find((x) => x.id === id)).sort((x, y) => x.createdAt - y.createdAt);
      onPhotoCompare({ a, b });
      setPick(null);
    } else setPick(next);
  };
  if (!photos.length) {
    return (
      <Empty icon="camera" title="No photos yet" text="Add photos of how you hold the violin and bow — every few weeks is plenty. Side by side they show posture changes you can't feel while playing.">
        <button className="btn primary" onClick={onAdd}><Icon name="camera" size={16} /> Add a photo</button>
      </Empty>
    );
  }
  return (
    <div className="stack">
      <div className="row between wrap" style={{ gap: 8 }}>
        <Chips value={tag} onChange={setTag} options={[["all", "All"], ...tags]} />
        {photos.length >= 2 && (
          <button className={`btn small ${pick ? "primary" : ""}`} onClick={() => setPick(pick ? null : [])}>
            <Icon name="compare" size={14} /> {pick ? `Pick ${2 - pick.length} photo${pick.length === 1 ? "" : "s"}` : "Compare two"}
          </button>
        )}
      </div>
      {months.map((m) => (
        <div key={m.key} className="stack-sm">
          <div className="kicker">{new Date(`${m.key}-15T12:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</div>
          <div className="tl-photos stagger">
            {m.items.map((p) => (
              <button key={p.id} className={pick?.includes(p.id) ? "picked" : ""} style={{ backgroundImage: p.thumb ? `url(${p.thumb})` : undefined }} onClick={() => tapPhoto(p)} aria-label={p.title}>
                {p.tag && <span className="tagpill">{tagLabel(p.tag)}</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------- page ----------------
export function LibraryPage({ view = "timeline" }) {
  const s = useStore();
  const { list } = useRecordings();
  const hub = useHubStatus();
  const [syncOpen, setSyncOpen] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [comparePair, setComparePair] = useState(null);
  const [photoPair, setPhotoPair] = useState(null);
  const [viewerIdx, setViewerIdx] = useState(null);
  const [store, setStore] = useState(null);
  const fileIn = useRef(null);
  useEffect(() => { storageInfo().then(setStore); }, [list.length]);

  const v = ["timeline", "takes", "photos"].includes(view) ? view : "timeline";
  const photos = useMemo(() => list.filter((r) => kindOfItem(r) === "photo"), [list]);
  const openItem = list.find((r) => r.id === openId) || null;
  const takesOf = (item) => list.filter((r) => kindOfItem(r) === "audio" && (item.linkedId ? r.linkedId === item.linkedId : !r.linkedId));
  const pool = comparePair ? takesOf(comparePair.a).sort((a, b) => a.createdAt - b.createdAt) : [];
  const onPhoto = (p) => { const i = photos.findIndex((x) => x.id === p.id); if (i >= 0) setViewerIdx(i); };
  const onCompare = (item) => {
    const others = takesOf(item).filter((r) => r.id !== item.id).sort((a, b) => a.createdAt - b.createdAt);
    if (!others.length) return;
    const other = item.createdAt > others[0].createdAt ? others[0] : others[others.length - 1];
    const [a, b] = [item, other].sort((x, y) => x.createdAt - y.createdAt);
    setOpenId(null);
    setComparePair({ a, b });
  };
  const add = async (files) => {
    if (!files?.length) return;
    const saved = await importFiles(files, {});
    toast(saved.length === 1 ? `${saved[0].kind === "photo" ? "Photo" : saved[0].kind === "video" ? "Video" : "Recording"} added` : `${saved.length} items added`);
  };
  const counts = {
    takes: list.filter((r) => kindOfItem(r) !== "photo").length,
    photos: photos.length,
  };

  return (
    <div className="page stack">
      <PageHead kicker="Library" title="Your journey" sub="Takes, photos and milestones on one timeline — see and hear how far you've come."
        right={<HubChip onOpen={() => setSyncOpen(true)} />} />
      <div className="row" style={{ gap: 8 }}>
        <button className="btn rec small" onClick={openRecorder}><Icon name="mic" size={16} /> Record</button>
        <button className="btn small" onClick={() => fileIn.current?.click()}><Icon name="camera" size={16} /> Add photo / video</button>
        <input ref={fileIn} type="file" accept="image/*,video/*,audio/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      </div>
      <Seg value={v} onChange={(x) => go(x === "timeline" ? "library" : `library/${x}`)}
        options={[["timeline", "Timeline"], ["takes", `Takes${counts.takes ? ` · ${counts.takes}` : ""}`], ["photos", `Photos${counts.photos ? ` · ${counts.photos}` : ""}`]]} />

      {v === "timeline" && <Timeline list={list} s={s} hubState={hub.state} onOpen={(r) => setOpenId(r.id)} onPhoto={onPhoto}
        onCompare={(a, b) => setComparePair({ a, b })} onPhotoCompare={setPhotoPair} />}
      {v === "takes" && <TakesView list={list} hubState={hub.state} onOpen={(r) => setOpenId(r.id)} />}
      {v === "photos" && <PhotosView list={list} onPhoto={onPhoto} onPhotoCompare={setPhotoPair} onAdd={() => fileIn.current?.click()} />}

      {store && store.quota > 0 && v !== "timeline" && (
        <div className="stack-sm">
          <div className="storage-bar"><div style={{ width: `${Math.min(100, (store.usage / store.quota) * 100)}%` }} /></div>
          <div className="small muted">{(store.usage / 1e6).toFixed(1)} MB used on this device · {store.persisted ? "protected from automatic clean-up ✓" : "the browser may clear this under storage pressure — keep the laptop hub syncing or save files you want to keep"}</div>
        </div>
      )}

      <ItemSheet item={openItem && kindOfItem(openItem) !== "photo" ? openItem : null} onClose={() => setOpenId(null)} onCompare={onCompare} takesOf={takesOf} />
      <CompareSheet pair={comparePair} pool={pool} onClose={() => setComparePair(null)} />
      <PhotoCompare pair={photoPair} onClose={() => setPhotoPair(null)} />
      {viewerIdx != null && <PhotoViewer items={photos} index={viewerIdx} onIndex={setViewerIdx} onClose={() => setViewerIdx(null)}
        onEdit={(p) => { setViewerIdx(null); setOpenId(p.id); }} />}
      {openItem && kindOfItem(openItem) === "photo" && (
        <Sheet open onClose={() => setOpenId(null)} title="Photo details"><MediaEditor item={openItem} onDeleted={() => setOpenId(null)} /></Sheet>
      )}
      <SyncSheet open={syncOpen} onClose={() => setSyncOpen(false)} />
    </div>
  );
}
