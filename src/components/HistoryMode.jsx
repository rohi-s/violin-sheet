import React, { useMemo, useState } from "react";
import { loadHistory, deleteSession, clearHistory } from "../analysis/history";
import { TAALS } from "../audio/taals";

const SERIES = "var(--series)";
const GRID = "var(--grid)";
const AXIS = "var(--axis)";
const MUTED = "var(--muted)";
const SURFACE = "#020617";

const fmtDate = (ts) => new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const fmtTime = (ts) => new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const fmtDur = (s) => (s >= 90 ? `${Math.round(s / 60)}m` : `${Math.round(s)}s`);
const dayKey = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const dayLabel = (key) => {
  const today = dayKey(Date.now());
  const yest = dayKey(Date.now() - 86400000);
  if (key === today) return "Today";
  if (key === yest) return "Yesterday";
  return new Date(key + "T12:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
};

// One metric over sessions: 2px line + dots with a surface ring, 0–100% scale.
function TrendChart({ title, points }) {
  const [tip, setTip] = useState(null);
  if (points.length < 2) return null;
  const W = 720, H = 180, L = 40, R = 16, T = 18, B = 26;
  const x = (i) => L + (i / (points.length - 1)) * (W - L - R);
  const y = (v) => T + ((100 - v) / 100) * (H - T - B);
  const labelEvery = Math.max(1, Math.ceil(points.length / 6));

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} onMouseLeave={() => setTip(null)}>
        <text x={L} y={11} fontSize="10" fill={MUTED}>{title}</text>
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === 0 ? AXIS : GRID} strokeWidth="1" />
            <text x={L - 6} y={y(v) + 3} fontSize="10" fill={MUTED} textAnchor="end">{v}%</text>
          </g>
        ))}
        {points.map((p, i) =>
          i % labelEvery === 0 || i === points.length - 1 ? (
            <text key={i} x={x(i)} y={H - 8} fontSize="10" fill={MUTED} textAnchor="middle">{fmtDate(p.ts)}</text>
          ) : null
        )}
        <polyline
          points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")}
          fill="none" stroke={SERIES} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
        />
        {points.map((p, i) => (
          <circle
            key={i} cx={x(i)} cy={y(p.value)} r="4.5" fill={SERIES} stroke={SURFACE} strokeWidth="2"
            onMouseMove={(e) => {
              const r = e.currentTarget.closest(".chart-wrap").getBoundingClientRect();
              setTip({ x: e.clientX - r.left, y: e.clientY - r.top, text: `${fmtDate(p.ts)} ${fmtTime(p.ts)} · ${p.value.toFixed(0)}%\n${p.label}` });
            }}
            onMouseLeave={() => setTip(null)}
          />
        ))}
      </svg>
      {tip && <div className="tooltip" style={{ left: tip.x, top: tip.y }}>{tip.text}</div>}
    </div>
  );
}

// GitHub-style streak calendar of the last ~16 weeks, intensity = minutes practiced.
function StreakCalendar({ minutesByDay }) {
  const WEEKS = 16;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  // Grid ends on today's column; rows are weekdays (Mon top).
  const cells = [];
  const todayDow = (today.getDay() + 6) % 7; // Mon=0
  const totalDays = (WEEKS - 1) * 7 + todayDow + 1;
  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const key = dayKey(d.getTime());
    cells.push({ key, min: minutesByDay.get(key) || 0 });
  }
  const level = (m) => (m <= 0 ? 0 : m < 5 ? 1 : m < 15 ? 2 : m < 30 ? 3 : 4);

  // current streak: today (or yesterday grace) backwards
  let streak = 0;
  let cursor = minutesByDay.has(dayKey(Date.now())) ? Date.now() : Date.now() - 86400000;
  while (minutesByDay.has(dayKey(cursor))) { streak++; cursor -= 86400000; }

  return (
    <div>
      <div className="streak-row">
        <span className="section-title">🔥 {streak}-day streak</span>
        <span className="hint">{WEEKS} weeks · square = one day</span>
      </div>
      <div className="cal-grid" style={{ gridTemplateRows: "repeat(7, 12px)" }}>
        {cells.map((c) => (
          <div key={c.key} className={`cal-cell lv${level(c.min)}`} title={`${dayLabel(c.key)}: ${Math.round(c.min)} min`} />
        ))}
      </div>
    </div>
  );
}

export default function HistoryMode() {
  const [history, setHistory] = useState(loadHistory);
  const [confirmClear, setConfirmClear] = useState(false);

  const { days, minutesByDay, taalPoints, surPoints } = useMemo(() => {
    const byDay = new Map();
    const minutes = new Map();
    for (const e of history) {
      const k = dayKey(e.ts);
      if (!byDay.has(k)) byDay.set(k, []);
      byDay.get(k).push(e);
      minutes.set(k, (minutes.get(k) || 0) + (e.durationSec || 0) / 60);
    }
    const days = [...byDay.entries()]
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .map(([key, sessions]) => {
        const taalVals = sessions.filter((s) => s.stats?.steadyPct !== undefined).map((s) => s.stats.steadyPct);
        const surVals = sessions.filter((s) => s.stats?.surInTunePct != null).map((s) => s.stats.surInTunePct);
        return {
          key,
          sessions: [...sessions].sort((a, b) => b.ts - a.ts),
          totalMin: minutes.get(key) || 0,
          avgTaal: taalVals.length ? taalVals.reduce((a, b) => a + b, 0) / taalVals.length : null,
          avgSur: surVals.length ? surVals.reduce((a, b) => a + b, 0) / surVals.length : null,
        };
      });
    const taalPoints = history
      .filter((e) => e.stats?.steadyPct !== undefined && e.stats?.intervals >= 4)
      .map((e) => ({
        ts: e.ts,
        value: e.stats.steadyPct,
        label: `${e.kind === "clip" ? e.clipName : TAALS[e.taalId]?.name || e.taalId} · ${e.bpm} BPM${e.laya > 1 ? ` ×${e.laya}` : ""}`,
      }));
    const surPoints = history
      .filter((e) => e.stats?.surInTunePct != null)
      .map((e) => ({ ts: e.ts, value: e.stats.surInTunePct, label: e.kind === "clip" ? e.clipName : `live · ${e.bpm} BPM` }));
    return { days, minutesByDay: minutes, taalPoints, surPoints };
  }, [history]);

  return (
    <div className="card">
      <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span>Practice history</span>
        {history.length > 0 && (
          confirmClear ? (
            <span className="chips">
              <button className="chip danger" onClick={() => { setHistory(clearHistory()); setConfirmClear(false); }}>
                confirm clear all
              </button>
              <button className="chip" onClick={() => setConfirmClear(false)}>keep</button>
            </span>
          ) : (
            <button className="chip" onClick={() => setConfirmClear(true)}>clear all</button>
          )
        )}
      </div>

      {history.length === 0 ? (
        <div className="hint">
          No sessions yet. Finish a live practice (a few intervals at least) or analyze a recording,
          and it lands here — with daily accuracy trends and a streak calendar.
        </div>
      ) : (
        <>
          <StreakCalendar minutesByDay={minutesByDay} />
          <TrendChart title="taal accuracy — % of intervals within ±6%" points={taalPoints} />
          <TrendChart title="sur accuracy — % of time within ±20¢" points={surPoints} />

          {days.map((d) => (
            <details key={d.key} className="day-group" open={d.key === dayKey(Date.now())}>
              <summary>
                <span className="day-label">{dayLabel(d.key)}</span>
                <span className="day-meta">
                  {d.sessions.length} session{d.sessions.length === 1 ? "" : "s"} · {Math.round(d.totalMin)} min
                  {d.avgTaal != null && ` · taal ${d.avgTaal.toFixed(0)}%`}
                  {d.avgSur != null && ` · sur ${d.avgSur.toFixed(0)}%`}
                </span>
              </summary>
              <table>
                <thead>
                  <tr><th>when</th><th>what</th><th>taal</th><th>sur</th><th>length</th><th></th></tr>
                </thead>
                <tbody>
                  {d.sessions.map((e) => (
                    <tr key={e.id}>
                      <td>{fmtTime(e.ts)}</td>
                      <td>
                        {e.kind === "clip" ? `📼 ${e.clipName}` : `🎻 ${TAALS[e.taalId]?.name || e.taalId}`}
                        {" · "}{e.bpm} BPM{e.laya > 1 ? ` ×${e.laya}` : ""}
                        {e.stats?.exercise ? ` · ex ✓${e.stats.exercise.correct}/✗${e.stats.exercise.wrong}` : ""}
                      </td>
                      <td>{e.stats?.steadyPct !== undefined ? `${e.stats.steadyPct.toFixed(0)}%` : "—"}</td>
                      <td>{e.stats?.surInTunePct != null ? `${e.stats.surInTunePct.toFixed(0)}%` : "—"}</td>
                      <td>{fmtDur(e.durationSec || 0)}</td>
                      <td>
                        <button className="chip" style={{ padding: "2px 8px" }} onClick={() => setHistory(deleteSession(e.id))}>
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          ))}
        </>
      )}
    </div>
  );
}
