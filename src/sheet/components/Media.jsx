// Shared media UI for the Library/Timeline (main app) and the phone companion:
// waveform, audio player, photo/video views, sync badge, link picker, editor.

import React, { useEffect, useMemo, useRef, useState } from "react";
import { getBlob, updateRecording, deleteRecording, useBlob, useBlobUrl } from "../lib/recordings.js";
import { extFor } from "../lib/recorder.js";
import { fmtClock } from "../lib/dates.js";
import { getState } from "../lib/store.js";
import { EXERCISES } from "../data/exercises.js";
import { SONGS, FILM_SONGS } from "../data/songs.js";
import { ALL_LESSONS, AWAY_LESSONS } from "../data/lessons.js";
import { Icon, Seg, Sheet, Portal, toast } from "./ui.jsx";
import { routeMedia } from "../lib/audio.js";

export const PHOTO_TAGS = [
  ["posture", "Posture"], ["bow-hold", "Bow hold"], ["left-hand", "Left hand"], ["setup", "Setup / gear"], ["performance", "Performance"], ["other", "Other"],
];
export const tagLabel = (t) => PHOTO_TAGS.find((x) => x[0] === t)?.[1] || null;

export const isSynced = (m) => m.syncedAt >= (m.updatedAt ?? m.createdAt);
export const kindOfItem = (m) => m.kind || "audio";

export function Waveform({ peaks, progress = 0, onSeek, mini = false }) {
  const data = peaks?.length ? peaks : Array.from({ length: 80 }, (_, i) => 0.25 + 0.15 * Math.sin(i / 3));
  const n = data.length;
  const H = 40;
  return (
    <svg className={`wave ${mini ? "mini" : ""}`} viewBox={`0 0 ${n} ${H}`} preserveAspectRatio="none"
      onClick={onSeek ? (e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); onSeek((e.clientX - r.left) / r.width); } : undefined}>
      {data.map((p, i) => {
        const h = Math.max(1.5, p * (H - 4));
        return <rect key={i} x={i + 0.15} width={0.7} y={(H - h) / 2} height={h} rx={0.35}
          fill={i / n < progress ? "var(--accent)" : peaks?.length ? "var(--muted)" : "var(--line-2)"} />;
      })}
    </svg>
  );
}

/** Imperative audio player bound to one item's blob. */
export function useAudio(item, enabled = true) {
  const { url, state: blobState } = useBlob(item?.id, enabled);
  const el = useRef(null);
  const raf = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [rate, setRateState] = useState(1);
  const [loop, setLoop] = useState(false);

  useEffect(() => {
    if (!url) return undefined;
    const a = new Audio(url);
    a.preload = "auto";
    el.current = a;
    const tick = () => {
      const d = a.duration && isFinite(a.duration) ? a.duration : item.durationSec || 1;
      setProgress(Math.min(1, a.currentTime / d));
      raf.current = requestAnimationFrame(tick);
    };
    a.onplay = () => { setPlaying(true); cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(tick); };
    a.onpause = () => { setPlaying(false); cancelAnimationFrame(raf.current); };
    a.onended = () => { setPlaying(false); cancelAnimationFrame(raf.current); setProgress(1); };
    return () => { a.pause(); cancelAnimationFrame(raf.current); el.current = null; setPlaying(false); };
  }, [url]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (el.current) el.current.loop = loop; }, [loop, url]);

  const duration = () => {
    const a = el.current;
    return a?.duration && isFinite(a.duration) ? a.duration : item?.durationSec || 0;
  };
  return {
    ready: !!url, url, blobState, playing, progress, rate, loop,
    toggle() {
      const a = el.current;
      if (!a) return;
      if (a.paused) { routeMedia(a); if (progress >= 1) a.currentTime = 0; a.playbackRate = rate; a.preservesPitch = true; a.play().catch(() => {}); } else a.pause();
    },
    pause() { el.current?.pause(); },
    play() { const a = el.current; if (a) { routeMedia(a); a.playbackRate = rate; a.play().catch(() => {}); } },
    seek(f) { const a = el.current; if (!a) return; const d = duration(); a.currentTime = Math.max(0, Math.min(Math.max(0, d - 0.05), f * d)); setProgress(f); },
    setRate(v) { setRateState(v); if (el.current) { el.current.playbackRate = v; el.current.preservesPitch = true; } },
    setLoop,
    duration,
  };
}

export function AudioPlayer({ item, compact = false }) {
  const p = useAudio(item);
  const dur = item.durationSec || 0;
  return (
    <div className="stack-sm">
      <Waveform peaks={item.peaks} progress={p.progress} onSeek={p.seek} />
      <div className="row">
        <button className="play-main" style={{ width: 46, height: 46 }} onClick={p.toggle} disabled={!p.ready} aria-label={p.playing ? "pause" : "play"}>
          <Icon name={p.playing ? "pause" : "play"} size={20} />
        </button>
        <div className="grow small muted">
          {p.blobState === "loading" ? "Fetching from your hub…" : p.blobState === "missing" ? "Not on this device — connect to your hub to play it" : `${fmtClock(p.progress * dur)} / ${fmtClock(dur)}`}
        </div>
        {!compact && <Seg value={p.rate} onChange={p.setRate} options={[[0.5, "½×"], [0.75, "¾×"], [1, "1×"]]} />}
        <button className={`icon-btn ${p.loop ? "" : "ghost"}`} style={p.loop ? { color: "var(--accent)" } : undefined} onClick={() => p.setLoop(!p.loop)} aria-label="loop"><Icon name="loop" size={16} /></button>
      </div>
    </div>
  );
}

export function PhotoView({ item, onOpen }) {
  const { url, state } = useBlob(item.id);
  return (
    <div className="media-photo" onClick={onOpen} style={{ aspectRatio: item.width && item.height ? `${item.width} / ${item.height}` : "4 / 3" }}>
      {item.thumb && <img className="blur" src={item.thumb} alt="" />}
      {url && <img className="full" src={url} alt={item.title} />}
      {state === "loading" && <span className="media-state">Fetching…</span>}
      {state === "missing" && <span className="media-state">On your hub — connect to view full size</span>}
    </div>
  );
}

export function VideoView({ item }) {
  const { url, state } = useBlob(item.id);
  return (
    <div className="media-photo" style={{ aspectRatio: item.width && item.height ? `${item.width} / ${item.height}` : "16 / 9" }}>
      {url ? <video className="full" src={url} poster={item.thumb || undefined} controls playsInline preload="metadata" onPlay={(e) => routeMedia(e.currentTarget)} />
        : item.thumb && <img className="blur" src={item.thumb} alt="" />}
      {state === "loading" && <span className="media-state">Fetching the video from your hub…</span>}
      {state === "missing" && <span className="media-state">On your hub — connect to play it</span>}
    </div>
  );
}

export function SyncBadge({ item, hubState }) {
  if (item.remote) return <span className="sync-badge cloud" title="Kept on your hub — downloads when you play it"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" /></svg></span>;
  if (hubState === "off") return null;
  return isSynced(item)
    ? <span className="sync-badge ok" title="Saved on the laptop hub"><Icon name="check" size={11} stroke={3} /></span>
    : <span className="sync-badge wait" title="Waiting to sync"><Icon name="upload" size={11} stroke={2.5} /></span>;
}

export function Stars({ value = 0, onChange, size = 22 }) {
  return (
    <span className="stars" role="radiogroup" aria-label="How did it feel?">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" className={n <= value ? "on" : ""} onClick={() => onChange?.(n === value ? 0 : n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} disabled={!onChange}>
          <svg width={size} height={size} viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
        </button>
      ))}
    </span>
  );
}

/** Everything a take/photo can be filed under. */
export function linkTargets() {
  const s = getState();
  return [
    ...EXERCISES.map((e) => ({ id: e.id, kind: "exercise", title: e.title })),
    ...[...SONGS, ...FILM_SONGS, ...(s.customSongs || [])].map((x) => ({ id: x.id, kind: "song", title: x.title })),
    ...[...ALL_LESSONS, ...AWAY_LESSONS].map((l) => ({ id: l.id, kind: "lesson", title: l.title })),
  ];
}

/** Bottom sheet to choose what an item is filed under. onPick(target|null) */
export function LinkPicker({ open, onClose, value, onPick, recent = [] }) {
  const [q, setQ] = useState("");
  const targets = useMemo(() => (open ? linkTargets() : []), [open]);
  const needle = q.trim().toLowerCase();
  const hits = needle ? targets.filter((t) => t.title.toLowerCase().includes(needle)).slice(0, 40) : [];
  const recentT = recent.map((id) => targets.find((t) => t.id === id)).filter(Boolean);
  const Row = ({ t }) => (
    <button className={`pick-row ${value === t.id ? "on" : ""}`} onClick={() => { onPick(t); onClose(); }}>
      <span className="grow">{t.title}</span><span className="small muted">{t.kind}</span>
    </button>
  );
  return (
    <Sheet open={open} onClose={onClose} title="File under…">
      <div className="stack-sm">
        <input type="search" placeholder="Search exercises, songs, lessons" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className={`pick-row ${!value ? "on" : ""}`} onClick={() => { onPick(null); onClose(); }}>
          <span className="grow">Free practice</span><span className="small muted">not linked</span>
        </button>
        {needle ? hits.map((t) => <Row key={t.id} t={t} />)
          : (
            <>
              {recentT.length > 0 && <div className="kicker" style={{ marginTop: 6 }}>Recent</div>}
              {recentT.map((t) => <Row key={t.id} t={t} />)}
              {["exercise", "song", "lesson"].map((k) => (
                <details key={k} className="pick-group">
                  <summary className="kicker">{k}s</summary>
                  {targets.filter((t) => t.kind === k).map((t) => <Row key={t.id} t={t} />)}
                </details>
              ))}
            </>
          )}
      </div>
    </Sheet>
  );
}

export async function downloadItem(item) {
  const blob = await getBlob(item.id);
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const ext = item.kind === "photo" ? "jpg" : item.kind === "video" ? (item.mime?.includes("webm") ? "webm" : "mp4") : extFor(item.mime || "audio/webm");
  a.download = `${(item.title || "violin").replace(/[^\w\- ]+/g, "").trim() || "violin"}.${ext}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Title / link / tag / rating / notes / delete for one item. */
export function MediaEditor({ item, onDeleted, extra }) {
  const [picker, setPicker] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const kind = kindOfItem(item);
  return (
    <div className="stack-sm">
      <label className="field">Title
        <input type="text" defaultValue={item.title} key={item.id + item.title}
          onBlur={(e) => e.target.value.trim() && e.target.value !== item.title && updateRecording(item.id, { title: e.target.value.trim() })} />
      </label>
      <div className="row between wrap" style={{ gap: 8 }}>
        <span className="field-label">Filed under</span>
        <button className="chip on-soft" onClick={() => setPicker(true)}>
          <Icon name="link" size={13} /> {item.linkedTitle || "Free practice"}
        </button>
      </div>
      {kind === "photo" && (
        <div className="stack-sm">
          <span className="field-label">What does it show?</span>
          <div className="chip-row" style={{ flexWrap: "wrap" }}>
            {PHOTO_TAGS.map(([id, label]) => (
              <button key={id} className={`chip ${item.tag === id ? "on" : ""}`} onClick={() => updateRecording(item.id, { tag: item.tag === id ? null : id })}>{label}</button>
            ))}
          </div>
        </div>
      )}
      <div className="row between">
        <span className="field-label">{kind === "photo" ? "How do you rate it?" : "How did it feel?"}</span>
        <Stars value={item.rating || 0} onChange={(n) => updateRecording(item.id, { rating: n })} />
      </div>
      <label className="field">Notes
        <textarea defaultValue={item.notes || ""} key={item.id + "n"} placeholder={kind === "photo" ? "Elbow height, scroll angle…" : "What to fix next time…"}
          onBlur={(e) => e.target.value !== (item.notes || "") && updateRecording(item.id, { notes: e.target.value })} />
      </label>
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn small" onClick={() => updateRecording(item.id, { starred: !item.starred })}>
          <Icon name="star" size={15} /> {item.starred ? "Unstar" : "Star"}
        </button>
        <button className="btn small" onClick={() => downloadItem(item)}><Icon name="download" size={15} /> Save file</button>
        {extra}
        <button className="btn small danger" onClick={() => {
          if (!confirmDel) { setConfirmDel(true); setTimeout(() => setConfirmDel(false), 3000); return; }
          deleteRecording(item.id);
          toast(`${kind === "photo" ? "Photo" : kind === "video" ? "Video" : "Recording"} deleted`);
          onDeleted?.();
        }}><Icon name="trash" size={15} /> {confirmDel ? "Tap again to delete" : "Delete"}</button>
      </div>
      <LinkPicker open={picker} onClose={() => setPicker(false)} value={item.linkedId}
        onPick={(t) => updateRecording(item.id, { linkedId: t?.id || null, linkedKind: t?.kind || null, linkedTitle: t?.title || null })} />
    </div>
  );
}

/** Full-screen photo viewer with swipe / arrow keys between photos. */
export function PhotoViewer({ items, index, onClose, onIndex, onEdit }) {
  const item = items[index];
  const url = useBlobUrl(item?.id, !!item);
  const touch = useRef(null);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && index > 0) onIndex(index - 1);
      if (e.key === "ArrowRight" && index < items.length - 1) onIndex(index + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, items.length, onClose, onIndex]);
  if (!item) return null;
  return (
    <Portal>
    <div className="viewer" role="dialog" aria-modal="true" aria-label={item.title} onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touch.current ?? 0);
        if (dx > 60 && index > 0) onIndex(index - 1);
        if (dx < -60 && index < items.length - 1) onIndex(index + 1);
      }}>
      <div className="viewer-top">
        <div className="grow">
          <div style={{ fontWeight: 800 }}>{item.title}</div>
          <div className="small" style={{ opacity: 0.75 }}>
            {new Date(item.createdAt).toLocaleDateString([], { weekday: "short", day: "numeric", month: "long", year: "numeric" })}
            {item.tag ? ` · ${tagLabel(item.tag)}` : ""}
          </div>
        </div>
        {onEdit && <button className="icon-btn" onClick={() => onEdit(item)} aria-label="edit details"><Icon name="edit" size={18} /></button>}
        <button className="icon-btn" onClick={onClose} aria-label="close"><Icon name="x" /></button>
      </div>
      <div className="viewer-img" key={item.id}>
        {item.thumb && <img className="blur" src={item.thumb} alt="" />}
        {url && <img className="full" src={url} alt={item.title} />}
      </div>
      {item.notes && <div className="viewer-notes">{item.notes}</div>}
      <div className="viewer-nav">
        <button className="icon-btn" disabled={index === 0} onClick={() => onIndex(index - 1)} aria-label="previous"><Icon name="left" /></button>
        <span className="small">{index + 1} / {items.length}</span>
        <button className="icon-btn" disabled={index >= items.length - 1} onClick={() => onIndex(index + 1)} aria-label="next"><Icon name="right" /></button>
      </div>
    </div>
    </Portal>
  );
}
