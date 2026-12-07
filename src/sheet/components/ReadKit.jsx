// Teaching pieces for the Read-music chapters: point at a symbol and say what
// it is, in plain words. Used by chapter `blocks` (data/course.js):
//   AnnotatedStaff — a staff with numbered markers + a legend (tap to hear)
//   NoteValueChart — whole → sixteenth: beats, counting, sargam, matching rest
//   NoteAnatomy    — the parts of a note: head, stem, flag, beam, dot
//   StaffMap       — every line and space named
//   SymbolGrid     — "symbols in this chapter" as drawn cards
//   CompareTable   — sargam ↔ staff ↔ what you say

import React, { useMemo, useState } from "react";
import { useSound } from "../lib/useSound.js";
import { Staff, parseStaff } from "./Staff.jsx";
import { Seg } from "./ui.jsx";
import { staffLayout, CLEF_W, keySigList } from "../lib/staffText.js";
import { useWidth } from "./SongStaff.jsx";
import { getCtx, playMidi } from "../lib/audio.js";
import { midiToHz } from "../lib/notation.js";
import { majorSpelling, fingerMap, DEG_SW } from "../lib/fingerMap.js";
import "../styles/readkit.css";

const CIRCLED = "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮";

/** **bold** inside teaching text. */
export function rich(text) {
  return String(text ?? "").split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith("**") && part.endsWith("**") ? <b key={i}>{part.slice(2, -2)}</b> : part));
}

/** x (staff units) of a mark target: "clef" | "key" | "time" | item index | "bar:n" (n-th bar line, 1-based). */
function targetX(at, items, L, keySig) {
  const nSig = keySigList(keySig).length;
  if (at === "clef") return 30;
  if (at === "key") return CLEF_W - 6 + Math.max(0, nSig - 1) * 5.5 + 5;
  if (at === "time") return CLEF_W - 6 + nSig * 11 + 13;
  if (typeof at === "string" && at.startsWith("bar:")) {
    const n = +at.slice(4);
    let k = 0;
    for (let i = 0; i < items.length; i++) if (items[i].type === "bar" && ++k === n) return L.xs[i];
    return null;
  }
  return typeof at === "number" && L.xs[at] != null ? L.xs[at] + 5 : null;
}

/**
 * A staff with numbered pointers. marks: [{ at, label, text }] — at = "clef" | "key" |
 * "time" | note/rest item index (counting every item in `notes`, bar lines too) | "bar:n".
 */
export function AnnotatedStaff({ notes, keySig = "C", time, marks = [], names = false, sargam, count = false, caption }) {
  const [ref, boxW] = useWidth();
  const [active, setActive] = useState(-1);
  const items = useMemo(() => parseStaff(notes), [notes]);
  const L = useMemo(() => staffLayout(items, { keySig, time }), [items, keySig, time]);
  const zoom = Math.min(1.25, Math.max(0.6, (boxW - 18) / L.W)); // the paper box has 6px side padding + border
  const pins = useMemo(() => {
    let lastX = [-99, -99];
    return marks.map((m, i) => {
      const x = targetX(m.at, items, L, keySig);
      if (x == null) return null;
      const px = x * zoom;
      const row = px - lastX[0] >= 24 ? 0 : px - lastX[1] >= 24 ? 1 : 0;
      lastX[row] = px;
      return { ...m, i, px, row };
    }).filter(Boolean);
  }, [marks, items, L, zoom, keySig]);
  const rows = pins.some((p) => p.row === 1) ? 2 : 1;
  const pick = (p) => {
    setActive(p.i);
    const it = typeof p.at === "number" ? items[p.at] : null;
    if (it?.type === "note") playMidi(it.midi, 0.7);
  };
  return (
    <figure className="rk-ann" ref={ref}>
      <div className="rk-paper" data-drag-scroll>
        <div className="rk-canvas" style={{ width: L.W * zoom }}>
          <div className="rk-pins" style={{ height: rows * 24 + 4 }}>
            {pins.map((p) => (
              <button key={p.i} className={`rk-pin ${active === p.i ? "on" : ""}`} style={{ left: p.px, top: p.row * 24 }}
                onClick={() => pick(p)} aria-label={`${p.i + 1}: ${p.label}`}>
                {p.i + 1}
                <i style={{ height: (rows - p.row) * 24 - 14 }} />
              </button>
            ))}
          </div>
          <Staff items={items} keySig={keySig} time={time} names={names} sargam={sargam} count={count} zoom={zoom}
            highlight={(i) => pins.some((p) => p.i === active && p.at === i)}
            onNoteTap={(i, it) => playMidi(it.midi, 0.7)} />
        </div>
      </div>
      {caption && <figcaption className="rk-cap">{caption}</figcaption>}
      <ol className="rk-legend">
        {pins.map((p) => (
          <li key={p.i} className={active === p.i ? "on" : ""} onClick={() => pick(p)}>
            <span className="rk-num">{CIRCLED[p.i] || p.i + 1}</span>
            <span><b>{p.label}</b>{p.text ? <> — {rich(p.text)}</> : null}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

// ---------------- note values ----------------
const VALUES = [
  { id: "w", name: "Whole note", lasts: "4 beats", per: 1, say: "1 – 2 – 3 – 4 (hold)", sargam: "S – – –", show: "B4:w", rest: "r:w", restName: "whole rest (hangs under a line)" },
  { id: "h", name: "Half note", lasts: "2 beats", per: 2, say: "1 – 2", sargam: "S –", show: "B4:h", rest: "r:h", restName: "half rest (sits on a line)" },
  { id: "q", name: "Quarter note", lasts: "1 beat", per: 4, say: "1", sargam: "S", show: "B4:q", rest: "r:q", restName: "quarter rest" },
  { id: "e", name: "Eighth note", lasts: "½ beat — 2 in one beat", per: 8, say: "1 &", sargam: "[S R]", show: "B4:e B4:e", rest: "r:e", restName: "eighth rest" },
  { id: "s", name: "Sixteenth note", lasts: "¼ beat — 4 in one beat", per: 16, say: "1 e & a", sargam: "[S R G m]", show: "B4:s B4:s B4:s B4:s", rest: "r:s", restName: "sixteenth rest" },
];

/** One bar of `per` notes of a value, with a soft click on each beat (72 BPM), into sound group g. */
function playValue(g, per, midi = 69) {
  const c = getCtx();
  const spb = 60 / 72;
  const t0 = c.currentTime + 0.12;
  for (let b = 0; b < 4; b++) g.click(t0 + b * spb, b === 0 ? "sam" : "beat");
  const len = (4 * spb) / per;
  for (let k = 0; k < per; k++) g.voice(midiToHz(midi), t0 + k * len, len * 0.85, 0.2);
}

/** A bar drawn as 4 beat boxes, cut into `per` notes — the bar is always the same length. */
function BeatBar({ per }) {
  return (
    <div className="rk-beats" aria-hidden="true">
      {[0, 1, 2, 3].map((b) => <span key={b} className="rk-beat" />)}
      <div className="rk-notes">{Array.from({ length: per }, (_, k) => <i key={k} />)}</div>
    </div>
  );
}

export function NoteValueChart({ rests = true }) {
  const snd = useSound(); // tapping another row replaces the bar still playing
  return (
    <div className="rk-values">
      <div className="rk-values-head small muted">One bar of 4/4 is always <b>4 beats</b> long. Shorter notes just fit more notes into it. Tap a row to hear one bar.</div>
      {VALUES.map((v) => (
        <button key={v.id} className="rk-value" onClick={() => playValue(snd.fresh(), v.per)}>
          <span className="rk-v-sym"><Staff notes={v.show} clef={false} zoom={1.3} /></span>
          <span className="rk-v-main">
            <b>{v.name}</b>
            <span className="rk-v-lasts">{v.lasts}</span>
            <BeatBar per={v.per} />
          </span>
          <span className="rk-v-facts">
            <span><small>you say</small> {v.say}</span>
            <span><small>in sargam</small> <code>{v.sargam}</code></span>
          </span>
          {rests && <span className="rk-v-rest" title={v.restName}><span><Staff notes={v.rest} clef={false} zoom={1.1} /></span><small>{v.restName}</small></span>}
        </button>
      ))}
    </div>
  );
}

// ---------------- anatomy of a note ----------------
function Head({ cx, cy, open }) {
  return <ellipse cx={cx} cy={cy} rx="9" ry="6.4" transform={`rotate(-22 ${cx} ${cy})`} fill={open ? "var(--card)" : "currentColor"} stroke="currentColor" strokeWidth={open ? 2.4 : 0} />;
}
const Label = ({ x, y, tx, ty, children, anchor = "start" }) => (
  <g className="rk-lbl">
    <line x1={x} y1={y} x2={tx} y2={ty} />
    <circle cx={x} cy={y} r="2.2" />
    <text x={tx + (anchor === "end" ? -4 : 4)} y={ty + 4} textAnchor={anchor}>{children}</text>
  </g>
);

const Stem = ({ x, y1 = 112, y2 = 44 }) => <line x1={x} y1={y1} x2={x} y2={y2} strokeWidth="2.4" stroke="currentColor" />;
const FIGS = [
  {
    title: "Quarter note", sub: "1 beat",
    draw: (<><g className="rk-ink"><Head cx={56} cy={116} /><Stem x={64.5} /></g>
      <Label x={50} y={120} tx={70} ty={140}>note head</Label>
      <Label x={64.5} y={62} tx={80} ty={52}>stem</Label></>),
  },
  {
    title: "Eighth note", sub: "½ beat",
    draw: (<><g className="rk-ink"><Head cx={56} cy={116} /><Stem x={64.5} />
      <path d="M64.5 44 c 4 14 20 18 20 36 c 0 8 -3 14 -6 18 c 3 -9 2 -22 -14 -30" fill="currentColor" /></g>
      <Label x={80} y={74} tx={98} ty={60}>flag</Label></>),
  },
  {
    title: "Two eighths", sub: "together = 1 beat",
    draw: (<><g className="rk-ink"><Head cx={40} cy={116} /><Head cx={96} cy={116} /><Stem x={48.5} /><Stem x={104.5} />
      <rect x={47} y={42} width={59} height={8} fill="currentColor" /></g>
      <Label x={76} y={46} tx={60} ty={24}>beam</Label></>),
  },
  {
    title: "Dotted half note", sub: "2 + 1 = 3 beats",
    draw: (<><g className="rk-ink"><Head cx={52} cy={116} open /><Stem x={60.5} /><circle cx={76} cy={114} r="3.6" fill="currentColor" /></g>
      <Label x={46} y={120} tx={22} ty={146}>hollow head</Label>
      <Label x={76} y={114} tx={92} ty={92}>dot</Label></>),
  },
];

export function NoteAnatomy() {
  return (
    <figure className="rk-anat">
      <div className="rk-anat-grid">
        {FIGS.map((f) => (
          <div key={f.title} className="rk-anat-fig">
            <svg viewBox="0 0 150 156" role="img" aria-label={`${f.title}: ${f.sub}`}>{f.draw}</svg>
            <div className="rk-anat-t"><b>{f.title}</b><span>{f.sub}</span></div>
          </div>
        ))}
      </div>
      <figcaption className="rk-cap">
        <b>Filled head</b> = 1 beat or less · <b>hollow head</b> = 2 beats or more · each <b>flag or beam</b> halves the length · a <b>dot</b> adds half again.
      </figcaption>
    </figure>
  );
}

// ---------------- the staff, every line and space named ----------------
const MAP = ["E4", "F4", "G4", "A4", "B4", "C5", "D5", "E5", "F5"];
export function StaffMap({ sargam }) {
  const notes = MAP.map((n) => `${n}:q`).join(" ");
  const isLine = (i) => i % 2 === 0;
  const [ref, boxW] = useWidth();
  const natural = useMemo(() => staffLayout(parseStaff(notes), {}).W, [notes]);
  const zoom = Math.min(1.3, Math.max(0.6, (boxW - 16) / natural));
  return (
    <figure className="rk-map" ref={ref}>
      <div className="rk-paper" data-drag-scroll>
        <Staff notes={notes} names={!sargam} sargam={sargam} zoom={zoom}
          noteStyle={(i, it) => (it.type === "note" ? { color: isLine(i) ? "var(--rk-line)" : "var(--rk-space)" } : null)}
          onNoteTap={(i, it) => playMidi(it.midi, 0.7)} />
      </div>
      <figcaption className="rk-cap">
        <span className="rk-key line">● on a line</span> E G B D F — “<b>E</b>very <b>G</b>ood <b>B</b>oy <b>D</b>eserves <b>F</b>ruit”
        <br />
        <span className="rk-key space">● in a space</span> F A C E — the spaces spell <b>FACE</b>
        <br />Going up one step (line → space → line) is always the next letter. Tap a note to hear it.
      </figcaption>
    </figure>
  );
}

// ---------------- symbols as cards ----------------
/** items: [{ show: staff string, glyph?: text, name, meaning, say? }] */
export function SymbolGrid({ items, title = "Symbols in this chapter" }) {
  return (
    <div className="rk-symbols">
      <div className="kicker">{title}</div>
      <div className="rk-sym-grid">
        {items.map((s, i) => (
          <div key={i} className="rk-sym">
            <div className="rk-sym-draw">
              {s.show ? <Staff notes={s.show} clef={!!s.clef} keySig={s.key || "C"} time={s.time} zoom={0.95} /> : <span className="rk-glyph">{s.glyph}</span>}
            </div>
            <div className="rk-sym-name">{s.name}</div>
            <div className="rk-sym-mean">{s.meaning}</div>
            {s.say && <div className="rk-sym-say"><small>say</small> {s.say}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------- sargam ↔ staff ↔ counting ----------------
/** rows: [{ sargam, staff, say, note? }] */
export function CompareTable({ rows, keySig = "D", clef = false, time, head = ["Sargam (what you know)", "On the staff", "You say"] }) {
  return (
    <div className="rk-compare">
      <div className="rk-cmp-head">{head.map((h) => <span key={h}>{h}</span>)}</div>
      {rows.map((r, i) => (
        <div key={i} className="rk-cmp-row">
          <code className="rk-cmp-sargam">{r.sargam}</code>
          <span className="rk-cmp-staff"><Staff notes={r.staff} clef={clef} keySig={clef ? keySig : "C"} meter={r.time || time} zoom={0.9} onNoteTap={(k, it) => playMidi(it.midi, 0.6)} /></span>
          <span className="rk-cmp-say">{r.say}{r.note && <small>{r.note}</small>}</span>
        </div>
      ))}
    </div>
  );
}

// ---------------- fingerboard: where each finger goes in a key ----------------
export function FingerboardChart({ keySig: initial = "D", keys, sargam = true }) {
  const [keySig, setKey] = useState(initial);
  const strings = useMemo(() => fingerMap(keySig), [keySig]);
  const tonic = majorSpelling(keySig)[0];
  const X0 = 46, DX = 82, Y0 = 74, ROW = 32;
  const W = X0 + DX * 3 + 64, H = Y0 + ROW * 7 + 26;
  return (
    <figure className="rk-fb">
      {keys?.length > 1 && (
        <div className="rk-fb-keys">
          <span className="small muted">Key:</span>
          <Seg value={keySig} onChange={setKey} options={keys.map((k) => [k, `${k.replace("b", "♭").replace("#", "♯")} major`])} />
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Fingers in ${keySig} major, first position`}>
        <rect x={X0 - 18} y={Y0 - 4} width={DX * 3 + 36} height={ROW * 7 + 18} rx="10" className="rk-fb-board" />
        <rect x={X0 - 18} y={Y0 - 8} width={DX * 3 + 36} height="6" rx="2" className="rk-fb-nut" />
        <text x={4} y={Y0 - 26} className="rk-fb-side">open</text>
        {strings.map((st, si) => {
          const x = X0 + si * DX;
          return (
            <g key={st.name}>
              <text x={x} y={20} textAnchor="middle" className="rk-fb-str">{st.name}</text>
              <line x1={x} x2={x} y1={Y0 - 4} y2={Y0 + ROW * 7 + 14} className="rk-fb-line" strokeWidth={2.6 - si * 0.45} />
              {st.fingers.slice(1).map((fg, k) => {
                const prev = st.fingers[k];
                if (!prev || prev.f === 0 || prev.extra || fg.extra || fg.semis - prev.semis !== 1) return null;
                const y1 = Y0 + prev.semis * ROW, y2 = Y0 + fg.semis * ROW;
                return <rect key={`t${k}`} x={x - 15} y={y1 - 15} width="30" height={y2 - y1 + 30} rx="15" className="rk-fb-touch" />;
              })}
              {st.fingers.map((fg) => {
                const y = fg.f === 0 ? Y0 - 30 : Y0 + fg.semis * ROW;
                const label = `${fg.note.letter}${fg.note.acc}`;
                return (
                  <g key={fg.f} className="rk-fb-dot" onClick={() => playMidi(fg.midi, 0.7)}>
                    <circle cx={x} cy={y} r="12" className={fg.f === 0 ? "open" : fg.extra ? "extra" : ""} />
                    <text x={x} y={y + 4.5} textAnchor="middle" className="rk-fb-num">{fg.f}</text>
                    <text x={x + 17} y={y + (sargam ? 0 : 4)} className="rk-fb-name">{label}</text>
                    {sargam && <text x={x + 17} y={y + 12} className="rk-fb-sw">{DEG_SW[fg.note.deg]}</text>}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      <figcaption className="rk-cap">
        <b>{keySig.replace("b", "♭").replace("#", "♯")} major</b>, 1st position. Circles = <b>finger numbers</b> (0 = open string), with the letter
        {sargam ? <> and the swara (<b>Sa = {tonic.letter}{tonic.acc}</b>)</> : null}. <span className="rk-fb-key">Shaded pairs</span> = the two fingers <b>touch</b> — a half step. {strings.some((st) => st.fingers.some((f) => f.extra)) ? <>A <b>dashed</b> circle is a <b>low 1st finger</b> reaching back. </> : null}
Tap a circle to hear it.
      </figcaption>
    </figure>
  );
}

// ---------------- circle of fifths ----------------
const CIRCLE = [
  ["C", "A", 0, ""], ["G", "E", 1, "♯"], ["D", "B", 2, "♯"], ["A", "F#", 3, "♯"], ["E", "C#", 4, "♯"], ["B", "G#", 5, "♯"],
  ["F#", "D#", 6, "♯"], ["Db", "Bb", 5, "♭"], ["Ab", "F", 4, "♭"], ["Eb", "C", 3, "♭"], ["Bb", "G", 2, "♭"], ["F", "D", 1, "♭"],
];
const EASY = new Set(["C", "G", "D", "A", "F", "Bb"]);
const pretty = (k) => k.replace("#", "♯").replace(/^([A-G])b/, "$1♭");

export function CircleOfFifths({ initial = "D" }) {
  const [sel, setSel] = useState(initial);
  const S = 320, C = S / 2, R1 = 128, R2 = 86;
  const row = CIRCLE.find((x) => x[0] === sel) || CIRCLE[2];
  const sig = keySigList(row[0]);
  const tonic = majorSpelling(row[0])[0];
  return (
    <figure className="rk-circle">
      <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label="Circle of fifths: major keys outside, relative minors inside">
        <circle cx={C} cy={C} r={R1 + 24} className="rk-c-ring" />
        <circle cx={C} cy={C} r={R2 - 22} className="rk-c-hole" />
        <text x={C} y={C - 6} textAnchor="middle" className="rk-c-mid">5th up</text>
        <text x={C} y={C + 10} textAnchor="middle" className="rk-c-mid">→ +1 ♯</text>
        {CIRCLE.map(([maj, min, n, acc], i) => {
          const a = ((-90 + i * 30) * Math.PI) / 180;
          const on = maj === sel;
          return (
            <g key={maj} className={`rk-c-key ${on ? "on" : ""} ${EASY.has(maj) ? "easy" : ""}`} onClick={() => setSel(maj)} role="button" aria-label={`${pretty(maj)} major, ${pretty(min)} minor`}>
              <circle cx={C + R1 * Math.cos(a)} cy={C + R1 * Math.sin(a)} r="21" />
              <text x={C + R1 * Math.cos(a)} y={C + R1 * Math.sin(a) + 2} textAnchor="middle" className="rk-c-maj">{pretty(maj)}</text>
              <text x={C + R1 * Math.cos(a)} y={C + R1 * Math.sin(a) + 14} textAnchor="middle" className="rk-c-n">{n ? `${n}${acc}` : "–"}</text>
              <circle cx={C + R2 * Math.cos(a)} cy={C + R2 * Math.sin(a)} r="15" className="min" />
              <text x={C + R2 * Math.cos(a)} y={C + R2 * Math.sin(a) + 4} textAnchor="middle" className="rk-c-min">{pretty(min).toLowerCase()}</text>
            </g>
          );
        })}
      </svg>
      <div className="rk-c-info">
        <div className="rk-c-title"><b>{pretty(row[0])} major</b> · its relative minor is <b>{pretty(row[1])} minor</b></div>
        <div className="small muted">{row[2] ? `${row[2]} ${row[3] === "♯" ? "sharp" : "flat"}${row[2] > 1 ? "s" : ""}: ${sig.map((x) => `${x.letter}${x.acc === "#" ? "♯" : "♭"}`).join(" ")}` : "No sharps or flats"} · Sa = {tonic.letter}{tonic.acc}{EASY.has(row[0]) ? " · comfortable on the violin" : ""}</div>
        <div className="rk-paper"><Staff notes={`${tonic.letter}${tonic.acc === "♯" ? "#" : tonic.acc === "♭" ? "b" : ""}4:w`} keySig={row[0]} zoom={1} /></div>
      </div>
      <figcaption className="rk-cap">
        Outer ring = <b>major</b> keys, inner ring = their <b>relative minor</b> (same sharps or flats). Each step <b>clockwise</b> is a 5th higher — Sa to Pa — and adds <b>one sharp</b>; anticlockwise adds <b>one flat</b>. <span className="rk-c-easy">Ringed</span> keys sit comfortably on the violin. Tap any key.
      </figcaption>
    </figure>
  );
}
