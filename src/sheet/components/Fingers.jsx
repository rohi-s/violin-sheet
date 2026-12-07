import React, { useMemo } from "react";
import { useStore } from "../lib/store.js";
import { toEvents, nameToMidi, swaraMidi, swaraToWestern, midiToName, SWARA_LONG } from "../lib/notation.js";
import { openStrings, fingerFor } from "../lib/fingering.js";
import "../styles/trainers.css";

const W = 340;
const X0 = 44;     // nut
const DX = 36;     // one half-step (first position, evenly spaced for clarity)
const Y0 = 20;
const DY = 21;
const TAPES = [2, 4, 5]; // common beginner tape spots: 1st finger, 2nd (high), 3rd

const xFor = (semis) => (semis === 0 ? X0 - 18 : X0 + semis * DX - DX / 2);

/**
 * Compact horizontal fingerboard that follows playback: the sounding note
 * lights up with its finger number; the next note is shown as a ghost ring.
 */
export function FollowBoard({ parsed, saName, active }) {
  const s = useStore();
  const tuning = s.settings.tuning;
  const saMidi = useMemo(() => { try { return nameToMidi(saName); } catch { return 62; } }, [saName]);
  const events = useMemo(() => (parsed.error ? [] : toEvents(parsed.flat).events), [parsed]);
  const strings = openStrings(tuning, saMidi);
  const idx = active ? events.findIndex((e) => e.cells[0] === active.head) : -1;
  const cur = idx >= 0 ? events[idx] : null;
  const next = idx >= 0 ? events[idx + 1] : events[0];
  const place = (ev) => {
    if (!ev) return null;
    const midi = swaraMidi(ev.idx, ev.oct, saMidi);
    return { midi, ev, f: fingerFor(midi, tuning, saMidi) };
  };
  const c = place(cur);
  const n = place(next);
  const H = Y0 + DY * 3 + 26;
  const yFor = (str) => Y0 + (3 - str) * DY; // highest string on top, like a tab

  const dot = (p, ghost) => {
    if (!p?.f) return null;
    const { f } = p;
    const cx = f.shift ? W - 16 : xFor(f.semis);
    const cy = yFor(f.string);
    if (ghost) return <circle cx={cx} cy={cy} r="10" fill="none" stroke="var(--accent)" strokeDasharray="3 3" strokeWidth="1.6" opacity="0.8" />;
    return (
      <g key={`${idx}`} className="fb-follow-dot">
        <circle cx={cx} cy={cy} r="12" fill="var(--accent)" />
        <text x={cx} y={cy + 4.5} textAnchor="middle" fontSize="12.5" fontWeight="900" fill="var(--accent-ink)">{f.shift ? "↑" : f.finger}</text>
      </g>
    );
  };

  const label = c
    ? c.f
      ? `${midiToName(strings[c.f.string]).replace(/-?\d+$/, "").replace("#", "♯")} string · ${c.f.text}`
      : "below the lowest string — not playable"
    : "Press play — the sounding note lights up here";
  const swara = c ? `${SWARA_LONG[c.ev.idx]}${c.ev.oct > 0 ? " (taar)" : c.ev.oct < 0 ? " (mandra)" : ""} · ${swaraToWestern(c.ev.idx, c.ev.oct, saName)}` : "";

  return (
    <div className="follow-board">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 460, display: "block", margin: "0 auto" }}>
        <rect x={X0 - 2} y={Y0 - 10} width={W - X0 - 4} height={DY * 3 + 20} rx="8" fill="#1c1917" />
        <rect x={X0 - 4} y={Y0 - 12} width="5" height={DY * 3 + 24} rx="2" fill="#e7e5e4" />
        {[1, 2, 3, 4, 5, 6, 7].map((k) => (
          <line key={k} x1={X0 + k * DX} x2={X0 + k * DX} y1={Y0 - 8} y2={Y0 + DY * 3 + 8} stroke="#3f3a36" strokeDasharray="2 4" />
        ))}
        {TAPES.map((k) => (
          <rect key={k} x={xFor(k) - 2} y={Y0 - 10} width="4" height={DY * 3 + 20} fill="#f5f5f4" opacity="0.13" />
        ))}
        {strings.map((m, i) => (
          <g key={i}>
            <line x1={X0} x2={W - 6} y1={yFor(i)} y2={yFor(i)} stroke="#d6d3d1" strokeWidth={0.9 + (3 - i) * 0.45} />
            <text x={10} y={yFor(i) + 4} fontSize="11" fontWeight="800" fill="var(--ink-2)">{midiToName(m).replace(/-?\d+$/, "")}</text>
          </g>
        ))}
        {[0, 1, 2, 3, 4].map((f) => {
          const semis = [0, 2, 4, 5, 7][f];
          return <text key={f} x={xFor(semis)} y={H - 4} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="var(--muted)">{f === 0 ? "open" : f}</text>;
        })}
        {dot(n, true)}
        {dot(c, false)}
      </svg>
      <div className="fb-caption">
        <strong>{label}</strong>
        {swara && <span className="muted"> · {swara}</span>}
      </div>
    </div>
  );
}
