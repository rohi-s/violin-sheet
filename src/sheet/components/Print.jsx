// Printing: songs (one version or all), exercises (with a paper BPM ladder),
// blank manuscript (taal grid or staff paper), a weekly practice log, and
// songbooks (saved, named lists of songs, versions and exercises). The preview
// is a sheet of the chosen paper size; the browser's print dialog gets the same
// size and margins via @page, so "Save as PDF" produces exactly what is on
// screen. Layout "Booklet" (components/Booklet.jsx) paginates explicitly and
// imposes the pages onto folded sheets instead.

import React, { useEffect, useMemo, useRef, useState } from "react";
import "../styles/print.css";
import { useStore } from "../lib/store.js";
import { go, goBack } from "../lib/session.js";
import { resolveSong } from "../lib/sheets.js";
import { swaraToWestern } from "../lib/notation.js";
import { TUNING_INFO } from "../lib/fingering.js";
import { TAALS, TAAL_IDS, isVibhagStart, vibhagOf } from "../../audio/taals.js";
import { CATEGORIES } from "../data/songs.js";
import { exerciseById, LEVELS } from "../data/exercises.js";
import { raagById } from "../data/reference.js";
import {
  loadShelf, saveShelf, currentBook, patchBook, addBook, removeBook, duplicateBook, newBook, uniqueTitle,
  itemKey, hasItem, addItem, toggleItem, moveItem, removeItemAt, catalog, filterCatalog, resolveItem,
} from "../lib/booklets.js";
import { Icon, PageHead, Seg, Chips, toast, RangeField } from "./ui.jsx";
import { NotationView, useParsed } from "./Notation.jsx";
import { SongStaff } from "./SongStaff.jsx";
import { useFitBelow } from "../lib/useFitBelow.js";
import { BookletView, BOOKLET_DEFAULTS, bookletGeometry, fillRows, usePages, ZoomBar, previewZoom, useBox } from "./Booklet.jsx";

// Legal = US Legal (216 × 356), matching the print dialog's "Legal"; Indian legal (216 × 346) → Custom.
const PAPERS = { A4: [210, 297], A5: [148, 210], Letter: [216, 279], Legal: [216, 356] };
const OPTS_KEY = "violin-sheet.print.v1";
const DEFAULTS = {
  paper: "A4", cw: 210, ch: 297, orient: "portrait", margin: 14, scale: 100, display: "both",
  marks: true, lyrics: true, header: true, legend: true, bw: false, notes: 0, versions: "one", versionBreak: true,
  blankKind: "grid", blankTaal: "teentaal", rows: 14, staffRows: 12, bookTitle: "My violin book", bookBreak: true,
  lineGap: 2, staffGap: 7, staffRule: true, // spacing (mm): between lines · before the staff part (+ a line above it)
  ...BOOKLET_DEFAULTS,
};
const loadJson = (k, d) => { try { return { ...d, ...(JSON.parse(localStorage.getItem(k)) || {}) }; } catch { return { ...d }; } };
const MM = 96 / 25.4; // CSS px per mm

const INDIAN = new Set(["Raag composition", "Raag-based film song"]);
const DISPLAYS = [["sargam", "Sargam"], ["both", "Sargam + letters"], ["western", "Letters"], ["staff", "Staff"], ["sargam+staff", "Sargam + staff"]];

// ---------------- printable pieces ----------------

function NotesLines({ n }) {
  if (!n) return null;
  return (
    <div className="ps-notes">
      <div className="ps-small">Notes</div>
      {Array.from({ length: n }, (_, i) => <div key={i} className="ps-rule" />)}
    </div>
  );
}

function Legend({ marks }) {
  return (
    <p className="ps-legend">
      <u>R</u> komal · M<sup>ˈ</sup> tivra · dot above = taar · dot below = mandra · – hold · <span style={{ fontFamily: "var(--music)" }}>𝄽</span> rest{marks ? " · × sam · 0 khali · numbers = taali" : ""}
    </p>
  );
}

function SongNotation({ sections, song, opts }) {
  const parsed = useParsed(sections);
  const showSargam = opts.display !== "staff";
  const showStaff = opts.display === "staff" || opts.display === "sargam+staff";
  const marks = opts.marks ? (INDIAN.has(song.category) ? "taal" : "bars") : null;
  return (
    <>
      {showSargam && <NotationView parsed={parsed} saName={song.sa} display={opts.display === "sargam+staff" ? "sargam" : opts.display}
        taalId={song.taal} marks={marks} legend={false} showLyrics={opts.lyrics} />}
      {showSargam && showStaff && <div className={`ps-gap bk-keep ${opts.staffRule === false ? "plain" : ""}`} aria-hidden="true" />}
      {showStaff && <div className="ps-staff"><SongStaff parsed={parsed} saName={song.sa} western={sections?.[0]?.western} labels={opts.display === "staff" ? "sargam" : "none"} /></div>}
    </>
  );
}

/** The versions a song printout covers: the chosen one, or all with notation. */
const songPrintList = (base, versionId, opts) =>
  versionId === "all" || opts.versions === "all" ? base.versions.filter((v) => v.sections?.length) : [base.version];

/** The learner's spacing as CSS variables on a printed article (used by print.css). */
const spacingVars = (opts) => ({ "--line-gap": `${opts.lineGap ?? 2}mm`, "--staff-gap": `${opts.staffGap ?? 7}mm` });

/** One version of a song as a printed article (title block, notation, key, notes lines). */
function SongArticle({ id, v, base, opts, showVersion, className = "" }) {
  const s = useStore();
  const song = resolveSong(id, s, v.id);
  const raag = base.raag ? raagById(base.raag) : null;
  const taal = TAALS[base.taal];
  const saLetter = swaraToWestern(0, 0, song.sa);
  const tags = [raag && `Raag ${raag.name}`, taal && `${taal.name} (${taal.matras})`, song.bpm && `${song.bpm} BPM`, `Sa = ${saLetter}`, song.key].filter(Boolean);
  return (
    <article className={`ps-song ${className}`} style={spacingVars(opts)}>
      {opts.header && (
        <header className="ps-head">
          <h1>{song.title}{showVersion ? <span className="ps-version"> — {v.name}</span> : null}</h1>
          {song.composer && <div className="ps-sub">{song.composer}</div>}
          <div className="ps-tags">{tags.join("  ·  ")}</div>
        </header>
      )}
      <SongNotation sections={v.sections} song={song} opts={opts} />
      {opts.legend && opts.display !== "staff" && <Legend marks={opts.marks && INDIAN.has(song.category)} />}
      <NotesLines n={opts.notes} />
    </article>
  );
}

function SongSheet({ id, versionId, opts, first = true }) {
  const s = useStore();
  const base = resolveSong(id, s, versionId === "all" ? undefined : versionId);
  if (!base) return <p>Song not found.</p>;
  const list = songPrintList(base, versionId, opts);
  return (
    <>
      {list.map((v, i) => (
        <SongArticle key={v.id} id={id} v={v} base={base} opts={opts} showVersion={list.length > 1 || !v.main}
          className={(i > 0 && opts.versionBreak) || (!first && i === 0) ? "ps-newpage" : ""} />
      ))}
    </>
  );
}

function ExerciseSheet({ id, opts, first = true }) {
  const s = useStore();
  const ex = exerciseById(id);
  const sections = useMemo(() => (ex?.lines ? [{ name: "", lines: ex.lines }] : []), [ex]);
  if (!ex) return <p>Exercise not found.</p>;
  const sa = ex.sa || s.settings.saName;
  const taal = TAALS[ex.taal];
  const song = { title: ex.title, sa, taal: ex.taal, category: ex.meter ? "Raag composition" : "Exercise" };
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return (
    <article className={`ps-song ${first ? "" : "ps-newpage"}`} style={spacingVars(opts)}>
      {opts.header && (
        <header className="ps-head">
          <h1>{ex.title}</h1>
          <div className="ps-sub">{ex.desc}</div>
          <div className="ps-tags">{[ex.level, ex.focus.join(", "), taal && `${taal.name} (${taal.matras})`, `Sa = ${swaraToWestern(0, 0, sa)}`].filter(Boolean).join("  ·  ")}</div>
        </header>
      )}
      {ex.how?.length > 0 && <ol className="ps-how">{ex.how.map((h, i) => <li key={i}>{h}</li>)}</ol>}
      {ex.lines ? <SongNotation sections={sections} song={song} opts={opts} /> : <p className="ps-small">Score-based exercise — use the printed score from the links on its page.</p>}
      <table className="ps-table ps-ladder">
        <thead><tr><th>BPM</th>{days.map((d) => <th key={d}>{d}</th>)}</tr></thead>
        <tbody>
          {ex.ladder.map((b) => (
            <tr key={b}><td><b>{b}</b></td>{days.map((d) => <td key={d}><span className="ps-box" /></td>)}</tr>
          ))}
        </tbody>
      </table>
      <p className="ps-small">Tick a box when you play it clean three times in a row at that tempo. Move up a row when a whole row is ticked.</p>
      <NotesLines n={opts.notes} />
    </article>
  );
}

function BlankGrid({ taalId, rows }) {
  const taal = TAALS[taalId] || TAALS.teentaal;
  const cols = Array.from({ length: taal.matras }, (_, i) => i);
  return (
    <div className="ps-grid">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="ps-grid-row">
          {cols.map((m) => {
            const start = isVibhagStart(taal, m);
            return (
              <div key={m} className={`ps-cell ${start && m ? "vib" : ""}`}>
                {r === 0 && start && <span className="ps-mark">{taal.marks[vibhagOf(taal, m)]}</span>}
                <div className="ps-cell-note" />
                <div className="ps-cell-lyric" />
              </div>
            );
          })}
        </div>
      ))}
      <p className="ps-small">{taal.name}: {taal.matras} matras · vibhags {taal.vibhags.join("+")} · {taal.marks.join(" ")}</p>
    </div>
  );
}

function BlankStaff({ rows }) {
  return (
    <div className="ps-staves">
      {Array.from({ length: rows }, (_, i) => (
        <svg key={i} className="ps-stave" viewBox="0 0 1000 70" preserveAspectRatio="none">
          {[0, 1, 2, 3, 4].map((l) => <line key={l} x1="0" x2="1000" y1={15 + l * 10} y2={15 + l * 10} />)}
          <line x1="0.5" x2="0.5" y1="15" y2="55" />
          <line x1="999.5" x2="999.5" y1="15" y2="55" />
        </svg>
      ))}
    </div>
  );
}

function BlankSheet({ opts }) {
  return (
    <article className="ps-song">
      {opts.header && (
        <header className="ps-head ps-fields">
          <div className="ps-field wide">Title</div>
          <div className="ps-field">Raag</div><div className="ps-field">Taal</div><div className="ps-field">Sa</div><div className="ps-field">BPM</div>
        </header>
      )}
      {opts.blankKind === "staff" ? <BlankStaff rows={opts.staffRows ?? 12} /> : <BlankGrid taalId={opts.blankTaal} rows={opts.rows} />}
    </article>
  );
}

function LogSheet({ opts }) {
  const s = useStore();
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const cols = ["Minutes", "Warm-up", "Scale / alankar", "Exercise @ BPM", "Piece", "What to fix"];
  return (
    <article className="ps-song">
      {opts.header && (
        <header className="ps-head ps-fields">
          <div className="ps-field wide">Week of</div>
          <div className="ps-field">Goal {s.settings.goalMin} min / day</div>
        </header>
      )}
      <table className="ps-table ps-log">
        <thead><tr><th>Day</th>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{days.map((d) => <tr key={d}><td><b>{d}</b></td>{cols.map((c) => <td key={c} />)}</tr>)}</tbody>
      </table>
      <div className="ps-boxes">
        <div className="ps-bigbox"><div className="ps-small">This week's wins</div></div>
        <div className="ps-bigbox"><div className="ps-small">Next week's focus</div></div>
      </div>
    </article>
  );
}

/** A book's items that still exist, with what they resolve to. */
function bookEntries(book, s) {
  return book.items.map((it) => ({ it, r: resolveItem(it, s) })).filter((x) => x.r);
}

/** Right-hand column of a contents line: the taal (songs) or the level (exercises). */
function entryMeta(e, s) {
  if (e.it.kind === "exercise") return `Exercise · ${e.r.ex.level}`;
  const song = resolveSong(e.it.id, s, e.it.v);
  return song?.taal ? TAALS[song.taal]?.name || "" : "";
}

function BookCover({ book, opts, entries }) {
  const s = useStore();
  return (
    <article className="ps-song ps-cover">
      <h1 className="ps-booktitle">{book.title || opts.bookTitle || "My violin book"}</h1>
      <div className="ps-sub">{book.sub ? `${book.sub} · ` : ""}{new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })} · {entries.length} pieces</div>
      <ol className="ps-contents">{entries.map((e) => <li key={itemKey(e.it)}>{e.r.title}{e.r.version ? ` — ${e.r.version}` : ""}<span className="ps-dots" />{entryMeta(e, s)}</li>)}</ol>
    </article>
  );
}

// ---------------- options ----------------

function Toggle({ on, onChange, children }) {
  return <button className={`chip ${on ? "on" : ""}`} onClick={() => onChange(!on)}>{on ? "✓ " : ""}{children}</button>;
}

function Options({ kind, opts, set, song }) {
  const [W0, H0] = opts.paper === "Custom" ? [opts.cw, opts.ch] : PAPERS[opts.paper];
  const booklet = opts.layout === "booklet";
  return (
    <div className="card stack-sm no-print print-options">
      <div className="row between wrap" style={{ gap: 8 }}>
        <span className="field-label">Layout</span>
        <Seg value={booklet ? "booklet" : "pages"} onChange={(v) => set({ layout: v })} options={[["pages", "Pages"], ["booklet", "Booklet"]]} />
      </div>
      {booklet && <span className="small muted">A folded booklet: half-size pages printed two to a side, in the order that reads right once the sheets are folded and stapled.</span>}
      {!booklet && (
        <>
          <div className="row between wrap" style={{ gap: 8 }}>
            <span className="field-label">Paper</span>
            <Seg value={opts.paper} onChange={(v) => set({ paper: v })} options={[["A4", "A4"], ["A5", "A5"], ["Letter", "Letter"], ["Legal", "Legal"], ["Custom", "Custom"]]} />
          </div>
          {opts.paper === "Custom" && (
            <div className="grid-2">
              <label className="field">Width (mm)<input type="number" min="90" max="500" value={opts.cw} onChange={(e) => set({ cw: Math.max(90, +e.target.value || 210) })} /></label>
              <label className="field">Height (mm)<input type="number" min="120" max="700" value={opts.ch} onChange={(e) => set({ ch: Math.max(120, +e.target.value || 297) })} /></label>
            </div>
          )}
          <div className="row between wrap" style={{ gap: 8 }}>
            <span className="field-label">Orientation · {W0}×{H0} mm</span>
            <Seg value={opts.orient} onChange={(v) => set({ orient: v })} options={[["portrait", "Portrait"], ["landscape", "Landscape"]]} />
          </div>
          <RangeField label={`Size · ${opts.scale}%`} value={opts.scale} min={60} max={180} step={5} onChange={(v) => set({ scale: v })} />
          <RangeField label={`Margins · ${opts.margin} mm`} value={opts.margin} min={5} max={30} onChange={(v) => set({ margin: v })} />
        </>
      )}

      {(kind === "song" || kind === "exercise" || kind === "book") && (
        <>
          <span className="field-label">Notation</span>
          <Chips value={opts.display} onChange={(v) => set({ display: v })} options={DISPLAYS} />
        </>
      )}
      {kind === "song" && song?.versions.filter((v) => v.sections?.length).length > 1 && (
        <div className="row between wrap" style={{ gap: 8 }}>
          <span className="field-label">Versions</span>
          <Seg value={opts.versions} onChange={(v) => set({ versions: v })} options={[["one", `Only “${song.version.name}”`], ["all", "All versions"]]} />
        </div>
      )}
      {kind === "blank" && (
        <>
          <div className="row between wrap" style={{ gap: 8 }}>
            <span className="field-label">Sheet</span>
            <Seg value={opts.blankKind} onChange={(v) => set({ blankKind: v })} options={[["grid", "Sargam grid"], ["staff", "Staff paper"]]} />
          </div>
          {(opts.blankKind === "grid" || (booklet && opts.bkPad === "grid")) && (
            <label className="row between"><span className="field-label">Taal</span>
              <select value={opts.blankTaal} onChange={(e) => set({ blankTaal: e.target.value })} style={{ width: 200 }}>
                {TAAL_IDS.map((t) => <option key={t} value={t}>{TAALS[t].name} ({TAALS[t].matras})</option>)}
              </select></label>
          )}
          {!booklet && (
            <RangeField label={`${opts.blankKind === "staff" ? "Staves" : "Rows"} · ${opts.blankKind === "staff" ? opts.staffRows ?? 12 : opts.rows}`}
              value={opts.blankKind === "staff" ? opts.staffRows ?? 12 : opts.rows} min={4} max={40}
              onChange={(v) => set(opts.blankKind === "staff" ? { staffRows: v } : { rows: v })} />
          )}
        </>
      )}
      {kind !== "blank" && booklet && opts.bkPad === "grid" && (
        <label className="row between"><span className="field-label">Taal for spare-page grids</span>
          <select value={opts.blankTaal} onChange={(e) => set({ blankTaal: e.target.value })} style={{ width: 200 }}>
            {TAAL_IDS.map((t) => <option key={t} value={t}>{TAALS[t].name} ({TAALS[t].matras})</option>)}
          </select></label>
      )}
      <div className="chip-row" style={{ flexWrap: "wrap" }}>
        <Toggle on={opts.header} onChange={(v) => set({ header: v })}>Title block</Toggle>
        {kind !== "blank" && kind !== "log" && (
          <>
            <Toggle on={opts.marks} onChange={(v) => set({ marks: v })}>Taal marks / bar numbers</Toggle>
            <Toggle on={opts.lyrics} onChange={(v) => set({ lyrics: v })}>Lyrics</Toggle>
            <Toggle on={opts.legend} onChange={(v) => set({ legend: v })}>Notation key</Toggle>
            {((kind === "book" && !booklet) || (kind !== "book" && opts.versions === "all")) && <Toggle on={kind === "book" ? opts.bookBreak : opts.versionBreak} onChange={(v) => set(kind === "book" ? { bookBreak: v } : { versionBreak: v })}>New page each</Toggle>}
          </>
        )}
        <Toggle on={opts.bw} onChange={(v) => set({ bw: v })}>Black & white</Toggle>
      </div>
      {(kind === "song" || kind === "exercise" || kind === "book") && (
        <div className="stack-sm print-spacing">
          <RangeField label={`Space between lines · ${opts.lineGap ?? 2} mm`} value={opts.lineGap ?? 2} min={0} max={15} step={0.5} onChange={(v) => set({ lineGap: v })} />
          {opts.display === "sargam+staff" && (
            <>
              <RangeField label={`Space before the staff · ${opts.staffGap ?? 7} mm`} value={opts.staffGap ?? 7} min={0} max={40} onChange={(v) => set({ staffGap: v })} />
              <div className="chip-row" style={{ flexWrap: "wrap", padding: 0 }}>
                <Toggle on={opts.staffRule !== false} onChange={(v) => set({ staffRule: v })}>Line above the staff part</Toggle>
              </div>
            </>
          )}
        </div>
      )}
      {kind !== "blank" && kind !== "log" && (
        <div className="row between"><span className="field-label">Lines for notes</span>
          <Seg value={opts.notes} onChange={(v) => set({ notes: v })} options={[[0, "None"], [4, "4"], [8, "8"]]} /></div>
      )}
    </div>
  );
}

// ---------------- songbooks: saved booklets ----------------

const storage = () => (typeof localStorage === "undefined" ? null : localStorage);

/** The shelf of saved booklets (per device), opened at `openId` if given. */
function useShelf(openId) {
  const [shelf, setShelfState] = useState(() => {
    const sh = loadShelf(storage(), { legacyTitle: loadJson(OPTS_KEY, DEFAULTS).bookTitle || "My violin book" });
    return openId && sh.books.some((b) => b.id === openId) ? { ...sh, current: openId } : sh;
  });
  const setShelf = (next) => { setShelfState(next); saveShelf(storage(), next); };
  return [shelf, setShelf];
}

const songItem = (song) => ({ kind: "song", id: song.id, v: song.versionId });

function itemMeta(e, s) {
  if (!e.r) return "No longer on this device";
  if (e.it.kind === "exercise") return `Exercise · ${e.r.ex.level}`;
  const song = resolveSong(e.it.id, s, e.it.v);
  const raag = song?.raag ? raagById(song.raag)?.name : "";
  return [song?.category, raag && `Raag ${raag}`, song?.taal && TAALS[song.taal]?.name].filter(Boolean).join(" · ") + (e.r.missingVersion ? " · version deleted, prints the main one" : "");
}

/** Search + filters over every printable piece; ticking adds it to the booklet. */
function PiecePicker({ items, setItems }) {
  const s = useStore();
  const [f, setF] = useState({ q: "", type: "all", category: "", raag: "", taal: "", difficulty: 0 });
  const upd = (patch) => setF((x) => ({ ...x, ...patch }));
  const all = useMemo(() => catalog(s), [s]);
  const list = filterCatalog(all, f);
  const raags = [...new Set(all.map((e) => e.raag).filter(Boolean))].sort();
  const taals = TAAL_IDS.filter((t) => all.some((e) => e.taal === t));
  const itemOf = (e) => (e.kind === "exercise" ? { kind: "exercise", id: e.id } : { kind: "song", id: e.id, v: e.v });
  const songCats = [...CATEGORIES, ...(all.some((e) => e.category === "My songs") ? ["My songs"] : [])];
  const favs = () => setItems(all.filter((e) => e.kind === "song" && (e.mine || (s.fav[e.id] && e.v === "main"))).reduce((acc, e) => addItem(acc, itemOf(e)), items));
  const filtered = f.q || f.category || f.raag || f.taal || f.difficulty || f.type !== "all";
  return (
    <div className="card stack-sm no-print">
      <div className="row between wrap" style={{ gap: 6 }}>
        <span className="field-label">Add pieces · {list.length} shown</span>
        <div className="row" style={{ gap: 6 }}>
          {filtered && list.length > 0 && list.length <= 40 && <button className="btn small ghost" onClick={() => setItems(list.reduce((acc, e) => addItem(acc, itemOf(e)), items))}><Icon name="plus" size={14} /> Add all shown</button>}
          <button className="btn small ghost" onClick={favs}><Icon name="star" size={14} /> Favourites + mine</button>
        </div>
      </div>
      <input type="search" className="bb-search" placeholder="Search titles, raags, taals…" value={f.q} onChange={(e) => upd({ q: e.target.value })} aria-label="search pieces" />
      <Seg value={f.type} onChange={(v) => upd({ type: v, category: "" })} options={[["all", "All"], ["songs", "Songs"], ["exercises", "Exercises"], ["mine", "Mine"]]} />
      <div className="bb-filters">
        <select value={f.category} onChange={(e) => upd({ category: e.target.value })} aria-label="category or level">
          <option value="">{f.type === "exercises" ? "Any level" : "Any category"}</option>
          {f.type !== "exercises" && <optgroup label="Songs">{songCats.map((c) => <option key={c} value={c}>{c}</option>)}</optgroup>}
          {(f.type === "all" || f.type === "exercises") && <optgroup label="Exercises">{LEVELS.map((l) => <option key={l} value={l}>{l[0].toUpperCase() + l.slice(1)}</option>)}</optgroup>}
        </select>
        <select value={f.raag} onChange={(e) => upd({ raag: e.target.value })} aria-label="raag">
          <option value="">Any raag</option>
          {raags.map((r) => <option key={r} value={r}>{raagById(r)?.name || r}</option>)}
        </select>
        <select value={f.taal} onChange={(e) => upd({ taal: e.target.value })} aria-label="taal">
          <option value="">Any taal</option>
          {taals.map((t) => <option key={t} value={t}>{TAALS[t].name}</option>)}
        </select>
        <select value={f.difficulty} onChange={(e) => upd({ difficulty: +e.target.value })} aria-label="difficulty">
          <option value={0}>Any difficulty</option>
          {[1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>Up to {"●".repeat(d)}{"○".repeat(5 - d)}</option>)}
        </select>
      </div>
      <div className="book-list">
        {list.map((e) => (
          <label key={e.key} className="book-item">
            <input type="checkbox" checked={hasItem(items, itemOf(e))} onChange={() => setItems(toggleItem(items, itemOf(e)))} />
            <span className="grow">{e.title}{e.version ? <span className="muted"> — {e.version}</span> : null}</span>
            <span className="small muted">{e.kind === "exercise" ? `Exercise · ${e.level}` : e.raag ? raagById(e.raag)?.name || e.category : e.category}</span>
          </label>
        ))}
        {!list.length && <p className="small muted" style={{ margin: 8 }}>Nothing matches these filters.</p>}
      </div>
    </div>
  );
}

/** Saved booklets: pick / create / duplicate / delete, title, and the ordered pieces. */
function BookBuilder({ shelf, setShelf }) {
  const s = useStore();
  const book = currentBook(shelf);
  const setItems = (items) => setShelf(patchBook(shelf, book.id, { items }));
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const entries = book.items.map((it) => ({ it, r: resolveItem(it, s) }));
  const drop = (to) => { if (drag != null) setItems(moveItem(book.items, drag, to)); setDrag(null); setOver(null); };
  return (
    <>
      <div className="card stack-sm no-print">
        <div className="row between wrap" style={{ gap: 6 }}>
          <span className="field-label">Booklet{shelf.books.length > 1 ? `s · ${shelf.books.length} saved` : ""}</span>
          <div className="row wrap" style={{ gap: 6 }}>
            <button className="btn small ghost" onClick={() => setShelf(addBook(shelf, newBook(uniqueTitle(shelf))))}><Icon name="plus" size={14} /> New</button>
            <button className="btn small ghost" onClick={() => setShelf(duplicateBook(shelf, book.id))}><Icon name="copy" size={14} /> Duplicate</button>
            <button className={`btn small ghost ${confirmDel ? "danger" : ""}`}
              onClick={() => { if (confirmDel) { setShelf(removeBook(shelf, book.id)); setConfirmDel(false); } else setConfirmDel(true); }}
              onBlur={() => setConfirmDel(false)}><Icon name="trash" size={14} /> {confirmDel ? "Delete for good?" : "Delete"}</button>
          </div>
        </div>
        {shelf.books.length > 1 && (
          <select value={book.id} onChange={(e) => { setConfirmDel(false); setShelf({ ...shelf, current: e.target.value }); }} aria-label="saved booklets">
            {shelf.books.map((b) => <option key={b.id} value={b.id}>{b.title || "Untitled booklet"} · {b.items.length} piece{b.items.length === 1 ? "" : "s"}</option>)}
          </select>
        )}
        <div className="grid-2">
          <label className="field">Title<input type="text" value={book.title} onChange={(e) => setShelf(patchBook(shelf, book.id, { title: e.target.value }))} /></label>
          <label className="field">Subtitle<input type="text" value={book.sub || ""} placeholder="e.g. Summer raags" onChange={(e) => setShelf(patchBook(shelf, book.id, { sub: e.target.value }))} /></label>
        </div>
        <span className="small muted">Booklets are saved on this device. Print them as plain pages or switch Layout to Booklet for a folded, stapled book.</span>
      </div>

      <div className="card stack-sm no-print">
        <div className="row between">
          <span className="field-label">In this booklet · {book.items.length}</span>
          {book.items.length > 1 && <span className="small muted">Drag ⠿ or use the arrows to reorder</span>}
        </div>
        {!book.items.length ? (
          <p className="small muted" style={{ margin: 0 }}>Nothing yet — tick pieces below, or use “Add to a booklet” on any song’s print page.</p>
        ) : (
          <ol className="bb-items">
            {entries.map((e, i) => (
              <li key={itemKey(e.it)} className={`bb-item ${drag === i ? "dragging" : ""} ${over === i && drag !== i ? "over" : ""}`}
                draggable onDragStart={(ev) => { setDrag(i); ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", String(i)); }}
                onDragOver={(ev) => { ev.preventDefault(); ev.dataTransfer.dropEffect = "move"; if (over !== i) setOver(i); }}
                onDrop={(ev) => { ev.preventDefault(); drop(i); }} onDragEnd={() => { setDrag(null); setOver(null); }}>
                <span className="bb-grip" aria-hidden="true">⠿</span>
                <span className="bb-n">{i + 1}</span>
                <span className="grow bb-text">
                  <b>{e.r ? e.r.title : "Missing piece"}</b>{e.r?.version ? <span className="muted"> — {e.r.version}</span> : null}
                  <span className="small muted">{itemMeta(e, s)}</span>
                </span>
                <button className="bb-btn" disabled={i === 0} onClick={() => setItems(moveItem(book.items, i, i - 1))} aria-label="move up" title="Move up">↑</button>
                <button className="bb-btn" disabled={i === book.items.length - 1} onClick={() => setItems(moveItem(book.items, i, i + 1))} aria-label="move down" title="Move down">↓</button>
                <button className="bb-btn" onClick={() => setItems(removeItemAt(book.items, i))} aria-label="remove" title="Remove"><Icon name="x" size={14} /></button>
              </li>
            ))}
          </ol>
        )}
      </div>
      <PiecePicker items={book.items} setItems={setItems} />
    </>
  );
}

/** On a single song / exercise printout: put it into a saved booklet. */
function AddToBooklet({ item, shelf, setShelf }) {
  const [target, setTarget] = useState(shelf.current);
  const isNew = target === "__new";
  const book = shelf.books.find((b) => b.id === target) || currentBook(shelf);
  const inIt = !isNew && hasItem(book.items, item);
  const add = () => {
    let bk = book;
    let next;
    if (isNew) { bk = newBook(uniqueTitle(shelf), [item]); next = addBook(shelf, bk); setTarget(bk.id); }
    else next = { ...patchBook(shelf, bk.id, { items: addItem(bk.items, item) }), current: bk.id };
    setShelf(next);
    toast(`Added to “${bk.title}”`, { label: "Open", run: () => go(`print/book/${bk.id}`) });
  };
  return (
    <div className="card stack-sm no-print">
      <span className="field-label">Add to a booklet</span>
      <div className="row wrap" style={{ gap: 8 }}>
        <select className="grow" value={isNew || shelf.books.some((b) => b.id === target) ? target : book.id} onChange={(e) => setTarget(e.target.value)} aria-label="booklet" style={{ minWidth: 160 }}>
          {shelf.books.map((b) => <option key={b.id} value={b.id}>{b.title || "Untitled booklet"} · {b.items.length}</option>)}
          <option value="__new">+ New booklet</option>
        </select>
        <button className="btn small" disabled={inIt} onClick={add}>{inIt ? "✓ In it" : <><Icon name="plus" size={14} /> Add</>}</button>
        {!isNew && <button className="btn small ghost" onClick={() => go(`print/book/${book.id}`)}>Open</button>}
      </div>
      <span className="small muted">Collect songs, versions and exercises into a songbook with a cover and contents.</span>
    </div>
  );
}

// ---------------- booklet content ----------------

/** What a booklet prints for this printable: cover defaults, runs of pages, contents, fill. */
function bookletContent({ kind, id, sub, opts, s, book, shelf, setShelf }) {
  const tuning = TUNING_INFO[s.settings.tuning]?.short || "G D A E";
  const saOf = (name) => swaraToWestern(0, 0, name || s.settings.saName || "D4");
  const padFlows = {
    grid: <BlankGrid taalId={opts.blankTaal} rows={fillRows(opts, 54)} />,
    staff: <BlankStaff rows={fillRows(opts, 78)} />,
  };
  const one = (el) => [{ id: "main", arts: [{ key: "main", el }] }];
  const sa0 = s.settings.saName || "D4";
  const extra = (sa) => ({ sa: sa || sa0, tuning: s.settings.tuning || "western" });
  if (kind === "song") {
    const base = resolveSong(id, s, sub && sub !== "all" ? sub : undefined);
    if (!base) return { title: "Song not found", sub: "", kicker: "", chunks: one(<p>Song not found.</p>), padFlows, info: [] };
    const list = songPrintList(base, opts.versions === "all" ? "all" : sub, opts);
    const arts = list.map((v) => ({ key: v.id, el: <SongArticle id={id} v={v} base={base} opts={opts} showVersion={list.length > 1 || !v.main} /> }));
    const chunks = list.length > 1 && opts.versionBreak
      ? arts.map((a, i) => ({ id: `v${i}`, title: base.title, arts: [a] }))
      : [{ id: "song", title: base.title, arts }];
    const raag = base.raag ? raagById(base.raag) : null;
    const taal = TAALS[base.taal];
    return {
      ...extra(base.sa), kicker: base.category || "Violin", title: base.title,
      sub: [raag && `Raag ${raag.name}`, taal?.name, base.composer].filter(Boolean).join(" · "),
      chunks, padFlows,
      info: [`Sa = ${saOf(base.sa)} · tuning ${tuning}`, taal && `${taal.name} · ${taal.matras} matras`, base.bpm && `${base.bpm} BPM`],
    };
  }
  if (kind === "exercise") {
    const ex = exerciseById(id);
    if (!ex) return { title: "Exercise not found", sub: "", kicker: "", chunks: one(<p>Exercise not found.</p>), padFlows, info: [] };
    const taal = TAALS[ex.taal];
    return {
      ...extra(ex.sa), kicker: "Exercise", title: ex.title, sub: [ex.level && ex.level[0].toUpperCase() + ex.level.slice(1), ex.focus?.join(", ")].filter(Boolean).join(" · "),
      chunks: [{ id: "ex", title: ex.title, arts: [{ key: ex.id, el: <ExerciseSheet id={id} opts={opts} /> }] }], padFlows,
      info: [`Sa = ${saOf(ex.sa)} · tuning ${tuning}`, taal && `${taal.name} · ${taal.matras} matras`, ex.ladder?.length && `BPM ladder ${ex.ladder[0]}–${ex.ladder[ex.ladder.length - 1]}`],
    };
  }
  if (kind === "blank") {
    const staff = opts.blankKind === "staff";
    const taal = TAALS[opts.blankTaal] || TAALS.teentaal;
    return {
      ...extra(), kicker: "Manuscript", title: staff ? "Staff paper" : "Sargam notebook", sub: staff ? "Five-line staves" : `${taal.name} · ${taal.matras} matras`,
      chunks: [], padFlows,
      fill: { el: <BlankSheet opts={{ ...opts, rows: fillRows(opts, staff ? 78 : 54), staffRows: fillRows(opts, staff ? 78 : 54) }} />, firstOnly: true },
      info: [`Sa = ${saOf()} · tuning ${tuning}`],
    };
  }
  if (kind === "log") {
    return {
      ...extra(), kicker: "Practice", title: "Practice log", sub: `Goal: ${s.settings.goalMin} minutes a day`,
      chunks: [], padFlows, fill: { el: <LogSheet opts={opts} />, firstOnly: false },
      info: [`Sa = ${saOf()} · tuning ${tuning}`],
    };
  }
  // book
  const entries = bookEntries(book, s);
  const flow = opts.bkEach === "flow";
  const arts = entries.map((e) => {
    if (e.it.kind === "exercise") return { key: itemKey(e.it), el: <ExerciseSheet id={e.it.id} opts={opts} /> };
    const base = resolveSong(e.it.id, s, e.it.v);
    return { key: itemKey(e.it), el: <SongArticle id={e.it.id} v={base.version} base={base} opts={{ ...opts, versions: "one" }} showVersion={!base.version.main} /> };
  });
  const chunks = !arts.length ? [] : flow
    ? [{ id: "book", title: book.title, arts }]
    : arts.map((a, i) => ({ id: `p${i}`, title: entries[i].r.title, right: opts.bkEach === "right", arts: [a] }));
  return {
    ...extra(), kicker: "Songbook", title: book.title, sub: book.sub || "", subDefault: `${entries.length} piece${entries.length === 1 ? "" : "s"}`,
    setTitle: (t) => setShelf(patchBook(shelf, book.id, { title: t })),
    setSub: (t) => setShelf(patchBook(shelf, book.id, { sub: t })),
    chunks, padFlows,
    toc: entries.map((e, i) => ({ title: e.r.title, version: e.r.version, sub: entryMeta(e, s), chunk: flow ? "book" : `p${i}`, art: flow ? i : 0 })),
    info: [`Sa = ${saOf()} · tuning ${tuning}`, `${entries.length} piece${entries.length === 1 ? "" : "s"}`],
  };
}

// ---------------- leaving lines out ----------------
const HIDE_KEY = "violin-sheet.print.hide.v1";

/** Lines left out of one printable ([{ fp, label }]), remembered per piece on this device. */
function useLeftOut(key) {
  const [all, setAll] = useState(() => loadJson(HIDE_KEY, {}));
  const list = all[key] || [];
  const setList = (next) => setAll((a) => {
    const n = { ...a, [key]: next };
    if (!next.length) delete n[key];
    try { localStorage.setItem(HIDE_KEY, JSON.stringify(n)); } catch { /* blocked */ }
    return n;
  });
  return [list, setList];
}

/** "Choose lines" switch for the preview bar. */
function PickToggle({ on, setOn, n, disabledNote }) {
  return (
    <div className="pv-pickbar">
      <button type="button" className={`chip ${on ? "on" : ""}`} aria-pressed={on} onClick={() => setOn(!on)}>
        <Icon name="edit" size={14} /> {on ? "Done choosing" : "Choose lines to print"}
      </button>
      <span className="small muted">{disabledNote || (on ? "Tap any line in the preview to leave it out." : n ? `${n} line${n === 1 ? "" : "s"} left out` : "")}</span>
    </div>
  );
}

/** The left-out lines, each with Put back. */
function LeftOut({ list, setList }) {
  if (!list.length) return null;
  return (
    <div className="card stack-sm no-print">
      <div className="row between"><span className="field-label">Left out of the print · {list.length}</span>
        <button type="button" className="btn small ghost" onClick={() => setList([])}>Put all back</button></div>
      {list.map((x) => (
        <div key={x.fp} className="row between lo-row">
          <span className="small lo-label">{x.label}</span>
          <button type="button" className="btn small" onClick={() => setList(list.filter((y) => y.fp !== x.fp))}>Put back</button>
        </div>
      ))}
    </div>
  );
}

/** Print → Pages: what goes on the pages, as chunks — each chunk starts a new page (usePages). */
function pagesContent({ kind, id, sub, opts, s, book }) {
  if (kind === "song") {
    const base = resolveSong(id, s, sub && sub !== "all" ? sub : undefined);
    if (!base) return [{ id: "none", arts: [{ key: "none", el: <p>Song not found.</p> }] }];
    const list = songPrintList(base, opts.versions === "all" ? "all" : sub, opts);
    const arts = list.map((v) => ({ key: v.id, el: <SongArticle id={id} v={v} base={base} opts={opts} showVersion={list.length > 1 || !v.main} /> }));
    return list.length > 1 && opts.versionBreak ? arts.map((a, i) => ({ id: `v${i}`, arts: [a] })) : [{ id: "song", arts }];
  }
  if (kind === "exercise") return [{ id: "ex", arts: [{ key: id, el: <ExerciseSheet id={id} opts={opts} /> }] }];
  if (kind === "blank") return [{ id: "blank", arts: [{ key: "blank", el: <BlankSheet opts={opts} /> }] }];
  if (kind === "log") return [{ id: "log", arts: [{ key: "log", el: <LogSheet opts={opts} /> }] }];
  // book: the contents page, then the pieces (each on a new page, or straight after one another)
  const entries = bookEntries(book, s);
  const cover = { key: "toc", el: <BookCover book={book} opts={opts} entries={entries} /> };
  const pieces = entries.map(({ it }) => ({
    key: itemKey(it),
    el: it.kind === "exercise" ? <ExerciseSheet id={it.id} opts={opts} /> : <SongSheet id={it.id} versionId={it.v} opts={{ ...opts, versions: "one" }} />,
  }));
  return opts.bookBreak ? [{ id: "toc", arts: [cover] }, ...pieces.map((a, i) => ({ id: `p${i}`, arts: [a] }))] : [{ id: "book", arts: [cover, ...pieces] }];
}

// ---------------- page ----------------

// Where Back goes from a deep-linked printable: the song/exercise it prints, else the hub.
const printParent = (kind, id, sub) =>
  kind === "song" && id ? `song/${id}${sub && sub !== "all" ? `/${sub}` : ""}`
    : kind === "exercise" && id ? `exercise/${id}` : "print";

const PRINTABLES = [
  ["blank", "page", "Blank sargam sheet", "An empty taal grid (any taal) with a lyrics row — write your own compositions by hand."],
  ["blank-staff", "score", "Staff paper", "Empty staves for Western notation."],
  ["log", "calendar", "Weekly practice log", "Minutes, scales, exercise BPMs and pieces — a page for your stand."],
  ["book", "bookOpen", "Songbook / booklet", "Pick songs, versions and exercises, save named songbooks, print them as pages or a folded booklet with a cover."],
];

function PrintHub() {
  const [shelf] = useShelf();
  const books = shelf.books.filter((b) => b.items.length);
  return (
    <div className="page stack">
      <PageHead kicker="Print" title="Printables" sub="Any song or exercise prints from its own page (its Print button) — as pages or a folded booklet. Here: blank sheets, a practice log and your songbooks." onBack={() => goBack("songs")} />
      <div className="grid-auto stagger">
        {PRINTABLES.map(([k, icon, title, blurb]) => (
          <button key={k} className="card tap row print-tile" style={{ textAlign: "left", font: "inherit", color: "inherit", width: "100%" }}
            onClick={() => go(k === "blank-staff" ? "print/blank/staff" : `print/${k}`)}>
            <span className="pt-icon"><Icon name={icon} size={24} /></span>
            <span className="grow"><span className="card-name">{title}</span><br /><span className="small muted">{blurb}</span></span>
            <Icon name="right" size={16} />
          </button>
        ))}
      </div>
      {books.length > 0 && (
        <div className="stack-sm">
          <span className="field-label">Your songbooks</span>
          {books.map((b) => (
            <button key={b.id} className="card tap row print-tile" style={{ textAlign: "left", font: "inherit", color: "inherit", width: "100%" }} onClick={() => go(`print/book/${b.id}`)}>
              <span className="pt-icon"><Icon name="book" size={22} /></span>
              <span className="grow"><span className="card-name">{b.title || "Untitled booklet"}</span><br /><span className="small muted">{b.items.length} piece{b.items.length === 1 ? "" : "s"}{b.sub ? ` · ${b.sub}` : ""}</span></span>
              <Icon name="right" size={16} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function PrintPage({ kind, id, sub }) {
  const s = useStore();
  const [opts, setOpts] = useState(() => {
    const o = loadJson(OPTS_KEY, DEFAULTS);
    if (kind === "blank" && id === "staff") o.blankKind = "staff";
    return o;
  });
  const [shelf, setShelf] = useShelf(kind === "book" ? id : undefined);
  const set = (patch) => setOpts((o) => {
    const n = { ...o, ...patch };
    try { localStorage.setItem(OPTS_KEY, JSON.stringify(n)); } catch { /* blocked */ }
    return n;
  });
  const booklet = opts.layout === "booklet";
  const [fitRef, fitH] = useFitBelow({ key: `${booklet}-${kind}` });

  let [W, H] = opts.paper === "Custom" ? [opts.cw, opts.ch] : PAPERS[opts.paper] || PAPERS.A4;
  if (opts.orient === "landscape") [W, H] = [H, W];
  const M = opts.margin;

  // lines the learner chose to leave out (Pages + Booklet share them)
  const printKey = `${kind || ""}:${id || ""}:${kind === "song" ? (opts.versions === "all" ? "all" : sub || "") : ""}`;
  const [leftOut, setLeftOut] = useLeftOut(printKey);
  const hidden = useMemo(() => new Set(leftOut.map((x) => x.fp)), [leftOut]);
  const [picking, setPicking] = useState(false);
  const onPick = picking ? (x) => { if (!hidden.has(x.fp)) setLeftOut([...leftOut, x]); } : null;

  // Pages layout: real pages (the booklet's engine), so the preview's page breaks are the printout's
  const book0 = kind === "book" ? currentBook(shelf) : null;
  const chunks = kind && !booklet && !(book0 && !book0.items.length) ? pagesContent({ kind, id, sub, opts, s, book: book0 }) : [];
  const pv = usePages({ chunks, W, H, M, scale: opts.scale / 100, bw: opts.bw, sig: JSON.stringify([kind, id, sub, book0?.items, opts]), hidden, onPick });
  const mainRef = useRef(null);
  const box = useBox(mainRef, [booklet, kind]);
  // a capped panel (wide screens) zooms to its own height; elsewhere to the window
  const panelH = fitH ? box.h - 56 : (typeof window !== "undefined" ? window.innerHeight - 140 : 700);
  const z = previewZoom(opts.pvZoom, { w: box.w, h: panelH }, W, H, 32);

  useEffect(() => {
    document.body.classList.add("print-mode");
    return () => document.body.classList.remove("print-mode");
  }, []);

  if (!kind) return <PrintHub />;
  const song = kind === "song" ? resolveSong(id, s, sub && sub !== "all" ? sub : undefined) : null;
  const ex = kind === "exercise" ? exerciseById(id) : null;
  const book = kind === "book" ? currentBook(shelf) : null;
  const title = song ? song.title : ex ? ex.title : kind === "blank" ? (opts.blankKind === "staff" ? "Staff paper" : "Blank sargam sheet") : kind === "log" ? "Practice log" : kind === "book" ? (book.title || "Songbook") : "Print";
  const back = () => goBack(printParent(kind, id, sub));
  const single = song ? songItem(song) : ex ? { kind: "exercise", id: ex.id } : null;

  if (booklet) {
    const g = bookletGeometry(opts);
    const content = bookletContent({ kind, id, sub, opts, s, book, shelf, setShelf });
    const sig = JSON.stringify([kind, id, sub, book?.items, opts]);
    return (
      <div className="page detail stack print-page bk-mode">
        <style>{`@page { size: ${g.w}mm ${g.h}mm; margin: 0; }`}</style>
        <PageHead kicker="Print · booklet" title={title} sub="Fold-and-staple booklet: adjust, check the pages, then Print — or “Save as PDF”." onBack={back} />
        <div className="row wrap no-print" style={{ gap: 8 }}>
          <button className="btn primary" onClick={() => window.print()}><Icon name="print" size={16} /> Print / Save PDF</button>
          <span className="small muted">{g.label} landscape · scale 100% · margins None · {opts.bkOut === "both" ? "two-sided, flip on short edge" : opts.bkOut === "fronts" ? "fronts only (one-sided)" : "backs only (one-sided)"}.</span>
        </div>
        <BookletView kind={kind} content={content} opts={opts} set={set} sig={sig} hidden={hidden} onPick={opts.bkView === "book" ? null : onPick}
          pickBar={<PickToggle on={picking} setOn={setPicking} n={leftOut.length} disabledNote={picking && opts.bkView === "book" ? "Switch to Reading order or Print order, then tap a line." : ""} />}>
          {kind === "book" && <BookBuilder shelf={shelf} setShelf={setShelf} />}
          <Options kind={kind} opts={opts} set={set} song={song} />
          <LeftOut list={leftOut} setList={setLeftOut} />
          {single && <AddToBooklet item={single} shelf={shelf} setShelf={setShelf} />}
        </BookletView>
      </div>
    );
  }

  return (
    <div className="page detail stack print-page">
      <style>{`@page { size: ${W}mm ${H}mm; margin: ${M}mm; }`}</style>
      <PageHead kicker="Print" title={title} sub="Adjust, then Print — or choose “Save as PDF” in the print dialog." onBack={back} />
      <div className="row wrap no-print" style={{ gap: 8 }}>
        <button className="btn primary" onClick={() => window.print()}><Icon name="print" size={16} /> Print / Save PDF</button>
        <span className="small muted">{pv.count} page{pv.count === 1 ? "" : "s"} · in the print dialog: the same paper, Margins “Default”, Scale 100% or “Fit to page width” (both print it full size).</span>
      </div>
      <div className={`pg-cols no-print ${fitH ? "fit" : ""}`} ref={fitRef} style={fitH ? { "--fit-h": `${fitH}px` } : undefined}>
        <div className="pg-controls stack">
          {kind === "book" && <BookBuilder shelf={shelf} setShelf={setShelf} />}
          <Options kind={kind} opts={opts} set={set} song={song} />
          <LeftOut list={leftOut} setList={setLeftOut} />
          {single && <AddToBooklet item={single} shelf={shelf} setShelf={setShelf} />}
        </div>

        <div className="pg-main" ref={mainRef}>
          <div className="pv-bar">
            <ZoomBar zoom={opts.pvZoom} z={z} onChange={(v) => set({ pvZoom: v })} />
            <span className="small muted">{pv.count} page{pv.count === 1 ? "" : "s"} · {opts.paper === "Custom" ? `${W}×${H} mm` : opts.paper}</span>
            <PickToggle on={picking} setOn={setPicking} n={leftOut.length} />
          </div>
          {kind === "book" && !book.items.length ? <p className="small muted" style={{ padding: 16 }}>Tick some pieces in “Add pieces”.</p> : pv.preview(z)}
        </div>
      </div>
      {pv.print}
      {pv.measurer}
    </div>
  );
}
