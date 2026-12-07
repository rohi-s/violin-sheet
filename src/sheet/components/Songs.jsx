import React, { useEffect, useMemo, useRef, useState } from "react";
import { useStore, setDone, toggleFav, touch, setNote, setSongEdit, clearSongEdit, setSongSa, saveCustomSong, deleteCustomSong, saveSongVersion, deleteSongVersion } from "../lib/store.js";
import { resolveSong, songVersions, defaultVersionId, toText, fromText, newVersionId, sheetFile, readSheetFile, sheetText } from "../lib/sheets.js";
import { go, goBack, returnTo, rewind, useFrom } from "../lib/session.js";
import { FromBar } from "./Flow.jsx";
import { useRecordContext, openRecorder } from "../lib/recordCtx.js";
import { NOTE_NAMES, validateLines } from "../lib/notation.js";
import { TAALS, TAAL_IDS } from "../../audio/taals.js";
import { SONGS, FILM_SONGS, CATEGORIES } from "../data/songs.js";
import { RAAGS, raagById } from "../data/reference.js";
import { SCORE_LINKS } from "../data/resources.js";
import { Icon, Tag, Chips, Check, PageHead, LinkList, Seg, Difficulty, Empty, Sheet, NotFound, toast, copyText } from "./ui.jsx";
import { NotationView, NotationPlayer, useParsed, parseSections } from "./Notation.jsx";
import { SongStaff, useWidth, useStaffLabels, StaffLabelChips } from "./SongStaff.jsx";
import { BookletButton } from "./BookletAdd.jsx";
import { FollowBoard } from "./Fingers.jsx";
import { Staff } from "./Staff.jsx";
import { packRows } from "../lib/staffText.js";
import {
  convertWestern, sargamToWestern, barItem, transposeWestern, attachWestern, westernOf, caretInfo, octaveRef, nearestOctave,
  insertNote, insertRest, insertText, setAccidental, toggleTie, shiftOctave, deleteBack,
  taalForTime, timeForMeter, saForKey, keyFromText, keyLabel, keyCount, majorOf, fmtBeats, TIME_SIGS, MAJOR_KEYS, MINOR_KEYS,
} from "../lib/westernInput.js";
import "../styles/noteentry.css";
import "../styles/session.css";

/** A song with the player's overrides applied (edited notation, transposed Sa). */
export { resolveSong } from "../lib/sheets.js";

export const allSongs = (s) => [...SONGS, ...FILM_SONGS, ...s.customSongs];

function SongCard({ song, s }) {
  const raag = song.raag ? raagById(song.raag) : null;
  const vcount = songVersions(song.id, s).filter((v) => v.sections?.length).length;
  const hasNotation = vcount > 0;
  return (
    <div className="card tap" onClick={() => go(`song/${song.id}`)}>
      <div className="row" style={{ alignItems: "flex-start" }}>
        <div className="grow">
          <div className="card-name">{song.title}</div>
          <div className="small muted" style={{ marginTop: 2 }}>{song.composer}</div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {s.fav[song.id] && <span style={{ color: "var(--accent)" }}><Icon name="star" size={16} /></span>}
          {s.done[song.id] && <span className="tag good">learned</span>}
        </div>
      </div>
      <div className="tags" style={{ marginTop: 10 }}>
        <Tag tone="accent">{song.category}</Tag>
        {raag && <Tag tone="info">Raag {raag.name}</Tag>}
        {song.taal && <Tag>{TAALS[song.taal]?.name}</Tag>}
        {song.bpm && <Tag>{song.bpm} BPM</Tag>}
        {song.key && <Tag>{song.key}</Tag>}
        {!hasNotation && <Tag>add notation</Tag>}
        {vcount > 1 && <Tag tone="info">{vcount} versions</Tag>}
      </div>
      <div className="row between" style={{ marginTop: 10 }}>
        <Difficulty n={song.difficulty || 2} />
        <span className="small muted">{hasNotation ? (song.status === "excerpt" ? "excerpt" : "full notation") : "reference card"}</span>
      </div>
    </div>
  );
}

export function SongsPage() {
  const s = useStore();
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [raag, setRaag] = useState("all");
  const songs = allSongs(s).filter((x) => {
    if (cat === "fav") { if (!s.fav[x.id]) return false; }
    else if (cat === "learned") { if (!s.done[x.id]) return false; }
    else if (cat === "mine") { if (!s.customSongs.includes(x)) return false; }
    else if (cat !== "all" && x.category !== cat) return false;
    if (raag !== "all" && x.raag !== raag) return false;
    if (q && !`${x.title} ${x.composer} ${x.raag || ""} ${x.category}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });
  const raagsUsed = RAAGS.filter((r) => allSongs(s).some((x) => x.raag === r.id));
  const nLearned = allSongs(s).filter((x) => s.done[x.id]).length;

  return (
    <div className="page stack">
      <PageHead kicker="Repertoire" title="Songs" sub="Notated pieces you can hear and play along with, plus raag-based film songs to explore."
        right={(
          <div className="row" style={{ gap: 6 }}>
            <button className="icon-btn" onClick={() => go("print")} aria-label="printables" title="Print: songbook, blank sheets, practice log"><Icon name="print" size={18} /></button>
            <button className="btn small primary" onClick={() => go("song-new")}><Icon name="plus" size={16} /> Add</button>
          </div>
        )} />
      <input type="search" placeholder="Search songs, composers, raags…" value={q} onChange={(e) => setQ(e.target.value)} />
      <Chips value={cat} onChange={setCat} options={[["all", "All"], ["fav", "★ Favourites"], ["learned", `✓ Learned${nLearned ? ` · ${nLearned}` : ""}`], ["mine", "My songs"], ...CATEGORIES.map((c) => [c, c])]} />
      <Chips value={raag} onChange={setRaag} options={[["all", "Any raag"], ...raagsUsed.map((r) => [r.id, r.name])]} />
      {songs.length === 0
        ? (cat === "learned" && !nLearned
          ? <Empty icon="music" title="No learned pieces yet" text="When you can play a piece through, open it and tap “Mark learned” at the bottom — it shows up here." />
          : <Empty icon="music" title="No songs match" text="Try another filter — or add your own song with its notation." />)
        : <div className="grid-auto stagger">{songs.map((x) => <SongCard key={x.id} song={x} s={s} />)}</div>}
    </div>
  );
}

// Key-friendly spellings so Sa = A♭ spells its scale with flats (B♭ C D♭…), not G♯ B♯ C♯.
const SA_CHOICES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const ENHARMONIC = { Db: "C#", "D#": "Eb", Gb: "F#", "G#": "Ab", "A#": "Bb" };

function SaPicker({ value, onChange }) {
  const m = /^([A-G](?:#|b)?)(\d)$/.exec(value) || [];
  const note = ENHARMONIC[m[1]] || m[1] || "D";
  const oct = m[2] || "4";
  return (
    <div className="row" style={{ gap: 6 }}>
      <select value={note} onChange={(e) => onChange(`${e.target.value}${oct}`)} style={{ width: 80 }}>
        {SA_CHOICES.map((n) => <option key={n} value={n}>{n.replace("#", "♯").replace(/^([A-G])b$/, "$1♭")}</option>)}
      </select>
      <select value={oct} onChange={(e) => onChange(`${note}${e.target.value}`)} style={{ width: 64 }}>
        {[3, 4, 5].map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
export { SaPicker };

function downloadJson(obj, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const fileSafe = (t) => (t || "sheet").replace(/[^\w\- ]+/g, "").trim() || "sheet";


/** Which notation of the song is on screen — one native picker (only when there are several). */
function VersionPicker({ song, onPick }) {
  if (song.versions.length < 2) return null;
  return (
    <label className="sp-version">
      <span className="field-label">Version</span>
      <select value={song.version.id} onChange={(e) => onPick(e.target.value)}>
        {song.versions.map((x) => <option key={x.id} value={x.id}>{x.name}{!x.sections?.length ? " · empty" : ""}</option>)}
      </select>
    </label>
  );
}

function MenuItem({ icon, label, sub, onClick }) {
  return (
    <button className="sp-item" onClick={onClick}>
      <span className="sp-item-icon"><Icon name={icon} size={18} /></span>
      <span className="grow"><b>{label}</b>{sub && <small>{sub}</small>}</span>
    </button>
  );
}

/** "⋯": everything that manages the sheet on screen — print, booklet, edit, versions, export, copy. */
function SongMenu({ song, open, onClose, onBooklet }) {
  const v = song.version;
  const has = v.sections?.length > 0;
  const editRoute = v.main ? `song-edit/${song.id}` : `song-edit/${song.id}/${v.id}`;
  const act = (fn) => () => { onClose(); fn(); };
  const copy = async () => {
    toast((await copyText(sheetText(song))) ? "Copied as text — paste it anywhere" : "Couldn't copy on this device");
  };
  return (
    <Sheet open={open} onClose={onClose} title={song.versions.length > 1 ? `${song.title} · ${v.name}` : song.title}>
      <div className="sp-menu">
        {has && <MenuItem icon="print" label="Print" sub="Paper preview — page size, notation style, lyrics" onClick={act(() => go(`print/song/${song.id}/${v.id}`))} />}
        {has && <MenuItem icon="book" label="Add to a booklet" sub="Collect it into a printable songbook" onClick={act(onBooklet)} />}
        {has && <div className="sp-menu-sep" />}
        <MenuItem icon="edit" label={has ? (v.main ? "Edit notation" : "Edit this version") : "Add notation"} onClick={act(() => go(editRoute))} />
        <MenuItem icon="plus" label="New version" sub="Your own arrangement, kept beside the others" onClick={act(() => go(`song-edit/${song.id}/new`))} />
        {has && <div className="sp-menu-sep" />}
        {has && <MenuItem icon="download" label="Export sheet file" sub="Share it, or move it to another device" onClick={act(() => downloadJson(sheetFile(song), `${fileSafe(song.title)}.violin-sheet.json`))} />}
        {has && <MenuItem icon="copy" label="Copy as text" sub="Plain sargam for messages and notes" onClick={act(copy)} />}
      </div>
    </Sheet>
  );
}

const TOP_CLEAR = 74; // below the sticky topbar
const smooth = () => (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

export function SongPage({ id, versionId: initialVersion }) {
  const s = useStore();
  const [versionId, setVersionId] = useState(() => initialVersion || defaultVersionId(id, s));
  const song = resolveSong(id, s, versionId);
  const [active, setActive] = useState(null);
  const [fromLine, setFromLine] = useState(null);
  const [playingLine, setPlayingLine] = useState(null);
  const [display, setDisplay] = useState(s.settings.notation);
  const [staffLabels] = useStaffLabels();
  const [fingers, setFingers] = useState(false);
  const [menu, setMenu] = useState(false);
  const sheetRef = useRef(null);
  const parsed = useParsed(song?.sections || []);
  useRecordContext(song ? { linkedId: song.id, linkedKind: "song", linkedTitle: song.title, bpm: song.bpm, taalId: song.taal } : null);
  useEffect(() => { if (song) touch(song.id); }, [id]);
  useEffect(() => { setActive(null); setFromLine(null); setPlayingLine(null); }, [versionId]);
  if (!song) return <NotFound what="song" onBack={() => goBack("songs")} backLabel="All songs" onHome={() => go("today")} />;

  const raag = song.raag ? raagById(song.raag) : null;
  const hasNotation = song.sections.length > 0;
  const isIndian = ["Raag composition", "Raag-based film song"].includes(song.category);
  const links = [...(SCORE_LINKS[song.id] ? [SCORE_LINKS[song.id]] : []), ...(song.refs || [])];
  const v = song.version;

  // Playback starts from the top: make sure the first lines are on screen (the
  // sticky play bar can be pressed from anywhere on the page). A chosen start
  // line is followed by the notation view itself.
  const revealSheet = () => {
    const el = sheetRef.current;
    if (!el || (fromLine != null && display !== "staff")) return;
    const r = el.getBoundingClientRect();
    if (r.top >= TOP_CLEAR - 12 && r.top <= window.innerHeight * 0.45) return;
    window.scrollBy({ top: r.top - TOP_CLEAR, behavior: smooth() });
  };
  const onPlayerClick = (e) => {
    const b = e.target.closest?.("button");
    if (!b) return;
    const starting = b.classList.contains("play-main") ? b.getAttribute("aria-label") === "listen" : /play along/i.test(b.textContent || "");
    if (starting) requestAnimationFrame(revealSheet);
  };
  const [booklet, setBooklet] = useState(false);
  const openBooklet = () => setBooklet(true);

  const about = (
    <>
      {song.about && <p className="sub">{song.about}</p>}
      {song.bpmNote && <div className="callout tip small"><strong>Tempo note. </strong>{song.bpmNote}</div>}
    </>
  );

  return (
    <div className="page detail stack song-page">
      <FromBar />
      <PageHead kicker={song.category} title={song.title} sub={song.composer} onBack={() => goBack("songs")}
        right={(
          <div className="sp-head-actions">
            <button className="icon-btn" style={{ color: s.fav[song.id] ? "var(--accent)" : undefined }} onClick={() => toggleFav(song.id)}
              aria-label="favourite" aria-pressed={!!s.fav[song.id]}><Icon name="star" size={18} /></button>
            <button className="icon-btn" onClick={() => setMenu(true)} aria-haspopup="dialog" aria-label="More: print, booklet, edit, versions, export"
              title="Print, booklet, edit, versions…"><Icon name="more" size={20} /></button>
          </div>
        )} />

      <div className="tags sp-facts">
        {raag && <Tag tone="info">Raag {raag.name}</Tag>}
        {song.taal && <Tag>{TAALS[song.taal]?.name} · {TAALS[song.taal]?.matras} matras</Tag>}
        {song.bpm && <Tag>{song.bpm} BPM</Tag>}
        {song.key && <Tag>{song.key}</Tag>}
        {song.western && <Tag title="Written in Western notes">{song.western.time} · {keyLabel(song.western.key)}</Tag>}
        <Tag><Difficulty n={song.difficulty || 2} /></Tag>
        {song.edited && <Tag tone="accent">your notation</Tag>}
      </div>

      {hasNotation ? (
        <>
          {fingers && <FollowBoard parsed={parsed} saName={song.sa} active={active} />}
          <div className="card song-sheet" ref={sheetRef}>
            <div className="sp-toolbar">
              <VersionPicker song={song} onPick={setVersionId} />
              <Seg value={display} onChange={setDisplay} options={[["sargam", "Sargam"], ["both", "Both"], ["western", "Letters"], ["staff", "Staff"]]} />
            </div>
            <div className="sp-tools">
              <div className="row small muted" style={{ gap: 6 }}>Sa <SaPicker value={song.sa} onChange={(x) => setSongSa(song.id, x)} /></div>
              <div className="chip-row" style={{ padding: 0 }}>
                <button className={`chip ${fingers ? "on" : ""}`} onClick={() => setFingers(!fingers)} aria-pressed={fingers}>🎻 Fingers</button>
                {display === "staff" && <StaffLabelChips />}
              </div>
            </div>
            {display === "staff"
              ? <SongStaff parsed={parsed} saName={song.sa} western={song.western} active={active} labels={staffLabels} />
              : <NotationView parsed={parsed} saName={song.sa} display={display} taalId={song.taal} marks={isIndian ? "taal" : "bars"}
                active={active} fromLine={fromLine} playingLine={playingLine} onLineTap={(l) => setFromLine(fromLine === l ? null : l)} />}
          </div>
          <div className="player-hook" onClickCapture={onPlayerClick}>
            <NotationPlayer parsed={parsed} saName={song.sa} defaultBpm={song.bpm || 80} taalId={song.taal || "keherwa"}
              accDefault={song.accompaniment || "click"} fromLine={fromLine} onActive={setActive} onPlayingLine={setPlayingLine}
              countIn={song.meter || TAALS[song.taal]?.vibhags?.[0] || 4} />
          </div>
          {about}
        </>
      ) : (
        <>
          {song.versions.length > 1 && <div className="sp-toolbar"><VersionPicker song={song} onPick={setVersionId} /></div>}
          {about}
          <Empty icon="music" title="No notation yet" text="Learn it by ear from the reference, then write the sargam here — it becomes playable with play-along and loop.">
            <button className="btn primary" onClick={() => go(v.main ? `song-edit/${song.id}` : `song-edit/${song.id}/${v.id}`)}><Icon name="edit" size={16} /> Add notation</button>
          </Empty>
        </>
      )}

      {raag && (
        <div className="card tap" onClick={() => go("tools/raags")}>
          <div className="row">
            <div className="grow">
              <div className="kicker">Raag {raag.name}</div>
              <div style={{ fontWeight: 700, marginTop: 2 }}>{raag.aroh} · {raag.avroh}</div>
              <div className="small muted">{raag.time} · {raag.mood}</div>
            </div>
            <Icon name="right" size={18} />
          </div>
        </div>
      )}

      {links.length > 0 && <div className="stack-sm"><div className="kicker">Listen & learn</div><LinkList links={links} /></div>}

      <div className="card flat">
        <div className="card-title"><Icon name="edit" size={16} /><h3 className="h3">My notes</h3></div>
        <textarea placeholder="Bowings, tricky bars, how far you've got…" defaultValue={s.notes[song.id] || ""} onBlur={(e) => setNote(song.id, e.target.value)} />
      </div>

      <div className="row between wrap" style={{ gap: 8 }}>
        <Check done={!!s.done[song.id]} onToggle={() => { const on = setDone(song.id); if (on) toast(`Learned: ${song.title} 🎶`); }} label="Mark learned" doneLabel="Learned" />
        <button className="btn rec" onClick={openRecorder}><Icon name="mic" size={16} /> Record</button>
      </div>

      <SongMenu song={song} open={menu} onClose={() => setMenu(false)} onBooklet={openBooklet} />
      {v.sections?.length > 0 && (
        <BookletButton bare open={booklet} onClose={() => setBooklet(false)}
          item={v.main ? { kind: "song", id: song.id } : { kind: "song", id: song.id, v: v.id }} title={v.main ? song.title : `${song.title} — ${v.name}`} />
      )}
    </div>
  );
}

// On-screen swara keypad: phone-friendly notation entry (inserts at the cursor).
const KEYS = [
  ["S", "R", "G", "m", "P", "D", "N"],
  ["r", "g", "M", "d", "n", "'", ","],
  ["-", "_", "[", "]", "|", "␣", "⏎"],
];
function Keypad({ onKey, onBack }) {
  const label = (k) => (k === "r" || k === "g" || k === "d" || k === "n" ? <u>{k.toUpperCase()}</u> : k === "M" ? <>M<sup>ˈ</sup></> : k === "'" ? "taar ˙" : k === "," ? "mandra ." : k === "-" ? "hold –" : k === "_" ? "rest" : k);
  return (
    <div className="keypad" onMouseDown={(e) => e.preventDefault()}>
      {KEYS.map((row, i) => (
        <div key={i} className="keypad-row">
          {row.map((k) => <button key={k} type="button" className={`key ${/^[SRGmPDN]$/.test(k) ? "sw" : ""}`} onClick={() => onKey(k)}>{label(k)}</button>)}
        </div>
      ))}
      <div className="keypad-row">
        <button type="button" className="key wide" onClick={() => onKey("#")}># section</button>
        <button type="button" className="key wide" onClick={() => onKey(">")}>&gt; lyrics</button>
        <button type="button" className="key wide" onClick={onBack}>⌫</button>
      </div>
    </div>
  );
}

// ---------------- Western note entry (lib/westernInput.js) ----------------

const DEFAULT_SARGAM = "# Mukhda\nS R G m | P - - -\n";

// Which input a new song starts in — same storage format as usePref (Listen.jsx).
const MODE_PREF = "violin-sheet.pref.noteEntry";
function readModePref() {
  try { return JSON.parse(globalThis.localStorage?.getItem(MODE_PREF) || "null") === "western" ? "western" : "sargam"; } catch { return "sargam"; }
}
function writeModePref(v) {
  try { globalThis.localStorage?.setItem(MODE_PREF, JSON.stringify(v)); } catch { /* storage blocked */ }
}
const sigText = (k) => { const n = keyCount(k); return n === 0 ? "no ♯/♭" : `${Math.abs(n)}${n > 0 ? "♯" : "♭"}`; };
const keyFromSa = (sa) => { const t = String(sa || "").replace(/-?\d+$/, ""); return t === "C#" ? "Db" : MAJOR_KEYS.includes(t) ? t : "C"; };

function KeySelect({ value, onChange }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <optgroup label="Major">{MAJOR_KEYS.map((k) => <option key={k} value={k}>{keyLabel(k)} · {sigText(k)}</option>)}</optgroup>
      <optgroup label="Minor">{MINOR_KEYS.map((k) => <option key={k} value={k}>{keyLabel(k)} · {sigText(k)}</option>)}</optgroup>
    </select>
  );
}

const LETTER_KEYS = ["C", "D", "E", "F", "G", "A", "B"];
const LEN_KEYS = [["w", "𝅝", "whole"], ["h", "𝅗𝅥", "half"], ["q", "♩", "quarter"], ["e", "♪", "eighth"], ["s", "𝅘𝅥𝅯", "16th"]];

function K({ g, c, on, title, cls = "", onClick }) {
  return (
    <button type="button" className={`key ne-key ${cls} ${on ? "on" : ""}`} title={title} aria-label={title} aria-pressed={on === undefined ? undefined : !!on} onClick={onClick}>
      <span className="ne-g">{g}</span>{c != null && <small>{c}</small>}
    </button>
  );
}

/** Tap palette for Western notes: letters land nearest the note before the cursor; lengths, dot and triplet stay armed. */
function NotePalette({ arm, setArm, octaves, onOp }) {
  return (
    <div className="keypad ne-pad" onMouseDown={(e) => e.preventDefault()}>
      <div className="ne-row">
        {LETTER_KEYS.map((l) => <K key={l} cls="ne-note" g={l} c={octaves[l]} title={`${l}${octaves[l]}`} onClick={() => onOp("note", l)} />)}
      </div>
      <div className="ne-row">
        <K g="♯" c="#" title="sharp (the note before the cursor)" onClick={() => onOp("acc", "#")} />
        <K g="♭" c="b" title="flat (the note before the cursor)" onClick={() => onOp("acc", "b")} />
        <K g="♮" c="n" title="natural (the note before the cursor)" onClick={() => onOp("acc", "n")} />
        <K g="▲" c="8va" title="octave up" onClick={() => onOp("oct", 1)} />
        <K g="▼" c="8vb" title="octave down" onClick={() => onOp("oct", -1)} />
        <K g="‿" c="tie ~" title="tie into the next note" onClick={() => onOp("tie")} />
        <K g="𝄽" c="rest r" cls="ne-music" title="rest" onClick={() => onOp("rest")} />
      </div>
      <div className="ne-row">
        {LEN_KEYS.map(([b, g, name]) => <K key={b} cls="ne-music" g={g} c={b} title={name} on={arm.base === b} onClick={() => setArm((a) => ({ ...a, base: b }))} />)}
        <K g="·" c="dot ." title="dotted" on={arm.dotted} onClick={() => setArm((a) => ({ ...a, dotted: !a.dotted }))} />
        <K g="³" c="trip 3" title="triplet" on={!!arm.tuplet} onClick={() => setArm((a) => ({ ...a, tuplet: a.tuplet ? 0 : 3 }))} />
      </div>
      <div className="ne-row ne-row-6">
        <K g="|" c="bar" title="bar line" onClick={() => onOp("text", "|")} />
        <K g="⏎" c="line" title="new line" onClick={() => onOp("text", "\n")} />
        <K g="#" c="section" title="new section" onClick={() => onOp("text", "# ")} />
        <K g=">" c="lyrics" title="lyrics for the line above" onClick={() => onOp("text", "> ")} />
        <K g="↶" c="undo" title="undo" onClick={() => onOp("undo")} />
        <K g="⌫" c="delete" title="delete the note before the cursor" onClick={() => onOp("del")} />
      </div>
    </div>
  );
}

/** Staff systems for the preview: each section's bars (bar-line kinds kept), wrapped by staffText's packRows. */
function westernSystems(measures, keySig, time, width) {
  const out = [];
  let k = 0;
  while (k < measures.length) {
    const sec = measures[k].section;
    const ms = [];
    while (k < measures.length && measures[k].section === sec) ms.push(measures[k++]);
    const items = [];
    ms.forEach((m, i) => {
      const kind = i ? ms[i - 1].after || m.before : m.before;
      if (i || kind) items.push(barItem(kind));
      items.push(...m.items);
    });
    if (ms[ms.length - 1].after) items.push(barItem(ms[ms.length - 1].after));
    const first = !out.length;
    packRows(items, { keySig, time: first ? time : null, width, tight: true }).forEach((r, ri) => {
      const slice = items.slice(r.from, r.to);
      out.push({ section: sec, items: slice, time: first && ri === 0 ? time : null, num: slice.find((it) => it.inBar)?.inBar.num });
    });
  }
  return out;
}

/** Live staff of the typed notes: the note at the cursor is lit, bars with errors are red, tap a note to select it. */
function WesternPreview({ conv, west, sa, caretId, onPick }) {
  const [ref, outer] = useWidth();
  const width = Math.max(200, outer - 34); // inner width of the one-sheet preview (box padding + border)
  const [labels, setLabels] = useState("none");
  const box = useRef(null);
  const sysRefs = useRef([]);
  const T = conv.time;
  const keySig = majorOf(west.key);
  // like the course demos: draw a little smaller when that fits more bars per line (fewest rows wins)
  const { systems, zoom } = useMemo(() => {
    let best = null;
    for (const z of [1, 0.92, 0.84]) {
      const sys = westernSystems(conv.measures, keySig, T.time, width / z);
      if (!best || sys.length < best.systems.length) best = { systems: sys, zoom: z };
    }
    return best;
  }, [conv, keySig, T.time, width]);
  const bad = useMemo(() => new Set(conv.errors.map((e) => e.bar).filter(Boolean)), [conv]);
  const caretSys = systems.findIndex((sys) => sys.items.some((it) => it.id === caretId));
  useEffect(() => {
    const el = sysRefs.current[caretSys];
    const b = box.current;
    if (!el || !b || b.scrollHeight <= b.clientHeight) return;
    if (el.offsetTop < b.scrollTop || el.offsetTop + el.offsetHeight > b.scrollTop + b.clientHeight) b.scrollTop = Math.max(0, el.offsetTop - 8);
  }, [caretSys]);
  const nBars = conv.bars.length;
  return (
    <div className="ne-preview" ref={ref}>
      <div className="ne-preview-head">
        <span className="small muted">
          <strong>{keyLabel(west.key)}</strong> · {T.time} · 1 beat = <span className="ne-music">{T.glyph}</span>
          {nBars ? ` · ${nBars} bar${nBars > 1 ? "s" : ""}` : ""}
          {conv.pickup ? ` · pickup of ${fmtBeats(T.bar - conv.pickup, T.beat)} ${T.bar - conv.pickup > T.beat ? T.units : T.unit} (padded with rests so beat 1 lands on sam)` : ""}
        </span>
        <div className="chip-row ne-label-chips">
          {[["none", "No labels"], ["letters", "Letters"], ["sargam", "Sargam"]].map(([v, l]) => (
            <button key={v} className={`chip ${labels === v ? "on" : ""}`} onClick={() => setLabels(v)}>{l}</button>
          ))}
        </div>
      </div>
      {systems.length === 0 ? (
        <div className="ne-empty small muted">The staff appears here as you type — e.g. <code>D4:q E F# G | A:h A</code></div>
      ) : (
        <div className="ne-systems staff-wrap" ref={box}>
          {systems.map((sys, si) => {
            const newSection = si === 0 || systems[si - 1].section !== sys.section;
            return (
              <div key={si} ref={(el) => { sysRefs.current[si] = el; }} className="ne-system">
                {newSection && conv.sections[sys.section]?.name && <div className="n-section-name">{conv.sections[sys.section].name}</div>}
                <div className="ne-staff">
                  {sys.num && <span className="ne-barno" title="bar number">{sys.num}</span>}
                  <Staff items={sys.items} keySig={keySig} time={sys.time} width={width / zoom} zoom={zoom} tight
                    names={labels === "letters"} sargam={labels === "sargam" ? sa : undefined}
                    highlight={(i, it) => it.id === caretId}
                    noteStyle={bad.size ? (i, it) => (bad.has(it.inBar?.num) ? { color: "#dc2626" } : undefined) : undefined}
                    onNoteTap={(i, it) => onPick(it)} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Editor for: a new song (no id) · a custom song's main notation · your own
 * notation for a built-in/film song (id) · a new version (versionId "new") ·
 * an existing version (versionId).
 * Two input modes: sargam text, or Western notes (converted to sargam on the
 * fly; the Western text is saved with the notation and re-opens as written).
 */
export function SongEditorPage({ id, versionId }) {
  const s = useStore();
  const existing = id ? resolveSong(id, s, versionId && versionId !== "new" ? versionId : "main") : null;
  const isBuiltIn = existing && !existing.custom;
  const versionMode = !!(id && versionId);
  const editingVersion = versionMode && versionId !== "new" ? existing?.versions.find((v) => v.id === versionId) : null;
  const hasFields = versionMode || !isBuiltIn; // the form shows Sa / taal
  const ta = useRef(null);
  const fileIn = useRef(null);
  const [keypad, setKeypad] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const from = useFrom();
  const startSections = editingVersion ? editingVersion.sections : existing?.sections?.length ? existing.sections : null;
  const startText = () => (startSections ? toText(startSections) : DEFAULT_SARGAM);
  const [form, setForm] = useState(() => ({
    title: existing?.title || "",
    composer: existing?.composer || "",
    category: existing?.category || "Bollywood",
    raag: existing?.raag || "",
    taal: (editingVersion?.taal) || existing?.taal || "keherwa",
    bpm: (editingVersion?.bpm) || existing?.bpm || 90,
    sa: (editingVersion?.sa) || existing?.sa || s.settings.saName,
    url: existing?.custom ? existing.refs?.[0]?.url || "" : "",
    vname: editingVersion?.name || (versionMode ? `Version ${(existing?.versions.length || 1)}` : ""),
    text: startText(),
  }));
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));

  // ---- Western notes: { text, key, time }; `synced` = the sargam text it matches ----
  const fromSargam = (text) => {
    const secs = fromText(text);
    if (!secs.length) return { text: "# Melody\n", key: keyFromSa(form.sa), time: timeForMeter(existing?.meter || TAALS[form.taal]?.vibhags?.[0] || 4) };
    return sargamToWestern(secs, { sa: form.sa, meter: existing?.meter, key: keyFromText(existing?.key) || undefined });
  };
  const [mode, setMode] = useState(() => (westernOf(startSections) ? "western" : !existing ? readModePref() : "sargam"));
  const [west, setWest] = useState(() => {
    const w = westernOf(startSections);
    if (w) { const t = transposeWestern(w, w.sa || form.sa, form.sa); return { text: t.text, key: t.key || keyFromSa(form.sa), time: t.time || "4/4" }; }
    if (mode !== "western") return null;
    try { const t = fromSargam(form.text); return { text: t.text, key: t.key, time: t.time }; } catch { return { text: "# Melody\n", key: keyFromSa(form.sa), time: "4/4" }; }
  });
  const [synced, setSynced] = useState(() => form.text);
  const [sel, setSel] = useState(() => { const n = (mode === "western" ? west?.text : form.text)?.length || 0; return { start: n, end: n }; });
  const [arm, setArm] = useState(() => (west ? caretInfo(west.text, west.text.length, { time: west.time }).len : { base: "q", dotted: false, tuplet: 0 }));
  const hist = useRef({ list: [], at: 0 });

  const conv = useMemo(() => (mode === "western" && west ? convertWestern(west, form.sa) : null), [mode, west, form.sa]);
  const sections = useMemo(() => (conv ? conv.sections : fromText(form.text)), [conv, form.text]);
  const parsed = useMemo(() => parseSections(sections), [sections]);
  const problems = useMemo(() => {
    const taal = TAALS[form.taal];
    return sections.flatMap((sec) => validateLines(sec.lines, { cycle: taal?.matras, allowPartialLast: true }).map((p) => `${sec.name}: ${p}`));
  }, [sections, form.taal]);

  // ---- text edits with undo (shared by typing, the keypad and the palette) ----
  const curText = mode === "western" ? west?.text || "" : form.text;
  const putText = (t) => (mode === "western" ? setWest((w) => ({ ...w, text: t })) : setForm((f) => ({ ...f, text: t })));
  const remember = (force) => {
    const h = hist.current;
    const now = Date.now();
    if (force || now - h.at > 800) {
      h.list.push({ text: curText, caret: sel.start });
      if (h.list.length > 200) h.list.shift();
    }
    h.at = force ? 0 : now;
  };
  const placeCaret = (a, b = a) => {
    setSel({ start: a, end: b });
    requestAnimationFrame(() => { const el = ta.current; if (el) el.setSelectionRange(a, b); });
  };
  const applyEdit = (r) => {
    if (!r) return;
    if (r.text !== curText) { remember(true); putText(r.text); }
    placeCaret(r.caret);
  };
  const undo = () => {
    const prev = hist.current.list.pop();
    if (!prev) { toast("Nothing to undo"); return; }
    hist.current.at = 0;
    putText(prev.text);
    placeCaret(Math.min(prev.caret, prev.text.length));
  };
  const onType = (e) => { remember(false); putText(e.target.value); trackSel(e); };
  const trackSel = (e) => setSel({ start: e.target.selectionStart, end: e.target.selectionEnd });
  const resetEditing = (text, time) => {
    hist.current = { list: [], at: 0 };
    setSel({ start: text.length, end: text.length });
    if (time) setArm(caretInfo(text, text.length, { time }).len);
  };

  const insert = (k) => {
    const el = ta.current;
    const text = form.text;
    const a = el ? el.selectionStart : text.length;
    const b = el ? el.selectionEnd : text.length;
    const before = text.slice(0, a);
    const atLineStart = !before || before.endsWith("\n");
    let ins = k === "␣" ? " " : k === "⏎" ? "\n" : k === "#" ? `${atLineStart ? "" : "\n"}# ` : k === ">" ? `${atLineStart ? "" : "\n"}> `
      : k === "'" || k === "," ? k : k === "]" ? "] " : k === "[" ? `${/\s$/.test(before) || atLineStart ? "" : " "}[`
      : `${/[\s[]$/.test(before) || atLineStart ? "" : " "}${k}`;
    if (k === "|") ins = `${/\s$/.test(before) ? "" : " "}| `;
    const next = before + ins + text.slice(b);
    setForm((f) => ({ ...f, text: next }));
    requestAnimationFrame(() => { if (el) { const p = a + ins.length; el.setSelectionRange(p, p); } });
  };
  const backspace = () => {
    const el = ta.current;
    const a = el ? el.selectionStart : form.text.length;
    const b = el ? el.selectionEnd : form.text.length;
    const from = a === b ? Math.max(0, a - 1) : a;
    setForm((f) => ({ ...f, text: f.text.slice(0, from) + f.text.slice(b) }));
    requestAnimationFrame(() => { if (el) el.setSelectionRange(from, from); });
  };

  // ---- Western palette, fields and mode switch ----
  const op = (kind, v) => {
    if (kind === "undo") { undo(); return; }
    const t = west.text;
    const o = { time: west.time };
    const el = ta.current; // the live caret, like the swara keypad (typing, clicks, palette all move it)
    const start = el ? el.selectionStart : sel.start;
    const end = el ? el.selectionEnd : sel.end;
    applyEdit(kind === "note" ? insertNote(t, start, end, { letter: v, len: arm, sa: form.sa, time: west.time })
      : kind === "rest" ? insertRest(t, start, end, { len: arm, time: west.time })
      : kind === "acc" ? setAccidental(t, start, v, o)
      : kind === "oct" ? shiftOctave(t, start, v, o)
      : kind === "tie" ? toggleTie(t, start, o)
      : kind === "del" ? deleteBack(t, start, end, o)
      : insertText(t, start, end, v));
  };
  const jumpTo = (e) => {
    const el = ta.current;
    setSel({ start: e.from, end: e.to });
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(e.from, e.to);
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 22;
    el.scrollTop = Math.max(0, ((e.ln || 1) - 3) * lh);
  };
  const pickNote = (it) => {
    jumpTo(it);
    setArm({ base: it.base, dotted: it.dotted, tuplet: it.tuplet });
  };
  const autoSa = hasFields && (!existing || (versionMode && !editingVersion));
  const setKey = (key) => {
    setWest((w) => ({ ...w, key }));
    if (autoSa) setForm((f) => ({ ...f, sa: saForKey(key, conv?.items || []) }));
  };
  const setTime = (time) => {
    setWest((w) => ({ ...w, time }));
    if (hasFields) setForm((f) => ({ ...f, taal: taalForTime(time) }));
  };
  const toWestern = () => {
    if (mode === "western") return;
    writeModePref("western");
    if (west && form.text === synced) { resetEditing(west.text, west.time); setMode("western"); return; }
    let w;
    try { w = fromSargam(form.text); } catch (e) { toast(`Couldn't convert the sargam: ${e.message}`); return; }
    setWest({ text: w.text, key: w.key, time: w.time });
    setSynced(form.text);
    resetEditing(w.text, w.time);
    setMode("western");
    if (startSections || form.text.trim() !== DEFAULT_SARGAM.trim()) toast("Converted from the sargam — check the key, accidentals and bars");
  };
  const toSargam = () => {
    if (mode === "sargam") return;
    writeModePref("sargam");
    const text = conv?.sections.length ? toText(conv.sections) : form.text;
    setForm((f) => ({ ...f, text }));
    setSynced(text);
    resetEditing(text);
    setMode("sargam");
    if (conv?.errors.length) toast("The Western notes still have errors — the sargam shows what converted");
  };
  const startFrom = (v) => {
    if (mode !== "western") { setForm((f) => ({ ...f, text: toText(v.sections) })); return; }
    let next;
    try {
      const w = westernOf(v.sections);
      next = w ? transposeWestern(w, w.sa || form.sa, form.sa) : sargamToWestern(v.sections, { sa: form.sa, meter: existing?.meter });
    } catch (e) { toast(`Couldn't convert: ${e.message}`); return; }
    applyEdit({ text: next.text, caret: next.text.length });
    setWest((w) => ({ ...w, key: next.key || w.key, time: next.time || w.time }));
  };
  // a fresh editor (or a mode switch) puts the caret at the end of the text
  useEffect(() => {
    const el = ta.current;
    if (el && document.activeElement !== el) { const n = el.value.length; el.setSelectionRange(n, n); }
  }, [mode]);
  const caretId = useMemo(() => {
    if (!conv) return -1;
    let hit = -1;
    for (const it of conv.items) {
      if (it.from <= sel.start && sel.start <= it.to) return it.id;
      if (it.from < sel.start) hit = it.id;
    }
    return hit;
  }, [conv, sel.start]);
  const octaves = useMemo(() => {
    if (mode !== "western" || !keypad || !west) return {};
    const ref = octaveRef(caretInfo(west.text, sel.start, { time: west.time }).prevNote, form.sa);
    return Object.fromEntries(LETTER_KEYS.map((l) => [l, nearestOctave(l, ref)]));
  }, [mode, keypad, west, sel.start, form.sa]);

  const importFile = async (file) => {
    if (!file) return;
    try {
      const { song, versions } = readSheetFile(await file.text());
      const songId = `custom-${Date.now().toString(36)}`;
      const [first, ...more] = versions;
      saveCustomSong({ difficulty: 2, status: "full", category: "Bollywood", taal: "keherwa", bpm: 90, ...song, id: songId, sections: first.sections, sa: first.sa || song.sa || s.settings.saName, refs: [] });
      more.forEach((v, i) => saveSongVersion({ ...v, id: newVersionId() + i, songId, createdAt: Date.now() + i }));
      toast(`Imported “${song.title}”${more.length ? ` with ${versions.length} versions` : ""}`);
      go(`song/${songId}`, { replace: true });
    } catch (e) {
      toast(`Couldn't import: ${e.message}`);
    }
  };

  const save = () => {
    if (conv && conv.errors.length) { toast(`Fix this first: ${conv.errors[0].msg}`); jumpTo(conv.errors[0]); return; }
    if (parsed.error) { toast("Fix the notation error first"); return; }
    if (!sections.length) { toast("Add at least one line of notation"); return; }
    const out = conv ? attachWestern(sections, west, form.sa) : sections;
    if (versionMode) {
      const vid = editingVersion?.id || newVersionId();
      saveSongVersion({
        id: vid, songId: id, name: form.vname.trim() || "My version", sections: out,
        sa: form.sa !== existing.sa ? form.sa : editingVersion?.sa, bpm: +form.bpm !== existing.bpm ? +form.bpm : editingVersion?.bpm,
        taal: form.taal !== existing.taal ? form.taal : editingVersion?.taal,
      });
      toast(editingVersion ? "Version saved" : "New version saved 🎼");
      leaveTo(`song/${id}/${vid}`);
      return;
    }
    if (isBuiltIn) {
      setSongEdit(id, out);
      toast("Your notation is saved");
      leaveTo(`song/${id}`);
      return;
    }
    if (!form.title.trim()) { toast("Give the song a title"); return; }
    const songId = existing?.id || `custom-${Date.now().toString(36)}`;
    saveCustomSong({
      id: songId, title: form.title.trim(), composer: form.composer.trim() || "Added by you", category: form.category,
      raag: form.raag || undefined, taal: form.taal, bpm: +form.bpm || 90, sa: form.sa, difficulty: 2, status: "full",
      ...(conv ? { meter: conv.meter } : {}),
      sections: out, refs: form.url ? [{ title: "Reference", url: form.url, kind: "web" }] : [],
    });
    toast("Song saved 🎵");
    leaveTo(`song/${songId}`);
  };

  // Leaving the editor returns to the song page it was opened from (so the
  // editor drops out of the trail — Back there goes where you were before);
  // opened directly, the song page replaces it.
  const sameSong = (r) => !!id && (r === `song/${id}` || r.startsWith(`song/${id}/`));
  const leaveTo = (path) => returnTo(path, sameSong);
  const back = () => {
    if (!existing) return goBack("songs");
    if (from && sameSong(from) && rewind(1)) return; // cancel: the song page exactly as you left it
    leaveTo(`song/${existing.id}${editingVersion ? `/${editingVersion.id}` : ""}`);
  };
  const kicker = versionMode ? (editingVersion ? "Edit version" : "New version of") : isBuiltIn ? "Your notation for" : existing ? "Edit song" : "New song";
  const title = versionMode || isBuiltIn ? existing.title : form.title || "Untitled song";
  const T = conv?.time;
  const saNote = mode === "western" && (
    <span className="small muted">{autoSa ? "Follows the key — " : ""}the sargam is written relative to Sa; the notes sound the same whatever you pick.</span>
  );

  return (
    <div className="page detail stack">
      <PageHead kicker={kicker} title={title} onBack={back} />

      {!existing && (
        <div className="callout tip row" style={{ gap: 10 }}>
          <span className="grow small">Have a sheet file from someone (or from another device)?</span>
          <button className="btn small" onClick={() => fileIn.current?.click()}><Icon name="upload" size={15} /> Import</button>
          <input ref={fileIn} type="file" accept=".json,application/json" hidden onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
      )}

      {versionMode && (
        <div className="card stack-sm">
          <label className="field">Version name<input type="text" value={form.vname} onChange={set("vname")} placeholder="e.g. Simple · With meend · Teacher's · Second violin" /></label>
          {!editingVersion && existing.versions.filter((v) => v.sections?.length).length > 0 && (
            <div className="stack-sm">
              <span className="field-label">Start from</span>
              <div className="chip-row" style={{ flexWrap: "wrap" }}>
                {existing.versions.filter((v) => v.sections?.length).map((v) => (
                  <button key={v.id} className="chip" onClick={() => startFrom(v)}>a copy of {v.name}</button>
                ))}
                <button className="chip" onClick={() => (mode === "western" ? applyEdit({ text: "# Melody\n", caret: 9 }) : setForm((f) => ({ ...f, text: "# Mukhda\n" })))}>blank</button>
              </div>
            </div>
          )}
          <div className="grid-2">
            <label className="field">Taal
              <select value={form.taal} onChange={set("taal")}>{TAAL_IDS.map((t) => <option key={t} value={t}>{TAALS[t].name} ({TAALS[t].matras})</option>)}</select>
            </label>
            <label className="field">BPM{T ? ` · ${T.glyph} per minute` : ""}<input type="number" value={form.bpm} onChange={set("bpm")} min="30" max="300" /></label>
          </div>
          <label className="field">Sa<SaPicker value={form.sa} onChange={(v) => setForm((f) => ({ ...f, sa: v }))} /></label>
          {saNote}
        </div>
      )}

      {!versionMode && !isBuiltIn && (
        <div className="card stack-sm">
          <label className="field">Title<input type="text" value={form.title} onChange={set("title")} placeholder="e.g. Tum Hi Ho" /></label>
          <label className="field">Composer / film<input type="text" value={form.composer} onChange={set("composer")} /></label>
          <div className="grid-2">
            <label className="field">Category
              <select value={form.category} onChange={set("category")}>{["Bollywood", "Raag composition", "Raag-based film song", "Traditional", "Western classical"].map((c) => <option key={c}>{c}</option>)}</select>
            </label>
            <label className="field">Raag
              <select value={form.raag} onChange={set("raag")}><option value="">—</option>{RAAGS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
            </label>
            <label className="field">Taal
              <select value={form.taal} onChange={set("taal")}>{TAAL_IDS.map((t) => <option key={t} value={t}>{TAALS[t].name} ({TAALS[t].matras})</option>)}</select>
            </label>
            <label className="field">BPM{T ? ` · ${T.glyph} per minute` : ""}<input type="number" value={form.bpm} onChange={set("bpm")} min="30" max="300" /></label>
          </div>
          <label className="field">Sa<SaPicker value={form.sa} onChange={(v) => setForm((f) => ({ ...f, sa: v }))} /></label>
          {saNote}
          <label className="field">Reference link (optional)<input type="text" value={form.url} onChange={set("url")} placeholder="https://…" /></label>
        </div>
      )}

      <div className="card stack-sm">
        <div className="row between wrap" style={{ gap: 8 }}>
          <h3 className="h3">Notation</h3>
          <Seg value={mode} onChange={(m) => (m === "western" ? toWestern() : toSargam())} options={[["sargam", "Sargam"], ["western", "Western notes"]]} />
        </div>

        {mode === "sargam" ? (
          <>
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button className={`chip ${keypad ? "on" : ""}`} onClick={() => setKeypad(!keypad)}>🎹 {keypad ? "Keypad on" : "Swara keypad"}</button>
            </div>
            <textarea ref={ta} value={form.text} onChange={onType} onSelect={trackSel} rows={10} spellCheck={false} inputMode={keypad ? "none" : "text"}
              style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 15 }} />
            {keypad && <Keypad onKey={insert} onBack={backspace} />}
            <div className="small muted" style={{ lineHeight: 1.7 }}>
              <code>S R G m P D N</code> shuddha · <code>r g d n</code> komal · <code>M</code> tivra · <code>'</code> taar · <code>,</code> mandra · <code>-</code> hold · <code>_</code> rest · <code>[S R]</code> two in one beat · <code>|</code> bar · <code># Name</code> new section · <code>&gt; words</code> lyrics under the line above (one per beat, <code>_</code> skips a beat)
            </div>
            {problems.length > 0 && !parsed.error && (
              <div className="callout tip small">{problems.slice(0, 4).map((p) => <div key={p}>⚠ {p}</div>)}</div>
            )}
          </>
        ) : (
          <>
            <div className="ne-fields">
              <label className="field">Key signature<KeySelect value={west.key} onChange={setKey} /></label>
              <label className="field">Time
                <select value={west.time} onChange={(e) => setTime(e.target.value)}>{TIME_SIGS.map((t) => <option key={t} value={t}>{t}</option>)}</select>
              </label>
              <button className={`chip ${keypad ? "on" : ""}`} onClick={() => setKeypad(!keypad)}>🎼 {keypad ? "Palette on" : "Note palette"}</button>
            </div>
            <div className={`ne-split ${keypad ? "pad-on" : ""}`}>
              <div className="ne-view stack-sm">
                {conv.errors.length > 0 && (
                  <div className="callout warn small ne-msgs" role="alert">
                    {conv.errors.slice(0, 5).map((e, i) => <button key={i} type="button" className="ne-msg" onClick={() => jumpTo(e)}>⚠ {e.msg}</button>)}
                    {conv.errors.length > 5 && <div className="muted">…and {conv.errors.length - 5} more</div>}
                  </div>
                )}
                {(conv.warnings.length > 0 || conv.hints.length > 0) && (
                  <div className="callout tip small ne-msgs">
                    {conv.warnings.slice(0, 3).map((e, i) => <button key={i} type="button" className="ne-msg" onClick={() => jumpTo(e)}>⚠ {e.msg}</button>)}
                    {conv.hints.slice(0, 2).map((h) => <div key={h}>💡 {h}</div>)}
                  </div>
                )}
                <WesternPreview conv={conv} west={west} sa={form.sa} caretId={caretId} onPick={pickNote} />
              </div>
              <div className="ne-input stack-sm">
                <textarea ref={ta} className="ne-text" value={west.text} onChange={onType} onSelect={trackSel} onClick={trackSel} rows={keypad ? 5 : 8}
                  spellCheck={false} autoCapitalize="off" autoCorrect="off" inputMode={keypad ? "none" : "text"} aria-label="Western notes" />
                {keypad && <NotePalette arm={arm} setArm={setArm} octaves={octaves} onOp={op} />}
                <div className="small muted ne-help">
                  <code>D4:q</code> = letter, octave, length · <code>w h q e s t</code> whole → 32nd · <code>q.</code> dotted · <code>e3</code> triplet · <code>#</code> <code>b</code> <code>n</code> sharp, flat, natural · <code>~</code> tie · <code>r</code> rest · <code>|</code> bar · octave and length carry on to the next notes · C4 = middle C (open strings G3 D4 A4 E5) · pitches sound as written: in D major write F#
                  · <code>D4:q:dn,st</code> marks (bowing, articulation, <code>f1</code> finger, <code>( )</code> slur, <code>p f cr</code>…) show on the staff; the sargam leaves them out
                  · <code># Name</code> section · <code>&gt; words</code> lyrics, one per {T.unit}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="card">
        <div className="kicker" style={{ marginBottom: 10 }}>{mode === "western" ? `As sargam · Sa = ${form.sa.replace(/\d/, "")}` : "Live preview"}</div>
        <NotationView parsed={parsed} saName={form.sa} display={mode === "western" ? "sargam" : s.settings.notation} taalId={form.taal} marks="taal" legend={false} />
      </div>

      <div className="row wrap">
        <button className="btn primary" onClick={save}><Icon name="check" size={16} /> Save</button>
        {!versionMode && isBuiltIn && existing.edited && <button className="btn" onClick={() => { clearSongEdit(id); toast("Restored the original"); leaveTo(`song/${id}`); }}>Restore original</button>}
        {!versionMode && existing?.custom && <button className="btn danger" onClick={() => { deleteCustomSong(existing.id); toast("Song deleted"); leaveTo("songs"); }}><Icon name="trash" size={16} /> Delete song</button>}
        {editingVersion && (
          <button className="btn danger" onClick={() => {
            if (!confirmDel) { setConfirmDel(true); setTimeout(() => setConfirmDel(false), 3000); return; }
            deleteSongVersion(editingVersion.id);
            toast("Version deleted");
            leaveTo(`song/${id}`);
          }}><Icon name="trash" size={16} /> {confirmDel ? "Tap again to delete" : "Delete version"}</button>
        )}
      </div>
    </div>
  );
}
