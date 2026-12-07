import React, { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "../lib/store.js";
import { go } from "../lib/session.js";
import { useRecordings } from "../lib/recordings.js";
import { ALL_LESSONS, AWAY_LESSONS } from "../data/lessons.js";
import { EXERCISES } from "../data/exercises.js";
import { SONGS, FILM_SONGS } from "../data/songs.js";
import { COURSE, chapterText } from "../data/course.js";
import { RAAGS, GLOSSARY } from "../data/reference.js";
import { TAALS, TAAL_IDS } from "../../audio/taals.js";
import { Icon } from "./ui.jsx";
import { VISUAL_META as VISUALS } from "../data/visuals.js";
import { TRAINERS } from "../data/trainers.js";

/** The icon in front of a search hit, by its kind. */
const KIND_ICONS = {
  "Lesson": "path", "Lesson · no violin": "headphones", "Visual lesson": "film", "Trainer": "sparkle", "Tool": "tools",
  "Read music": "score", "Exercise": "target", "Song": "music", "Raag": "moon", "Taal": "drum", "Print": "print",
  "Glossary": "book", "Photo": "image", "Video": "video", "Recording": "mic",
};

function buildIndex(s, recs) {
  return [
    ...[...ALL_LESSONS, ...AWAY_LESSONS].map((l) => ({ kind: l.noViolin ? "Lesson · no violin" : "Lesson", title: l.title, sub: `${l.levelTitle} · ${l.goal}`, text: `${l.steps.join(" ")} ${l.tip || ""}${l.noViolin ? " no violin without violin away off" : ""}`, to: `lesson/${l.id}` })),
    ...VISUALS.map((v) => ({ kind: "Visual lesson", title: v.title, sub: v.blurb, text: (v.steps || []).map((st) => `${st.title} ${st.text}`).join(" "), to: `visual/${v.id}` })),
    ...TRAINERS.map((t) => ({ kind: "Trainer", title: t.title, sub: t.blurb, text: ["swara", "intervals", "notes", "sight"].includes(t.id) ? "ear training play it on the violin mic hear it play it fingerboard" : "", to: `train/${t.id}` })),
    { kind: "Tool", title: "Live tuner", sub: "The note you're playing, its swara, and how many cents off — from this device or your phone's mic", text: "tuner tune pitch cents mic intonation", to: "tools/tuning" },
    { kind: "Tool", title: "Lend the phone's mic", sub: "Practise from the computer while the phone listens to your violin", text: "phone mic microphone link computer laptop listen", to: "mic" },
    ...COURSE.map((c) => ({ kind: "Read music", title: c.title, sub: (c.intro || c.body?.[0] || "").replace(/\*\*/g, ""), text: chapterText(c), to: `read/${c.id}` })),
    ...EXERCISES.map((e) => ({ kind: "Exercise", title: e.title, sub: e.desc, text: `${e.level} ${e.focus.join(" ")} ${(e.how || []).join(" ")}`, to: `exercise/${e.id}` })),
    ...[...SONGS, ...FILM_SONGS, ...s.customSongs].map((x) => ({ kind: "Song", title: x.title, sub: `${x.composer} · ${x.category}`, text: `${x.raag || ""} ${x.about || ""} ${x.key || ""}`, to: `song/${x.id}` })),
    ...RAAGS.map((r) => ({ kind: "Raag", title: `Raag ${r.name}`, sub: `${r.thaat} · ${r.time}`, text: `${r.mood} ${r.notes}`, to: "tools/raags" })),
    ...TAAL_IDS.map((id) => ({ kind: "Taal", title: TAALS[id].name, sub: `${TAALS[id].matras} matras`, text: "", to: "tools/taals" })),
    ...[["print/blank", "Blank sargam sheet", "Print an empty taal grid to write notation by hand"], ["print/blank/staff", "Staff paper", "Print empty staves"], ["print/log", "Practice log", "Print a weekly practice log"], ["print/book", "Songbook", "Print several songs with a contents page"]]
      .map(([to, title, sub]) => ({ kind: "Print", title, sub, text: "print pdf a4 paper manuscript", to })),
    ...GLOSSARY.map(([t, d]) => ({ kind: "Glossary", title: t, sub: d, text: "", to: "tools/glossary" })),
    ...recs.map((r) => ({ kind: r.kind === "photo" ? "Photo" : r.kind === "video" ? "Video" : "Recording", title: r.title, sub: new Date(r.createdAt).toLocaleString(), text: `${r.notes || ""} ${r.linkedTitle || ""} ${r.tag || ""}`, to: r.kind === "photo" ? "library/photos" : "library/takes" })),
  ];
}

export function SearchPanel({ onClose }) {
  const s = useStore();
  const { list: recs } = useRecordings();
  const [q, setQ] = useState("");
  const input = useRef(null);
  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const index = useMemo(() => buildIndex(s, recs), [s, recs]);
  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return index
      .map((it) => {
        const title = it.title.toLowerCase();
        const hay = `${title} ${it.sub} ${it.text}`.toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return null;
        const score = terms.reduce((a, t) => a + (title.startsWith(t) ? 6 : title.includes(t) ? 3 : 1), 0);
        return { ...it, score };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, 40);
  }, [q, index]);

  return (
    <div className="search-panel">
      <div className="inner stack">
        <div className="row">
          <div className="grow" style={{ position: "relative" }}>
            <input ref={input} type="search" placeholder="Search lessons, exercises, songs, raags…" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 40 }} />
            <span style={{ position: "absolute", left: 12, top: 11, color: "var(--muted)" }}><Icon name="search" size={18} /></span>
          </div>
          <button className="btn ghost small" onClick={onClose}>Close</button>
        </div>
        {!q && <div className="small muted">Try "vibrato", "yaman", "teentaal", "bow hold" or "minuet".</div>}
        {q && results.length === 0 && <div className="small muted">Nothing found for "{q}".</div>}
        <div className="stack-sm stagger">
          {results.map((r, i) => (
            <button type="button" key={i} className="card tap" onClick={() => { go(r.to); onClose(); }} style={{ padding: 12, width: "100%", textAlign: "left", font: "inherit", color: "inherit" }}>
              <div className="search-hit">
                <span className="sh-icon"><Icon name={KIND_ICONS[r.kind] || "search"} size={17} /></span>
                <div className="grow">
                  <div className="kicker">{r.kind}</div>
                  <div className="card-name" style={{ marginTop: 2 }}>{r.title}</div>
                  <div className="small muted" style={{ marginTop: 2, display: "-webkit-box", WebkitLineClamp: 1, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{r.sub}</div>
                </div>
                <Icon name="right" size={16} />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
